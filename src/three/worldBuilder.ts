import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import {
  CITY_BUILDINGS,
  CITY_LANDMARKS,
  DISTRICT_BARRIERS,
  ROAD_WIDTH,
  ROAD_X_LINES,
  ROAD_Z_LINES,
  WORLD_HALF_SIZE,
} from '../game/cityData';
import type { DistrictId, RoadPoint } from '../game/types';
import type { ProceduralTextureSet } from './textures';

export interface BuiltWorld {
  root: THREE.Group;
  landmarkRings: Map<string, THREE.Mesh>;
  barrierGroups: Map<string, { group: THREE.Group; district: DistrictId }>;
  oceanMesh: THREE.Mesh;
  waypointGroup: THREE.Group;
  setWaypointTarget: (x: number, z: number, colorHex: string, visible: boolean) => void;
  updateRoadPath: (points: RoadPoint[], elapsedTime: number, colorHex: string, visible: boolean) => void;
  updateDistrictGates: (unlocked: DistrictId[]) => void;
  animateWorld: (time: number) => void;
}

function createSignboardMesh(
  text: string,
  bgHex: string,
  fgHex: string,
  width = 12,
  height = 2.6
): THREE.Mesh {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 112;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = bgHex;
  ctx.fillRect(0, 0, 512, 112);
  ctx.strokeStyle = fgHex;
  ctx.lineWidth = 8;
  ctx.strokeRect(6, 6, 500, 100);
  ctx.fillStyle = fgHex;
  ctx.font = '800 52px "Barlow Condensed", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, 256, 58);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  const mat = new THREE.MeshBasicMaterial({ map: tex });
  return new THREE.Mesh(new THREE.PlaneGeometry(width, height), mat);
}

function createStainedGlassMesh(radius = 2.3): THREE.Mesh {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#1e1b4b';
  ctx.beginPath();
  ctx.arc(128, 128, 122, 0, Math.PI * 2);
  ctx.fill();

  const colors = ['#facc15', '#38bdf8', '#f43f5e', '#a855f7', '#fb923c', '#34d399'];
  for (let i = 0; i < 12; i++) {
    const a1 = (i / 12) * Math.PI * 2;
    const a2 = ((i + 1) / 12) * Math.PI * 2;
    ctx.fillStyle = colors[i % colors.length];
    ctx.beginPath();
    ctx.moveTo(128, 128);
    ctx.arc(128, 128, 108, a1, a2);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#1e1b2e';
    ctx.lineWidth = 5;
    ctx.stroke();
  }
  ctx.fillStyle = '#fef08a';
  ctx.beginPath();
  ctx.arc(128, 128, 28, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#1e1b2e';
  ctx.lineWidth = 6;
  ctx.stroke();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return new THREE.Mesh(
    new THREE.CircleGeometry(radius, 24),
    new THREE.MeshBasicMaterial({ map: tex })
  );
}

export function buildSinCityWorld(
  parentScene: THREE.Scene,
  textures: ProceduralTextureSet
): BuiltWorld {
  const root = new THREE.Group();
  parentScene.add(root);
  const scene = root;

  // === 1. GOLDEN-HOUR MIAMI SKY DOME + SETTING SUN + NATURAL COASTAL PERIMETER ===
  const skyGeo = new THREE.SphereGeometry(540, 24, 16);
  const skyMat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {
      topColor: { value: new THREE.Color('#202255') },
      midColor: { value: new THREE.Color('#c8647a') },
      horizonColor: { value: new THREE.Color('#f7b57c') },
    },
    vertexShader: `
      varying vec3 vWorldPos;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      uniform vec3 topColor;
      uniform vec3 midColor;
      uniform vec3 horizonColor;
      varying vec3 vWorldPos;
      void main() {
        vec3 dir = normalize(vWorldPos);
        float h = dir.y;
        float t1 = smoothstep(-0.04, 0.24, h);
        float t2 = smoothstep(0.18, 0.72, h);
        vec3 col = mix(horizonColor, midColor, t1);
        col = mix(col, topColor, t2);
        // Warm sunset glow halo toward NW horizon
        vec3 sunDir = normalize(vec3(0.42, 0.16, -0.89));
        float sunDot = max(0.0, dot(dir, sunDir));
        col += vec3(1.0, 0.85, 0.55) * pow(sunDot, 22.0) * 0.65;
        col += vec3(1.0, 0.96, 0.82) * smoothstep(0.996, 0.999, sunDot);
        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
  scene.add(new THREE.Mesh(skyGeo, skyMat));

  // Soft sunset clouds floating high above skyline
  const cloudMat = new THREE.MeshBasicMaterial({
    color: '#ffe5cc',
    transparent: true,
    opacity: 0.42,
    depthWrite: false,
  });
  const cloudSpots: [number, number, number, number][] = [
    [-140, 108, -160, 38],
    [-40, 118, -190, 48],
    [90, 112, -175, 42],
    [160, 104, -60, 34],
    [-155, 110, 45, 36],
  ];
  for (const [cx, cy, cz, cs] of cloudSpots) {
    const cloud = new THREE.Mesh(new THREE.SphereGeometry(cs, 10, 8), cloudMat);
    cloud.scale.set(2.2, 0.28, 1.1);
    cloud.position.set(cx, cy, cz);
    scene.add(cloud);
  }

  parentScene.fog = new THREE.FogExp2('#e49a80', 0.0038);

  // Extended Turquoise Ocean
  const oceanGeo = new THREE.PlaneGeometry(1150, 1150, 1, 1);
  const oceanMat = new THREE.MeshStandardMaterial({
    color: '#ffffff',
    map: textures.oceanMap,
    roughness: 0.22,
    metalness: 0.2,
  });
  const oceanMesh = new THREE.Mesh(oceanGeo, oceanMat);
  oceanMesh.rotation.x = -Math.PI * 0.5;
  oceanMesh.position.y = -0.35;
  scene.add(oceanMesh);

  // Beach Sand Island Slab
  const sandMat = new THREE.MeshStandardMaterial({
    color: '#ffffff',
    map: textures.sandMap,
    roughness: 0.9,
    metalness: 0.02,
  });
  const beachSlab = new THREE.Mesh(new THREE.BoxGeometry(284, 0.5, 284), sandMat);
  beachSlab.position.set(-8, -0.3, -8);
  beachSlab.receiveShadow = true;
  scene.add(beachSlab);

  // City Concrete Sidewalk Deck (y = 0)
  const sidewalkMat = new THREE.MeshStandardMaterial({
    color: '#ffffff',
    map: textures.sidewalkMap,
    roughness: 0.85,
    metalness: 0.04,
  });
  const cityGround = new THREE.Mesh(
    new THREE.PlaneGeometry(WORLD_HALF_SIZE * 2 + 8, WORLD_HALF_SIZE * 2 + 8),
    sidewalkMat
  );
  cityGround.rotation.x = -Math.PI * 0.5;
  cityGround.position.y = 0;
  cityGround.receiveShadow = true;
  scene.add(cityGround);

  // Warm Wooden Beach Boardwalk + Ocean Pier + Anchored Sailboats
  const boardwalkMat = new THREE.MeshStandardMaterial({ color: '#9c6644', roughness: 0.82, metalness: 0.05 });
  const boardwalk = new THREE.Mesh(new THREE.BoxGeometry(250, 0.24, 8), boardwalkMat);
  boardwalk.position.set(0, 0.08, WORLD_HALF_SIZE + 8);
  boardwalk.receiveShadow = true;
  scene.add(boardwalk);

  const pier = new THREE.Mesh(new THREE.BoxGeometry(10, 0.45, 42), boardwalkMat);
  pier.position.set(24, 0.22, WORLD_HALF_SIZE + 31);
  scene.add(pier);

  const yachtHullMat = new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.3, metalness: 0.25 });
  const sailMat = new THREE.MeshStandardMaterial({ color: '#fef9c3', roughness: 0.65, side: THREE.DoubleSide });
  const yachts: THREE.Group[] = [];
  const yachtCoords: [number, number, number][] = [
    [-42, WORLD_HALF_SIZE + 54, 0.4],
    [62, WORLD_HALF_SIZE + 48, -0.5],
    [152, 42, 1.2],
  ];
  for (const [yx, yz, yr] of yachtCoords) {
    const yg = new THREE.Group();
    yg.position.set(yx, -0.05, yz);
    yg.rotation.y = yr;
    const hull = new THREE.Mesh(new THREE.BoxGeometry(3.2, 1.2, 9.5), yachtHullMat);
    hull.position.y = 0.4;
    const cabin = new THREE.Mesh(new THREE.BoxGeometry(2.2, 1.1, 3.8), yachtHullMat);
    cabin.position.set(0, 1.4, -0.6);
    const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 7.5, 6), boardwalkMat);
    mast.position.set(0, 4.4, 0.8);
    const sail = new THREE.Mesh(new THREE.PlaneGeometry(3.6, 5.2), sailMat);
    sail.position.set(0, 4.8, 2.3);
    sail.rotation.y = Math.PI * 0.5;
    yg.add(hull, cabin, mast, sail);
    scene.add(yg);
    yachts.push(yg);
  }

  // Layered New Mexico Red-Rock Mesas along North & West natural perimeter
  const mesaMat1 = new THREE.MeshStandardMaterial({ color: '#b4533c', roughness: 0.92, metalness: 0.02 });
  const mesaMat2 = new THREE.MeshStandardMaterial({ color: '#92402d', roughness: 0.95, metalness: 0.02 });
  const mesaPositions: [number, number, number, number, number][] = [
    [-165, -155, 58, 42, 42],
    [-80, -172, 74, 34, 48],
    [22, -178, 86, 48, 52],
    [128, -168, 70, 38, 46],
    [172, -110, 56, 30, 52],
    [-176, -65, 54, 36, 56],
    [-178, 28, 48, 28, 54],
    [-165, 118, 46, 22, 42],
  ];
  mesaPositions.forEach(([mx, mz, rad, h, topRad], idx) => {
    const mesa = new THREE.Mesh(
      new THREE.CylinderGeometry(topRad * 0.62, rad, h, 7),
      idx % 2 === 0 ? mesaMat1 : mesaMat2
    );
    mesa.position.set(mx, h * 0.5 - 1, mz);
    mesa.rotation.y = idx * 0.7;
    scene.add(mesa);
  });

  // === 2. ASPHALT ROAD GRID + ZEBRA CROSSWALKS + CURBS ===
  const roadSpan = WORLD_HALF_SIZE * 2;
  const roadMatNS = new THREE.MeshStandardMaterial({
    color: '#ffffff',
    map: textures.asphaltMap.clone(),
    roughness: 0.84,
    metalness: 0.06,
  });
  roadMatNS.map!.repeat.set(1, 18);
  roadMatNS.map!.needsUpdate = true;

  const roadMatEW = new THREE.MeshStandardMaterial({
    color: '#ffffff',
    map: textures.asphaltMap.clone(),
    roughness: 0.84,
    metalness: 0.06,
  });
  roadMatEW.map!.repeat.set(1, 18);
  roadMatEW.map!.needsUpdate = true;

  const intersectionMat = new THREE.MeshStandardMaterial({
    color: '#2a2c36',
    roughness: 0.86,
    metalness: 0.05,
  });

  for (const rx of ROAD_X_LINES) {
    const road = new THREE.Mesh(new THREE.PlaneGeometry(ROAD_WIDTH, roadSpan), roadMatNS);
    road.rotation.x = -Math.PI * 0.5;
    road.position.set(rx, 0.025, 0);
    road.receiveShadow = true;
    scene.add(road);
  }
  for (const rz of ROAD_Z_LINES) {
    const road = new THREE.Mesh(new THREE.PlaneGeometry(ROAD_WIDTH, roadSpan), roadMatEW);
    road.rotation.x = -Math.PI * 0.5;
    road.rotation.z = Math.PI * 0.5;
    road.position.set(0, 0.032, rz);
    road.receiveShadow = true;
    scene.add(road);
  }

  // Intersection aprons + Realistic Zebra Crosswalks (InstancedMesh)
  const stripePositions: { x: number; z: number; rotY: number }[] = [];
  for (const rx of ROAD_X_LINES) {
    for (const rz of ROAD_Z_LINES) {
      const patch = new THREE.Mesh(new THREE.PlaneGeometry(ROAD_WIDTH + 0.4, ROAD_WIDTH + 0.4), intersectionMat);
      patch.rotation.x = -Math.PI * 0.5;
      patch.position.set(rx, 0.04, rz);
      patch.receiveShadow = true;
      scene.add(patch);

      // 4 crosswalks framing every intersection
      for (let s = -4.5; s <= 4.5; s += 2.25) {
        stripePositions.push({ x: rx + s, z: rz - 7.8, rotY: 0 });
        stripePositions.push({ x: rx + s, z: rz + 7.8, rotY: 0 });
        stripePositions.push({ x: rx - 7.8, z: rz + s, rotY: Math.PI * 0.5 });
        stripePositions.push({ x: rx + 7.8, z: rz + s, rotY: Math.PI * 0.5 });
      }
    }
  }
  const cwGeo = new THREE.PlaneGeometry(0.85, 2.4);
  cwGeo.rotateX(-Math.PI * 0.5);
  const cwMat = new THREE.MeshBasicMaterial({ color: '#e2e8f0', transparent: true, opacity: 0.78 });
  const crosswalkMesh = new THREE.InstancedMesh(cwGeo, cwMat, stripePositions.length);
  const dummy = new THREE.Object3D();
  stripePositions.forEach((sp, i) => {
    dummy.position.set(sp.x, 0.052, sp.z);
    dummy.rotation.set(0, sp.rotY, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    crosswalkMesh.setMatrixAt(i, dummy.matrix);
  });
  crosswalkMesh.computeBoundingSphere();
  scene.add(crosswalkMesh);

  // === 3. REALISTIC COMPOSITE LANDMARK BUILDINGS (CHURCH, MARKET, PRECINCT, BANK, HOSPITAL, SCHOOL, GARAGE) ===
  const darkRoofMat = new THREE.MeshStandardMaterial({ color: '#1e1b2e', roughness: 0.8, metalness: 0.15 });
  const marbleMat = new THREE.MeshStandardMaterial({ color: '#f8f5ec', roughness: 0.5, metalness: 0.08 });
  const woodMat = new THREE.MeshStandardMaterial({ color: '#78350f', roughness: 0.82, metalness: 0.04 });
  const goldMat = new THREE.MeshStandardMaterial({
    color: '#fbbf24',
    emissive: '#d97706',
    emissiveIntensity: 0.45,
    roughness: 0.22,
    metalness: 0.9,
  });

  for (const b of CITY_BUILDINGS) {
    const bGroup = new THREE.Group();
    bGroup.position.set(b.x, 0, b.z);

    const bodyMat = new THREE.MeshStandardMaterial({
      color: b.color,
      map: b.roofStyle === 'church' || b.roofStyle === 'market' ? null : textures.windowFacadeMap,
      bumpMap: textures.stuccoBump,
      bumpScale: 0.08,
      roughness: 0.68,
      metalness: 0.08,
    });
    const body = new THREE.Mesh(new THREE.BoxGeometry(b.w, b.h, b.d), bodyMat);
    body.position.y = b.h * 0.5;
    body.castShadow = true;
    body.receiveShadow = true;
    bGroup.add(body);

    const accentMat = new THREE.MeshStandardMaterial({
      color: b.accentColor,
      emissive: b.accentColor,
      emissiveIntensity: 0.3,
      roughness: 0.34,
      metalness: 0.38,
    });
    const cornice = new THREE.Mesh(new THREE.BoxGeometry(b.w + 0.8, 0.85, b.d + 0.8), accentMat);
    cornice.position.y = b.h + 0.35;
    bGroup.add(cornice);

    const baseBand = new THREE.Mesh(new THREE.BoxGeometry(b.w + 0.45, 2.0, b.d + 0.45), darkRoofMat);
    baseBand.position.y = 1.0;
    bGroup.add(baseBand);

    // Rooftop HVAC units for architectural realism on flat/artdeco buildings
    if (b.roofStyle === 'flat' || b.roofStyle === 'artdeco') {
      const hvac = new THREE.Mesh(new THREE.BoxGeometry(3.2, 1.4, 2.4), darkRoofMat);
      hvac.position.set(b.w * 0.24, b.h + 1.1, -b.d * 0.2);
      bGroup.add(hvac);
    }

    if (b.roofStyle === 'artdeco') {
      const crown = new THREE.Mesh(new THREE.BoxGeometry(b.w * 0.62, 3.2, b.d * 0.62), bodyMat);
      crown.position.y = b.h + 2.1;
      const spire = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.55, 5.5, 6), accentMat);
      spire.position.y = b.h + 6.2;
      // Front Art Deco entrance awning
      const awning = new THREE.Mesh(new THREE.BoxGeometry(b.w * 0.52, 0.5, 3.2), accentMat);
      awning.position.set(0, 3.8, b.d * 0.5 + 1.4);
      bGroup.add(crown, spire, awning);
    } else if (b.roofStyle === 'hospital') {
      const crossMat = new THREE.MeshStandardMaterial({
        color: '#ef4444',
        emissive: '#ef4444',
        emissiveIntensity: 0.72,
        roughness: 0.25,
      });
      const vBar = new THREE.Mesh(new THREE.BoxGeometry(1.5, 5.2, 1.2), crossMat);
      vBar.position.set(0, b.h + 3.4, b.d * 0.38);
      const hBar = new THREE.Mesh(new THREE.BoxGeometry(5.2, 1.5, 1.2), crossMat);
      hBar.position.set(0, b.h + 3.4, b.d * 0.38);
      const canopy = new THREE.Mesh(new THREE.BoxGeometry(10, 0.7, 4.5), accentMat);
      canopy.position.set(0, 4.2, b.d * 0.5 + 2.2);
      const sign = createSignboardMesh('SIN CITY HOSPITAL', '#160f24', '#fb7185', 14, 2.6);
      sign.position.set(0, 6.4, b.d * 0.5 + 0.25);
      bGroup.add(vBar, hBar, canopy, sign);
    } else if (b.roofStyle === 'bank') {
      for (let i = -2; i <= 2; i++) {
        const col = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 0.72, 11, 10), marbleMat);
        col.position.set(i * 4.2, 5.5, b.d * 0.5 + 0.8);
        col.castShadow = true;
        bGroup.add(col);
      }
      const pediment = new THREE.Mesh(new THREE.ConeGeometry(b.w * 0.56, 4.5, 4), marbleMat);
      pediment.rotation.y = Math.PI * 0.25;
      pediment.scale.set(1.2, 1, 0.65);
      pediment.position.set(0, b.h + 2.5, 0);
      const goldDisc = new THREE.Mesh(new THREE.CylinderGeometry(2.2, 2.2, 0.6, 16), goldMat);
      goldDisc.rotation.x = Math.PI * 0.5;
      goldDisc.position.set(0, 12.2, b.d * 0.5 + 1.1);
      const sign = createSignboardMesh('FIRST SIN BANK', '#1c1208', '#facc15', 14, 2.6);
      sign.position.set(0, 14.5, b.d * 0.5 + 0.35);
      bGroup.add(pediment, goldDisc, sign);
    } else if (b.roofStyle === 'school') {
      const tower = new THREE.Mesh(new THREE.BoxGeometry(5.5, 7, 5.5), bodyMat);
      tower.position.set(0, b.h + 3.5, -b.d * 0.15);
      const roof = new THREE.Mesh(new THREE.ConeGeometry(4.5, 4.2, 4), accentMat);
      roof.rotation.y = Math.PI * 0.25;
      roof.position.set(0, b.h + 9.0, -b.d * 0.15);
      const clockFace = new THREE.Mesh(
        new THREE.CylinderGeometry(1.5, 1.5, 0.3, 14),
        new THREE.MeshStandardMaterial({ color: '#fef9c3', emissive: '#fde047', emissiveIntensity: 0.35 })
      );
      clockFace.rotation.x = Math.PI * 0.5;
      clockFace.position.set(0, b.h + 4.4, -b.d * 0.15 - 2.8);
      const sign = createSignboardMesh('SIN CITY SCHOOL', '#0c2340', '#38bdf8', 14, 2.6);
      sign.position.set(0, 7.6, -b.d * 0.5 - 0.25);
      sign.rotation.y = Math.PI;
      bGroup.add(tower, roof, clockFace, sign);
    } else if (b.roofStyle === 'garage') {
      const bayDoor = new THREE.Mesh(
        new THREE.BoxGeometry(10, 5.2, 0.6),
        new THREE.MeshStandardMaterial({ color: '#0f172a', roughness: 0.5, metalness: 0.4 })
      );
      bayDoor.position.set(0, 2.6, b.d * 0.5 + 0.1);
      const sign = createSignboardMesh('SIN CUSTOMS GARAGE', '#1f0d24', '#f472b6', 15, 2.6);
      sign.position.set(0, 7.2, b.d * 0.5 + 0.35);
      bGroup.add(bayDoor, sign);
    } else if (b.roofStyle === 'church') {
      // St. Jude Sin City Church: Bell Tower, Tall Steeple, Golden Cross, Stained Glass Rose Window & Arched Doors
      const pitchedRoof = new THREE.Mesh(new THREE.ConeGeometry(b.w * 0.66, 5.2, 4), new THREE.MeshStandardMaterial({ color: '#9a3412', roughness: 0.78 }));
      pitchedRoof.rotation.y = Math.PI * 0.25;
      pitchedRoof.position.set(0, b.h + 2.8, 0);
      const bellTower = new THREE.Mesh(new THREE.BoxGeometry(6.2, 11.5, 6.2), marbleMat);
      bellTower.position.set(0, b.h + 5.6, -b.d * 0.26);
      const steeple = new THREE.Mesh(new THREE.ConeGeometry(4.4, 8.2, 4), new THREE.MeshStandardMaterial({ color: '#7c2d12', roughness: 0.7 }));
      steeple.rotation.y = Math.PI * 0.25;
      steeple.position.set(0, b.h + 15.2, -b.d * 0.26);
      const crossV = new THREE.Mesh(new THREE.BoxGeometry(0.42, 4.4, 0.42), goldMat);
      crossV.position.set(0, b.h + 20.6, -b.d * 0.26);
      const crossH = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.42, 0.42), goldMat);
      crossH.position.set(0, b.h + 21.4, -b.d * 0.26);
      // North-facing entrance (faces Ocean Blvd z = 24)
      const roseWindow = createStainedGlassMesh(2.4);
      roseWindow.position.set(0, 9.2, -b.d * 0.5 - 0.15);
      roseWindow.rotation.y = Math.PI;
      const churchDoor = new THREE.Mesh(new THREE.BoxGeometry(4.2, 5.4, 0.5), woodMat);
      churchDoor.position.set(0, 2.7, -b.d * 0.5 - 0.15);
      const steps = new THREE.Mesh(new THREE.BoxGeometry(8.5, 0.7, 2.6), marbleMat);
      steps.position.set(0, 0.35, -b.d * 0.5 - 1.3);
      const sign = createSignboardMesh('ST. JUDE CHURCH', '#1e1326', '#fde047', 14, 2.5);
      sign.position.set(0, 12.6, -b.d * 0.5 - 0.28);
      sign.rotation.y = Math.PI;
      bGroup.add(pitchedRoof, bellTower, steeple, crossV, crossH, roseWindow, churchDoor, steps, sign);
    } else if (b.roofStyle === 'market') {
      // Sin City Public Market: Sloped terracotta market roof + 4 colorful vendor stalls + fruit crates on North plaza!
      const roof = new THREE.Mesh(
        new THREE.BoxGeometry(b.w + 2.2, 1.1, b.d + 2.2),
        new THREE.MeshStandardMaterial({ color: '#047857', roughness: 0.72 })
      );
      roof.position.y = b.h + 0.6;
      const sign = createSignboardMesh('SIN CITY MARKET', '#062c22', '#34d399', 15, 2.6);
      sign.position.set(0, 5.8, -b.d * 0.5 - 0.25);
      sign.rotation.y = Math.PI;
      bGroup.add(roof, sign);

      // 4 vibrant sidewalk vendor stalls along the North market entrance
      const stallColors = ['#ef4444', '#0ea5e9', '#f59e0b', '#ec4899'];
      stallColors.forEach((col, idx) => {
        const sx = -7.5 + idx * 5.0;
        const sz = -b.d * 0.5 - 2.3;
        const canopy = new THREE.Mesh(
          new THREE.BoxGeometry(3.8, 0.25, 2.8),
          new THREE.MeshStandardMaterial({ color: col, roughness: 0.65 })
        );
        canopy.position.set(sx, 2.65, sz);
        canopy.rotation.x = -0.14;
        const counter = new THREE.Mesh(new THREE.BoxGeometry(3.5, 1.05, 1.4), woodMat);
        counter.position.set(sx, 0.55, sz);
        const crate = new THREE.Mesh(
          new THREE.BoxGeometry(1.1, 0.55, 0.9),
          new THREE.MeshStandardMaterial({ color: idx % 2 === 0 ? '#facc15' : '#4ade80', roughness: 0.8 })
        );
        crate.position.set(sx - 0.6, 1.32, sz);
        const crate2 = new THREE.Mesh(
          new THREE.BoxGeometry(1.1, 0.55, 0.9),
          new THREE.MeshStandardMaterial({ color: '#fb7185', roughness: 0.8 })
        );
        crate2.position.set(sx + 0.7, 1.32, sz);
        bGroup.add(canopy, counter, crate, crate2);
      });
    } else if (b.roofStyle === 'precinct') {
      // Sin City Police Department Precinct 4 HQ
      const blueMat = new THREE.MeshStandardMaterial({
        color: '#2563eb',
        emissive: '#1d4ed8',
        emissiveIntensity: 0.95,
        roughness: 0.2,
      });
      const globeL = new THREE.Mesh(new THREE.SphereGeometry(0.55, 10, 8), blueMat);
      globeL.position.set(b.w * 0.5 + 0.6, 4.2, -3.5);
      const globeR = globeL.clone();
      globeR.position.z = 3.5;
      const sign = createSignboardMesh('SIN CITY PD · HQ', '#0f172a', '#60a5fa', 14, 2.6);
      sign.position.set(b.w * 0.5 + 0.3, 8.6, 0);
      sign.rotation.y = Math.PI * 0.5;
      const roofPad = new THREE.Mesh(
        new THREE.CylinderGeometry(5.5, 5.5, 0.2, 20),
        new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.8 })
      );
      roofPad.position.set(0, b.h + 0.85, 0);
      bGroup.add(globeL, globeR, sign, roofPad);
    } else if (b.roofStyle === 'villa') {
      const tileRoof = new THREE.Mesh(
        new THREE.ConeGeometry(b.w * 0.72, 4.4, 4),
        new THREE.MeshStandardMaterial({ color: '#b45309', roughness: 0.78 })
      );
      tileRoof.rotation.y = Math.PI * 0.25;
      tileRoof.position.set(0, b.h + 2.4, 0);
      bGroup.add(tileRoof);
    }

    scene.add(bGroup);
  }

  // === 4. INSTANCED REALISTIC PALM TREES, CURVED-ARM STREETLAMPS & SIDEWALK FURNITURE ===
  const palmSpots: [number, number][] = [];
  for (const rx of ROAD_X_LINES) {
    for (let z = -108; z <= 108; z += 18) {
      if (ROAD_Z_LINES.some((rz) => Math.abs(z - rz) < 11)) continue;
      palmSpots.push([rx - 9.2, z]);
      palmSpots.push([rx + 9.2, z]);
    }
  }
  for (let x = -112; x <= 112; x += 14) {
    palmSpots.push([x, WORLD_HALF_SIZE + 2]);
  }

  const trunkCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(0.22, 2.6, 0.1),
    new THREE.Vector3(0.55, 5.4, 0.2),
    new THREE.Vector3(0.85, 7.6, 0.25),
  ]);
  const trunkGeo = new THREE.TubeGeometry(trunkCurve, 8, 0.22, 7, false);
  const trunkMat = new THREE.MeshStandardMaterial({ color: '#7c5337', roughness: 0.9, metalness: 0.02 });
  const palmTrunks = new THREE.InstancedMesh(trunkGeo, trunkMat, palmSpots.length);
  palmTrunks.castShadow = true;

  const frondShape = new THREE.Shape();
  frondShape.moveTo(0, 0);
  frondShape.quadraticCurveTo(1.2, 0.48, 2.75, -0.35);
  frondShape.quadraticCurveTo(1.4, -0.02, 0, -0.14);
  const singleFrond = new THREE.ExtrudeGeometry(frondShape, {
    depth: 0.34,
    bevelEnabled: false,
    curveSegments: 6,
  });
  singleFrond.translate(0, 0, -0.17);

  const frondParts: THREE.BufferGeometry[] = [];
  for (let f = 0; f < 7; f++) {
    const a = (f / 7) * Math.PI * 2;
    const g = singleFrond.clone();
    g.rotateZ(0.18 + (f % 2) * 0.16);
    g.rotateY(a);
    g.translate(0.85, 7.55, 0.25);
    frondParts.push(g);
  }
  const crownGeo = mergeGeometries(frondParts, false)!;
  frondParts.forEach((g) => g.dispose());
  singleFrond.dispose();

  const crownMat = new THREE.MeshStandardMaterial({
    color: '#22a06b',
    roughness: 0.68,
    metalness: 0.04,
    side: THREE.DoubleSide,
  });
  const palmCrowns = new THREE.InstancedMesh(crownGeo, crownMat, palmSpots.length);

  // Planter stone collars + lush shrubs around palms along sidewalks
  const planterGeo = new THREE.CylinderGeometry(0.95, 1.05, 0.42, 8);
  planterGeo.translate(0, 0.21, 0);
  const planterMat = new THREE.MeshStandardMaterial({ color: '#94a3b8', roughness: 0.88 });
  const palmPlanters = new THREE.InstancedMesh(planterGeo, planterMat, palmSpots.length);

  const tint = new THREE.Color();
  palmSpots.forEach(([px, pz], i) => {
    const s = 0.86 + ((i * 37) % 30) / 100;
    dummy.position.set(px, 0, pz);
    dummy.rotation.set(0, i * 1.35, 0);
    dummy.scale.set(s, s, s);
    dummy.updateMatrix();
    palmTrunks.setMatrixAt(i, dummy.matrix);
    palmCrowns.setMatrixAt(i, dummy.matrix);

    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    palmPlanters.setMatrixAt(i, dummy.matrix);

    tint.setHSL(0.38 + ((i % 5) - 2) * 0.015, 0.64, 0.36 + (i % 3) * 0.04);
    palmCrowns.setColorAt(i, tint);
  });
  palmTrunks.computeBoundingSphere();
  palmCrowns.computeBoundingSphere();
  palmPlanters.computeBoundingSphere();
  scene.add(palmTrunks, palmCrowns, palmPlanters);

  // Realistic Overhanging Streetlamps + Sidewalk Benches + Fire Hydrants (InstancedMesh)
  const lampSpots: [number, number][] = [];
  const benchSpots: [number, number][] = [];
  const hydrantSpots: [number, number][] = [];
  for (const rz of ROAD_Z_LINES) {
    for (let x = -104; x <= 104; x += 26) {
      if (ROAD_X_LINES.some((rx) => Math.abs(x - rx) < 11)) continue;
      lampSpots.push([x, rz - 8.5]);
      benchSpots.push([x + 4.2, rz - 9.2]);
      hydrantSpots.push([x - 4.2, rz + 8.3]);
    }
  }

  const poleVert = new THREE.CylinderGeometry(0.08, 0.13, 6.4, 8);
  poleVert.translate(0, 3.2, 0);
  const poleArm = new THREE.CylinderGeometry(0.055, 0.07, 2.0, 6);
  poleArm.rotateX(Math.PI * 0.5);
  poleArm.translate(0, 6.3, 0.95);
  const fullLampGeo = mergeGeometries([poleVert, poleArm], false)!;
  poleVert.dispose();
  poleArm.dispose();
  const poleMat = new THREE.MeshStandardMaterial({ color: '#334155', roughness: 0.38, metalness: 0.82 });
  const lampPoles = new THREE.InstancedMesh(fullLampGeo, poleMat, lampSpots.length);

  const bulbGeo = new THREE.BoxGeometry(0.55, 0.16, 0.9);
  bulbGeo.translate(0, 6.22, 1.85);
  const bulbMat = new THREE.MeshStandardMaterial({
    color: '#fef3c7',
    emissive: '#fbbf24',
    emissiveIntensity: 1.5,
    roughness: 0.15,
  });
  const lampBulbs = new THREE.InstancedMesh(bulbGeo, bulbMat, lampSpots.length);

  const benchSeat = new THREE.BoxGeometry(2.1, 0.14, 0.65);
  benchSeat.translate(0, 0.52, 0);
  const benchBack = new THREE.BoxGeometry(2.1, 0.55, 0.12);
  benchBack.translate(0, 0.82, -0.28);
  const benchGeo = mergeGeometries([benchSeat, benchBack], false)!;
  benchSeat.dispose();
  benchBack.dispose();
  const benches = new THREE.InstancedMesh(benchGeo, woodMat, benchSpots.length);

  const hydGeo = new THREE.CylinderGeometry(0.16, 0.19, 0.82, 8);
  hydGeo.translate(0, 0.41, 0);
  const hydMat = new THREE.MeshStandardMaterial({ color: '#dc2626', roughness: 0.35, metalness: 0.4 });
  const hydrants = new THREE.InstancedMesh(hydGeo, hydMat, hydrantSpots.length);

  lampSpots.forEach(([lx, lz], i) => {
    dummy.position.set(lx, 0, lz);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    lampPoles.setMatrixAt(i, dummy.matrix);
    lampBulbs.setMatrixAt(i, dummy.matrix);
  });
  benchSpots.forEach(([bx, bz], i) => {
    dummy.position.set(bx, 0, bz);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    benches.setMatrixAt(i, dummy.matrix);
  });
  hydrantSpots.forEach(([hx, hz], i) => {
    dummy.position.set(hx, 0, hz);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    hydrants.setMatrixAt(i, dummy.matrix);
  });

  lampPoles.computeBoundingSphere();
  lampBulbs.computeBoundingSphere();
  benches.computeBoundingSphere();
  hydrants.computeBoundingSphere();
  scene.add(lampPoles, lampBulbs, benches, hydrants);

  // === 5. GLOWING INTERACTION ZONE RINGS FOR LANDMARKS ===
  const landmarkRings = new Map<string, THREE.Mesh>();
  for (const lm of CITY_LANDMARKS) {
    const ringGeo = new THREE.RingGeometry(lm.radius * 0.46, lm.radius * 0.6, 28);
    const ringMat = new THREE.MeshBasicMaterial({
      color: lm.color,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.78,
      depthWrite: false,
    });
    const ring = new THREE.Mesh(ringGeo, ringMat);
    ring.rotation.x = -Math.PI * 0.5;
    ring.position.set(lm.x, 0.08, lm.z);
    scene.add(ring);
    landmarkRings.set(lm.id, ring);

    const beamMat = new THREE.MeshBasicMaterial({
      color: lm.color,
      transparent: true,
      opacity: 0.14,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    const beam = new THREE.Mesh(
      new THREE.CylinderGeometry(lm.radius * 0.34, lm.radius * 0.46, 8.5, 14, 1, true),
      beamMat
    );
    beam.position.set(lm.x, 4.25, lm.z);
    scene.add(beam);
  }

  // === 6. DYNAMIC GPS WAYPOINT BEAM (GUIDES PLAYER TO ACTIVE OBJECTIVE / DROP / CHECKPOINT) ===
  const waypointGroup = new THREE.Group();
  const wpRingMat = new THREE.MeshBasicMaterial({
    color: '#facc15',
    side: THREE.DoubleSide,
    transparent: true,
    opacity: 0.92,
    depthWrite: false,
  });
  const wpRing = new THREE.Mesh(new THREE.RingGeometry(2.2, 3.0, 28), wpRingMat);
  wpRing.rotation.x = -Math.PI * 0.5;
  wpRing.position.y = 0.14;

  const wpBeamMat = new THREE.MeshBasicMaterial({
    color: '#facc15',
    transparent: true,
    opacity: 0.24,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const wpBeam = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 2.6, 38, 16, 1, true), wpBeamMat);
  wpBeam.position.y = 19;

  const wpChevron = new THREE.Mesh(
    new THREE.ConeGeometry(1.4, 2.6, 4),
    new THREE.MeshBasicMaterial({ color: '#fef08a' })
  );
  wpChevron.rotation.x = Math.PI;
  wpChevron.position.y = 6.2;

  waypointGroup.add(wpRing, wpBeam, wpChevron);
  waypointGroup.visible = false;
  scene.add(waypointGroup);

  const setWaypointTarget = (x: number, z: number, colorHex: string, visible: boolean) => {
    waypointGroup.visible = visible;
    if (!visible) return;
    waypointGroup.position.set(x, 0, z);
    wpRingMat.color.set(colorHex);
    wpBeamMat.color.set(colorHex);
    (wpChevron.material as THREE.MeshBasicMaterial).color.set(colorHex);
  };

  // === 6B. ROAD-PAINTED ANIMATED GPS ARROW PATH (CHEVRONS + ROAD RIBBON ON ASPHALT) ===
  const roadPathGroup = new THREE.Group();
  roadPathGroup.visible = false;
  scene.add(roadPathGroup);

  const chevronShape = new THREE.Shape();
  // Shape space: -Y maps to +Z after rotateX(-Math.PI/2), so tip at (0, -1.55) points along +Z
  chevronShape.moveTo(0, -1.55);
  chevronShape.lineTo(1.55, 0.35);
  chevronShape.lineTo(0.82, 0.65);
  chevronShape.lineTo(0, -0.32);
  chevronShape.lineTo(-0.82, 0.65);
  chevronShape.lineTo(-1.55, 0.35);
  chevronShape.closePath();

  const chevronGeo = new THREE.ShapeGeometry(chevronShape);
  chevronGeo.rotateX(-Math.PI * 0.5);

  const CHEVRON_POOL_COUNT = 54;
  const chevronMeshes: { mesh: THREE.Mesh; mat: THREE.MeshBasicMaterial }[] = [];
  for (let i = 0; i < CHEVRON_POOL_COUNT; i++) {
    const mat = new THREE.MeshBasicMaterial({
      color: '#fde047',
      transparent: true,
      opacity: 0.9,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
    });
    const mesh = new THREE.Mesh(chevronGeo, mat);
    mesh.visible = false;
    roadPathGroup.add(mesh);
    chevronMeshes.push({ mesh, mat });
  }

  const RIBBON_POOL_COUNT = 16;
  const ribbonGeo = new THREE.PlaneGeometry(1.45, 1);
  ribbonGeo.rotateX(-Math.PI * 0.5);
  const ribbonMat = new THREE.MeshBasicMaterial({
    color: '#fde047',
    transparent: true,
    opacity: 0.26,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -1,
  });
  const ribbonMeshes: THREE.Mesh[] = [];
  for (let i = 0; i < RIBBON_POOL_COUNT; i++) {
    const mesh = new THREE.Mesh(ribbonGeo, ribbonMat);
    mesh.visible = false;
    roadPathGroup.add(mesh);
    ribbonMeshes.push(mesh);
  }

  const updateRoadPath = (
    points: RoadPoint[],
    elapsedTime: number,
    colorHex: string,
    visible: boolean
  ) => {
    if (!visible || points.length < 2) {
      roadPathGroup.visible = false;
      return;
    }
    roadPathGroup.visible = true;
    ribbonMat.color.set(colorHex);

    // Hide all pooled meshes first
    for (let i = 0; i < RIBBON_POOL_COUNT; i++) ribbonMeshes[i].visible = false;
    for (let i = 0; i < CHEVRON_POOL_COUNT; i++) chevronMeshes[i].mesh.visible = false;

    const spacing = 5.4;
    const scrollPhase = (elapsedTime * 7.2) % spacing;
    let chevronIdx = 0;
    let ribbonIdx = 0;
    let cumulativeDist = 0;

    for (let s = 0; s < points.length - 1; s++) {
      const a = points[s];
      const b = points[s + 1];
      const dx = b.x - a.x;
      const dz = b.z - a.z;
      const segLen = Math.hypot(dx, dz);
      if (segLen < 0.8) continue;

      const yaw = Math.atan2(dx, dz);

      // Lay translucent glowing road ribbon along the segment
      if (ribbonIdx < RIBBON_POOL_COUNT) {
        const rib = ribbonMeshes[ribbonIdx++];
        rib.visible = true;
        rib.position.set((a.x + b.x) * 0.5, 0.08, (a.z + b.z) * 0.5);
        rib.rotation.y = yaw;
        rib.scale.set(1, 1, segLen);
      }

      // March forward-flowing glowing chevron arrows along the road segment
      let offset = scrollPhase - (cumulativeDist % spacing);
      if (offset < 0) offset += spacing;
      for (let d = offset; d <= segLen - 0.8 && chevronIdx < CHEVRON_POOL_COUNT; d += spacing) {
        const totalD = cumulativeDist + d;
        // Skip right under the player's feet (< 2.4m) so arrows guide cleanly ahead
        if (totalD < 2.4) continue;
        const t = d / segLen;
        const slot = chevronMeshes[chevronIdx++];
        slot.mesh.visible = true;
        slot.mesh.position.set(a.x + dx * t, 0.11, a.z + dz * t);
        slot.mesh.rotation.y = yaw;
        const wave = 0.5 + 0.5 * Math.sin(elapsedTime * 5.2 - totalD * 0.32);
        slot.mat.color.set(colorHex);
        slot.mat.opacity = 0.58 + wave * 0.38;
        const scale = 0.94 + wave * 0.14;
        slot.mesh.scale.set(scale, 1, scale);
      }

      cumulativeDist += segLen;
    }
  };

  // === 7. UNLOCKABLE DISTRICT BARRIER GATES (ALL BLOCKS OPEN BY DEFAULT) ===
  const barrierGroups = new Map<string, { group: THREE.Group; district: DistrictId }>();
  const stripeMat = new THREE.MeshStandardMaterial({
    color: '#ef4444',
    emissive: '#dc2626',
    emissiveIntensity: 0.65,
    roughness: 0.4,
  });
  const concreteMat = new THREE.MeshStandardMaterial({ color: '#cbd5e1', roughness: 0.85 });

  for (const gate of DISTRICT_BARRIERS) {
    const group = new THREE.Group();
    group.position.set(gate.x, 0, gate.z);

    const isHorizontal = gate.w > gate.d;
    const span = isHorizontal ? gate.w : gate.d;
    const bar = new THREE.Mesh(
      new THREE.BoxGeometry(isHorizontal ? span : 0.9, 1.35, isHorizontal ? 0.9 : span),
      concreteMat
    );
    bar.position.y = 0.68;
    group.add(bar);

    const laser = new THREE.Mesh(
      new THREE.BoxGeometry(isHorizontal ? span : 0.25, 0.35, isHorizontal ? 0.25 : span),
      stripeMat
    );
    laser.position.y = 2.1;
    group.add(laser);

    const postGeo = new THREE.CylinderGeometry(0.28, 0.34, 3.2, 8);
    const p1 = new THREE.Mesh(postGeo, concreteMat);
    const p2 = new THREE.Mesh(postGeo, concreteMat);
    if (isHorizontal) {
      p1.position.set(-span * 0.46, 1.6, 0);
      p2.position.set(span * 0.46, 1.6, 0);
    } else {
      p1.position.set(0, 1.6, -span * 0.46);
      p2.position.set(0, 1.6, span * 0.46);
    }
    group.add(p1, p2);

    scene.add(group);
    barrierGroups.set(gate.id, { group, district: gate.unlocksDistrict });
  }

  const updateDistrictGates = (unlocked: DistrictId[]) => {
    const set = new Set(unlocked);
    barrierGroups.forEach(({ group, district }) => {
      group.visible = !set.has(district);
    });
  };

  const animateWorld = (time: number) => {
    textures.oceanMap.offset.x = (time * 0.015) % 1;
    textures.oceanMap.offset.y = (time * 0.008) % 1;
    landmarkRings.forEach((ring, idx) => {
      const phase = idx.length * 0.5;
      const pulse = 1 + Math.sin(time * 3.0 + phase) * 0.08;
      ring.scale.set(pulse, pulse, 1);
    });
    if (waypointGroup.visible) {
      wpChevron.position.y = 6.2 + Math.sin(time * 4.5) * 0.65;
      wpChevron.rotation.y = time * 2.2;
      const s = 1 + Math.sin(time * 4.0) * 0.1;
      wpRing.scale.set(s, s, 1);
    }
    yachts.forEach((y, i) => {
      y.position.y = -0.05 + Math.sin(time * 1.4 + i * 1.7) * 0.14;
      y.rotation.z = Math.sin(time * 1.1 + i) * 0.035;
    });
  };

  return {
    root,
    landmarkRings,
    barrierGroups,
    oceanMesh,
    waypointGroup,
    setWaypointTarget,
    updateRoadPath,
    updateDistrictGates,
    animateWorld,
  };
}
