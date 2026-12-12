import * as THREE from 'three';
import type { AABB } from '../game/cityData';
import type { InteriorKind } from '../game/types';
import { animateHumanRig, buildCartoonCharacter, type CharacterRig } from './models';

export interface InteriorNpc {
  id: string;
  label: string;
  rig: CharacterRig;
  x: number;
  z: number;
  yaw: number;
  walkPhase: number;
  behavior: 'stationary' | 'patrol';
  waypoints: { x: number; z: number }[];
  waypointIdx: number;
  speed: number;
  pauseTimer: number;
  gestureSeed: number;
}

export interface InteriorInstance {
  root: THREE.Group;
  kind: InteriorKind;
  name: string;
  bgColorHex: string;
  spawnPoint: { x: number; z: number; yaw: number };
  exitPoint: { x: number; z: number; radius: number };
  stationPoint: { x: number; z: number; radius: number; title: string; subtitle: string };
  bounds: { minX: number; maxX: number; minZ: number; maxZ: number };
  furnitureBoxes: AABB[];
  npcs: InteriorNpc[];
  update: (dt: number, elapsedTime: number, playerX: number, playerZ: number) => void;
  dispose: () => void;
}

function createInteriorBanner(
  text: string,
  subtext: string,
  bgHex: string,
  accentHex: string,
  width = 10,
  height = 2.1
): THREE.Mesh {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 116;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = bgHex;
  ctx.fillRect(0, 0, 512, 116);
  ctx.strokeStyle = accentHex;
  ctx.lineWidth = 6;
  ctx.strokeRect(5, 5, 502, 106);

  ctx.fillStyle = accentHex;
  ctx.font = '800 38px "Barlow Condensed", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, 256, 44);

  ctx.fillStyle = '#e2e8f0';
  ctx.font = '600 16px "Space Grotesk", sans-serif';
  ctx.fillText(subtext, 256, 84);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return new THREE.Mesh(
    new THREE.PlaneGeometry(width, height),
    new THREE.MeshBasicMaterial({ map: tex })
  );
}

function createTiledFloorTexture(
  baseHex: string,
  altHex: string,
  groutHex: string,
  grid = 6
): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  const cell = 256 / grid;
  for (let gx = 0; gx < grid; gx++) {
    for (let gy = 0; gy < grid; gy++) {
      ctx.fillStyle = (gx + gy) % 2 === 0 ? baseHex : altHex;
      ctx.fillRect(gx * cell, gy * cell, cell, cell);
      ctx.strokeStyle = groutHex;
      ctx.lineWidth = 2;
      ctx.strokeRect(gx * cell, gy * cell, cell, cell);
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(4, 3.5);
  return tex;
}

function createPottedPlant(x: number, z: number): THREE.Group {
  const g = new THREE.Group();
  const pot = new THREE.Mesh(
    new THREE.CylinderGeometry(0.42, 0.3, 0.65, 10),
    new THREE.MeshStandardMaterial({ color: '#b45309', roughness: 0.78 })
  );
  pot.position.y = 0.32;
  const bush = new THREE.Mesh(
    new THREE.SphereGeometry(0.55, 10, 8),
    new THREE.MeshStandardMaterial({ color: '#15803d', roughness: 0.72 })
  );
  bush.position.y = 1.05;
  bush.scale.set(1, 1.35, 1);
  g.add(pot, bush);
  g.position.set(x, 0, z);
  return g;
}

export function buildBuildingInterior(
  kind: InteriorKind,
  contactShadowMap: THREE.Texture
): InteriorInstance {
  const root = new THREE.Group();
  const furnitureBoxes: AABB[] = [];
  const npcs: InteriorNpc[] = [];
  const animatedRings: THREE.Mesh[] = [];

  const roomW = 22;
  const roomD = 18;
  const wallH = 6.2;

  const addBoxCollider = (cx: number, cz: number, w: number, d: number) => {
    furnitureBoxes.push({
      minX: cx - w * 0.5,
      maxX: cx + w * 0.5,
      minZ: cz - d * 0.5,
      maxZ: cz + d * 0.5,
    });
  };

  const addNpc = (cfg: {
    id: string;
    label: string;
    skin: string;
    shirt: string;
    pants: string;
    hair: string;
    accent?: string;
    hasHat?: 'none' | 'cap' | 'panama' | 'helmet' | 'bandana';
    hasSunglasses?: boolean;
    isFemale?: boolean;
    weapon?: 'fists' | 'pistol';
    x: number;
    z: number;
    yaw?: number;
    behavior: 'stationary' | 'patrol';
    waypoints?: { x: number; z: number }[];
    speed?: number;
  }) => {
    const rig = buildCartoonCharacter(
      {
        skin: cfg.skin,
        shirt: cfg.shirt,
        pants: cfg.pants,
        hair: cfg.hair,
        accent: cfg.accent,
        hasHat: cfg.hasHat ?? 'none',
        hasSunglasses: cfg.hasSunglasses ?? false,
        isFemale: cfg.isFemale ?? false,
        scale: 1.02,
      },
      contactShadowMap
    );
    if (cfg.weapon) {
      rig.setWeapon(cfg.weapon);
    }
    rig.root.position.set(cfg.x, 0, cfg.z);
    rig.root.rotation.y = cfg.yaw ?? 0;
    root.add(rig.root);

    npcs.push({
      id: cfg.id,
      label: cfg.label,
      rig,
      x: cfg.x,
      z: cfg.z,
      yaw: cfg.yaw ?? 0,
      walkPhase: npcs.length * 1.4,
      behavior: cfg.behavior,
      waypoints: cfg.waypoints ?? [{ x: cfg.x, z: cfg.z }],
      waypointIdx: 0,
      speed: cfg.speed ?? 1.9,
      pauseTimer: 0.4 + npcs.length * 0.35,
      gestureSeed: npcs.length * 1.7,
    });
  };

  // Palette per building type
  const themeMap: Record<
    InteriorKind,
    {
      name: string;
      bgColorHex: string;
      floorA: string;
      floorB: string;
      grout: string;
      wallColor: string;
      trimColor: string;
      stationColor: string;
      stationPos: { x: number; z: number };
      stationTitle: string;
      stationSubtitle: string;
      bannerTitle: string;
      bannerSub: string;
      bannerBg: string;
      bannerFg: string;
    }
  > = {
    bank: {
      name: 'First Sin National Bank',
      bgColorHex: '#1d1624',
      floorA: '#f5efe6',
      floorB: '#e6dccb',
      grout: '#c9b79c',
      wallColor: '#e8dfcf',
      trimColor: '#b45309',
      stationColor: '#facc15',
      stationPos: { x: 0, z: -2.2 },
      stationTitle: 'Main Vault & Teller Desk',
      stationSubtitle: 'Press E for Bank Vault Operations',
      bannerTitle: 'FIRST SIN NATIONAL BANK',
      bannerSub: 'FEDERAL RESERVE VAULT · ARMED SECURITY ON DUTY',
      bannerBg: '#1c1917',
      bannerFg: '#facc15',
    },
    hospital: {
      name: 'Sin City General Hospital',
      bgColorHex: '#0f232c',
      floorA: '#eef6f8',
      floorB: '#dceef2',
      grout: '#b4d6de',
      wallColor: '#f1f8fa',
      trimColor: '#0ea5e9',
      stationColor: '#34d399',
      stationPos: { x: 0, z: -2.4 },
      stationTitle: 'ER Triage & Trauma Desk',
      stationSubtitle: 'Press E for Medical Treatment & Armor Care',
      bannerTitle: 'SIN CITY GENERAL HOSPITAL',
      bannerSub: '24/7 EMERGENCY TRAUMA CARE · TRIAGE WING',
      bannerBg: '#0c4a6e',
      bannerFg: '#34d399',
    },
    church: {
      name: 'St. Jude Sin City Church',
      bgColorHex: '#1f1622',
      floorA: '#e7dcc8',
      floorB: '#d9c8ae',
      grout: '#b6a080',
      wallColor: '#f3ead8',
      trimColor: '#92400e',
      stationColor: '#fde047',
      stationPos: { x: 0, z: -3.2 },
      stationTitle: 'Sanctuary Altar & Offering',
      stationSubtitle: 'Press E to Attend Service · Heal & Clear Wanted Stars',
      bannerTitle: 'ST. JUDE SIN CITY CHURCH',
      bannerSub: 'SANCTUARY OF PEACE · ALL CITIZENS WELCOME',
      bannerBg: '#3b1d12',
      bannerFg: '#fde047',
    },
    market: {
      name: 'Sin City Public Market',
      bgColorHex: '#241712',
      floorA: '#e8cfa8',
      floorB: '#dcbe92',
      grout: '#b89464',
      wallColor: '#f5e1c3',
      trimColor: '#ea580c',
      stationColor: '#34d399',
      stationPos: { x: 0, z: -2.0 },
      stationTitle: 'Central Market Vendor & Intel',
      stationSubtitle: 'Press E to Shop Supplies or Meet Rico’s Contact',
      bannerTitle: 'SIN CITY PUBLIC MARKET',
      bannerSub: 'FRESH PRODUCE · AMMO CRATES · STREET INTEL',
      bannerBg: '#7c2d12',
      bannerFg: '#fde047',
    },
    school: {
      name: 'Sin City Academy',
      bgColorHex: '#141e2e',
      floorA: '#d4a373',
      floorB: '#c89460',
      grout: '#9c6b3b',
      wallColor: '#f1f5f9',
      trimColor: '#1d4ed8',
      stationColor: '#38bdf8',
      stationPos: { x: 0, z: -2.6 },
      stationTitle: 'Academy Training Podium',
      stationSubtitle: 'Press E to Enroll in Driving, Marksman & Hustle Courses',
      bannerTitle: 'SIN CITY ACADEMY',
      bannerSub: 'TACTICAL DRIVING · MARKSMANSHIP · STREET HUSTLE',
      bannerBg: '#1e3a8a',
      bannerFg: '#38bdf8',
    },
    precinct: {
      name: 'Sin City PD Precinct 4',
      bgColorHex: '#101828',
      floorA: '#cbd5e1',
      floorB: '#b9c6d6',
      grout: '#8fa1b8',
      wallColor: '#e2e8f0',
      trimColor: '#1d4ed8',
      stationColor: '#38bdf8',
      stationPos: { x: 0, z: -2.4 },
      stationTitle: 'Chief Vance’s Dispatch Desk',
      stationSubtitle: 'Press E to Open Case File 407 & Mission Dispatch',
      bannerTitle: 'SIN CITY PD · PRECINCT 4',
      bannerSub: 'MAJOR CRIMES DIVISION · CASE FILE 407 HQ',
      bannerBg: '#0f172a',
      bannerFg: '#38bdf8',
    },
  };

  const theme = themeMap[kind];

  // === 1. FLOOR, WALLS & INTERIOR LIGHTING ===
  const floorTex = createTiledFloorTexture(theme.floorA, theme.floorB, theme.grout, 6);
  const floorMat = new THREE.MeshStandardMaterial({
    map: floorTex,
    roughness: 0.55,
    metalness: 0.08,
  });
  const floorMesh = new THREE.Mesh(new THREE.PlaneGeometry(roomW, roomD), floorMat);
  floorMesh.rotation.x = -Math.PI * 0.5;
  floorMesh.receiveShadow = true;
  root.add(floorMesh);

  const wallMat = new THREE.MeshStandardMaterial({ color: theme.wallColor, roughness: 0.8 });
  const trimMat = new THREE.MeshStandardMaterial({ color: theme.trimColor, roughness: 0.45, metalness: 0.2 });

  // North back wall
  const northWall = new THREE.Mesh(new THREE.BoxGeometry(roomW + 0.8, wallH, 0.55), wallMat);
  northWall.position.set(0, wallH * 0.5, -roomD * 0.5);
  root.add(northWall);

  // West wall
  const westWall = new THREE.Mesh(new THREE.BoxGeometry(0.55, wallH, roomD), wallMat);
  westWall.position.set(-roomW * 0.5, wallH * 0.5, 0);
  root.add(westWall);

  // East wall
  const eastWall = new THREE.Mesh(new THREE.BoxGeometry(0.55, wallH, roomD), wallMat);
  eastWall.position.set(roomW * 0.5, wallH * 0.5, 0);
  root.add(eastWall);

  // Baseboard trim along walls
  const northTrim = new THREE.Mesh(new THREE.BoxGeometry(roomW, 0.45, 0.68), trimMat);
  northTrim.position.set(0, 0.22, -roomD * 0.5 + 0.05);
  const westTrim = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.45, roomD), trimMat);
  westTrim.position.set(-roomW * 0.5 + 0.05, 0.22, 0);
  const eastTrim = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.45, roomD), trimMat);
  eastTrim.position.set(roomW * 0.5 - 0.05, 0.22, 0);
  root.add(northTrim, westTrim, eastTrim);

  // Back wall illuminated header banner
  const banner = createInteriorBanner(
    theme.bannerTitle,
    theme.bannerSub,
    theme.bannerBg,
    theme.bannerFg,
    10.4,
    2.0
  );
  banner.position.set(0, 4.65, -roomD * 0.5 + 0.33);
  root.add(banner);

  // Warm interior ceiling light strip glow
  const lightBarMat = new THREE.MeshBasicMaterial({ color: '#fef9c3' });
  for (const lx of [-5.5, 0, 5.5]) {
    const fixture = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.12, 0.5), lightBarMat);
    fixture.position.set(lx, wallH - 0.15, -3.5);
    root.add(fixture);
  }
  const interiorFill = new THREE.PointLight('#fffbeb', 1.25, 36, 1.2);
  interiorFill.position.set(0, 5.4, 0);
  root.add(interiorFill);

  // === 2. GLOWING EXIT DOORWAY ON SOUTH THRESHOLD ===
  const exitPoint = { x: 0, z: 7.4, radius: 2.3 };
  const exitMatMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(4.2, 2.0),
    new THREE.MeshBasicMaterial({
      color: '#10b981',
      transparent: true,
      opacity: 0.42,
      depthWrite: false,
    })
  );
  exitMatMesh.rotation.x = -Math.PI * 0.5;
  exitMatMesh.position.set(exitPoint.x, 0.04, exitPoint.z);
  root.add(exitMatMesh);

  const exitRing = new THREE.Mesh(
    new THREE.RingGeometry(1.45, 1.85, 28),
    new THREE.MeshBasicMaterial({
      color: '#34d399',
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.9,
      depthWrite: false,
    })
  );
  exitRing.rotation.x = -Math.PI * 0.5;
  exitRing.position.set(exitPoint.x, 0.06, exitPoint.z);
  root.add(exitRing);
  animatedRings.push(exitRing);

  // Low south curb flanking the exit doorway (keeps camera completely unobstructed)
  const southCurbMat = new THREE.MeshStandardMaterial({ color: '#334155', roughness: 0.6 });
  const curbL = new THREE.Mesh(new THREE.BoxGeometry(8.5, 0.45, 0.45), southCurbMat);
  curbL.position.set(-6.75, 0.22, roomD * 0.5 - 0.2);
  const curbR = new THREE.Mesh(new THREE.BoxGeometry(8.5, 0.45, 0.45), southCurbMat);
  curbR.position.set(6.75, 0.22, roomD * 0.5 - 0.2);
  root.add(curbL, curbR);

  // Glowing EXIT sign plaques flanking doorway posts
  const postMat = new THREE.MeshStandardMaterial({ color: '#059669', emissive: '#10b981', emissiveIntensity: 0.55 });
  const exitPostL = new THREE.Mesh(new THREE.BoxGeometry(0.28, 2.2, 0.28), postMat);
  exitPostL.position.set(-2.3, 1.1, roomD * 0.5 - 0.2);
  const exitPostR = new THREE.Mesh(new THREE.BoxGeometry(0.28, 2.2, 0.28), postMat);
  exitPostR.position.set(2.3, 1.1, roomD * 0.5 - 0.2);
  root.add(exitPostL, exitPostR);

  const exitSign = createInteriorBanner('EXIT TO SIN CITY', 'WALK HERE OR PRESS [E]', '#064e3b', '#34d399', 4.2, 0.85);
  exitSign.position.set(0, 2.3, roomD * 0.5 - 0.2);
  exitSign.rotation.y = Math.PI; // readable looking south toward exit
  const exitSignFront = createInteriorBanner('EXIT TO STREET', 'PRESS [E] TO LEAVE', '#064e3b', '#34d399', 4.2, 0.85);
  exitSignFront.position.set(0, 2.3, roomD * 0.5 - 0.22);
  root.add(exitSign, exitSignFront);

  // === 3. GLOWING INTERACTIVE STATION RING ===
  const stationRing = new THREE.Mesh(
    new THREE.RingGeometry(1.35, 1.75, 28),
    new THREE.MeshBasicMaterial({
      color: theme.stationColor,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.9,
      depthWrite: false,
    })
  );
  stationRing.rotation.x = -Math.PI * 0.5;
  stationRing.position.set(theme.stationPos.x, 0.06, theme.stationPos.z);
  root.add(stationRing);
  animatedRings.push(stationRing);

  // === 4. BESPOKE BUILDING FURNITURE & LIVE SIMULATED NPCS ===
  const woodMat = new THREE.MeshStandardMaterial({ color: '#78350f', roughness: 0.65 });
  const darkWoodMat = new THREE.MeshStandardMaterial({ color: '#451a03', roughness: 0.6 });
  const marbleMat = new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.28, metalness: 0.1 });
  const goldMat = new THREE.MeshStandardMaterial({ color: '#eab308', roughness: 0.25, metalness: 0.85 });
  const steelMat = new THREE.MeshStandardMaterial({ color: '#94a3b8', roughness: 0.3, metalness: 0.82 });

  if (kind === 'bank') {
    // Grand marble teller counter along north end
    const counter = new THREE.Mesh(new THREE.BoxGeometry(12.5, 1.15, 1.4), marbleMat);
    counter.position.set(0, 0.58, -5.2);
    const counterTop = new THREE.Mesh(new THREE.BoxGeometry(12.8, 0.14, 1.6), darkWoodMat);
    counterTop.position.set(0, 1.22, -5.2);
    const glassPanel = new THREE.Mesh(
      new THREE.BoxGeometry(12.2, 1.1, 0.08),
      new THREE.MeshStandardMaterial({ color: '#bae6fd', transparent: true, opacity: 0.38, roughness: 0.1 })
    );
    glassPanel.position.set(0, 1.82, -5.0);
    root.add(counter, counterTop, glassPanel);
    addBoxCollider(0, -5.2, 12.6, 1.5);

    // Massive Round Steel Bank Vault Door on East Wall!
    const vaultFrame = new THREE.Mesh(new THREE.BoxGeometry(0.6, 4.2, 4.4), steelMat);
    vaultFrame.position.set(10.45, 2.1, -1.5);
    const vaultDoor = new THREE.Mesh(new THREE.CylinderGeometry(1.75, 1.75, 0.5, 24), steelMat);
    vaultDoor.rotation.z = Math.PI * 0.5;
    vaultDoor.position.set(10.1, 2.1, -1.5);
    const vaultWheel = new THREE.Mesh(new THREE.TorusGeometry(0.72, 0.1, 10, 20), goldMat);
    vaultWheel.rotation.y = Math.PI * 0.5;
    vaultWheel.position.set(9.82, 2.1, -1.5);
    root.add(vaultFrame, vaultDoor, vaultWheel);
    addBoxCollider(10.2, -1.5, 1.4, 4.4);

    // Waiting benches & velvet rope stanchions on West side
    const bench = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.55, 4.8), darkWoodMat);
    bench.position.set(-8.2, 0.28, 0.5);
    root.add(bench);
    addBoxCollider(-8.2, 0.5, 1.2, 4.8);

    const rug = new THREE.Mesh(
      new THREE.PlaneGeometry(4.4, 11.5),
      new THREE.MeshStandardMaterial({ color: '#991b1b', roughness: 0.85 })
    );
    rug.rotation.x = -Math.PI * 0.5;
    rug.position.set(0, 0.02, 1.2);
    root.add(rug);

    root.add(createPottedPlant(-9.5, -7.2), createPottedPlant(9.5, -7.2), createPottedPlant(-9.5, 6.4), createPottedPlant(9.5, 6.4));

    // 5 Live Bank NPCs
    addNpc({
      id: 'bank_teller_1',
      label: 'Head Teller',
      skin: '#f1c29b',
      shirt: '#1e3a8a',
      pants: '#0f172a',
      hair: '#3f2305',
      accent: '#facc15',
      isFemale: true,
      x: -2.4,
      z: -6.9,
      yaw: 0,
      behavior: 'stationary',
    });
    addNpc({
      id: 'bank_teller_2',
      label: 'Vault Clerk',
      skin: '#b87b4b',
      shirt: '#1e3a8a',
      pants: '#0f172a',
      hair: '#14110f',
      accent: '#facc15',
      x: 2.6,
      z: -6.9,
      yaw: 0,
      behavior: 'stationary',
    });
    addNpc({
      id: 'bank_guard',
      label: 'Armed Security Guard',
      skin: '#d99b66',
      shirt: '#1e293b',
      pants: '#0f172a',
      hair: '#18181b',
      accent: '#38bdf8',
      hasHat: 'cap',
      hasSunglasses: true,
      weapon: 'pistol',
      x: 6.5,
      z: -3.5,
      behavior: 'patrol',
      waypoints: [
        { x: 6.5, z: -3.5 },
        { x: 6.5, z: 3.5 },
        { x: 3.5, z: 3.5 },
        { x: 3.5, z: -1.5 },
      ],
      speed: 1.85,
    });
    addNpc({
      id: 'bank_customer_1',
      label: 'Bank Customer',
      skin: '#e8b892',
      shirt: '#0d9488',
      pants: '#334155',
      hair: '#78350f',
      isFemale: true,
      x: -4.8,
      z: 2.2,
      behavior: 'patrol',
      waypoints: [
        { x: -4.8, z: 2.2 },
        { x: -4.5, z: -2.4 },
        { x: -1.8, z: -2.8 },
        { x: -4.8, z: 0.4 },
      ],
      speed: 1.5,
    });
    addNpc({
      id: 'bank_customer_2',
      label: 'Business Client',
      skin: '#8d5524',
      shirt: '#475569',
      pants: '#1e293b',
      hair: '#14110f',
      x: -6.2,
      z: -1.2,
      yaw: Math.PI * 0.4,
      behavior: 'stationary',
    });
  } else if (kind === 'hospital') {
    // Curved-style ER Reception Desk
    const desk = new THREE.Mesh(new THREE.BoxGeometry(9.2, 1.1, 1.4), marbleMat);
    desk.position.set(0, 0.55, -5.2);
    const deskAccent = new THREE.Mesh(
      new THREE.BoxGeometry(9.3, 0.22, 1.46),
      new THREE.MeshStandardMaterial({ color: '#10b981', roughness: 0.35 })
    );
    deskAccent.position.set(0, 1.12, -5.2);
    root.add(desk, deskAccent);
    addBoxCollider(0, -5.2, 9.4, 1.5);

    // 3 Medical Exam Beds along East & West wings
    const bedMat = new THREE.MeshStandardMaterial({ color: '#e0f2fe', roughness: 0.65 });
    const frameMat = new THREE.MeshStandardMaterial({ color: '#94a3b8', roughness: 0.4, metalness: 0.6 });
    const monitorMat = new THREE.MeshBasicMaterial({ color: '#34d399' });
    const bedSpots: [number, number][] = [
      [-8.0, -2.5],
      [-8.0, 2.5],
      [8.0, -2.5],
      [8.0, 2.5],
    ];
    for (const [bx, bz] of bedSpots) {
      const frame = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.55, 1.35), frameMat);
      frame.position.set(bx, 0.28, bz);
      const mattress = new THREE.Mesh(new THREE.BoxGeometry(2.65, 0.24, 1.25), bedMat);
      mattress.position.set(bx, 0.66, bz);
      const pillow = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.16, 0.95), marbleMat);
      pillow.position.set(bx + (bx < 0 ? -0.95 : 0.95), 0.84, bz);
      const monitorStand = new THREE.Mesh(new THREE.BoxGeometry(0.45, 1.45, 0.45), frameMat);
      monitorStand.position.set(bx + (bx < 0 ? -1.45 : 1.45), 0.72, bz - 0.85);
      const screen = new THREE.Mesh(new THREE.PlaneGeometry(0.4, 0.3), monitorMat);
      screen.position.set(bx + (bx < 0 ? -1.2 : 1.2), 1.25, bz - 0.85);
      screen.rotation.y = bx < 0 ? Math.PI * 0.5 : -Math.PI * 0.5;
      root.add(frame, mattress, pillow, monitorStand, screen);
      addBoxCollider(bx, bz, 3.0, 1.6);
    }

    // Red Cross floor emblem
    const redMat = new THREE.MeshBasicMaterial({ color: '#ef4444' });
    const crossH = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 0.72), redMat);
    crossH.rotation.x = -Math.PI * 0.5;
    crossH.position.set(0, 0.02, 1.8);
    const crossV = new THREE.Mesh(new THREE.PlaneGeometry(0.72, 2.4), redMat);
    crossV.rotation.x = -Math.PI * 0.5;
    crossV.position.set(0, 0.02, 1.8);
    root.add(crossH, crossV);

    // 5 Live Hospital NPCs
    addNpc({
      id: 'hosp_doctor',
      label: 'Chief Trauma Doctor',
      skin: '#e8b892',
      shirt: '#f8fafc',
      pants: '#1e3a8a',
      hair: '#475569',
      accent: '#34d399',
      x: 0,
      z: -6.9,
      yaw: 0,
      behavior: 'stationary',
    });
    addNpc({
      id: 'hosp_nurse_1',
      label: 'ER Nurse',
      skin: '#b87b4b',
      shirt: '#06b6d4',
      pants: '#0891b2',
      hair: '#14110f',
      isFemale: true,
      x: -4.8,
      z: -2.2,
      behavior: 'patrol',
      waypoints: [
        { x: -4.8, z: -2.2 },
        { x: -4.8, z: 2.6 },
        { x: -3.2, z: 0.4 },
      ],
      speed: 1.9,
    });
    addNpc({
      id: 'hosp_nurse_2',
      label: 'Triage Nurse',
      skin: '#f1c29b',
      shirt: '#14b8a6',
      pants: '#0f766e',
      hair: '#92400e',
      isFemale: true,
      x: 4.8,
      z: 2.2,
      behavior: 'patrol',
      waypoints: [
        { x: 4.8, z: 2.2 },
        { x: 4.8, z: -2.6 },
        { x: 3.4, z: -0.2 },
      ],
      speed: 1.75,
    });
    addNpc({
      id: 'hosp_patient_1',
      label: 'Clinic Visitor',
      skin: '#d99b66',
      shirt: '#f59e0b',
      pants: '#334155',
      hair: '#18181b',
      x: 3.2,
      z: 4.4,
      behavior: 'patrol',
      waypoints: [
        { x: 3.2, z: 4.4 },
        { x: -3.2, z: 4.4 },
        { x: -3.2, z: 1.2 },
      ],
      speed: 1.35,
    });
    addNpc({
      id: 'hosp_paramedic',
      label: 'Paramedic',
      skin: '#e7b58a',
      shirt: '#1d4ed8',
      pants: '#0f172a',
      hair: '#1f1612',
      hasHat: 'cap',
      x: -5.8,
      z: -6.4,
      yaw: 0.3,
      behavior: 'stationary',
    });
  } else if (kind === 'church') {
    // Crimson sanctuary aisle carpet
    const carpet = new THREE.Mesh(
      new THREE.PlaneGeometry(3.4, 14.5),
      new THREE.MeshStandardMaterial({ color: '#991b1b', roughness: 0.88 })
    );
    carpet.rotation.x = -Math.PI * 0.5;
    carpet.position.set(0, 0.02, 0.5);
    root.add(carpet);

    // Raised Sanctuary Altar Platform & Pulpit
    const dais = new THREE.Mesh(new THREE.BoxGeometry(10.5, 0.42, 3.8), darkWoodMat);
    dais.position.set(0, 0.21, -6.4);
    const altar = new THREE.Mesh(new THREE.BoxGeometry(4.4, 1.05, 1.2), marbleMat);
    altar.position.set(0, 0.94, -5.6);
    const crossV = new THREE.Mesh(new THREE.BoxGeometry(0.32, 2.5, 0.24), goldMat);
    crossV.position.set(0, 2.75, -8.5);
    const crossH = new THREE.Mesh(new THREE.BoxGeometry(1.55, 0.32, 0.24), goldMat);
    crossH.position.set(0, 3.15, -8.5);
    root.add(dais, altar, crossV, crossH);
    addBoxCollider(0, -6.2, 10.4, 3.4);

    // 6 Carved Mahogany Church Pews flanking the central aisle
    for (const pz of [-0.6, 1.8, 4.2]) {
      for (const side of [-1, 1]) {
        const px = side * 5.8;
        const pewSeat = new THREE.Mesh(new THREE.BoxGeometry(5.8, 0.48, 0.72), woodMat);
        pewSeat.position.set(px, 0.26, pz);
        const pewBack = new THREE.Mesh(new THREE.BoxGeometry(5.8, 0.62, 0.14), darkWoodMat);
        pewBack.position.set(px, 0.72, pz + 0.32);
        root.add(pewSeat, pewBack);
        addBoxCollider(px, pz, 5.9, 0.95);
      }
    }

    // Candle Stands flanking altar
    const flameMat = new THREE.MeshBasicMaterial({ color: '#fde047' });
    for (const cx of [-4.2, 4.2]) {
      const stand = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.25, 1.5, 8), goldMat);
      stand.position.set(cx, 0.75, -4.6);
      const flame = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 8), flameMat);
      flame.position.set(cx, 1.68, -4.6);
      root.add(stand, flame);
    }

    // 5 Live Church NPCs
    addNpc({
      id: 'church_pastor',
      label: 'Pastor Gabriel',
      skin: '#b87b4b',
      shirt: '#18181b',
      pants: '#09090b',
      hair: '#475569',
      accent: '#f8fafc',
      x: 0,
      z: -6.8,
      yaw: 0,
      behavior: 'stationary',
    });
    addNpc({
      id: 'church_member_1',
      label: 'Parishioner',
      skin: '#f1c29b',
      shirt: '#7c3aed',
      pants: '#1e1b4b',
      hair: '#78350f',
      isFemale: true,
      x: -3.2,
      z: 0.6,
      yaw: Math.PI,
      behavior: 'stationary',
    });
    addNpc({
      id: 'church_member_2',
      label: 'Parishioner',
      skin: '#e8b892',
      shirt: '#0284c7',
      pants: '#1e293b',
      hair: '#1f1612',
      x: 3.4,
      z: 3.0,
      yaw: Math.PI,
      behavior: 'stationary',
    });
    addNpc({
      id: 'church_visitor_1',
      label: 'Sanctuary Visitor',
      skin: '#c68652',
      shirt: '#d97706',
      pants: '#1e293b',
      hair: '#14110f',
      isFemale: true,
      x: -1.1,
      z: 4.5,
      behavior: 'patrol',
      waypoints: [
        { x: -1.1, z: 4.5 },
        { x: -1.1, z: -1.8 },
        { x: 1.1, z: -1.8 },
        { x: 1.1, z: 4.5 },
      ],
      speed: 1.25,
    });
    addNpc({
      id: 'church_usher',
      label: 'Church Usher',
      skin: '#e7b58a',
      shirt: '#334155',
      pants: '#0f172a',
      hair: '#18181b',
      x: 7.4,
      z: -2.2,
      yaw: -0.6,
      behavior: 'stationary',
    });
  } else if (kind === 'market') {
    // 6 Colorful Market Stalls with striped awnings & goods crates
    const stallSpecs: { x: number; z: number; color: string; rotY: number }[] = [
      { x: -7.6, z: -4.2, color: '#ef4444', rotY: Math.PI * 0.5 },
      { x: -7.6, z: 1.6, color: '#10b981', rotY: Math.PI * 0.5 },
      { x: 7.6, z: -4.2, color: '#f59e0b', rotY: -Math.PI * 0.5 },
      { x: 7.6, z: 1.6, color: '#06b6d4', rotY: -Math.PI * 0.5 },
      { x: -3.2, z: -6.2, color: '#ec4899', rotY: 0 },
      { x: 3.2, z: -6.2, color: '#84cc16', rotY: 0 },
    ];
    for (const st of stallSpecs) {
      const g = new THREE.Group();
      const counter = new THREE.Mesh(new THREE.BoxGeometry(3.8, 1.05, 1.35), woodMat);
      counter.position.y = 0.52;
      const awning = new THREE.Mesh(
        new THREE.BoxGeometry(4.1, 0.22, 1.9),
        new THREE.MeshStandardMaterial({ color: st.color, roughness: 0.65 })
      );
      awning.position.set(0, 2.75, 0.15);
      awning.rotation.x = 0.16;
      const pL = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 2.75, 6), darkWoodMat);
      pL.position.set(-1.85, 1.37, -0.55);
      const pR = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 2.75, 6), darkWoodMat);
      pR.position.set(1.85, 1.37, -0.55);
      // Produce/Supply crates on top
      const crate1 = new THREE.Mesh(
        new THREE.BoxGeometry(0.85, 0.45, 0.72),
        new THREE.MeshStandardMaterial({ color: '#fbbf24', roughness: 0.7 })
      );
      crate1.position.set(-0.9, 1.25, 0);
      const crate2 = new THREE.Mesh(
        new THREE.BoxGeometry(0.85, 0.45, 0.72),
        new THREE.MeshStandardMaterial({ color: '#4ade80', roughness: 0.7 })
      );
      crate2.position.set(0.8, 1.25, 0);
      g.add(counter, awning, pL, pR, crate1, crate2);
      g.position.set(st.x, 0, st.z);
      g.rotation.y = st.rotY;
      root.add(g);

      if (Math.abs(st.rotY) > 0.1) {
        addBoxCollider(st.x, st.z, 1.5, 4.0);
      } else {
        addBoxCollider(st.x, st.z, 4.0, 1.5);
      }
    }

    // 5 Live Market NPCs
    addNpc({
      id: 'mkt_vendor_1',
      label: 'Supply Merchant',
      skin: '#d99b66',
      shirt: '#ea580c',
      pants: '#1e293b',
      hair: '#18181b',
      hasHat: 'panama',
      x: -3.2,
      z: -7.5,
      yaw: 0,
      behavior: 'stationary',
    });
    addNpc({
      id: 'mkt_informant',
      label: 'Market Informant',
      skin: '#e7b58a',
      shirt: '#facc15',
      pants: '#0f172a',
      hair: '#1f1612',
      hasSunglasses: true,
      x: 3.2,
      z: -7.5,
      yaw: 0,
      behavior: 'stationary',
    });
    addNpc({
      id: 'mkt_vendor_2',
      label: 'Produce Vendor',
      skin: '#8d5524',
      shirt: '#10b981',
      pants: '#334155',
      hair: '#14110f',
      isFemale: true,
      x: -9.1,
      z: 1.6,
      yaw: Math.PI * 0.5,
      behavior: 'stationary',
    });
    addNpc({
      id: 'mkt_shopper_1',
      label: 'Market Shopper',
      skin: '#f1c29b',
      shirt: '#ec4899',
      pants: '#1e293b',
      hair: '#78350f',
      isFemale: true,
      x: -3.8,
      z: 2.2,
      behavior: 'patrol',
      waypoints: [
        { x: -3.8, z: 2.2 },
        { x: -4.2, z: -3.2 },
        { x: 4.0, z: -3.2 },
        { x: 4.0, z: 2.6 },
      ],
      speed: 1.65,
    });
    addNpc({
      id: 'mkt_shopper_2',
      label: 'Local Buyer',
      skin: '#b87b4b',
      shirt: '#38bdf8',
      pants: '#0f172a',
      hair: '#14110f',
      x: 4.2,
      z: 3.4,
      behavior: 'patrol',
      waypoints: [
        { x: 4.2, z: 3.4 },
        { x: -3.2, z: 3.8 },
        { x: -4.0, z: -0.5 },
        { x: 4.2, z: -0.5 },
      ],
      speed: 1.5,
    });
  } else if (kind === 'school') {
    // Chalkboard on north wall & Instructor Podium
    const board = new THREE.Mesh(
      new THREE.BoxGeometry(8.6, 2.2, 0.14),
      new THREE.MeshStandardMaterial({ color: '#14532d', roughness: 0.88 })
    );
    board.position.set(0, 2.5, -8.65);
    const podium = new THREE.Mesh(new THREE.BoxGeometry(2.2, 1.15, 1.1), darkWoodMat);
    podium.position.set(0, 0.58, -5.2);
    root.add(board, podium);
    addBoxCollider(0, -5.2, 2.4, 1.3);

    // 6 Student Desks in 2 neat rows
    const deskPositions: [number, number][] = [
      [-6.2, -0.4],
      [0, -0.4],
      [6.2, -0.4],
      [-6.2, 3.0],
      [0, 3.0],
      [6.2, 3.0],
    ];
    for (const [dx, dz] of deskPositions) {
      const desk = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.8, 1.15), woodMat);
      desk.position.set(dx, 0.4, dz);
      root.add(desk);
      addBoxCollider(dx, dz, 2.8, 1.3);
    }

    // 5 Live Academy NPCs
    addNpc({
      id: 'sch_teacher',
      label: 'Academy Instructor',
      skin: '#e8b892',
      shirt: '#1d4ed8',
      pants: '#0f172a',
      hair: '#334155',
      accent: '#facc15',
      x: 0,
      z: -6.5,
      yaw: 0,
      behavior: 'stationary',
    });
    addNpc({
      id: 'sch_student_1',
      label: 'Cadet Maya',
      skin: '#f1c29b',
      shirt: '#0ea5e9',
      pants: '#1e293b',
      hair: '#78350f',
      isFemale: true,
      x: -6.2,
      z: 0.9,
      yaw: Math.PI,
      behavior: 'stationary',
    });
    addNpc({
      id: 'sch_student_2',
      label: 'Cadet Devon',
      skin: '#8d5524',
      shirt: '#f97316',
      pants: '#0f172a',
      hair: '#14110f',
      x: 6.2,
      z: 0.9,
      yaw: Math.PI,
      behavior: 'stationary',
    });
    addNpc({
      id: 'sch_student_3',
      label: 'Academy Student',
      skin: '#d99b66',
      shirt: '#22c55e',
      pants: '#334155',
      hair: '#18181b',
      isFemale: true,
      x: -3.2,
      z: 4.5,
      behavior: 'patrol',
      waypoints: [
        { x: -3.2, z: 4.5 },
        { x: -3.2, z: -2.2 },
        { x: 3.2, z: -2.2 },
        { x: 3.2, z: 4.5 },
      ],
      speed: 1.55,
    });
    addNpc({
      id: 'sch_student_4',
      label: 'Driving Trainee',
      skin: '#e7b58a',
      shirt: '#a855f7',
      pants: '#1e293b',
      hair: '#1f1612',
      x: 6.2,
      z: 4.3,
      yaw: Math.PI,
      behavior: 'stationary',
    });
  } else {
    // PRECINCT 4 — Sin City PD HQ
    const chiefDesk = new THREE.Mesh(new THREE.BoxGeometry(5.6, 1.05, 1.5), darkWoodMat);
    chiefDesk.position.set(0, 0.52, -5.2);
    root.add(chiefDesk);
    addBoxCollider(0, -5.2, 5.8, 1.7);

    // Holding Cell in Northwest Corner
    const cellMat = new THREE.MeshStandardMaterial({ color: '#475569', roughness: 0.35, metalness: 0.82 });
    for (let b = -9.8; b <= -5.2; b += 0.65) {
      const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 4.2, 6), cellMat);
      bar.position.set(b, 2.1, -2.5);
      root.add(bar);
    }
    const cellSide = new THREE.Mesh(new THREE.BoxGeometry(0.2, 4.2, 6.2), cellMat);
    cellSide.position.set(-5.0, 2.1, -5.6);
    root.add(cellSide);
    addBoxCollider(-7.5, -5.5, 5.2, 6.2);

    // Detective Desks on East wing with glowing monitors
    const monMat = new THREE.MeshBasicMaterial({ color: '#38bdf8' });
    for (const dz of [-1.2, 2.4]) {
      const d = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.85, 1.4), steelMat);
      d.position.set(7.2, 0.42, dz);
      const mon = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.55, 0.12), monMat);
      mon.position.set(7.2, 1.15, dz - 0.35);
      root.add(d, mon);
      addBoxCollider(7.2, dz, 3.4, 1.6);
    }

    // 5 Live Precinct NPCs
    addNpc({
      id: 'pd_chief',
      label: 'Chief Vance',
      skin: '#b87b4b',
      shirt: '#1e3a8a',
      pants: '#0f172a',
      hair: '#94a3b8',
      accent: '#facc15',
      x: 0,
      z: -6.7,
      yaw: 0,
      behavior: 'stationary',
    });
    addNpc({
      id: 'pd_officer_1',
      label: 'Patrol Officer',
      skin: '#e8b892',
      shirt: '#1d4ed8',
      pants: '#0f172a',
      hair: '#1f1612',
      hasHat: 'cap',
      accent: '#facc15',
      x: -3.2,
      z: 3.2,
      behavior: 'patrol',
      waypoints: [
        { x: -3.2, z: 3.2 },
        { x: 3.8, z: 3.2 },
        { x: 3.8, z: -2.0 },
        { x: -3.2, z: -0.4 },
      ],
      speed: 1.75,
    });
    addNpc({
      id: 'pd_detective',
      label: 'Detective Morales',
      skin: '#d99b66',
      shirt: '#334155',
      pants: '#0f172a',
      hair: '#18181b',
      isFemale: true,
      x: 7.2,
      z: 0.4,
      yaw: Math.PI,
      behavior: 'stationary',
    });
    addNpc({
      id: 'pd_officer_2',
      label: 'Desk Sergeant',
      skin: '#f1c29b',
      shirt: '#1d4ed8',
      pants: '#0f172a',
      hair: '#78350f',
      hasHat: 'cap',
      x: 7.2,
      z: 3.9,
      yaw: Math.PI,
      behavior: 'stationary',
    });
    addNpc({
      id: 'pd_suspect',
      label: 'Detained Cartel Runner',
      skin: '#c68652',
      shirt: '#ea580c',
      pants: '#ea580c',
      hair: '#14110f',
      x: -7.6,
      z: -5.4,
      behavior: 'patrol',
      waypoints: [
        { x: -8.8, z: -4.2 },
        { x: -6.4, z: -4.2 },
        { x: -6.4, z: -6.8 },
        { x: -8.8, z: -6.8 },
      ],
      speed: 1.15,
    });
  }

  // === 5. LIVE INTERIOR NPC SIMULATION UPDATE ===
  const update = (dt: number, elapsedTime: number, playerX: number, playerZ: number) => {
    for (let i = 0; i < animatedRings.length; i++) {
      const s = 1 + Math.sin(elapsedTime * 3.4 + i) * 0.08;
      animatedRings[i].scale.set(s, s, 1);
    }

    for (const npc of npcs) {
      let moveRatio = 0;
      if (npc.behavior === 'patrol' && npc.waypoints.length > 1) {
        if (npc.pauseTimer > 0) {
          npc.pauseTimer -= dt;
        } else {
          const target = npc.waypoints[npc.waypointIdx];
          const dx = target.x - npc.x;
          const dz = target.z - npc.z;
          const dist = Math.hypot(dx, dz);
          if (dist < 0.35) {
            npc.waypointIdx = (npc.waypointIdx + 1) % npc.waypoints.length;
            npc.pauseTimer = 0.8 + (npc.gestureSeed % 1.4);
          } else {
            const step = Math.min(dist, npc.speed * dt);
            npc.x += (dx / dist) * step;
            npc.z += (dz / dist) * step;
            const desiredYaw = Math.atan2(dx, dz);
            const diff = Math.atan2(Math.sin(desiredYaw - npc.yaw), Math.cos(desiredYaw - npc.yaw));
            npc.yaw += diff * Math.min(1, dt * 8);
            npc.walkPhase += step * 2.6;
            moveRatio = 0.58;
          }
        }
      } else {
        // Stationary NPCs gently look toward the player when the player walks near them
        const dPlayer = Math.hypot(playerX - npc.x, playerZ - npc.z);
        if (dPlayer < 7.5) {
          const lookYaw = Math.atan2(playerX - npc.x, playerZ - npc.z);
          const diff = Math.atan2(Math.sin(lookYaw - npc.yaw), Math.cos(lookYaw - npc.yaw));
          npc.yaw += diff * Math.min(1, dt * 4);
        }
      }

      animateHumanRig(npc.rig, {
        time: elapsedTime + npc.gestureSeed,
        walkPhase: npc.walkPhase,
        moveRatio,
        airborne: false,
        aiming: false,
        meleeSwingTimer: 0,
        recoilKick: 0,
      });
      npc.rig.root.position.set(npc.x, 0, npc.z);
      npc.rig.root.rotation.y = npc.yaw;
    }
  };

  const dispose = () => {
    floorTex.dispose();
    root.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        const m = obj as THREE.Mesh;
        m.geometry?.dispose();
        const mats = Array.isArray(m.material) ? m.material : [m.material];
        for (const mat of mats) {
          if (mat && 'map' in mat && (mat as THREE.MeshBasicMaterial).map) {
            const map = (mat as THREE.MeshBasicMaterial).map!;
            if (map !== contactShadowMap) map.dispose();
          }
          mat?.dispose();
        }
      }
    });
  };

  return {
    root,
    kind,
    name: theme.name,
    bgColorHex: theme.bgColorHex,
    spawnPoint: { x: 0, z: 5.2, yaw: Math.PI },
    exitPoint,
    stationPoint: {
      x: theme.stationPos.x,
      z: theme.stationPos.z,
      radius: 2.6,
      title: theme.stationTitle,
      subtitle: theme.stationSubtitle,
    },
    bounds: {
      minX: -roomW * 0.5 + 1.0,
      maxX: roomW * 0.5 - 1.0,
      minZ: -roomD * 0.5 + 1.0,
      maxZ: roomD * 0.5 - 0.9,
    },
    furnitureBoxes,
    npcs,
    update,
    dispose,
  };
}
