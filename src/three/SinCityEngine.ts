import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { SinCityAudio } from '../game/audio';
import {
  CITY_LANDMARKS,
  computeRoadPath,
  DISTRICT_LABELS,
  getBuildingAABBs,
  getDistrictAt,
  INITIAL_VEHICLES,
  JOSEPH_DRUG_ROUTE,
  MESA_CHECKPOINTS,
  MISSIONS,
  PLAYER_SPAWN,
  POLICE_STORY_MISSIONS,
  resolveWorldCollision,
  STREET_RACE_CIRCUIT,
  UNDERCOVER_HARBOR_ROUTE,
  type AABB,
} from '../game/cityData';
import {
  buildNpcConversation,
  resolvePostDialogueTransition,
  type DialogueOption,
  type NpcConversation,
  type PostDialogueTransition,
} from '../game/npcDialogue';
import {
  applyBankHeistPayout,
  applyCarUpgrade,
  applyChurchService,
  applyDamageToPlayer,
  applyHospitalTreatment,
  applyMarketPurchase,
  applyMissionCompletion,
  applySchoolCourse,
  BANK_HEIST_COOLDOWN,
  BANK_HEIST_DURATION,
  checkActivityAllowedInMode,
  checkPoliceLevelUnlocked,
  checkTravelRequirement,
  computeCashMultiplier,
  computeRacePosition,
  computeVehiclePerformance,
  computeWeaponDamage,
  countCompletedStoryLevels,
  createDefaultProgress,
  createUserProfile,
  deleteUserProfile,
  HOSPITAL_PACKAGES,
  listUserProfiles,
  loadSavedProgress,
  MARKET_ITEMS,
  recordRaceWinTime,
  saveProgressToStorage,
  SCHOOL_COURSES,
  selectUserProfile,
  WEAPON_ORDER,
  WEAPONS,
} from '../game/rules';
import { getCurrentStoryChapter, STORY_SCENES } from '../game/storyData';
import type {
  ActiveMissionState,
  ActiveOverlay,
  CarCustomization,
  EndRunSnapshot,
  GamePhase,
  HudSnapshot,
  InteriorKind,
  LandmarkDef,
  MinimapBlip,
  NearbyPrompt,
  PlayMode,
  SaveProgress,
  StoryScene,
  TravelRequirement,
  UserProfileSummary,
  WaypointInfo,
  WeaponId,
} from '../game/types';
import { buildBuildingInterior, type InteriorInstance } from './interiorBuilder';
import {
  animateHumanRig,
  buildCartoonCharacter,
  buildCustomizableCar,
  type CharacterRig,
  type VehicleRig,
} from './models';
import { createProceduralTextures, type ProceduralTextureSet } from './textures';
import { buildSinCityWorld, type BuiltWorld } from './worldBuilder';

interface VehicleEntity {
  id: string;
  name: string;
  archetype: 'muscle' | 'sports' | 'cruiser' | 'police' | 'supercar';
  rig: VehicleRig;
  x: number;
  z: number;
  yaw: number;
  speed: number;
  steerAngle: number;
  baseTopSpeed: number;
  baseAccel: number;
  isCustomized: boolean;
}

interface AiRacerEntity {
  id: string;
  name: string;
  rig: VehicleRig;
  x: number;
  z: number;
  yaw: number;
  speed: number;
  topSpeed: number;
  accel: number;
  checkpointIdx: number;
  finished: boolean;
  finishOrder?: number;
}

type NpcRole = 'civilian' | 'enforcer' | 'police' | 'heavy' | 'mission_giver';

interface NpcEntity {
  id: string;
  label?: string;
  missionId?: string;
  role: NpcRole;
  rig: CharacterRig;
  x: number;
  z: number;
  yaw: number;
  hp: number;
  maxHp: number;
  speed: number;
  walkPhase: number;
  wanderTimer: number;
  wanderAngle: number;
  hitFlashTimer: number;
  koTimer: number;
  attackState: 'idle' | 'windup' | 'cooldown';
  attackTimer: number;
  telegraphLine?: THREE.Line;
  missionTag?: string;
  markerMesh?: THREE.Mesh;
}

interface ParticleSlot {
  active: boolean;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  life: number;
  maxLife: number;
  scale: number;
  color: THREE.Color;
}

interface TracerSlot {
  mesh: THREE.Mesh;
  life: number;
}

export interface EngineCallbacks {
  onHudUpdate: (hud: HudSnapshot) => void;
  onOverlayChange: (
    overlay: ActiveOverlay,
    landmark?: LandmarkDef,
    scene?: StoryScene,
    conversation?: NpcConversation
  ) => void;
  onPhaseChange: (phase: GamePhase, endSnapshot?: EndRunSnapshot) => void;
}

const PARTICLE_POOL_SIZE = 180;
const TRACER_POOL_SIZE = 18;
const MAX_ATTACK_TOKENS = 3;

const _v1 = new THREE.Vector3();
const _v2 = new THREE.Vector3();
const _camDesired = new THREE.Vector3();
const _camTarget = new THREE.Vector3();
const _dummy = new THREE.Object3D();
const _raycaster = new THREE.Raycaster();
const _pointerNdc = new THREE.Vector2(0, 0);
const _groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -1.1);

function detectSoftwareWebGL(): boolean {
  try {
    const c = document.createElement('canvas');
    const gl = c.getContext('webgl2') || c.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) ?? '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return false;
  }
}

export class SinCityEngine {
  private container: HTMLElement;
  private callbacks: EngineCallbacks;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private textures: ProceduralTextureSet;
  private world: BuiltWorld;
  private audio: SinCityAudio;
  private isSoftwareGl: boolean;
  private buildingBoxes: AABB[];

  // Loop management
  private frameId = 0;
  private destroyed = false;
  private lastTimeMs = 0;
  private elapsedTime = 0;
  private hudEmitAccum = 0;

  // Game state
  private phase: GamePhase = 'title';
  private overlay: ActiveOverlay = 'none';
  private progress: SaveProgress;
  private hp = 100;
  private maxHp = 100;
  private armor = 25;
  private maxArmor = 100;
  private wantedStars = 0;
  private wantedDecayTimer = 0;
  private activeWeapon: WeaponId = 'pistol';
  private ammo: Record<WeaponId, number>;
  private fireCooldown = 0;
  private meleeSwingTimer = 0;
  private recoilKick = 0;
  private afterCutsceneAction: (() => void) | null = null;
  private cutsceneFocusX = PLAYER_SPAWN.x;
  private cutsceneFocusZ = PLAYER_SPAWN.z;

  // Player state
  private playerRig: CharacterRig;
  private activeInterior: InteriorInstance | null = null;
  private savedExteriorPos = { x: PLAYER_SPAWN.x, z: PLAYER_SPAWN.z, yaw: PLAYER_SPAWN.yaw };
  private exteriorBgColor = new THREE.Color('#e49a80');
  private playerX = PLAYER_SPAWN.x;
  private playerZ = PLAYER_SPAWN.z;
  private playerY = 0;
  private playerVy = 0;
  private playerYaw = PLAYER_SPAWN.yaw;
  private walkPhase = 0;
  private squashY = 1;
  private playerHitFlash = 0;
  private drivenVehicle: VehicleEntity | null = null;
  private cameraYawOffset = 0;
  private camPosCurrent = new THREE.Vector3(PLAYER_SPAWN.x, 12, PLAYER_SPAWN.z + 18);
  private camLookCurrent = new THREE.Vector3(PLAYER_SPAWN.x, 2, PLAYER_SPAWN.z);
  private trauma = 0;
  private hitstopTimer = 0;

  // Entities & Missions
  private vehicles: VehicleEntity[] = [];
  private npcs: NpcEntity[] = [];
  private activeMission: ActiveMissionState | null = null;
  private lastFailedMissionId: string | null = null;
  private pendingDialogueTransition: PostDialogueTransition = { kind: 'none' };

  // Fast & Furious Street Race state
  private raceActive = false;
  private racePlayerCp = 0;
  private raceElapsed = 0;
  private raceFinishCounter = 0;
  private aiRacers: AiRacerEntity[] = [];
  private raceRingMesh: THREE.Mesh;

  // Delivery / Convoy route state
  private routePoints: { x: number; z: number; label: string }[] = [];
  private routeIdx = 0;

  // Bank Heist state
  private bankHeistActive = false;
  private bankHeistTimer = 0;
  private bankHeistCooldown = 0;
  private policeSpawnTimer = 0;

  // Pooled particles & tracers
  private particleMesh: THREE.InstancedMesh;
  private particles: ParticleSlot[] = [];
  private particleCursor = 0;
  private tracers: TracerSlot[] = [];
  private tracerCursor = 0;

  // Input state
  private keys = new Set<string>();
  private mouseDown = false;
  private pointerClientX = 0;
  private pointerClientY = 0;
  private hasPointerMoved = false;
  private virtualInput = {
    moveX: 0,
    moveZ: 0,
    throttle: 0,
    steer: 0,
    firing: false,
    handbrake: false,
  };
  private notificationCounter = 0;
  private notification: HudSnapshot['notification'] = null;
  private notificationTimer = 0;
  private autoSaveTimer = 0;
  private resizeObserver: ResizeObserver;
  private cachedRect: DOMRect;

  constructor(container: HTMLElement, callbacks: EngineCallbacks) {
    this.container = container;
    this.callbacks = callbacks;
    this.isSoftwareGl = detectSoftwareWebGL();
    this.audio = new SinCityAudio();
    this.buildingBoxes = getBuildingAABBs();
    this.progress = loadSavedProgress(typeof window !== 'undefined' ? window.localStorage : null);
    this.ammo = {
      fists: 999,
      pistol: WEAPONS.pistol.maxAmmo,
      smg: WEAPONS.smg.maxAmmo,
      shotgun: WEAPONS.shotgun.maxAmmo,
      carbine: WEAPONS.carbine.maxAmmo,
    };

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.1;
    this.renderer.setPixelRatio(this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    const w = container.clientWidth || window.innerWidth || 1280;
    const h = container.clientHeight || window.innerHeight || 720;
    this.renderer.setSize(w, h);
    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    container.appendChild(this.renderer.domElement);
    this.cachedRect = this.renderer.domElement.getBoundingClientRect();

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color('#e49a80');

    this.camera = new THREE.PerspectiveCamera(58, w / h, 0.25, 720);
    this.camera.position.copy(this.camPosCurrent);

    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();

    const sun = new THREE.DirectionalLight('#fff1d6', 2.05);
    sun.position.set(68, 92, 54);
    if (!this.isSoftwareGl) {
      sun.castShadow = true;
      sun.shadow.mapSize.set(1024, 1024);
      sun.shadow.camera.left = -95;
      sun.shadow.camera.right = 95;
      sun.shadow.camera.top = 95;
      sun.shadow.camera.bottom = -95;
      sun.shadow.camera.near = 10;
      sun.shadow.camera.far = 260;
      sun.shadow.bias = -0.0005;
      sun.shadow.normalBias = 0.02;
    }
    this.scene.add(sun);
    this.scene.add(new THREE.HemisphereLight('#93c5fd', '#8b5e3c', 0.88));
    const rim = new THREE.DirectionalLight('#f472b6', 0.45);
    rim.position.set(-70, 35, -60);
    this.scene.add(rim);

    this.textures = createProceduralTextures(this.renderer.capabilities.getMaxAnisotropy());
    this.world = buildSinCityWorld(this.scene, this.textures);
    this.world.updateDistrictGates(this.progress.unlockedDistricts);

    // Build initial protagonist rig (Officer Mateo Cruz or Joseph depending on mode)
    this.playerRig = this.createProtagonistRig(this.progress.playMode);
    this.scene.add(this.playerRig.root);

    // Large Glowing Race / Convoy Checkpoint Ring
    this.raceRingMesh = new THREE.Mesh(
      new THREE.TorusGeometry(4.4, 0.36, 12, 28),
      new THREE.MeshBasicMaterial({ color: '#22d3ee', transparent: true, opacity: 0.9 })
    );
    this.raceRingMesh.visible = false;
    this.scene.add(this.raceRingMesh);

    // Pooled InstancedMesh particles
    const pGeo = new THREE.BoxGeometry(0.28, 0.28, 0.28);
    const pMat = new THREE.MeshBasicMaterial({ color: '#ffffff' });
    this.particleMesh = new THREE.InstancedMesh(pGeo, pMat, PARTICLE_POOL_SIZE);
    this.particleMesh.frustumCulled = false;
    for (let i = 0; i < PARTICLE_POOL_SIZE; i++) {
      this.particles.push({
        active: false,
        x: 0,
        y: -50,
        z: 0,
        vx: 0,
        vy: 0,
        vz: 0,
        life: 0,
        maxLife: 1,
        scale: 0,
        color: new THREE.Color('#ffffff'),
      });
      _dummy.position.set(0, -50, 0);
      _dummy.scale.set(0, 0, 0);
      _dummy.updateMatrix();
      this.particleMesh.setMatrixAt(i, _dummy.matrix);
      this.particleMesh.setColorAt(i, new THREE.Color('#ffffff'));
    }
    this.scene.add(this.particleMesh);

    // Pooled shot tracers
    const tGeo = new THREE.BoxGeometry(0.08, 0.08, 1);
    tGeo.translate(0, 0, 0.5);
    for (let i = 0; i < TRACER_POOL_SIZE; i++) {
      const mesh = new THREE.Mesh(
        tGeo,
        new THREE.MeshBasicMaterial({ color: '#fef08a', transparent: true, opacity: 0.92 })
      );
      mesh.visible = false;
      this.scene.add(mesh);
      this.tracers.push({ mesh, life: 0 });
    }

    this.spawnInitialVehicles();
    this.spawnInitialNpcs();

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    this.resizeObserver = new ResizeObserver(() => this.handleResize());
    this.resizeObserver.observe(this.container);
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    window.addEventListener('blur', this.onWindowBlur);
    window.addEventListener('beforeunload', this.onBeforeUnload);
    document.addEventListener('visibilitychange', this.onVisibilityChange);
    this.renderer.domElement.style.touchAction = 'none';
    this.renderer.domElement.addEventListener('pointermove', this.onPointerMove);
    this.renderer.domElement.addEventListener('pointerdown', this.onPointerDown);
    window.addEventListener('pointerup', this.onPointerUp);
    window.addEventListener('pointercancel', this.onPointerUp);
    this.renderer.domElement.addEventListener('wheel', this.onWheel, { passive: true });
    this.renderer.domElement.addEventListener('webglcontextlost', this.onContextLost);

    this.emitHud();
    this.lastTimeMs = performance.now();
    this.scheduleNextFrame();
  }

  private createProtagonistRig(mode: PlayMode): CharacterRig {
    const palette =
      mode === 'police_story'
        ? {
            // Undercover Police Officer Mateo Cruz: crisp dark navy tactical detective jacket & gold badge trim
            skin: '#e8b892',
            shirt: '#1e3a8a',
            pants: '#0f172a',
            hair: '#1f1612',
            accent: '#facc15',
            hasSunglasses: true,
            hasHat: 'none' as const,
            scale: 1.05,
          }
        : {
            // Joseph Line Protagonist: bold street crimson jacket, clean cream trousers & sunglasses
            skin: '#b87b4b',
            shirt: '#dc2626',
            pants: '#f8fafc',
            hair: '#14110f',
            accent: '#fbbf24',
            hasSunglasses: true,
            hasHat: 'none' as const,
            scale: 1.05,
          };
    const rig = buildCartoonCharacter(palette, this.textures.contactShadowMap);
    rig.setWeapon(this.activeWeapon);
    rig.root.position.set(this.playerX, this.playerY, this.playerZ);
    rig.root.rotation.y = this.playerYaw;
    return rig;
  }

  private rebuildProtagonistForMode(mode: PlayMode): void {
    const wasVisible = this.playerRig.root.visible;
    this.scene.remove(this.playerRig.root);
    this.playerRig = this.createProtagonistRig(mode);
    this.playerRig.root.visible = wasVisible;
    this.scene.add(this.playerRig.root);
  }

  private setExteriorVisible(visible: boolean): void {
    this.world.root.visible = visible;
    for (const v of this.vehicles) {
      v.rig.root.visible = visible;
    }
    for (const ai of this.aiRacers) {
      ai.rig.root.visible = visible;
    }
    for (const n of this.npcs) {
      n.rig.root.visible = visible;
      if (n.telegraphLine && !visible) {
        n.telegraphLine.visible = false;
      }
    }
    if (!visible) {
      this.raceRingMesh.visible = false;
    }
  }

  private exitBuildingSilent(): void {
    if (!this.activeInterior) return;
    this.scene.remove(this.activeInterior.root);
    this.activeInterior.dispose();
    this.activeInterior = null;
    this.scene.background = this.exteriorBgColor.clone();
    this.scene.fog = new THREE.FogExp2('#e49a80', 0.0038);
    this.setExteriorVisible(true);
    this.playerX = this.savedExteriorPos.x;
    this.playerZ = this.savedExteriorPos.z;
    this.playerYaw = this.savedExteriorPos.yaw;
    this.playerY = 0;
    this.playerVy = 0;
    this.playerRig.root.position.set(this.playerX, 0, this.playerZ);
    this.playerRig.root.rotation.y = this.playerYaw;
  }

  public enterBuilding(kind: InteriorKind, landmark?: LandmarkDef): void {
    if (this.phase !== 'playing') return;
    if (this.activeInterior) {
      this.exitBuildingSilent();
    }
    if (this.drivenVehicle) {
      this.exitVehicleImmediate();
    }
    const lm = landmark ?? CITY_LANDMARKS.find((l) => l.kind === kind);
    this.savedExteriorPos = {
      x: lm ? lm.x : this.playerX,
      z: lm ? lm.z : this.playerZ,
      yaw: this.playerYaw,
    };

    const interior = buildBuildingInterior(kind, this.textures.contactShadowMap);
    this.activeInterior = interior;
    this.scene.add(interior.root);
    this.setExteriorVisible(false);
    this.scene.background = new THREE.Color(interior.bgColorHex);
    this.scene.fog = null;

    this.playerX = interior.spawnPoint.x;
    this.playerZ = interior.spawnPoint.z;
    this.playerYaw = interior.spawnPoint.yaw;
    this.playerY = 0;
    this.playerVy = 0;
    this.playerRig.root.visible = true;
    this.playerRig.root.position.set(this.playerX, 0, this.playerZ);
    this.playerRig.root.rotation.y = this.playerYaw;

    this.camPosCurrent.set(this.playerX * 0.48, 8.6, Math.max(7.6, this.playerZ + 10.4));
    this.camLookCurrent.set(this.playerX * 0.65, 1.35, this.playerZ - 2.2);
    this.camera.position.copy(this.camPosCurrent);
    this.camera.lookAt(this.camLookCurrent);

    this.keys.clear();
    this.mouseDown = false;
    this.audio.stopEngine();
    this.pushNotification(
      `Entered ${interior.name} (${interior.npcs.length} NPCs inside) — walk to the station or Exit Door [E]!`,
      'cyan'
    );
    this.updateGpsVisuals();
    this.emitHud();
    this.renderer.render(this.scene, this.camera);
  }

  public exitBuilding(): void {
    if (!this.activeInterior) return;
    const prevName = this.activeInterior.name;
    this.exitBuildingSilent();
    this.camPosCurrent.set(this.playerX, 7.6, this.playerZ + 10.6);
    this.camLookCurrent.set(this.playerX, 1.45, this.playerZ - 1.8);
    this.camera.position.copy(this.camPosCurrent);
    this.camera.lookAt(this.camLookCurrent);
    this.keys.clear();
    this.mouseDown = false;
    this.pushNotification(`Left ${prevName} — back on Sin City streets.`, 'emerald');
    this.updateGpsVisuals();
    this.emitHud();
    this.renderer.render(this.scene, this.camera);
  }

  private spawnInitialVehicles(): void {
    for (const def of INITIAL_VEHICLES) {
      const rig = buildCustomizableCar(def.archetype, def.color, this.textures.contactShadowMap);
      rig.root.position.set(def.x, 0, def.z);
      rig.root.rotation.y = def.yaw;
      const isStarter = def.id === 'veh_starter_muscle';
      if (isStarter) {
        rig.applyCustomization(this.progress.carCustomization);
      }
      this.scene.add(rig.root);
      this.vehicles.push({
        id: def.id,
        name: def.name,
        archetype: def.archetype,
        rig,
        x: def.x,
        z: def.z,
        yaw: def.yaw,
        speed: 0,
        steerAngle: 0,
        baseTopSpeed: def.topSpeed,
        baseAccel: def.accel,
        isCustomized: isStarter,
      });
    }
  }

  private spawnInitialNpcs(): void {
    const giverConfigs: {
      lmId: string;
      label: string;
      shirt: string;
      pants: string;
      hat: 'panama' | 'none';
      color: string;
      isFemale: boolean;
    }[] = [
      { lmId: 'lm_mission_rico', label: 'Rico Delgado', shirt: '#facc15', pants: '#1e293b', hat: 'none', color: '#facc15', isFemale: false },
      { lmId: 'lm_mission_elena', label: 'Elena Vance', shirt: '#fb923c', pants: '#0f172a', hat: 'none', color: '#fb923c', isFemale: true },
      { lmId: 'lm_mission_race', label: 'Vega "Nitro" Cruz', shirt: '#06b6d4', pants: '#18181b', hat: 'none', color: '#22d3ee', isFemale: false },
      { lmId: 'lm_mission_salieri', label: 'Salieri’s Envoy', shirt: '#a855f7', pants: '#f8fafc', hat: 'panama', color: '#a855f7', isFemale: false },
    ];
    for (const cfg of giverConfigs) {
      const lm = CITY_LANDMARKS.find((l) => l.id === cfg.lmId);
      if (!lm) continue;
      const rig = buildCartoonCharacter(
        {
          skin: '#e7b58a',
          shirt: cfg.shirt,
          pants: cfg.pants,
          hair: '#1f1612',
          hasSunglasses: true,
          hasHat: cfg.hat,
          scale: 1.06,
          isFemale: cfg.isFemale,
        },
        this.textures.contactShadowMap
      );
      rig.root.position.set(lm.x, 0, lm.z - 1.2);
      const marker = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.42, 0),
        new THREE.MeshStandardMaterial({
          color: cfg.color,
          emissive: cfg.color,
          emissiveIntensity: 0.78,
          roughness: 0.25,
        })
      );
      marker.position.y = 2.95;
      rig.root.add(marker);
      this.scene.add(rig.root);
      this.npcs.push({
        id: `npc_${lm.id}`,
        label: cfg.label,
        missionId: lm.missionId,
        role: 'mission_giver',
        rig,
        x: lm.x,
        z: lm.z - 1.2,
        yaw: 0,
        hp: 9999,
        maxHp: 9999,
        speed: 0,
        walkPhase: 0,
        wanderTimer: 0,
        wanderAngle: 0,
        hitFlashTimer: 0,
        koTimer: 0,
        attackState: 'idle',
        attackTimer: 0,
        markerMesh: marker,
      });
    }

    const civNames = ['Camila', 'Marcus', 'Sofia', 'Devon', 'Tanya', 'Carlos', 'Maya', 'Andre', 'Lina'];
    const civSpots: [number, number, string, string][] = [
      [-16, 16, '#f472b6', '#334155'],
      [16, 18, '#34d399', '#1e293b'],
      [34, 28, '#fde047', '#0f172a'],
      [-34, 30, '#60a5fa', '#3f3f46'],
      [8, 36, '#fb7185', '#f8fafc'],
      [-6, 36, '#38bdf8', '#1e293b'],
      [52, 34, '#c084fc', '#1e293b'],
      [58, 30, '#2dd4bf', '#334155'],
      [-60, 18, '#fb923c', '#1e293b'],
    ];
    civSpots.forEach(([x, z, shirt, pants], i) => {
      const rig = buildCartoonCharacter(
        {
          skin: i % 2 === 0 ? '#f1c29b' : '#b87b4b',
          shirt,
          pants,
          hair: i % 3 === 0 ? '#92400e' : '#18181b',
          hasHat: 'none',
          isFemale: i % 2 === 0,
        },
        this.textures.contactShadowMap
      );
      rig.root.position.set(x, 0, z);
      this.scene.add(rig.root);
      this.npcs.push({
        id: `civ_${i}`,
        label: civNames[i % civNames.length],
        role: 'civilian',
        rig,
        x,
        z,
        yaw: i * 1.2,
        hp: 55,
        maxHp: 55,
        speed: 3.0,
        walkPhase: i,
        wanderTimer: 2 + i * 0.5,
        wanderAngle: i * 1.1,
        hitFlashTimer: 0,
        koTimer: 0,
        attackState: 'idle',
        attackTimer: 0,
      });
    });

    // Ambient Street Enforcers patrolling outside initial safe spawn zone
    this.spawnHostile('enforcer', 8, 56, 'ambient');
    this.spawnHostile('enforcer', -26, 56, 'ambient');
    this.spawnHostile('enforcer', 26, 66, 'ambient');
    this.spawnHostile('enforcer', -66, 62, 'ambient');
  }

  private spawnHostile(
    role: 'enforcer' | 'police' | 'heavy',
    x: number,
    z: number,
    missionTag?: string
  ): void {
    const palette =
      role === 'police'
        ? {
            skin: '#e7b58a',
            shirt: '#1d4ed8',
            pants: '#0f172a',
            hair: '#18181b',
            accent: '#facc15',
            hasSunglasses: true,
            hasHat: 'cap' as const,
            scale: 1.04,
          }
        : role === 'heavy'
          ? {
              skin: '#c68652',
              shirt: '#7f1d1d',
              pants: '#18181b',
              hair: '#0f172a',
              accent: '#ef4444',
              hasHat: 'helmet' as const,
              scale: 1.2,
            }
          : {
              skin: '#d99b66',
              shirt: '#dc2626',
              pants: '#1e1b2e',
              hair: '#18181b',
              accent: '#fbbf24',
              hasHat: 'bandana' as const,
              scale: 1.05,
            };

    const rig = buildCartoonCharacter(palette, this.textures.contactShadowMap);
    rig.setWeapon(role === 'heavy' ? 'shotgun' : role === 'police' ? 'smg' : 'pistol');
    rig.root.position.set(x, 0, z);
    this.scene.add(rig.root);

    const lineGeo = new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(0, 1.35, 0),
      new THREE.Vector3(0, 1.35, 1),
    ]);
    const lineMat = new THREE.LineBasicMaterial({
      color: role === 'police' ? '#38bdf8' : '#ff2a55',
      transparent: true,
      opacity: 0.9,
    });
    const telegraphLine = new THREE.Line(lineGeo, lineMat);
    telegraphLine.visible = false;
    this.scene.add(telegraphLine);

    const maxHp = role === 'heavy' ? 145 : role === 'police' ? 90 : 75;
    this.npcs.push({
      id: `${role}_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      role,
      rig,
      x,
      z,
      yaw: 0,
      hp: maxHp,
      maxHp,
      speed: role === 'heavy' ? 4.4 : role === 'police' ? 5.6 : 5.1,
      walkPhase: 0,
      wanderTimer: 0,
      wanderAngle: 0,
      hitFlashTimer: 0,
      koTimer: 0,
      attackState: 'idle',
      attackTimer: 0.6 + Math.random() * 0.8,
      telegraphLine,
      missionTag,
    });
  }

  // === MULTI-USER LOCALSTORAGE PROFILE MANAGEMENT ===

  public getProfileSummaries(): UserProfileSummary[] {
    return listUserProfiles(typeof window !== 'undefined' ? window.localStorage : null);
  }

  public getActiveProfileId(): string {
    return this.progress.profileId;
  }

  public selectProfile(profileId: string): UserProfileSummary[] {
    const storage = typeof window !== 'undefined' ? window.localStorage : null;
    this.progress = selectUserProfile(storage, profileId);
    this.applyLoadedProfileToWorld();
    this.emitHud();
    return this.getProfileSummaries();
  }

  public createProfile(name: string, mode: PlayMode = 'police_story'): UserProfileSummary[] {
    const storage = typeof window !== 'undefined' ? window.localStorage : null;
    this.progress = createUserProfile(storage, name, mode);
    this.applyLoadedProfileToWorld();
    this.emitHud();
    return this.getProfileSummaries();
  }

  public deleteProfile(profileId: string): UserProfileSummary[] {
    const storage = typeof window !== 'undefined' ? window.localStorage : null;
    this.progress = deleteUserProfile(storage, profileId);
    this.applyLoadedProfileToWorld();
    this.emitHud();
    return this.getProfileSummaries();
  }

  public saveNow(): void {
    this.persist();
    this.pushNotification(`Progress saved locally for ${this.progress.profileName}!`, 'emerald');
    this.emitHud();
  }

  private applyLoadedProfileToWorld(): void {
    this.exitBuildingSilent();
    this.clearActiveRace();
    this.clearMissionNpcs();
    this.activeMission = null;
    this.routePoints = [];
    this.exitVehicleImmediate();
    this.world.updateDistrictGates(this.progress.unlockedDistricts);
    const starter = this.vehicles.find((v) => v.id === 'veh_starter_muscle');
    starter?.rig.applyCustomization(this.progress.carCustomization);
    this.rebuildProtagonistForMode(this.progress.playMode);

    if (this.progress.lastPosition) {
      const safe = resolveWorldCollision(
        this.progress.lastPosition.x,
        this.progress.lastPosition.z,
        0.75,
        this.progress.unlockedDistricts,
        this.buildingBoxes
      );
      this.playerX = safe.x;
      this.playerZ = safe.z;
      this.playerYaw = this.progress.lastPosition.yaw;
    } else {
      this.playerX = PLAYER_SPAWN.x;
      this.playerZ = PLAYER_SPAWN.z;
      this.playerYaw = PLAYER_SPAWN.yaw;
    }
    this.hp = Math.max(25, Math.min(100, this.progress.savedHp ?? 100));
    this.armor = Math.max(0, Math.min(100, this.progress.savedArmor ?? 25));
    if (
      this.progress.savedActiveWeapon &&
      this.progress.unlockedWeapons.includes(this.progress.savedActiveWeapon)
    ) {
      this.activeWeapon = this.progress.savedActiveWeapon;
    } else {
      this.activeWeapon = 'pistol';
    }
    this.playerRig.setWeapon(this.activeWeapon);
    this.playerRig.root.position.set(this.playerX, 0, this.playerZ);
    this.playerRig.root.rotation.y = this.playerYaw;
  }

  // === PUBLIC API FOR REACT SHELL & MODALS ===

  public startGame(
    resetSave = false,
    skipPrologue = false,
    requestedMode?: PlayMode
  ): void {
    const modeToUse = requestedMode ?? this.progress.playMode ?? 'police_story';
    if (resetSave) {
      this.progress = createDefaultProgress(
        modeToUse,
        this.progress.profileId,
        this.progress.profileName
      );
      saveProgressToStorage(window.localStorage, this.progress);
      this.applyLoadedProfileToWorld();
    } else {
      const modeChanged = Boolean(requestedMode && requestedMode !== this.progress.playMode);
      if (modeChanged) {
        this.progress = { ...this.progress, playMode: requestedMode!, savedActiveMissionId: null };
        this.persist();
      }
      this.applyLoadedProfileToWorld();
    }

    this.phase = 'playing';
    this.overlay = 'none';
    this.keys.clear();
    this.mouseDown = false;
    if (this.hp <= 0) {
      this.hp = 100;
      this.armor = 25;
      this.playerX = PLAYER_SPAWN.x;
      this.playerZ = PLAYER_SPAWN.z;
      this.playerYaw = PLAYER_SPAWN.yaw;
      this.exitVehicleImmediate();
    }
    this.callbacks.onPhaseChange('playing');

    // Resume saved non-race mission if it belongs to the active mode
    const savedMission = this.progress.savedActiveMissionId
      ? MISSIONS.find((m) => m.id === this.progress.savedActiveMissionId)
      : undefined;
    const canResumeSavedMission =
      !resetSave &&
      savedMission &&
      savedMission.line === this.progress.playMode &&
      savedMission.objectiveType !== 'street_race';

    const introKey = this.progress.playMode === 'joseph_line' ? 'joseph_intro' : 'prologue';
    const shouldShowIntro =
      !skipPrologue && (resetSave || !this.progress.seenScenes.includes(introKey));

    if (shouldShowIntro) {
      this.playStoryScene(introKey, this.playerX, this.playerZ, () => {
        if (this.progress.playMode === 'joseph_line') {
          this.pushNotification('Joseph Line active! Press J for Street Races, Heists, Drug Runs, Church or Market.', 'gold');
        } else {
          this.pushNotification('Case File 407: Follow your GPS arrow to Rico (1) or press J for Case Files.', 'gold');
        }
      });
    } else {
      this.camPosCurrent.set(this.playerX, 8.2, this.playerZ + 12.2);
      this.camLookCurrent.set(this.playerX, 1.4, this.playerZ - 2);
      this.camera.position.copy(this.camPosCurrent);
      this.camera.lookAt(this.camLookCurrent);
      this.callbacks.onOverlayChange('none');
      if (canResumeSavedMission && savedMission) {
        this.acceptMission(savedMission.id);
        this.pushNotification(
          `Welcome back, ${this.progress.profileName}! Resumed: ${savedMission.title}`,
          'emerald'
        );
      } else {
        this.pushNotification(
          this.progress.playMode === 'joseph_line'
            ? `Welcome back, ${this.progress.profileName}! Joseph Line ready—press J for Street Races & Ops.`
            : `Welcome back, ${this.progress.profileName}! Officer Mateo Cruz on duty—follow GPS for Case File 407.`,
          'gold'
        );
      }
      this.emitHud();
      this.renderer.render(this.scene, this.camera);
    }
  }

  public switchPlayMode(mode: PlayMode): void {
    if (this.progress.playMode === mode) return;
    this.clearActiveRace();
    this.activeMission = null;
    this.clearMissionNpcs();
    this.progress = { ...this.progress, playMode: mode, savedActiveMissionId: null };
    this.persist();
    this.rebuildProtagonistForMode(mode);
    this.pushNotification(
      mode === 'joseph_line'
        ? 'Switched to Joseph Line! Rob banks, race Fast & Furious, push drops, visit Church & Market.'
        : 'Switched to Police Story (Officer Mateo Cruz · 4 Sequential Case Levels).',
      'cyan'
    );
    this.emitHud();
  }

  public playStoryScene(
    sceneId: string,
    focusX = this.playerX,
    focusZ = this.playerZ,
    onDone?: () => void
  ): void {
    const storyScene = STORY_SCENES[sceneId];
    if (!storyScene) {
      onDone?.();
      return;
    }
    if (!this.progress.seenScenes.includes(sceneId)) {
      this.progress = {
        ...this.progress,
        seenScenes: [...this.progress.seenScenes, sceneId],
      };
      this.persist();
    }
    this.afterCutsceneAction = onDone ?? null;
    this.cutsceneFocusX = focusX;
    this.cutsceneFocusZ = focusZ;
    const cutAngle = this.playerYaw + 0.42;
    this.camPosCurrent.set(
      focusX + Math.sin(cutAngle) * 3.3,
      1.72,
      focusZ + Math.cos(cutAngle) * 3.3
    );
    this.camLookCurrent.set(focusX, 1.24, focusZ);
    this.camera.position.copy(this.camPosCurrent);
    this.camera.lookAt(this.camLookCurrent);
    this.overlay = 'cutscene';
    this.keys.clear();
    this.mouseDown = false;
    this.audio.stopEngine();
    this.callbacks.onOverlayChange('cutscene', undefined, storyScene);
    this.emitHud();
  }

  public finishCutscene(): void {
    const nextAction = this.afterCutsceneAction;
    this.afterCutsceneAction = null;
    this.overlay = 'none';
    this.keys.clear();
    this.mouseDown = false;
    this.callbacks.onOverlayChange('none');
    nextAction?.();
    this.emitHud();
  }

  public openStoryJournal(): void {
    if (this.phase !== 'playing') return;
    this.overlay = 'story_journal';
    this.keys.clear();
    this.mouseDown = false;
    this.audio.stopEngine();
    this.callbacks.onOverlayChange('story_journal');
    this.emitHud();
  }

  public setPaused(paused: boolean): void {
    if (this.phase === 'title' || this.phase === 'gameover') return;
    this.phase = paused ? 'paused' : 'playing';
    if (paused) {
      this.keys.clear();
      this.mouseDown = false;
      this.audio.stopEngine();
      this.persist();
    }
    this.callbacks.onPhaseChange(this.phase);
    this.emitHud();
  }

  public returnToTitle(): void {
    this.exitBuildingSilent();
    this.clearActiveRace();
    this.persist();
    this.phase = 'title';
    this.overlay = 'none';
    this.keys.clear();
    this.mouseDown = false;
    this.audio.stopEngine();
    this.callbacks.onOverlayChange('none');
    this.callbacks.onPhaseChange('title');
    this.emitHud();
  }

  public respawnAtHospital(): void {
    this.exitBuildingSilent();
    this.clearActiveRace();
    this.hp = 100;
    this.armor = 25;
    this.wantedStars = 0;
    this.bankHeistActive = false;
    this.activeMission = null;
    this.exitVehicleImmediate();
    this.playerX = -48;
    this.playerZ = 16;
    this.playerYaw = 0;
    this.playerRig.root.position.set(this.playerX, 0, this.playerZ);
    this.phase = 'playing';
    this.overlay = 'none';
    this.audio.playHeal();
    this.pushNotification('Discharged from Sin City General Hospital at full health.', 'emerald');
    this.callbacks.onOverlayChange('none');
    this.callbacks.onPhaseChange('playing');
    this.emitHud();
  }

  public retryFailedMission(): void {
    const mId = this.lastFailedMissionId;
    this.hp = 100;
    this.armor = Math.max(this.armor, 40);
    this.wantedStars = 0;
    this.phase = 'playing';
    this.overlay = 'none';
    this.callbacks.onOverlayChange('none');
    this.callbacks.onPhaseChange('playing');
    if (mId) {
      this.acceptMission(mId);
    } else {
      this.emitHud();
    }
  }

  public closeOverlay(): void {
    const wasDialogue = this.overlay === 'dialogue';
    const transition = wasDialogue ? this.pendingDialogueTransition : { kind: 'none' as const };
    this.pendingDialogueTransition = { kind: 'none' };

    this.overlay = 'none';
    this.keys.clear();
    this.mouseDown = false;
    this.callbacks.onOverlayChange('none');

    if (transition.kind === 'activate_mission') {
      this.acceptMission(transition.missionId);
      this.pushNotification(`GPS Redirected -> ${transition.nextPhaseHint}`, 'gold');
      this.updateGpsVisuals();
      this.emitHud();
      return;
    }
    if (transition.kind === 'advance_l1_market') {
      this.advanceLevel1MarketStage();
      return;
    }

    this.updateGpsVisuals();
    this.emitHud();
  }

  public openGarageOverlay(): void {
    if (this.phase !== 'playing') return;
    this.overlay = 'garage';
    this.keys.clear();
    this.mouseDown = false;
    this.audio.stopEngine();
    this.callbacks.onOverlayChange('garage', CITY_LANDMARKS.find((l) => l.kind === 'garage'));
    this.emitHud();
  }

  public openLandmarkOverlay(kind: 'hospital' | 'school' | 'garage' | 'church' | 'market'): void {
    if (this.phase !== 'playing') return;
    this.overlay = kind;
    this.keys.clear();
    this.mouseDown = false;
    this.audio.stopEngine();
    this.callbacks.onOverlayChange(kind, CITY_LANDMARKS.find((l) => l.kind === kind));
    this.emitHud();
  }

  public selectWeapon(weaponId: WeaponId): void {
    if (!this.progress.unlockedWeapons.includes(weaponId)) {
      const def = WEAPONS[weaponId];
      if (this.progress.cash >= def.cost) {
        this.progress = {
          ...this.progress,
          cash: this.progress.cash - def.cost,
          unlockedWeapons: [...this.progress.unlockedWeapons, weaponId],
        };
        this.ammo[weaponId] = def.maxAmmo;
        this.activeWeapon = weaponId;
        this.playerRig.setWeapon(weaponId);
        this.audio.playCash();
        this.persist();
        this.pushNotification(`Purchased & equipped ${def.name} (-$${def.cost})!`, 'cyan');
        this.emitHud();
      } else {
        this.pushNotification(`Unlock ${def.name} via missions or save $${def.cost}.`, 'crimson');
        this.emitHud();
      }
      return;
    }
    this.activeWeapon = weaponId;
    this.playerRig.setWeapon(weaponId);
    this.emitHud();
  }

  public toggleMute(): void {
    this.audio.toggleMute();
    this.emitHud();
  }

  public setVirtualInput(
    patch: Partial<{
      moveX: number;
      moveZ: number;
      throttle: number;
      steer: number;
      firing: boolean;
      handbrake: boolean;
    }>
  ): void {
    this.virtualInput = { ...this.virtualInput, ...patch };
    if (patch.firing) {
      this.firePlayerWeapon();
    }
  }

  public triggerJump(): void {
    if (this.phase !== 'playing' || this.overlay !== 'none' || this.drivenVehicle) return;
    if (this.playerY <= 0.001) {
      this.playerVy = 8.4;
      this.squashY = 1.22;
    }
  }

  private resetVirtualInput(): void {
    this.virtualInput = {
      moveX: 0,
      moveZ: 0,
      throttle: 0,
      steer: 0,
      firing: false,
      handbrake: false,
    };
  }

  private findNearestTalkablePerson(maxRadius = 5.2): {
    id: string;
    label: string;
    npcRole: 'civilian' | 'mission_giver' | 'interior_npc';
    x: number;
    z: number;
    missionId?: string;
    dist: number;
  } | null {
    if (this.drivenVehicle) return null;

    if (this.activeInterior) {
      let best: {
        id: string;
        label: string;
        npcRole: 'interior_npc';
        x: number;
        z: number;
        dist: number;
      } | null = null;
      for (const npc of this.activeInterior.npcs) {
        const d = Math.hypot(npc.x - this.playerX, npc.z - this.playerZ);
        if (d <= maxRadius && (!best || d < best.dist)) {
          best = {
            id: npc.id,
            label: npc.label,
            npcRole: 'interior_npc',
            x: npc.x,
            z: npc.z,
            dist: d,
          };
        }
      }
      return best;
    }

    let best: {
      id: string;
      label: string;
      npcRole: 'civilian' | 'mission_giver';
      x: number;
      z: number;
      missionId?: string;
      dist: number;
    } | null = null;
    for (const npc of this.npcs) {
      if (npc.koTimer > 0) continue;
      if (npc.role !== 'civilian' && npc.role !== 'mission_giver') continue;
      const d = Math.hypot(npc.x - this.playerX, npc.z - this.playerZ);
      if (d <= maxRadius && (!best || d < best.dist)) {
        best = {
          id: npc.id,
          label: npc.label ?? 'Sin City Local',
          npcRole: npc.role,
          x: npc.x,
          z: npc.z,
          missionId: npc.missionId,
          dist: d,
        };
      }
    }
    return best;
  }

  public talkToNearbyPerson(forceAnyInInterior = false): void {
    if (this.phase !== 'playing' || this.overlay !== 'none') return;
    let target = this.findNearestTalkablePerson(forceAnyInInterior ? 30 : 5.4);
    if (!target && this.activeInterior && forceAnyInInterior && this.activeInterior.npcs.length > 0) {
      const first = this.activeInterior.npcs[0];
      target = {
        id: first.id,
        label: first.label,
        npcRole: 'interior_npc',
        x: first.x,
        z: first.z,
        dist: 0,
      };
    }
    if (!target) {
      this.pushNotification('Walk closer to someone first, then press T or tap TALK to speak with them.', 'cyan');
      this.emitHud();
      return;
    }

    const conversation = buildNpcConversation({
      npcId: target.id,
      npcLabel: target.label,
      npcRole: target.npcRole,
      interiorKind: this.activeInterior?.kind ?? null,
      playMode: this.progress.playMode,
      activeMission: this.activeMission,
      completedMissions: this.progress.completedMissions,
      missionId: target.missionId,
    });

    this.pendingDialogueTransition = resolvePostDialogueTransition({
      npcRole: target.npcRole,
      interiorKind: this.activeInterior?.kind ?? null,
      playMode: this.progress.playMode,
      activeMission: this.activeMission,
      completedMissions: this.progress.completedMissions,
      missionId: target.missionId,
    });

    this.overlay = 'dialogue';
    this.keys.clear();
    this.mouseDown = false;
    this.resetVirtualInput();
    this.audio.stopEngine();
    this.callbacks.onOverlayChange('dialogue', undefined, undefined, conversation);
    this.emitHud();
  }

  public handleDialogueAction(option: DialogueOption): void {
    if (!option.action || option.action === 'close') {
      // Closing dialogue naturally executes any pending post-dialogue progression
      this.closeOverlay();
      return;
    }

    // Explicit non-close actions handle progression directly, so clear pending auto-transition
    this.pendingDialogueTransition = { kind: 'none' };

    if (option.action === 'open_hospital') {
      this.openLandmarkOverlay('hospital');
    } else if (option.action === 'open_church') {
      this.openLandmarkOverlay('church');
    } else if (option.action === 'attend_church_now') {
      this.closeOverlay();
      this.attendChurchService();
    } else if (option.action === 'open_market') {
      this.openLandmarkOverlay('market');
    } else if (option.action === 'open_school') {
      this.openLandmarkOverlay('school');
    } else if (option.action === 'open_garage') {
      this.openGarageOverlay();
    } else if (option.action === 'open_dispatch') {
      this.openStoryJournal();
    } else if (option.action === 'advance_l1_market') {
      this.closeOverlay();
      this.advanceLevel1MarketStage();
    } else if (option.action === 'bank_action') {
      this.closeOverlay();
      if (this.progress.playMode === 'police_story') {
        this.progress = {
          ...this.progress,
          cash: this.progress.cash + 50,
          bestCash: Math.max(this.progress.bestCash, this.progress.cash + 50),
        };
        this.persist();
        this.audio.playCash();
        this.spawnBurst(this.playerX, 1.5, this.playerZ, 16, '#38bdf8', 4.5);
        this.pushNotification('Sin PD Vault Security Check complete! (+$50 patrol bonus)', 'cyan');
        this.emitHud();
      } else {
        this.startBankHeist();
      }
    } else if (option.action === 'launch_mission' && option.missionId) {
      const mId = option.missionId;
      const mission = MISSIONS.find((m) => m.id === mId);
      this.closeOverlay();
      if (!mission) return;
      if (mission.line === 'police_story') {
        const seqCheck = checkPoliceLevelUnlocked(this.progress.completedMissions, mission.id);
        if (!seqCheck.unlocked) {
          this.pushNotification(seqCheck.reason!, 'crimson');
          this.emitHud();
          return;
        }
      } else {
        const modeCheck = checkActivityAllowedInMode(this.progress.playMode, 'joseph_mission');
        if (!modeCheck.allowed) {
          this.pushNotification(modeCheck.reason!, 'crimson');
          this.emitHud();
          return;
        }
      }
      // Player already just spoke directly with the mission contact: activate immediately so GPS redirects now
      this.acceptMission(mId);
    }
  }

  public triggerInteract(): void {
    if (this.phase !== 'playing' || this.overlay !== 'none') return;
    const prompt = this.computeNearbyPrompt();
    if (!prompt) return;

    if (prompt.kind === 'talk_npc') {
      this.talkToNearbyPerson();
      return;
    }

    if (this.activeInterior) {
      if (prompt.kind === 'interior_exit') {
        this.exitBuilding();
        return;
      }
      if (prompt.kind === 'interior_station') {
        const kind = this.activeInterior.kind;
        if (kind === 'hospital') {
          this.openLandmarkOverlay('hospital');
        } else if (kind === 'school') {
          this.openLandmarkOverlay('school');
        } else if (kind === 'church') {
          this.openLandmarkOverlay('church');
        } else if (kind === 'precinct') {
          this.openStoryJournal();
        } else if (kind === 'market') {
          if (this.activeMission?.missionId === 'l1_market_sweep' && this.activeMission.stage === 0) {
            this.advanceLevel1MarketStage();
          } else {
            this.openLandmarkOverlay('market');
          }
        } else if (kind === 'bank') {
          if (this.progress.playMode === 'police_story') {
            this.progress = {
              ...this.progress,
              cash: this.progress.cash + 50,
              bestCash: Math.max(this.progress.bestCash, this.progress.cash + 50),
            };
            this.persist();
            this.audio.playCash();
            this.spawnBurst(this.playerX, 1.5, this.playerZ, 16, '#38bdf8', 4.5);
            this.pushNotification('Sin PD Vault Security Check complete! (+$50 patrol bonus)', 'cyan');
            this.emitHud();
          } else {
            this.startBankHeist();
          }
        }
      }
      return;
    }

    if (prompt.kind === 'vehicle') {
      this.toggleVehicle();
      return;
    }

    const lm = CITY_LANDMARKS.find((l) => l.id === prompt.id);
    if (!lm) return;

    if (lm.kind === 'garage') {
      this.openLandmarkOverlay('garage');
    } else if (lm.kind === 'church') {
      const req = checkTravelRequirement('foot_required', Boolean(this.drivenVehicle));
      if (!req.allowed) {
        this.pushNotification(req.warning!, 'crimson');
        this.emitHud();
        return;
      }
      this.enterBuilding('church', lm);
    } else if (lm.kind === 'market') {
      const req = checkTravelRequirement('foot_required', Boolean(this.drivenVehicle));
      if (!req.allowed) {
        this.pushNotification(req.warning!, 'crimson');
        this.emitHud();
        return;
      }
      this.enterBuilding('market', lm);
    } else if (
      lm.kind === 'bank' ||
      lm.kind === 'hospital' ||
      lm.kind === 'school' ||
      lm.kind === 'precinct'
    ) {
      this.enterBuilding(lm.kind, lm);
    } else if (lm.kind === 'mission_giver' && lm.missionId) {
      this.talkToNearbyPerson();
    }
  }

  public launchMissionWithIntro(missionId: string, focusX = this.playerX, focusZ = this.playerZ): void {
    const mission = MISSIONS.find((m) => m.id === missionId);
    if (!mission) return;

    if (mission.line === 'police_story') {
      const seqCheck = checkPoliceLevelUnlocked(this.progress.completedMissions, mission.id);
      if (!seqCheck.unlocked) {
        this.pushNotification(seqCheck.reason!, 'crimson');
        this.emitHud();
        return;
      }
      if (!this.progress.unlockedDistricts.includes(mission.district)) {
        this.pushNotification(`Complete earlier Police Levels to unlock ${DISTRICT_LABELS[mission.district]}!`, 'crimson');
        this.emitHud();
        return;
      }
    } else {
      const modeCheck = checkActivityAllowedInMode(this.progress.playMode, 'joseph_mission');
      if (!modeCheck.allowed) {
        this.pushNotification(modeCheck.reason!, 'crimson');
        this.emitHud();
        return;
      }
    }

    const introMap: Record<string, string> = {
      l1_market_sweep: 'l1_intro',
      l2_undercover_drop: 'l2_intro',
      l3_midnight_race: 'l3_intro',
      l4_sin_crown: 'l4_intro',
    };
    const sceneId = introMap[missionId];
    if (sceneId && STORY_SCENES[sceneId]) {
      this.playStoryScene(sceneId, focusX, focusZ, () => this.acceptMission(missionId));
    } else {
      this.acceptMission(missionId);
    }
  }

  public attendChurchService(): string {
    const res = applyChurchService(this.progress.cash, this.hp);
    this.progress = {
      ...this.progress,
      cash: res.cash,
      bestCash: Math.max(this.progress.bestCash, res.cash),
    };
    this.hp = res.hp;
    this.wantedStars = res.wantedStars;
    this.persist();
    this.audio.playHeal();
    this.spawnBurst(this.playerX, 1.6, this.playerZ, 22, '#fde047', 4.5);
    this.pushNotification(res.message, 'gold');

    if (this.activeMission?.missionId === 'j_attend_church') {
      this.activeMission.progress = 1;
      this.completeActiveMission();
    }
    this.emitHud();
    return res.message;
  }

  public buyMarketItem(itemKey: keyof typeof MARKET_ITEMS): string {
    const res = applyMarketPurchase(this.progress.cash, this.hp, this.armor, itemKey);
    if (!res.ok) {
      this.pushNotification(res.message, 'crimson');
      this.emitHud();
      return res.message;
    }
    this.progress = { ...this.progress, cash: res.cash };
    this.hp = res.hp;
    this.armor = res.armor;
    if (res.refillAmmo) {
      for (const w of this.progress.unlockedWeapons) {
        this.ammo[w] = WEAPONS[w].maxAmmo;
      }
    }
    this.persist();
    this.audio.playCash();
    this.spawnBurst(this.playerX, 1.5, this.playerZ, 16, '#34d399', 4);
    this.pushNotification(res.message, 'emerald');

    if (this.activeMission?.missionId === 'j_market_run') {
      this.activeMission.progress = 1;
      this.completeActiveMission();
    }
    this.emitHud();
    return res.message;
  }

  public toggleVehicle(): void {
    if (this.phase !== 'playing' || this.overlay !== 'none' || this.activeInterior) return;
    if (this.drivenVehicle) {
      const v = this.drivenVehicle;
      v.speed = 0;
      v.rig.driverSilhouette.visible = false;
      v.rig.chassisGroup.rotation.set(0, 0, 0);
      const exitX = v.x - Math.cos(v.yaw) * 2.5;
      const exitZ = v.z + Math.sin(v.yaw) * 2.5;
      const res = resolveWorldCollision(exitX, exitZ, 0.7, this.progress.unlockedDistricts, this.buildingBoxes);
      this.playerX = res.x;
      this.playerZ = res.z;
      this.playerY = 0;
      this.playerVy = 0;
      this.playerRig.root.visible = true;
      this.playerRig.root.position.set(this.playerX, 0, this.playerZ);
      this.drivenVehicle = null;
      this.audio.stopEngine();
      this.emitHud();
      return;
    }

    let best: VehicleEntity | null = null;
    let bestDist = 6.5;
    for (const v of this.vehicles) {
      const d = Math.hypot(v.x - this.playerX, v.z - this.playerZ);
      if (d < bestDist) {
        bestDist = d;
        best = v;
      }
    }
    if (best) {
      this.drivenVehicle = best;
      best.rig.driverSilhouette.visible = true;
      this.playerRig.root.visible = false;
      this.pushNotification(`Driving ${best.name}. Press G anytime to customize!`, 'cyan');
      this.emitHud();
    }
  }

  public applyCustomizationPatch(patch: Partial<CarCustomization>, price: number): string {
    const res = applyCarUpgrade(this.progress, patch, price);
    if (!res.ok) {
      this.pushNotification(res.message, 'crimson');
      this.emitHud();
      return res.message;
    }
    this.progress = res.progress;
    this.persist();
    const targetCar = this.drivenVehicle ?? this.vehicles.find((v) => v.id === 'veh_starter_muscle');
    if (targetCar) {
      targetCar.isCustomized = true;
      targetCar.rig.applyCustomization(this.progress.carCustomization);
      this.spawnBurst(targetCar.x, 1.2, targetCar.z, 18, '#ff2a85', 5);
    }
    this.audio.playCash();
    this.pushNotification(res.message, 'emerald');
    this.emitHud();
    return res.message;
  }

  public purchaseHospitalTreatment(pkg: keyof typeof HOSPITAL_PACKAGES): string {
    const res = applyHospitalTreatment(this.progress.cash, this.hp, this.armor, pkg);
    if (!res.ok) {
      this.pushNotification(res.message, 'crimson');
      this.emitHud();
      return res.message;
    }
    this.progress = { ...this.progress, cash: res.cash };
    this.hp = res.hp;
    this.armor = res.armor;
    this.persist();
    this.audio.playHeal();
    this.spawnBurst(this.playerX, 1.4, this.playerZ, 20, '#34d399', 4.5);
    this.pushNotification(res.message, 'emerald');
    this.emitHud();
    return res.message;
  }

  public enrollSchoolCourse(course: keyof typeof SCHOOL_COURSES): string {
    const res = applySchoolCourse(this.progress, course);
    if (!res.ok) {
      this.pushNotification(res.message, 'crimson');
      this.emitHud();
      return res.message;
    }
    this.progress = res.progress;
    this.persist();
    this.audio.playMissionFanfare();
    this.spawnBurst(this.playerX, 1.6, this.playerZ, 20, '#38bdf8', 5);
    this.pushNotification(res.message, 'cyan');
    this.emitHud();
    return res.message;
  }

  public acceptMission(missionId: string): void {
    const mission = MISSIONS.find((m) => m.id === missionId);
    if (!mission) return;

    this.overlay = 'none';
    this.callbacks.onOverlayChange('none');
    this.clearActiveRace();
    this.clearMissionNpcs();
    this.routePoints = [];
    this.routeIdx = 0;

    if (mission.objectiveType === 'foot_investigate_eliminate') {
      // Level 1: Stage 0 = Walk ON FOOT into Sin City Public Market (M), Stage 1 = Clear 3 dealers
      this.activeMission = {
        missionId: mission.id,
        line: mission.line,
        levelNumber: mission.levelNumber,
        title: mission.title,
        objectiveText: 'ON FOOT: Walk into Sin City Public Market (M) to collect Rico’s intel',
        travelRule: 'foot_required',
        progress: 0,
        target: 4,
        stage: 0,
      };
    } else if (mission.objectiveType === 'undercover_delivery') {
      const route = mission.id === 'l2_undercover_drop' ? UNDERCOVER_HARBOR_ROUTE : JOSEPH_DRUG_ROUTE;
      this.routePoints = [...route];
      this.routeIdx = 0;
      // Spawn rival hijackers near drop zones
      this.spawnHostile('enforcer', route[1].x + 8, route[1].z + 5, mission.id);
      this.spawnHostile('enforcer', route[2].x - 7, route[2].z - 6, mission.id);
      this.activeMission = {
        missionId: mission.id,
        line: mission.line,
        levelNumber: mission.levelNumber,
        title: mission.title,
        objectiveText: `WALK OR DRIVE: ${route[0].label}`,
        travelRule: 'choice',
        progress: 0,
        target: route.length,
        stage: 0,
      };
    } else if (mission.objectiveType === 'street_race') {
      this.startFastAndFuriousRace(mission);
      return;
    } else if (mission.objectiveType === 'final_showdown') {
      this.routePoints = [...MESA_CHECKPOINTS];
      this.routeIdx = 0;
      this.activeMission = {
        missionId: mission.id,
        line: mission.line,
        levelNumber: mission.levelNumber,
        title: mission.title,
        objectiveText: `Intercept Salieri’s convoy: ${MESA_CHECKPOINTS[0].label}`,
        travelRule: 'choice',
        progress: 0,
        target: 6,
        stage: 0,
      };
    } else if (mission.objectiveType === 'bank_heist') {
      this.bankHeistCooldown = 0;
      this.activeMission = {
        missionId: mission.id,
        line: mission.line,
        title: mission.title,
        objectiveText: 'Go to First Sin National Bank ($) and press E to crack the vault',
        travelRule: 'choice',
        progress: 0,
        target: 1,
        stage: 0,
      };
    } else if (mission.objectiveType === 'church_service') {
      this.activeMission = {
        missionId: mission.id,
        line: mission.line,
        title: mission.title,
        objectiveText: 'ON FOOT: Walk to St. Jude Sin City Church (C) & attend service [E]',
        travelRule: 'foot_required',
        progress: 0,
        target: 1,
        stage: 0,
      };
    } else if (mission.objectiveType === 'market_errand') {
      this.activeMission = {
        missionId: mission.id,
        line: mission.line,
        title: mission.title,
        objectiveText: 'ON FOOT: Walk to Sin City Public Market (M) & buy supplies [E]',
        travelRule: 'foot_required',
        progress: 0,
        target: 1,
        stage: 0,
      };
    } else if (mission.objectiveType === 'street_shootout') {
      this.spawnHostile('enforcer', -18, 56, mission.id);
      this.spawnHostile('enforcer', 18, 58, mission.id);
      this.spawnHostile('enforcer', 4, 70, mission.id);
      this.spawnHostile('heavy', -32, 68, mission.id);
      this.activeMission = {
        missionId: mission.id,
        line: mission.line,
        title: mission.title,
        objectiveText: 'WALK OR DRIVE & SHOOT: Eliminate 4 rival crew members on Ocean Strip',
        travelRule: 'choice',
        progress: 0,
        target: 4,
        stage: 0,
      };
    }

    this.persist();
    this.audio.playMissionFanfare();
    this.pushNotification(`Mission Active: ${mission.title} — follow the GPS arrows!`, 'gold');
    this.updateGpsVisuals();
    this.emitHud();
  }

  private advanceLevel1MarketStage(): void {
    if (!this.activeMission || this.activeMission.missionId !== 'l1_market_sweep') return;
    if (this.activeMission.stage >= 1) return;
    this.activeMission.stage = 1;
    this.activeMission.progress = 1;
    this.activeMission.travelRule = 'choice';
    this.activeMission.objectiveText = 'WALK OR DRIVE: Eliminate 3 Cartel Dealers on Ocean Boulevard';
    this.spawnHostile('enforcer', -18, 60, 'l1_market_sweep');
    this.spawnHostile('enforcer', 16, 62, 'l1_market_sweep');
    this.spawnHostile('enforcer', 0, 72, 'l1_market_sweep');
    this.audio.playCash();
    this.spawnBurst(this.playerX, 1.5, this.playerZ, 20, '#34d399', 5);
    this.pushNotification(
      'Ledger secured! GPS redirected -> Exit Market to eliminate 3 Cartel Dealers on Ocean Blvd!',
      'gold'
    );
    this.updateGpsVisuals();
    this.emitHud();
  }

  private startFastAndFuriousRace(mission: (typeof MISSIONS)[number]): void {
    this.exitBuildingSilent();
    this.clearActiveRace();

    // Ensure player is seated in their race car cleanly on the starting grid facing East down Ocean Boulevard!
    let raceCar = this.drivenVehicle ?? this.vehicles.find((v) => v.id === 'veh_starter_muscle');
    if (!raceCar) raceCar = this.vehicles[0];
    if (raceCar) {
      raceCar.x = 18;
      raceCar.z = 21.2;
      raceCar.yaw = Math.PI * 0.5; // Facing +X toward Checkpoint 1 (72, 24)
      raceCar.speed = 0;
      raceCar.rig.root.position.set(raceCar.x, 0, raceCar.z);
      raceCar.rig.root.rotation.y = raceCar.yaw;
      raceCar.rig.driverSilhouette.visible = true;
      this.drivenVehicle = raceCar;
      this.playerRig.root.visible = false;
      this.playerX = raceCar.x;
      this.playerZ = raceCar.z;
      this.playerYaw = raceCar.yaw;
    }

    // Spawn 3 Fast & Furious AI Opponent Street Racers on the starting grid!
    const aiSpecs = [
      { id: 'ai_racer_1', name: 'Vega Nitro', color: '#84cc16', underglow: '#a3ff12' as const, x: 18, z: 26.8, topSpeed: 29.5, accel: 19 },
      { id: 'ai_racer_2', name: 'Kira Apex', color: '#06b6d4', underglow: '#00e5ff' as const, x: 11.5, z: 21.2, topSpeed: 28.0, accel: 18 },
      { id: 'ai_racer_3', name: 'Dante Fury', color: '#f97316', underglow: '#ff9e00' as const, x: 11.5, z: 26.8, topSpeed: 26.5, accel: 17 },
    ];
    for (const s of aiSpecs) {
      const rig = buildCustomizableCar('supercar', s.color, this.textures.contactShadowMap);
      rig.applyCustomization({
        bodyColor: s.color,
        rimStyle: 'gold',
        spoiler: 'gt_wing',
        underglow: s.underglow,
        engineTier: 2,
      });
      rig.driverSilhouette.visible = true;
      rig.root.position.set(s.x, 0, s.z);
      rig.root.rotation.y = Math.PI * 0.5;
      this.scene.add(rig.root);
      this.aiRacers.push({
        id: s.id,
        name: s.name,
        rig,
        x: s.x,
        z: s.z,
        yaw: Math.PI * 0.5,
        speed: 0,
        topSpeed: s.topSpeed,
        accel: s.accel,
        checkpointIdx: 0,
        finished: false,
      });
    }

    this.raceActive = true;
    this.racePlayerCp = 0;
    this.raceElapsed = 0;
    this.raceFinishCounter = 0;
    const firstCp = STREET_RACE_CIRCUIT[0];
    this.raceRingMesh.position.set(firstCp.x, 3.8, firstCp.z);
    this.raceRingMesh.visible = true;

    this.activeMission = {
      missionId: mission.id,
      line: mission.line,
      levelNumber: mission.levelNumber,
      title: mission.title,
      objectiveText: `CAR REQUIRED: Beat 3 rival racers! Next: ${firstCp.label}`,
      travelRule: 'car_required',
      progress: 0,
      target: STREET_RACE_CIRCUIT.length,
      stage: 0,
    };

    this.audio.playMissionFanfare();
    this.pushNotification('GO! Fast & Furious Street Race started — hit W to burn rubber and finish 1ST!', 'cyan');
    this.emitHud();
  }

  private clearActiveRace(): void {
    this.raceActive = false;
    this.raceRingMesh.visible = false;
    for (const ai of this.aiRacers) {
      this.scene.remove(ai.rig.root);
    }
    this.aiRacers = [];
  }

  public startBankHeist(): void {
    const allowed = checkActivityAllowedInMode(this.progress.playMode, 'bank_heist');
    if (!allowed.allowed) {
      this.pushNotification(allowed.reason!, 'cyan');
      this.emitHud();
      return;
    }
    if (this.bankHeistActive) return;
    if (this.bankHeistCooldown > 0) {
      this.pushNotification(`Bank vault recharging (${Math.ceil(this.bankHeistCooldown)}s).`, 'crimson');
      this.emitHud();
      return;
    }
    this.bankHeistActive = true;
    this.bankHeistTimer = BANK_HEIST_DURATION;
    this.wantedStars = Math.max(this.wantedStars, 3);
    this.wantedDecayTimer = 28;
    this.spawnHostile('heavy', -10, 16, 'heist');
    this.spawnHostile('police', 12, 16, 'heist');
    this.spawnHostile('police', 0, 26, 'heist');
    this.pushNotification('VAULT ALARM TRIGGERED! Hold the Bank plaza for 10s!', 'crimson');
    this.emitHud();
  }

  // === INTERNAL SIMULATION ===

  private exitVehicleImmediate(): void {
    if (this.drivenVehicle) {
      this.drivenVehicle.speed = 0;
      this.drivenVehicle.rig.driverSilhouette.visible = false;
      this.drivenVehicle = null;
    }
    this.playerRig.root.visible = true;
    this.audio.stopEngine();
  }

  private clearMissionNpcs(): void {
    for (let i = this.npcs.length - 1; i >= 0; i--) {
      const n = this.npcs[i];
      if (n.missionTag && n.missionTag !== 'ambient') {
        this.scene.remove(n.rig.root);
        if (n.telegraphLine) this.scene.remove(n.telegraphLine);
        this.npcs.splice(i, 1);
      }
    }
  }

  private triggerGameOver(outcome: EndRunSnapshot['outcome'], reason: string, failedMissionId?: string): void {
    this.exitBuildingSilent();
    this.clearActiveRace();
    if (failedMissionId) {
      this.lastFailedMissionId = failedMissionId;
      this.activeMission = null;
    }
    const snap: EndRunSnapshot = {
      outcome,
      reason,
      failedMissionId,
      playMode: this.progress.playMode,
      cash: Math.round(this.progress.cash),
      storyLevelsCompleted: countCompletedStoryLevels(this.progress.completedMissions),
      totalStoryLevels: POLICE_STORY_MISSIONS.length,
      enemiesDefeated: this.progress.enemiesDefeated,
      banksRobbed: this.progress.banksRobbed,
      racesWon: this.progress.racesWon,
      deliveriesCompleted: this.progress.deliveriesCompleted,
      bestRaceTimeSec: this.progress.bestRaceTimeSec,
    };
    this.phase = 'gameover';
    this.overlay = 'none';
    this.keys.clear();
    this.mouseDown = false;
    this.audio.stopEngine();
    this.persist();
    this.callbacks.onOverlayChange('none');
    this.callbacks.onPhaseChange('gameover', snap);
    this.emitHud();
  }

  private completeActiveMission(): void {
    if (!this.activeMission) return;
    const mId = this.activeMission.missionId;
    const wasRace = this.raceActive;
    const finishedRaceTime = this.raceElapsed;
    const result = applyMissionCompletion(this.progress, mId);
    let nextProgress = result.progress;
    let newRaceRecord = false;
    if (wasRace && finishedRaceTime > 0) {
      const rec = recordRaceWinTime(nextProgress, finishedRaceTime);
      nextProgress = rec.progress;
      newRaceRecord = rec.isNewRecord;
    }
    this.progress = nextProgress;
    this.activeMission = null;
    this.clearActiveRace();
    this.routePoints = [];
    this.world.updateDistrictGates(this.progress.unlockedDistricts);
    if (result.unlockedWeapon) {
      this.ammo[result.unlockedWeapon] = WEAPONS[result.unlockedWeapon].maxAmmo;
      this.activeWeapon = result.unlockedWeapon;
      this.playerRig.setWeapon(result.unlockedWeapon);
    }
    this.persist();
    this.audio.playMissionFanfare();
    this.spawnBurst(this.playerX, 1.8, this.playerZ, 28, '#facc15', 7);

    const extras: string[] = [`+$${result.rewardPaid}`];
    if (newRaceRecord && this.progress.bestRaceTimeSec !== null) {
      extras.push(`NEW RECORD ${this.progress.bestRaceTimeSec.toFixed(1)}s!`);
    }
    if (result.unlockedWeapon) extras.push(`${WEAPONS[result.unlockedWeapon].name} Unlocked`);
    if (result.unlockedDistrict) extras.push(`${DISTRICT_LABELS[result.unlockedDistrict]} Unlocked!`);
    this.pushNotification(`MISSION COMPLETE! ${extras.join(' · ')}`, 'gold');

    const outroMap: Record<string, string> = {
      l1_market_sweep: 'l1_complete',
      l2_undercover_drop: 'l2_complete',
      l3_midnight_race: 'l3_complete',
      l4_sin_crown: 'l4_complete',
    };
    const outroId = outroMap[mId];

    if (mId === 'l4_sin_crown') {
      const triggerCaseClosed = () =>
        this.triggerGameOver(
          'case_closed',
          'All 4 Police Story Levels complete! Don Salieri is behind bars and Sin City is yours.'
        );
      if (outroId && STORY_SCENES[outroId]) {
        this.playStoryScene(outroId, this.playerX, this.playerZ, triggerCaseClosed);
      } else {
        triggerCaseClosed();
      }
    } else if (outroId && STORY_SCENES[outroId]) {
      this.playStoryScene(outroId, this.playerX, this.playerZ);
    }
    this.updateGpsVisuals();
    this.emitHud();
  }

  private persist(): void {
    const saveX = this.activeInterior ? this.savedExteriorPos.x : this.playerX;
    const saveZ = this.activeInterior ? this.savedExteriorPos.z : this.playerZ;
    const saveYaw = this.activeInterior ? this.savedExteriorPos.yaw : this.playerYaw;
    this.progress = {
      ...this.progress,
      lastSavedAt: Date.now(),
      lastPosition: {
        x: Math.round(saveX * 100) / 100,
        z: Math.round(saveZ * 100) / 100,
        yaw: Math.round(saveYaw * 1000) / 1000,
      },
      savedHp: Math.round(this.hp),
      savedArmor: Math.round(this.armor),
      savedActiveWeapon: this.activeWeapon,
      savedActiveMissionId: this.activeMission?.missionId ?? null,
    };
    saveProgressToStorage(typeof window !== 'undefined' ? window.localStorage : null, this.progress);
  }

  private pushNotification(text: string, tone: 'gold' | 'emerald' | 'crimson' | 'cyan'): void {
    this.notificationCounter += 1;
    this.notification = { text, tone, id: this.notificationCounter };
    this.notificationTimer = 4.4;
  }

  private spawnBurst(x: number, y: number, z: number, count: number, colorHex: string, speed: number): void {
    const col = new THREE.Color(colorHex);
    for (let i = 0; i < count; i++) {
      const slot = this.particles[this.particleCursor];
      this.particleCursor = (this.particleCursor + 1) % PARTICLE_POOL_SIZE;
      const a = Math.random() * Math.PI * 2;
      const s = (0.35 + Math.random() * 0.85) * speed;
      slot.active = true;
      slot.x = x;
      slot.y = y;
      slot.z = z;
      slot.vx = Math.cos(a) * s;
      slot.vy = 1.6 + Math.random() * speed * 0.7;
      slot.vz = Math.sin(a) * s;
      slot.maxLife = 0.28 + Math.random() * 0.34;
      slot.life = slot.maxLife;
      slot.scale = 0.65 + Math.random() * 0.75;
      slot.color.copy(col);
    }
  }

  private spawnTracer(
    x1: number,
    y1: number,
    z1: number,
    x2: number,
    y2: number,
    z2: number,
    colorHex: string
  ): void {
    const slot = this.tracers[this.tracerCursor];
    this.tracerCursor = (this.tracerCursor + 1) % TRACER_POOL_SIZE;
    _v1.set(x1, y1, z1);
    _v2.set(x2, y2, z2);
    const dist = Math.max(0.2, _v1.distanceTo(_v2));
    slot.mesh.position.copy(_v1);
    slot.mesh.lookAt(_v2);
    slot.mesh.scale.set(1, 1, dist);
    (slot.mesh.material as THREE.MeshBasicMaterial).color.set(colorHex);
    slot.mesh.visible = true;
    slot.life = 0.085;
  }

  private firePlayerWeapon(): void {
    if (this.drivenVehicle || this.overlay !== 'none' || this.phase !== 'playing' || this.activeInterior) return;
    const def = WEAPONS[this.activeWeapon];
    if (this.fireCooldown > 0) return;

    if (!def.isMelee) {
      if (this.ammo[this.activeWeapon] <= 0) {
        if (this.activeWeapon === 'pistol') {
          this.ammo.pistol = def.maxAmmo;
        } else {
          this.pushNotification(`Out of ${def.name} ammo! Visit Market (M) or switch to Pistol.`, 'crimson');
          this.selectWeapon('pistol');
          return;
        }
      }
      this.ammo[this.activeWeapon] = Math.max(0, this.ammo[this.activeWeapon] - 1);
    }

    const rateBonus = 1 + this.progress.school.marksmanLevel * 0.08;
    this.fireCooldown = 1 / (def.fireRate * rateBonus);
    this.audio.playWeapon(this.activeWeapon);

    if (this.virtualInput.firing) {
      // Mobile aim-assist: lock onto nearest visible hostile within 32m
      let bestDist = 32;
      let targetNpc: NpcEntity | null = null;
      for (const n of this.npcs) {
        if (n.hp <= 0 || (n.role !== 'enforcer' && n.role !== 'heavy' && n.role !== 'police')) continue;
        const d = Math.hypot(n.x - this.playerX, n.z - this.playerZ);
        if (d < bestDist) {
          bestDist = d;
          targetNpc = n;
        }
      }
      if (targetNpc) {
        this.playerYaw = Math.atan2(targetNpc.x - this.playerX, targetNpc.z - this.playerZ);
      }
    } else if (this.hasPointerMoved) {
      const aim = this.getPointerWorldPoint();
      if (aim) {
        this.playerYaw = Math.atan2(aim.x - this.playerX, aim.z - this.playerZ);
      }
    }

    if (def.isMelee) {
      this.meleeSwingTimer = 0.24;
    } else {
      this.recoilKick = this.activeWeapon === 'shotgun' ? 1.0 : 0.55;
      this.trauma = Math.min(1, this.trauma + (this.activeWeapon === 'shotgun' ? 0.38 : 0.14));
    }

    const muzzleX = this.playerX + Math.sin(this.playerYaw) * 0.95;
    const muzzleZ = this.playerZ + Math.cos(this.playerYaw) * 0.95;
    const muzzleY = 1.32;
    if (!def.isMelee) {
      this.spawnBurst(muzzleX, muzzleY, muzzleZ, 4, '#fef08a', 3.5);
    }

    const damagePerPellet = computeWeaponDamage(this.activeWeapon, this.progress.school);

    for (let p = 0; p < def.pellets; p++) {
      const angle = this.playerYaw + (Math.random() - 0.5) * 2 * def.spread;
      const dirX = Math.sin(angle);
      const dirZ = Math.cos(angle);
      let hitDist = def.range;
      let hitNpc: NpcEntity | null = null;

      for (const npc of this.npcs) {
        if (npc.role === 'mission_giver' || npc.koTimer > 0) continue;
        const dx = npc.x - this.playerX;
        const dz = npc.z - this.playerZ;
        const proj = dx * dirX + dz * dirZ;
        if (proj < 0.2 || proj > hitDist) continue;
        const perpSq = dx * dx + dz * dz - proj * proj;
        const hitRadius = npc.role === 'heavy' ? 1.15 : 0.95;
        if (perpSq <= hitRadius * hitRadius) {
          hitDist = proj;
          hitNpc = npc;
        }
      }

      const endX = this.playerX + dirX * hitDist;
      const endZ = this.playerZ + dirZ * hitDist;
      if (!def.isMelee) {
        this.spawnTracer(muzzleX, muzzleY, muzzleZ, endX, 1.25, endZ, def.color);
      }

      if (hitNpc) {
        this.damageNpc(hitNpc, damagePerPellet, dirX, dirZ);
      } else if (!def.isMelee) {
        this.spawnBurst(endX, 1.15, endZ, 3, '#cbd5e1', 2.4);
      }
    }

    for (const npc of this.npcs) {
      if (npc.role === 'civilian' && Math.hypot(npc.x - this.playerX, npc.z - this.playerZ) < 18) {
        npc.wanderAngle = Math.atan2(npc.x - this.playerX, npc.z - this.playerZ);
        npc.wanderTimer = 3.5;
        npc.speed = 6.0;
      }
    }
  }

  private damageNpc(npc: NpcEntity, damage: number, dirX: number, dirZ: number): void {
    npc.hp -= damage;
    npc.hitFlashTimer = 0.08;
    npc.rig.setHitFlash(true);
    const knock = this.activeWeapon === 'shotgun' || this.activeWeapon === 'fists' ? 0.95 : 0.35;
    npc.x += dirX * knock;
    npc.z += dirZ * knock;
    this.spawnBurst(npc.x, 1.25, npc.z, 7, '#fb923c', 4.5);

    if (npc.hp <= 0) {
      npc.koTimer = 0.42;
      if (npc.telegraphLine) npc.telegraphLine.visible = false;
      this.hitstopTimer = 0.045;
      this.trauma = Math.min(1, this.trauma + 0.3);
      this.audio.playHit(true);
      this.spawnBurst(npc.x, 1.2, npc.z, 18, '#facc15', 6.5);

      const baseBounty = npc.role === 'heavy' ? 180 : npc.role === 'police' ? 120 : npc.role === 'enforcer' ? 95 : 35;
      const bounty = Math.round(baseBounty * computeCashMultiplier(this.progress.school));
      this.progress = {
        ...this.progress,
        cash: this.progress.cash + bounty,
        bestCash: Math.max(this.progress.bestCash, this.progress.cash + bounty),
        enemiesDefeated: this.progress.enemiesDefeated + (npc.role === 'civilian' ? 0 : 1),
      };
      this.persist();

      if (npc.role === 'civilian' || npc.role === 'police') {
        this.wantedStars = Math.min(5, this.wantedStars + 1);
        this.wantedDecayTimer = 26;
      }

      if (this.activeMission && npc.missionTag === this.activeMission.missionId) {
        this.activeMission.progress += 1;
        if (this.activeMission.progress >= this.activeMission.target) {
          this.completeActiveMission();
        }
      }
      this.emitHud();
    } else {
      this.audio.playHit(false);
    }
  }

  private computeActiveWaypoint(): WaypointInfo | null {
    if (this.activeInterior) {
      const kind = this.activeInterior.kind;
      let tx: number | null = null;
      let tz: number | null = null;
      let label = '';
      let travelRule: TravelRequirement = 'foot_required';

      if (this.activeMission?.missionId === 'l1_market_sweep' && this.activeMission.stage === 0 && kind === 'market') {
        const informant = this.activeInterior.npcs.find((n) => n.id.includes('informant'));
        tx = informant ? informant.x : this.activeInterior.stationPoint.x;
        tz = informant ? informant.z : this.activeInterior.stationPoint.z;
        label = 'Speak with Rico’s Informant [T]';
      } else if (this.activeMission?.missionId === 'j_rob_bank' && kind === 'bank') {
        tx = this.activeInterior.stationPoint.x;
        tz = this.activeInterior.stationPoint.z;
        label = 'Vault Desk — Start Heist [E]';
      } else if (this.activeMission?.missionId === 'j_attend_church' && kind === 'church') {
        tx = this.activeInterior.stationPoint.x;
        tz = this.activeInterior.stationPoint.z;
        label = 'Sanctuary Altar — Attend Service [E]';
      } else if (this.activeMission?.missionId === 'j_market_run' && kind === 'market') {
        tx = this.activeInterior.stationPoint.x;
        tz = this.activeInterior.stationPoint.z;
        label = 'Market Stall — Buy Supplies [E]';
      } else if (this.activeMission) {
        tx = this.activeInterior.exitPoint.x;
        tz = this.activeInterior.exitPoint.z;
        label =
          this.activeMission.missionId === 'l1_market_sweep' && this.activeMission.stage === 1
            ? 'Exit Market -> 3 Cartel Dealers'
            : `Exit Building -> ${this.activeMission.title}`;
        travelRule = this.activeMission.travelRule;
      } else if (this.progress.playMode === 'police_story') {
        const ch = getCurrentStoryChapter(this.progress.completedMissions);
        if (!this.progress.completedMissions.includes(ch.missionId)) {
          tx = this.activeInterior.exitPoint.x;
          tz = this.activeInterior.exitPoint.z;
          label = `Exit Building -> Level ${ch.levelNumber} Start`;
          travelRule = 'choice';
        }
      }

      if (tx === null || tz === null) return null;
      return {
        x: tx,
        z: tz,
        label,
        distanceMeters: Math.round(Math.hypot(tx - this.playerX, tz - this.playerZ)),
        bearingRad: Math.atan2(tx - this.playerX, tz - this.playerZ),
        travelRule,
        routePoints: [],
      };
    }

    let tx: number | null = null;
    let tz: number | null = null;
    let label = '';
    let travelRule: TravelRequirement = 'choice';

    if (this.raceActive && this.racePlayerCp < STREET_RACE_CIRCUIT.length) {
      const cp = STREET_RACE_CIRCUIT[this.racePlayerCp];
      tx = cp.x;
      tz = cp.z;
      label = cp.label;
      travelRule = 'car_required';
    } else if (this.activeMission) {
      travelRule = this.activeMission.travelRule;
      if (this.activeMission.missionId === 'l1_market_sweep' && this.activeMission.stage === 0) {
        tx = 0;
        tz = 35.5;
        label = 'Sin City Public Market (ON FOOT)';
      } else if (
        (this.activeMission.missionId === 'l2_undercover_drop' ||
          this.activeMission.missionId === 'j_push_drugs' ||
          this.activeMission.missionId === 'l4_sin_crown') &&
        this.routeIdx < this.routePoints.length
      ) {
        const pt = this.routePoints[this.routeIdx];
        tx = pt.x;
        tz = pt.z;
        label = pt.label;
      } else if (this.activeMission.missionId === 'j_rob_bank') {
        tx = 0;
        tz = 13.5;
        label = 'First Sin National Bank ($)';
      } else if (this.activeMission.missionId === 'j_attend_church') {
        tx = 48;
        tz = 35.5;
        label = 'St. Jude Sin City Church (ON FOOT)';
      } else if (this.activeMission.missionId === 'j_market_run') {
        tx = 0;
        tz = 35.5;
        label = 'Sin City Public Market (ON FOOT)';
      } else {
        // Point to nearest living mission-tagged hostile
        let bestNpc: NpcEntity | null = null;
        let bestDist = Infinity;
        for (const n of this.npcs) {
          if (n.missionTag === this.activeMission.missionId && n.koTimer === 0) {
            const d = Math.hypot(n.x - this.playerX, n.z - this.playerZ);
            if (d < bestDist) {
              bestDist = d;
              bestNpc = n;
            }
          }
        }
        if (bestNpc) {
          tx = bestNpc.x;
          tz = bestNpc.z;
          label = bestNpc.role === 'heavy' ? 'Cartel Boss Target' : 'Hostile Target';
        }
      }
    } else if (this.progress.playMode === 'police_story') {
      const ch = getCurrentStoryChapter(this.progress.completedMissions);
      if (!this.progress.completedMissions.includes(ch.missionId)) {
        tx = ch.waypointX;
        tz = ch.waypointZ;
        label = `Level ${ch.levelNumber} Start`;
        travelRule = ch.levelNumber === 3 ? 'car_required' : 'choice';
      }
    }

    if (tx === null || tz === null) return null;
    const roadPath = computeRoadPath(this.playerX, this.playerZ, tx, tz);
    // Aim HUD compass cleanly toward the next road waypoint so it follows turns accurately
    const steerTarget = roadPath.length >= 2 ? roadPath[1] : { x: tx, z: tz };
    let totalRoadDist = 0;
    for (let i = 0; i < roadPath.length - 1; i++) {
      totalRoadDist += Math.hypot(
        roadPath[i + 1].x - roadPath[i].x,
        roadPath[i + 1].z - roadPath[i].z
      );
    }
    return {
      x: tx,
      z: tz,
      label,
      distanceMeters: Math.round(totalRoadDist > 0 ? totalRoadDist : Math.hypot(tx - this.playerX, tz - this.playerZ)),
      bearingRad: Math.atan2(steerTarget.x - this.playerX, steerTarget.z - this.playerZ),
      travelRule,
      routePoints: roadPath,
    };
  }

  private computeNearbyPrompt(): NearbyPrompt | null {
    if (this.activeInterior) {
      const st = this.activeInterior.stationPoint;
      if (Math.hypot(this.playerX - st.x, this.playerZ - st.z) <= st.radius) {
        return {
          id: 'interior_station',
          kind: 'interior_station',
          keyLabel: 'E',
          title: st.title,
          subtitle: st.subtitle,
        };
      }
      const ex = this.activeInterior.exitPoint;
      if (Math.hypot(this.playerX - ex.x, this.playerZ - ex.z) <= ex.radius) {
        return {
          id: 'interior_exit',
          kind: 'interior_exit',
          keyLabel: 'E',
          title: 'Exit to Sin City Street',
          subtitle: `Step back outside ${this.activeInterior.name}`,
        };
      }
      const nearNpc = this.findNearestTalkablePerson(4.8);
      if (nearNpc) {
        return {
          id: nearNpc.id,
          kind: 'talk_npc',
          keyLabel: 'T',
          title: `Speak with ${nearNpc.label}`,
          subtitle: 'Press T or tap to ask why you’re here & get intel',
        };
      }
      return null;
    }

    if (this.drivenVehicle) {
      const garage = CITY_LANDMARKS.find((l) => l.kind === 'garage');
      if (garage && Math.hypot(this.drivenVehicle.x - garage.x, this.drivenVehicle.z - garage.z) < garage.radius + 3) {
        return {
          id: garage.id,
          kind: 'garage',
          keyLabel: 'E',
          title: 'Sin Customs Garage',
          subtitle: 'Customize paint, rims, spoiler & turbo',
        };
      }
      const raceLm = CITY_LANDMARKS.find((l) => l.id === 'lm_mission_race');
      if (
        raceLm &&
        !this.raceActive &&
        Math.hypot(this.drivenVehicle.x - raceLm.x, this.drivenVehicle.z - raceLm.z) < raceLm.radius + 3
      ) {
        return {
          id: raceLm.id,
          kind: 'mission_giver',
          keyLabel: 'E',
          title: raceLm.name,
          subtitle: 'Press E to enter Fast & Furious Street Race',
        };
      }
      return null;
    }

    const enterableKinds = new Set(['bank', 'hospital', 'church', 'market', 'school', 'precinct']);
    for (const lm of CITY_LANDMARKS) {
      const dist = Math.hypot(this.playerX - lm.x, this.playerZ - lm.z);
      if (dist <= lm.radius) {
        if (enterableKinds.has(lm.kind)) {
          return {
            id: lm.id,
            kind: lm.kind,
            keyLabel: 'E',
            title: `Enter ${lm.name}`,
            subtitle: 'Walk inside · live NPCs & interior actions',
          };
        }
        if (lm.kind === 'mission_giver') {
          return {
            id: lm.id,
            kind: 'talk_npc',
            keyLabel: 'T',
            title: `Speak with ${lm.name}`,
            subtitle: 'Press T / E or tap TALK to understand this meeting & mission',
          };
        }
        return {
          id: lm.id,
          kind: lm.kind,
          keyLabel: 'E',
          title: lm.name,
          subtitle: lm.subtitle,
        };
      }
    }

    const nearStreetNpc = this.findNearestTalkablePerson(4.4);
    if (nearStreetNpc) {
      return {
        id: nearStreetNpc.id,
        kind: 'talk_npc',
        keyLabel: 'T',
        title: `Speak with ${nearStreetNpc.label}`,
        subtitle: 'Press T or tap to speak & get local Sin City intel',
      };
    }

    for (const v of this.vehicles) {
      if (Math.hypot(this.playerX - v.x, this.playerZ - v.z) <= 5.2) {
        return {
          id: v.id,
          kind: 'vehicle',
          keyLabel: 'F',
          title: `Drive ${v.name}`,
          subtitle: 'Press F to hop in · G to customize',
        };
      }
    }
    return null;
  }

  private getPointerWorldPoint(): THREE.Vector3 | null {
    const rect = this.cachedRect;
    if (!rect.width || !rect.height) return null;
    _pointerNdc.x = ((this.pointerClientX - rect.left) / rect.width) * 2 - 1;
    _pointerNdc.y = -((this.pointerClientY - rect.top) / rect.height) * 2 + 1;
    _raycaster.setFromCamera(_pointerNdc, this.camera);
    const out = new THREE.Vector3();
    return _raycaster.ray.intersectPlane(_groundPlane, out);
  }

  private updateSimulation(rawDt: number): void {
    const dt = Math.min(rawDt, 0.05);
    this.elapsedTime += dt;
    this.world.animateWorld(this.elapsedTime);

    if (this.notificationTimer > 0) {
      this.notificationTimer -= dt;
      if (this.notificationTimer <= 0) this.notification = null;
    }

    this.trauma = Math.max(0, this.trauma - dt * 1.9);

    if (this.phase === 'title') {
      const angle = 0.22 + this.elapsedTime * 0.09;
      const radius = 82;
      this.camera.position.set(
        Math.sin(angle) * radius,
        38 + Math.sin(this.elapsedTime * 0.3) * 2.5,
        Math.cos(angle) * radius + 16
      );
      this.camera.lookAt(4, 10, -4);
      this.updateAmbientNpcs(dt);
      return;
    }

    if (this.phase !== 'playing') return;

    if (this.overlay === 'garage') {
      const targetCar = this.drivenVehicle ?? this.vehicles.find((v) => v.id === 'veh_starter_muscle');
      if (targetCar) {
        const a = 0.75 + this.elapsedTime * 0.42;
        const camX = targetCar.x + Math.sin(a) * 7.2;
        const camZ = targetCar.z + Math.cos(a) * 7.2;
        const rightX = Math.cos(a) * 1.9;
        const rightZ = -Math.sin(a) * 1.9;
        _camDesired.set(camX, 2.8, camZ);
        _camTarget.set(targetCar.x + rightX, 0.95, targetCar.z + rightZ);
        const damp = 1 - Math.exp(-12 * dt);
        this.camPosCurrent.lerp(_camDesired, damp);
        this.camLookCurrent.lerp(_camTarget, damp);
        this.camera.position.copy(this.camPosCurrent);
        this.camera.lookAt(this.camLookCurrent);
      }
      this.updateParticles(dt);
      return;
    }

    if (this.overlay === 'cutscene') {
      const baseYaw = this.playerYaw + 0.42;
      const a = baseYaw + Math.sin(this.elapsedTime * 0.35) * 0.16;
      _camDesired.set(
        this.cutsceneFocusX + Math.sin(a) * 3.3,
        1.72,
        this.cutsceneFocusZ + Math.cos(a) * 3.3
      );
      _camTarget.set(this.cutsceneFocusX, 1.24, this.cutsceneFocusZ);
      const damp = 1 - Math.exp(-8 * dt);
      this.camPosCurrent.lerp(_camDesired, damp);
      this.camLookCurrent.lerp(_camTarget, damp);
      this.camera.position.copy(this.camPosCurrent);
      this.camera.lookAt(this.camLookCurrent);

      animateHumanRig(this.playerRig, {
        time: this.elapsedTime,
        walkPhase: this.walkPhase,
        moveRatio: 0,
        airborne: false,
        aiming: false,
        meleeSwingTimer: 0,
        recoilKick: 0,
        squashY: 1,
      });
      this.updateAmbientNpcs(dt);
      this.updateParticles(dt);
      return;
    }

    if (this.overlay !== 'none') {
      this.updateParticles(dt);
      return;
    }

    if (this.hitstopTimer > 0) {
      this.hitstopTimer -= dt;
      this.updateParticles(dt);
      this.updateCamera(dt);
      return;
    }

    this.fireCooldown = Math.max(0, this.fireCooldown - dt);
    this.meleeSwingTimer = Math.max(0, this.meleeSwingTimer - dt);
    this.recoilKick = Math.max(0, this.recoilKick - dt * 6.5);
    if (this.playerHitFlash > 0) {
      this.playerHitFlash -= dt;
      if (this.playerHitFlash <= 0) this.playerRig.setHitFlash(false);
    }

    if (this.activeInterior) {
      this.updateOnFoot(dt);
      this.activeInterior.update(dt, this.elapsedTime, this.playerX, this.playerZ);
      this.updateBankHeist(dt);
      this.autoSaveTimer += dt;
      if (this.autoSaveTimer >= 8) {
        this.autoSaveTimer = 0;
        this.persist();
      }
      this.updateGpsVisuals();
      this.updateParticles(dt);
      this.updateCamera(dt);
    } else {
      if (this.drivenVehicle) {
        this.updateDriving(dt);
      } else {
        this.updateOnFoot(dt);
        if (this.mouseDown || this.keys.has('KeyK') || this.virtualInput.firing) {
          this.firePlayerWeapon();
        }
      }

      this.updateStreetRace(dt);
      this.updateRouteObjectives(dt);
      this.updateBankHeist(dt);
      this.autoSaveTimer += dt;
      if (this.autoSaveTimer >= 8) {
        this.autoSaveTimer = 0;
        this.persist();
      }
      this.updateWantedAndPolice(dt);
      this.updateNpcs(dt);
      this.updateGpsVisuals();
      this.updateParticles(dt);
      this.updateCamera(dt);
    }

    this.hudEmitAccum += dt;
    if (this.hudEmitAccum >= 0.1) {
      this.hudEmitAccum = 0;
      this.emitHud();
    }
  }

  private updateGpsVisuals(): void {
    const wp = this.computeActiveWaypoint();
    if (!wp || this.activeInterior) {
      this.world.setWaypointTarget(0, 0, '#facc15', false);
      this.world.updateRoadPath([], this.elapsedTime, '#facc15', false);
      return;
    }
    const colorHex =
      wp.travelRule === 'car_required'
        ? '#22d3ee'
        : wp.travelRule === 'foot_required'
          ? '#34d399'
          : '#facc15';
    this.world.setWaypointTarget(wp.x, wp.z, colorHex, true);
    this.world.updateRoadPath(wp.routePoints, this.elapsedTime, colorHex, true);
  }

  private updateStreetRace(dt: number): void {
    if (!this.raceActive) return;
    this.raceElapsed += dt;
    this.raceRingMesh.rotation.y += dt * 2.4;

    // Advance AI opponent race cars smoothly around STREET_RACE_CIRCUIT
    for (const ai of this.aiRacers) {
      if (ai.finished) {
        ai.speed *= Math.exp(-3 * dt);
        continue;
      }
      const target = STREET_RACE_CIRCUIT[ai.checkpointIdx];
      const dx = target.x - ai.x;
      const dz = target.z - ai.z;
      const dist = Math.hypot(dx, dz);
      const desiredYaw = Math.atan2(dx, dz);
      const yawDiff = Math.atan2(Math.sin(desiredYaw - ai.yaw), Math.cos(desiredYaw - ai.yaw));
      ai.yaw += yawDiff * Math.min(1, dt * 6.5);

      const cornerSlow = Math.max(0.55, 1 - Math.abs(yawDiff) * 0.45);
      const desiredSpeed = ai.topSpeed * cornerSlow;
      ai.speed += (desiredSpeed - ai.speed) * Math.min(1, dt * 2.8);
      ai.x += Math.sin(ai.yaw) * ai.speed * dt;
      ai.z += Math.cos(ai.yaw) * ai.speed * dt;
      ai.rig.root.position.set(ai.x, 0, ai.z);
      ai.rig.root.rotation.y = ai.yaw;
      for (const w of ai.rig.wheels) {
        w.rotation.x += ai.speed * dt * 2.2;
      }

      if (dist < 6.8) {
        ai.checkpointIdx += 1;
        if (ai.checkpointIdx >= STREET_RACE_CIRCUIT.length) {
          ai.finished = true;
          this.raceFinishCounter += 1;
          ai.finishOrder = this.raceFinishCounter;
          // If an AI finishes BEFORE the player -> Race Lost Game Over!
          this.triggerGameOver(
            'mission_failed',
            `${ai.name} crossed the Finish Line first! Upgrade your engine at Sin Customs or retry the street race.`,
            this.activeMission?.missionId
          );
          return;
        }
      }
    }

    // Check player checkpoint capture (CAR REQUIRED!)
    const targetCp = STREET_RACE_CIRCUIT[this.racePlayerCp];
    if (Math.hypot(this.playerX - targetCp.x, this.playerZ - targetCp.z) < 7.5) {
      if (!this.drivenVehicle) {
        this.pushNotification('CAR REQUIRED! Get back in your car [F] to hit race checkpoints!', 'crimson');
        return;
      }
      this.racePlayerCp += 1;
      if (this.activeMission) {
        this.activeMission.progress = this.racePlayerCp;
      }
      this.audio.playCash();
      this.spawnBurst(targetCp.x, 2.4, targetCp.z, 22, '#22d3ee', 6.5);

      if (this.racePlayerCp >= STREET_RACE_CIRCUIT.length) {
        // Player finished 1st!
        this.completeActiveMission();
      } else {
        const nextCp = STREET_RACE_CIRCUIT[this.racePlayerCp];
        this.raceRingMesh.position.set(nextCp.x, 3.8, nextCp.z);
        if (this.activeMission) {
          this.activeMission.objectiveText = `Checkpoint ${this.racePlayerCp}/${STREET_RACE_CIRCUIT.length} · Next: ${nextCp.label}`;
        }
        this.pushNotification(`Checkpoint ${this.racePlayerCp}/${STREET_RACE_CIRCUIT.length}! Keep pushing!`, 'cyan');
      }
      this.emitHud();
    }
  }

  private updateRouteObjectives(dt: number): void {
    if (!this.activeMission || this.routePoints.length === 0) return;
    if (this.routeIdx >= this.routePoints.length) return;

    const pt = this.routePoints[this.routeIdx];
    this.raceRingMesh.visible = true;
    this.raceRingMesh.position.set(pt.x, 3.2, pt.z);
    this.raceRingMesh.rotation.y += dt * 2.0;

    if (Math.hypot(this.playerX - pt.x, this.playerZ - pt.z) < 5.8) {
      this.routeIdx += 1;
      this.activeMission.progress += 1;
      this.audio.playCash();
      this.spawnBurst(pt.x, 1.8, pt.z, 22, '#facc15', 6);

      if (this.activeMission.missionId === 'l4_sin_crown') {
        if (this.routeIdx < this.routePoints.length) {
          const nextPt = this.routePoints[this.routeIdx];
          this.activeMission.objectiveText = `Intercept Salieri’s convoy: ${nextPt.label}`;
          this.pushNotification(`Convoy Point ${this.routeIdx}/3 cleared!`, 'gold');
        } else {
          this.raceRingMesh.visible = false;
          this.spawnHostile('heavy', 72, -52, 'l4_sin_crown');
          this.spawnHostile('heavy', 64, -62, 'l4_sin_crown');
          this.spawnHostile('heavy', 54, -48, 'l4_sin_crown');
          this.activeMission.objectiveText = 'FINAL SHOWDOWN: Neutralize Salieri’s 3 armored Cartel Bosses!';
          this.pushNotification('Salieri’s armored bosses deployed! Take all 3 down to close the case!', 'crimson');
        }
      } else {
        // Undercover Delivery / Joseph Drug Run
        if (this.routeIdx === 1) {
          this.wantedStars = Math.max(this.wantedStars, 2);
          this.wantedDecayTimer = 28;
        }
        if (this.routeIdx < this.routePoints.length) {
          const nextPt = this.routePoints[this.routeIdx];
          this.activeMission.objectiveText = `WALK OR DRIVE: ${nextPt.label}`;
          this.pushNotification(
            this.routeIdx === 1
              ? 'Package picked up! Watch out for ambushers & head to Drop 1!'
              : 'Drop 1 delivered! Head to the final drop zone!',
            'gold'
          );
        } else {
          this.raceRingMesh.visible = false;
          this.completeActiveMission();
        }
      }
      this.emitHud();
    }
  }

  private updateOnFoot(dt: number): void {
    this.audio.updateEngine(false, 0);
    let mx = this.virtualInput.moveX;
    let mz = this.virtualInput.moveZ;
    if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) mz -= 1;
    if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) mz += 1;
    if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) mx -= 1;
    if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) mx += 1;

    const analogMag = Math.hypot(this.virtualInput.moveX, this.virtualInput.moveZ);
    const sprinting =
      this.keys.has('ShiftLeft') || this.keys.has('ShiftRight') || analogMag > 0.82;
    const moveSpeed = sprinting ? 12.2 : 8.4;

    if (Math.abs(mx) > 0.05 || Math.abs(mz) > 0.05) {
      const len = Math.hypot(mx, mz);
      const scale = Math.min(1, len);
      mx /= len;
      mz /= len;
      const nextX = this.playerX + mx * moveSpeed * scale * dt;
      const nextZ = this.playerZ + mz * moveSpeed * scale * dt;

      if (this.activeInterior) {
        const b = this.activeInterior.bounds;
        let rx = Math.max(b.minX, Math.min(b.maxX, nextX));
        let rz = Math.max(b.minZ, Math.min(b.maxZ, nextZ));
        const r = 0.65;
        for (const box of this.activeInterior.furnitureBoxes) {
          const cx = Math.max(box.minX, Math.min(rx, box.maxX));
          const cz = Math.max(box.minZ, Math.min(rz, box.maxZ));
          const dx = rx - cx;
          const dz = rz - cz;
          const distSq = dx * dx + dz * dz;
          if (distSq < r * r) {
            if (distSq > 0.0001) {
              const dist = Math.sqrt(distSq);
              rx = cx + (dx / dist) * r;
              rz = cz + (dz / dist) * r;
            } else {
              rz = box.maxZ + r;
            }
          }
        }
        const movedDist = Math.hypot(rx - this.playerX, rz - this.playerZ);
        this.playerX = rx;
        this.playerZ = rz;
        this.walkPhase += movedDist * 2.5;
      } else {
        const res = resolveWorldCollision(nextX, nextZ, 0.72, this.progress.unlockedDistricts, this.buildingBoxes);
        const movedDist = Math.hypot(res.x - this.playerX, res.z - this.playerZ);
        this.playerX = res.x;
        this.playerZ = res.z;
        this.walkPhase += movedDist * 2.5;
      }

      if (!this.mouseDown && !this.virtualInput.firing) {
        const targetYaw = Math.atan2(mx, mz);
        const diff = Math.atan2(Math.sin(targetYaw - this.playerYaw), Math.cos(targetYaw - this.playerYaw));
        this.playerYaw += diff * (1 - Math.exp(-14 * dt));
      }
    }

    if (this.keys.has('Space') && this.playerY <= 0.001) {
      this.playerVy = 8.4;
      this.squashY = 1.22;
    }
    this.playerVy -= 24 * dt;
    this.playerY += this.playerVy * dt;
    if (this.playerY < 0) {
      if (this.playerVy < -3) this.squashY = 0.76;
      this.playerY = 0;
      this.playerVy = 0;
    }
    this.squashY += (1 - this.squashY) * (1 - Math.exp(-14 * dt));

    const isMoving = Math.abs(mx) > 0.05 || Math.abs(mz) > 0.05;
    const moveRatio = isMoving ? (sprinting ? 1.0 : 0.65) : 0;
    animateHumanRig(this.playerRig, {
      time: this.elapsedTime,
      walkPhase: this.walkPhase,
      moveRatio,
      airborne: this.playerY > 0.08,
      aiming: this.activeWeapon !== 'fists',
      meleeSwingTimer: this.meleeSwingTimer,
      recoilKick: this.recoilKick,
      squashY: this.squashY,
    });
    this.playerRig.root.position.set(this.playerX, this.playerY, this.playerZ);
    this.playerRig.root.rotation.y = this.playerYaw;
  }

  private updateDriving(dt: number): void {
    const v = this.drivenVehicle!;
    const perf = computeVehiclePerformance(
      v.baseTopSpeed,
      v.baseAccel,
      v.isCustomized ? this.progress.carCustomization : { ...this.progress.carCustomization, engineTier: 1 },
      this.progress.school
    );

    const keyThrottle =
      (this.keys.has('KeyW') || this.keys.has('ArrowUp') ? 1 : 0) -
      (this.keys.has('KeyS') || this.keys.has('ArrowDown') ? 1 : 0);
    const stickThrottle = Math.abs(this.virtualInput.moveZ) > 0.25 ? -this.virtualInput.moveZ : 0;
    const throttle = Math.max(-1, Math.min(1, keyThrottle + this.virtualInput.throttle + stickThrottle));

    const keySteer =
      (this.keys.has('KeyA') || this.keys.has('ArrowLeft') ? 1 : 0) -
      (this.keys.has('KeyD') || this.keys.has('ArrowRight') ? 1 : 0);
    const stickSteer = Math.abs(this.virtualInput.moveX) > 0.08 ? -this.virtualInput.moveX : 0;
    const steerInput = Math.max(-1, Math.min(1, keySteer + this.virtualInput.steer + stickSteer));
    const handbrake = this.keys.has('Space') || this.virtualInput.handbrake;

    if (throttle > 0) {
      v.speed = Math.min(perf.topSpeed, v.speed + perf.accel * dt);
    } else if (throttle < 0) {
      v.speed = Math.max(-perf.topSpeed * 0.42, v.speed - perf.accel * 1.25 * dt);
    } else {
      v.speed *= Math.exp(-2.2 * dt);
      if (Math.abs(v.speed) < 0.08) v.speed = 0;
    }

    if (handbrake) v.speed *= Math.exp(-3.4 * dt);

    const speedFactor = Math.min(1, Math.abs(v.speed) / 7);
    const dirSign = v.speed >= 0 ? 1 : -1;
    const turnBoost = handbrake ? 1.45 : 1.0;
    v.yaw += steerInput * perf.turnRate * turnBoost * speedFactor * dirSign * dt;

    const vx = Math.sin(v.yaw) * v.speed;
    const vz = Math.cos(v.yaw) * v.speed;
    const res = resolveWorldCollision(
      v.x + vx * dt,
      v.z + vz * dt,
      1.75,
      this.progress.unlockedDistricts,
      this.buildingBoxes
    );

    if (res.hitBuilding || res.hitLockedGate) {
      if (Math.abs(v.speed) > 10) {
        this.trauma = Math.min(1, this.trauma + 0.35);
        this.audio.playHit(true);
        this.spawnBurst(res.x, 0.8, res.z, 10, '#fb923c', 5);
      }
      if (res.hitLockedGate && !this.notification) {
        this.pushNotification('Roadblock Locked! Complete Police Story Levels 1 & 2 to open districts.', 'gold');
      }
      v.speed *= -0.25;
    }

    v.x = res.x;
    v.z = res.z;
    this.playerX = v.x;
    this.playerZ = v.z;
    this.playerYaw = v.yaw;

    v.rig.root.position.set(v.x, 0, v.z);
    v.rig.root.rotation.y = v.yaw;

    const targetPitch = throttle < 0 || handbrake ? 0.045 : throttle > 0 ? -0.032 : 0;
    const targetRoll = -steerInput * speedFactor * 0.065;
    const suspDamp = 1 - Math.exp(-9 * dt);
    v.rig.chassisGroup.rotation.x += (targetPitch - v.rig.chassisGroup.rotation.x) * suspDamp;
    v.rig.chassisGroup.rotation.z += (targetRoll - v.rig.chassisGroup.rotation.z) * suspDamp;

    for (let i = 0; i < v.rig.wheels.length; i++) {
      v.rig.wheels[i].rotation.x += v.speed * dt * 2.2;
      if (i < 2) v.rig.wheels[i].rotation.y = steerInput * 0.35;
    }
    v.rig.brakeLightMat.emissiveIntensity = throttle < 0 || handbrake ? 2.6 : 0.7;

    if ((handbrake || Math.abs(steerInput) > 0.5) && Math.abs(v.speed) > 14 && Math.random() < 0.5) {
      const rx = v.x - Math.sin(v.yaw) * 1.8;
      const rz = v.z - Math.cos(v.yaw) * 1.8;
      this.spawnBurst(rx, 0.25, rz, 2, '#e2e8f0', 1.8);
    }

    if (Math.abs(v.speed) > 11) {
      for (const npc of this.npcs) {
        if (npc.role === 'mission_giver' || npc.koTimer > 0) continue;
        if (Math.hypot(npc.x - v.x, npc.z - v.z) < 2.2) {
          this.damageNpc(npc, 85, Math.sin(v.yaw), Math.cos(v.yaw));
        }
      }
    }

    this.audio.updateEngine(true, v.speed / perf.topSpeed);
  }

  private updateBankHeist(dt: number): void {
    if (this.bankHeistCooldown > 0) {
      this.bankHeistCooldown = Math.max(0, this.bankHeistCooldown - dt);
    }
    this.audio.tickAlarm(dt, this.bankHeistActive);
    if (!this.bankHeistActive) return;

    const bank = CITY_LANDMARKS.find((l) => l.kind === 'bank')!;
    const dist =
      this.activeInterior?.kind === 'bank'
        ? 0
        : Math.hypot(this.playerX - bank.x, this.playerZ - bank.z);
    if (dist > 28) {
      this.bankHeistActive = false;
      this.pushNotification('Left the Bank perimeter — Vault crack aborted!', 'crimson');
      this.emitHud();
      return;
    }

    this.bankHeistTimer -= dt;
    if (this.bankHeistTimer <= 0) {
      this.bankHeistActive = false;
      this.bankHeistCooldown = BANK_HEIST_COOLDOWN;
      const res = applyBankHeistPayout(this.progress);
      this.progress = res.progress;
      this.persist();
      this.audio.playCash();
      this.spawnBurst(bank.x, 1.8, bank.z, 32, '#facc15', 7.5);
      this.pushNotification(`BANK VAULT CRACKED! +$${res.payout} stolen! Escape or visit Church (C) to clear heat!`, 'gold');

      if (this.activeMission?.missionId === 'j_rob_bank') {
        this.activeMission.progress = 1;
        this.completeActiveMission();
      }
      this.emitHud();
    }
  }

  private updateWantedAndPolice(dt: number): void {
    if (this.wantedStars <= 0) return;
    this.wantedDecayTimer -= dt;
    if (this.wantedDecayTimer <= 0) {
      this.wantedStars = Math.max(0, this.wantedStars - 1);
      this.wantedDecayTimer = 22;
      if (this.wantedStars === 0) {
        this.pushNotification('Lost Sin City Police heat!', 'emerald');
      }
      this.emitHud();
    }

    const activeCops = this.npcs.filter((n) => n.role === 'police' && n.koTimer === 0).length;
    const targetCops = Math.min(4, this.wantedStars);
    this.policeSpawnTimer -= dt;
    if (activeCops < targetCops && this.policeSpawnTimer <= 0) {
      this.policeSpawnTimer = 6.5;
      const angle = Math.random() * Math.PI * 2;
      const sx = this.playerX + Math.cos(angle) * 26;
      const sz = this.playerZ + Math.sin(angle) * 26;
      const safe = resolveWorldCollision(sx, sz, 1.0, this.progress.unlockedDistricts, this.buildingBoxes);
      this.spawnHostile('police', safe.x, safe.z);
    }
  }

  private updateAmbientNpcs(dt: number): void {
    for (const npc of this.npcs) {
      if (npc.markerMesh) {
        npc.markerMesh.rotation.y += dt * 2.2;
        npc.markerMesh.position.y = 2.95 + Math.sin(this.elapsedTime * 3) * 0.16;
      }
      if (npc.role === 'civilian') {
        npc.wanderTimer -= dt;
        if (npc.wanderTimer <= 0) {
          npc.wanderTimer = 3 + Math.random() * 4;
          npc.wanderAngle += (Math.random() - 0.5) * 2.2;
        }
        const nx = npc.x + Math.sin(npc.wanderAngle) * npc.speed * dt;
        const nz = npc.z + Math.cos(npc.wanderAngle) * npc.speed * dt;
        const res = resolveWorldCollision(nx, nz, 0.7, ['ocean_strip'], this.buildingBoxes);
        if (res.hitBuilding || res.hitLockedGate) npc.wanderAngle += Math.PI * 0.75;
        npc.x = res.x;
        npc.z = res.z;
        npc.yaw = npc.wanderAngle;
        npc.walkPhase += npc.speed * dt * 2.4;
        animateHumanRig(npc.rig, {
          time: this.elapsedTime,
          walkPhase: npc.walkPhase,
          moveRatio: 0.55,
          airborne: false,
          aiming: false,
          meleeSwingTimer: 0,
          recoilKick: 0,
        });
        npc.rig.root.position.set(npc.x, 0, npc.z);
        npc.rig.root.rotation.y = npc.yaw;
      }
    }
  }

  private updateNpcs(dt: number): void {
    let activeWindups = 0;
    for (const n of this.npcs) {
      if (n.attackState === 'windup') activeWindups += 1;
    }

    for (const v of this.vehicles) {
      if (v.rig.policeBar) {
        const flash = Math.sin(this.elapsedTime * 14) > 0;
        v.rig.policeBar.red.emissiveIntensity = flash ? 2.4 : 0.25;
        v.rig.policeBar.blue.emissiveIntensity = flash ? 0.25 : 2.4;
      }
    }

    for (let i = this.npcs.length - 1; i >= 0; i--) {
      const npc = this.npcs[i];

      if (npc.markerMesh) {
        npc.markerMesh.rotation.y += dt * 2.2;
        npc.markerMesh.position.y = 2.95 + Math.sin(this.elapsedTime * 3) * 0.16;
      }

      if (npc.hitFlashTimer > 0) {
        npc.hitFlashTimer -= dt;
        if (npc.hitFlashTimer <= 0) npc.rig.setHitFlash(false);
      }

      if (npc.koTimer > 0) {
        npc.koTimer -= dt;
        const t = 1 - Math.max(0, npc.koTimer) / 0.42;
        npc.rig.bodyGroup.rotation.z = t * Math.PI * 0.48;
        npc.rig.bodyGroup.position.y = -t * 0.45;
        if (npc.koTimer <= 0) {
          this.scene.remove(npc.rig.root);
          if (npc.telegraphLine) this.scene.remove(npc.telegraphLine);
          this.npcs.splice(i, 1);
        }
        continue;
      }

      if (npc.role === 'mission_giver') {
        npc.rig.root.rotation.y = Math.atan2(this.playerX - npc.x, this.playerZ - npc.z);
        animateHumanRig(npc.rig, {
          time: this.elapsedTime,
          walkPhase: 0,
          moveRatio: 0,
          airborne: false,
          aiming: false,
          meleeSwingTimer: 0,
          recoilKick: 0,
        });
        continue;
      }

      if (npc.role === 'civilian') {
        npc.wanderTimer -= dt;
        if (npc.wanderTimer <= 0) {
          npc.wanderTimer = 3 + Math.random() * 4;
          npc.wanderAngle += (Math.random() - 0.5) * 2.2;
          npc.speed = 3.0;
        }
        const nx = npc.x + Math.sin(npc.wanderAngle) * npc.speed * dt;
        const nz = npc.z + Math.cos(npc.wanderAngle) * npc.speed * dt;
        const res = resolveWorldCollision(nx, nz, 0.7, this.progress.unlockedDistricts, this.buildingBoxes);
        if (res.hitBuilding || res.hitLockedGate) npc.wanderAngle += Math.PI * 0.7;
        npc.x = res.x;
        npc.z = res.z;
        npc.yaw = npc.wanderAngle;
        npc.walkPhase += npc.speed * dt * 2.4;
        animateHumanRig(npc.rig, {
          time: this.elapsedTime,
          walkPhase: npc.walkPhase,
          moveRatio: npc.speed > 4.5 ? 0.95 : 0.55,
          airborne: false,
          aiming: false,
          meleeSwingTimer: 0,
          recoilKick: 0,
        });
        npc.rig.root.position.set(npc.x, 0, npc.z);
        npc.rig.root.rotation.y = npc.yaw;
        continue;
      }

      // Skip hostile aggro during active Fast & Furious race so race stays pure driving fun!
      if (this.raceActive) {
        if (npc.telegraphLine) npc.telegraphLine.visible = false;
        continue;
      }

      const dx = this.playerX - npc.x;
      const dz = this.playerZ - npc.z;
      const dist = Math.hypot(dx, dz);
      const angleToPlayer = Math.atan2(dx, dz);
      const isAggro =
        npc.missionTag === this.activeMission?.missionId ||
        npc.missionTag === 'heist' ||
        (npc.role === 'police' && this.wantedStars > 0) ||
        dist < 20;

      if (!isAggro) {
        if (npc.telegraphLine) npc.telegraphLine.visible = false;
        continue;
      }

      npc.yaw = angleToPlayer;
      let moveDirX = 0;
      let moveDirZ = 0;

      if (npc.role === 'enforcer') {
        if (dist > 9.5) {
          moveDirX = Math.sin(angleToPlayer + 0.22);
          moveDirZ = Math.cos(angleToPlayer + 0.22);
        }
      } else if (npc.role === 'police') {
        if (dist > 18) {
          moveDirX = Math.sin(angleToPlayer);
          moveDirZ = Math.cos(angleToPlayer);
        } else if (dist < 10) {
          moveDirX = -Math.sin(angleToPlayer);
          moveDirZ = -Math.cos(angleToPlayer);
        } else {
          const strafe = angleToPlayer + Math.PI * 0.5;
          moveDirX = Math.sin(strafe) * 0.7;
          moveDirZ = Math.cos(strafe) * 0.7;
        }
      } else if (npc.role === 'heavy') {
        if (dist > 7.5 && npc.attackState !== 'windup') {
          moveDirX = Math.sin(angleToPlayer);
          moveDirZ = Math.cos(angleToPlayer);
        }
      }

      if (moveDirX !== 0 || moveDirZ !== 0) {
        const res = resolveWorldCollision(
          npc.x + moveDirX * npc.speed * dt,
          npc.z + moveDirZ * npc.speed * dt,
          0.78,
          this.progress.unlockedDistricts,
          this.buildingBoxes
        );
        npc.x = res.x;
        npc.z = res.z;
        npc.walkPhase += npc.speed * dt * 2.5;
      }

      const fireRange = npc.role === 'heavy' ? 16 : 24;
      npc.attackTimer -= dt;
      if (npc.attackState === 'idle') {
        if (npc.telegraphLine) npc.telegraphLine.visible = false;
        if (dist < fireRange && npc.attackTimer <= 0 && activeWindups < MAX_ATTACK_TOKENS) {
          npc.attackState = 'windup';
          npc.attackTimer = npc.role === 'heavy' ? 0.55 : 0.42;
          activeWindups += 1;
          this.audio.playTelegraph();
        }
      } else if (npc.attackState === 'windup') {
        if (npc.telegraphLine) {
          npc.telegraphLine.visible = true;
          const posAttr = npc.telegraphLine.geometry.getAttribute('position') as THREE.BufferAttribute;
          posAttr.setXYZ(0, npc.x, 1.35, npc.z);
          posAttr.setXYZ(1, this.playerX, 1.2, this.playerZ);
          posAttr.needsUpdate = true;
        }
        if (npc.attackTimer <= 0) {
          if (npc.telegraphLine) npc.telegraphLine.visible = false;
          this.executeEnemyShot(npc, dist);
          npc.attackState = 'cooldown';
          npc.attackTimer = npc.role === 'heavy' ? 1.55 : npc.role === 'police' ? 1.2 : 1.35;
        }
      } else if (npc.attackState === 'cooldown') {
        if (npc.attackTimer <= 0) {
          npc.attackState = 'idle';
          npc.attackTimer = 0.25;
        }
      }

      animateHumanRig(npc.rig, {
        time: this.elapsedTime,
        walkPhase: npc.walkPhase,
        moveRatio: moveDirX !== 0 || moveDirZ !== 0 ? 0.8 : 0,
        airborne: false,
        aiming: true,
        meleeSwingTimer: 0,
        recoilKick: npc.attackState === 'cooldown' ? 0.35 : 0,
      });
      npc.rig.root.position.set(npc.x, 0, npc.z);
      npc.rig.root.rotation.y = npc.yaw;
    }
  }

  private executeEnemyShot(npc: NpcEntity, dist: number): void {
    const color = npc.role === 'police' ? '#38bdf8' : '#ff2a55';
    this.spawnTracer(npc.x, 1.35, npc.z, this.playerX, 1.2, this.playerZ, color);
    this.audio.playWeapon(npc.role === 'heavy' ? 'shotgun' : 'pistol');

    const playerSpeed = this.drivenVehicle ? Math.abs(this.drivenVehicle.speed) : 0;
    const hitChance = Math.max(0.22, 0.78 - dist * 0.018 - playerSpeed * 0.015);
    if (Math.random() <= hitChance) {
      const dmg = npc.role === 'heavy' ? 18 : npc.role === 'police' ? 11 : 9;
      const res = applyDamageToPlayer(this.hp, this.armor, dmg);
      this.hp = res.hp;
      this.armor = res.armor;
      this.playerHitFlash = 0.1;
      this.playerRig.setHitFlash(true);
      this.trauma = Math.min(1, this.trauma + 0.35);
      this.audio.playHit(true);

      if (res.defeated) {
        this.triggerGameOver(
          'wasted',
          'You took critical gunfire. Paramedics rushed you to Sin City General Hospital.',
          this.activeMission?.missionId
        );
        return;
      }
      this.emitHud();
    }
  }

  private updateParticles(dt: number): void {
    for (let i = 0; i < PARTICLE_POOL_SIZE; i++) {
      const p = this.particles[i];
      if (!p.active) continue;
      p.life -= dt;
      if (p.life <= 0) {
        p.active = false;
        _dummy.position.set(0, -50, 0);
        _dummy.scale.set(0, 0, 0);
        _dummy.updateMatrix();
        this.particleMesh.setMatrixAt(i, _dummy.matrix);
        continue;
      }
      p.vy -= 14 * dt;
      p.x += p.vx * dt;
      p.y = Math.max(0.05, p.y + p.vy * dt);
      p.z += p.vz * dt;
      const s = p.scale * (p.life / p.maxLife);
      _dummy.position.set(p.x, p.y, p.z);
      _dummy.rotation.set(p.life * 6, p.life * 5, 0);
      _dummy.scale.set(s, s, s);
      _dummy.updateMatrix();
      this.particleMesh.setMatrixAt(i, _dummy.matrix);
      this.particleMesh.setColorAt(i, p.color);
    }
    this.particleMesh.instanceMatrix.needsUpdate = true;
    if (this.particleMesh.instanceColor) {
      this.particleMesh.instanceColor.needsUpdate = true;
    }

    for (const t of this.tracers) {
      if (t.life > 0) {
        t.life -= dt;
        if (t.life <= 0) t.mesh.visible = false;
      }
    }
  }

  private updateCamera(dt: number): void {
    if (this.activeInterior) {
      _camDesired.set(this.playerX * 0.48, 8.6, Math.max(7.6, this.playerZ + 10.4));
      _camTarget.set(this.playerX * 0.65, 1.35, this.playerZ - 2.2);
      if (Math.abs(this.camera.fov - 54) > 0.1) {
        this.camera.fov += (54 - this.camera.fov) * (1 - Math.exp(-6 * dt));
        this.camera.updateProjectionMatrix();
      }
    } else if (this.drivenVehicle) {
      const v = this.drivenVehicle;
      const distBack = 11.2;
      const height = 5.4;
      _camDesired.set(
        v.x - Math.sin(v.yaw) * distBack,
        height,
        v.z - Math.cos(v.yaw) * distBack
      );
      _camTarget.set(v.x + Math.sin(v.yaw) * 5.0, 1.5, v.z + Math.cos(v.yaw) * 5.0);

      const targetFov = 60 + Math.min(15, Math.abs(v.speed) * 0.4);
      if (Math.abs(this.camera.fov - targetFov) > 0.1) {
        this.camera.fov += (targetFov - this.camera.fov) * (1 - Math.exp(-5 * dt));
        this.camera.updateProjectionMatrix();
      }
    } else {
      const yaw = this.cameraYawOffset;
      _camDesired.set(
        this.playerX + Math.sin(yaw) * 10.2,
        6.8,
        this.playerZ + Math.cos(yaw) * 10.2
      );
      _camTarget.set(this.playerX, 1.45, this.playerZ - 1.8);

      if (Math.abs(this.camera.fov - 56) > 0.1) {
        this.camera.fov += (56 - this.camera.fov) * (1 - Math.exp(-6 * dt));
        this.camera.updateProjectionMatrix();
      }
    }

    const damp = 1 - Math.exp(-7.5 * dt);
    this.camPosCurrent.lerp(_camDesired, damp);
    this.camLookCurrent.lerp(_camTarget, damp);

    const shake = this.trauma * this.trauma;
    const ox = (Math.random() - 0.5) * shake * 1.1;
    const oy = (Math.random() - 0.5) * shake * 0.85;
    this.camera.position.set(this.camPosCurrent.x + ox, this.camPosCurrent.y + oy, this.camPosCurrent.z);
    this.camera.lookAt(this.camLookCurrent);
  }

  private emitHud(): void {
    const district = getDistrictAt(this.playerX, this.playerZ);
    const blips: MinimapBlip[] = [];

    for (const v of this.vehicles) {
      if (v === this.drivenVehicle) continue;
      blips.push({
        x: v.x,
        z: v.z,
        kind: 'vehicle',
        color: v.archetype === 'police' ? '#60a5fa' : '#cbd5e1',
      });
    }
    for (const ai of this.aiRacers) {
      blips.push({ x: ai.x, z: ai.z, kind: 'racer', color: '#a3ff12' });
    }
    for (const n of this.npcs) {
      if (n.koTimer > 0 || n.role === 'civilian' || n.role === 'mission_giver') continue;
      blips.push({
        x: n.x,
        z: n.z,
        kind: n.role === 'police' ? 'police' : 'enemy',
        color: n.role === 'police' ? '#38bdf8' : '#ef4444',
      });
    }

    const waypoint = this.computeActiveWaypoint();
    if (waypoint) {
      blips.push({
        x: waypoint.x,
        z: waypoint.z,
        kind: 'checkpoint',
        color: waypoint.travelRule === 'car_required' ? '#22d3ee' : '#facc15',
      });
    }

    let racePos = 1;
    if (this.raceActive) {
      const pTarget = STREET_RACE_CIRCUIT[Math.min(this.racePlayerCp, STREET_RACE_CIRCUIT.length - 1)];
      const standings = [
        {
          id: 'player',
          checkpointIdx: this.racePlayerCp,
          distToNext: Math.hypot(pTarget.x - this.playerX, pTarget.z - this.playerZ),
          finished: false,
        },
        ...this.aiRacers.map((ai) => {
          const t = STREET_RACE_CIRCUIT[Math.min(ai.checkpointIdx, STREET_RACE_CIRCUIT.length - 1)];
          return {
            id: ai.id,
            checkpointIdx: ai.checkpointIdx,
            distToNext: Math.hypot(t.x - ai.x, t.z - ai.z),
            finished: ai.finished,
            finishOrder: ai.finishOrder,
          };
        }),
      ];
      racePos = computeRacePosition(standings, 'player');
    }

    const currentChapter = getCurrentStoryChapter(this.progress.completedMissions);

    const snapshot: HudSnapshot = {
      profileId: this.progress.profileId,
      profileName: this.progress.profileName,
      playMode: this.progress.playMode,
      characterName:
        this.progress.playMode === 'police_story' ? 'Officer Mateo Cruz (#407)' : 'Joseph (Free Line)',
      hp: Math.round(this.hp),
      maxHp: this.maxHp,
      armor: Math.round(this.armor),
      maxArmor: this.maxArmor,
      cash: Math.round(this.progress.cash),
      wantedStars: this.wantedStars,
      district,
      districtLabel: DISTRICT_LABELS[district],
      mode: this.drivenVehicle ? 'driving' : 'foot',
      speedMph: this.drivenVehicle ? Math.round(Math.abs(this.drivenVehicle.speed) * 3.1) : 0,
      vehicleName: this.drivenVehicle ? this.drivenVehicle.name : '',
      activeWeapon: this.activeWeapon,
      ammo: { ...this.ammo },
      unlockedWeapons: [...this.progress.unlockedWeapons],
      unlockedDistricts: [...this.progress.unlockedDistricts],
      completedMissions: [...this.progress.completedMissions],
      storyChapterTitle:
        this.progress.playMode === 'joseph_line'
          ? 'Joseph Line · Open Street Ops'
          : currentChapter.title,
      storyChapterHint:
        this.progress.playMode === 'joseph_line'
          ? 'Press J for Street Races, Bank Heists, Drug Runs, Church (C) & Market (M).'
          : currentChapter.locationHint,
      activeMission: this.activeMission ? { ...this.activeMission } : null,
      waypoint,
      race: {
        active: this.raceActive,
        position: racePos,
        totalRacers: this.aiRacers.length + 1,
        checkpoint: this.racePlayerCp,
        totalCheckpoints: STREET_RACE_CIRCUIT.length,
        elapsedSec: this.raceElapsed,
      },
      bankHeist: {
        active: this.bankHeistActive,
        timeRemaining: Math.max(0, this.bankHeistTimer),
        totalTime: BANK_HEIST_DURATION,
        cooldownRemaining: Math.max(0, this.bankHeistCooldown),
      },
      nearbyPrompt: this.computeNearbyPrompt(),
      nearbyPerson: (() => {
        const p = this.findNearestTalkablePerson(5.4);
        return p ? { id: p.id, name: p.label } : null;
      })(),
      notification: this.notification,
      playerX: this.playerX,
      playerZ: this.playerZ,
      playerYaw: this.playerYaw,
      blips,
      school: { ...this.progress.school },
      carCustomization: { ...this.progress.carCustomization },
      enemiesDefeated: this.progress.enemiesDefeated,
      banksRobbed: this.progress.banksRobbed,
      racesWon: this.progress.racesWon,
      deliveriesCompleted: this.progress.deliveriesCompleted,
      bestRaceTimeSec: this.progress.bestRaceTimeSec,
      insideBuilding: this.activeInterior
        ? {
            kind: this.activeInterior.kind,
            name: this.activeInterior.name,
            npcCount: this.activeInterior.npcs.length,
          }
        : null,
      muted: this.audio.isMuted(),
    };
    this.callbacks.onHudUpdate(snapshot);
  }

  // === RENDER LOOP WITH SOFTWARE-WEBGL AFTERDRAW PACING ===

  private afterDraw(cb: () => void): void {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    if (typeof gl.fenceSync === 'function') {
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (this.destroyed) {
          if (sync) gl.deleteSync(sync);
          return;
        }
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          this.frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          this.frameId = window.setTimeout(cb, 80);
        }
      };
      this.frameId = window.setTimeout(poll, 5);
    } else {
      this.frameId = window.setTimeout(cb, 85);
    }
  }

  private scheduleNextFrame(): void {
    if (this.destroyed) return;
    if (this.isSoftwareGl) {
      this.afterDraw(this.tick);
    } else {
      this.frameId = requestAnimationFrame(this.tick);
    }
  }

  private tick = (): void => {
    if (this.destroyed) return;
    const now = performance.now();
    const rawDt = Math.max(0.001, (now - this.lastTimeMs) / 1000);
    this.lastTimeMs = now;

    this.updateSimulation(rawDt);
    this.renderer.render(this.scene, this.camera);
    this.scheduleNextFrame();
  };

  // === INPUT & LIFECYCLE HANDLERS ===

  private handleResize = (): void => {
    const w = this.container.clientWidth || window.innerWidth;
    const h = this.container.clientHeight || window.innerHeight;
    if (w <= 0 || h <= 0) return;
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
    this.cachedRect = this.renderer.domElement.getBoundingClientRect();
  };

  private onKeyDown = (e: KeyboardEvent): void => {
    if (this.phase === 'title') {
      if (e.code === 'Enter' || e.code === 'Space') {
        e.preventDefault();
        this.startGame(false, false, 'police_story');
      }
      return;
    }

    if (e.code === 'Escape' || e.code === 'KeyP') {
      if (this.overlay === 'cutscene') {
        this.finishCutscene();
      } else if (this.overlay !== 'none') {
        this.closeOverlay();
      } else if (this.phase === 'playing') {
        this.setPaused(true);
      } else if (this.phase === 'paused') {
        this.setPaused(false);
      }
      return;
    }

    if (this.phase !== 'playing' || this.overlay !== 'none') return;

    this.keys.add(e.code);
    if (e.repeat) return;

    if (e.code === 'KeyF') {
      this.toggleVehicle();
    } else if (e.code === 'KeyE') {
      this.triggerInteract();
    } else if (e.code === 'KeyT') {
      this.talkToNearbyPerson();
    } else if (e.code === 'KeyG') {
      this.openGarageOverlay();
    } else if (e.code === 'KeyJ') {
      this.openStoryJournal();
    } else if (e.code === 'KeyM') {
      this.toggleMute();
    } else if (e.code === 'Digit1') {
      this.selectWeapon('fists');
    } else if (e.code === 'Digit2') {
      this.selectWeapon('pistol');
    } else if (e.code === 'Digit3') {
      this.selectWeapon('smg');
    } else if (e.code === 'Digit4') {
      this.selectWeapon('shotgun');
    } else if (e.code === 'Digit5') {
      this.selectWeapon('carbine');
    }
  };

  private onKeyUp = (e: KeyboardEvent): void => {
    this.keys.delete(e.code);
  };

  private onWindowBlur = (): void => {
    this.keys.clear();
    this.mouseDown = false;
    this.resetVirtualInput();
  };

  private onVisibilityChange = (): void => {
    if (document.hidden) {
      this.keys.clear();
      this.mouseDown = false;
      this.resetVirtualInput();
    }
  };

  private onPointerMove = (e: PointerEvent): void => {
    if (e.pointerType === 'touch') return;
    this.pointerClientX = e.clientX;
    this.pointerClientY = e.clientY;
    this.hasPointerMoved = true;
  };

  private onPointerDown = (e: PointerEvent): void => {
    if (e.pointerType === 'touch') return;
    if (e.button !== 0 || this.phase !== 'playing' || this.overlay !== 'none') return;
    this.pointerClientX = e.clientX;
    this.pointerClientY = e.clientY;
    this.hasPointerMoved = true;
    this.mouseDown = true;
    this.firePlayerWeapon();
  };

  private onPointerUp = (): void => {
    this.mouseDown = false;
  };

  private onWheel = (e: WheelEvent): void => {
    if (this.phase !== 'playing' || this.overlay !== 'none') return;
    const unlocked = WEAPON_ORDER.filter((w) => this.progress.unlockedWeapons.includes(w));
    if (unlocked.length <= 1) return;
    const idx = unlocked.indexOf(this.activeWeapon);
    const next = (idx + (e.deltaY > 0 ? 1 : -1) + unlocked.length) % unlocked.length;
    this.selectWeapon(unlocked[next]);
  };

  private onBeforeUnload = (): void => {
    if (this.phase === 'playing' || this.phase === 'paused') {
      this.persist();
    }
  };

  private onContextLost = (e: Event): void => {
    e.preventDefault();
  };

  public dispose(): void {
    this.destroyed = true;
    if (this.phase === 'playing' || this.phase === 'paused') {
      this.persist();
    }
    cancelAnimationFrame(this.frameId);
    clearTimeout(this.frameId);
    this.resizeObserver.disconnect();
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    window.removeEventListener('blur', this.onWindowBlur);
    window.removeEventListener('beforeunload', this.onBeforeUnload);
    document.removeEventListener('visibilitychange', this.onVisibilityChange);
    this.renderer.domElement.removeEventListener('pointermove', this.onPointerMove);
    this.renderer.domElement.removeEventListener('pointerdown', this.onPointerDown);
    window.removeEventListener('pointerup', this.onPointerUp);
    window.removeEventListener('pointercancel', this.onPointerUp);
    this.renderer.domElement.removeEventListener('wheel', this.onWheel);
    this.renderer.domElement.removeEventListener('webglcontextlost', this.onContextLost);
    this.exitBuildingSilent();
    this.audio.dispose();
    this.textures.dispose();
    this.renderer.dispose();
    if (this.renderer.domElement.parentNode === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
