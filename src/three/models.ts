import * as THREE from 'three';
import type { CarCustomization, RimStyle, SpoilerStyle, WeaponId } from '../game/types';

export interface CharacterRig {
  root: THREE.Group;
  bodyGroup: THREE.Group;
  pelvis: THREE.Group;
  spine: THREE.Group;
  headGroup: THREE.Group;
  leftHip: THREE.Group;
  leftKnee: THREE.Group;
  rightHip: THREE.Group;
  rightKnee: THREE.Group;
  leftShoulder: THREE.Group;
  leftElbow: THREE.Group;
  rightShoulder: THREE.Group;
  rightElbow: THREE.Group;
  weaponMount: THREE.Group;
  hitFlashMaterials: THREE.MeshStandardMaterial[];
  setWeapon: (weapon: WeaponId) => void;
  setHitFlash: (active: boolean) => void;
}

export interface HumanAnimParams {
  time: number;
  walkPhase: number;
  moveRatio: number; // 0 = idle, 0.65 = walk, 1.0 = sprint
  airborne: boolean;
  aiming: boolean;
  meleeSwingTimer: number;
  recoilKick: number;
  squashY?: number;
}

export interface CharacterPalette {
  skin: string;
  shirt: string;
  pants: string;
  hair: string;
  accent?: string;
  hasSunglasses?: boolean;
  hasHat?: 'cap' | 'panama' | 'helmet' | 'bandana' | 'none';
  scale?: number;
  isFemale?: boolean;
}

// Shared anatomically contoured human geometries built once via SplineCurve + LatheGeometry
// Smooth 18-segment organic profiles — zero blocky cubes, zero carved facets, zero pill seams.
interface HumanGeoCache {
  maleTorso: THREE.LatheGeometry;
  femaleTorso: THREE.LatheGeometry;
  malePelvis: THREE.LatheGeometry;
  femalePelvis: THREE.LatheGeometry;
  thigh: THREE.LatheGeometry;
  shin: THREE.LatheGeometry;
  upperArm: THREE.LatheGeometry;
  forearm: THREE.LatheGeometry;
  head: THREE.LatheGeometry;
  neck: THREE.LatheGeometry;
  hairCap: THREE.LatheGeometry;
  foot: THREE.LatheGeometry;
}

let _humanGeos: HumanGeoCache | null = null;

function makeSmoothLathe(
  controlPoints: [number, number][],
  radialSegments = 18,
  splineSamples = 20,
  scaleX = 1,
  scaleZ = 1
): THREE.LatheGeometry {
  const curve = new THREE.SplineCurve(controlPoints.map(([r, y]) => new THREE.Vector2(r, y)));
  const sampled = curve.getPoints(splineSamples);
  // Ensure closed poles if endpoints are near axis
  const geo = new THREE.LatheGeometry(sampled, radialSegments);
  if (scaleX !== 1 || scaleZ !== 1) {
    geo.scale(scaleX, 1, scaleZ);
  }
  geo.computeVertexNormals();
  return geo;
}

function getHumanGeometries(): HumanGeoCache {
  if (_humanGeos) return _humanGeos;

  // Male athletic upper torso: waist (y=0) -> ribs -> broad chest/pectorals -> clavicles -> trapezius (y=0.55)
  const maleTorso = makeSmoothLathe(
    [
      [0.004, 0.0],
      [0.145, 0.02],
      [0.155, 0.12],
      [0.185, 0.26],
      [0.215, 0.39],
      [0.222, 0.46],
      [0.165, 0.525],
      [0.072, 0.555],
      [0.004, 0.56],
    ],
    20,
    22,
    1.16,
    0.66
  );

  // Female contoured upper torso: slender waist -> ribcage -> sculpted upper chest -> slender shoulders
  const femaleTorso = makeSmoothLathe(
    [
      [0.004, 0.0],
      [0.122, 0.02],
      [0.118, 0.13],
      [0.152, 0.25],
      [0.184, 0.36],
      [0.178, 0.45],
      [0.135, 0.515],
      [0.062, 0.545],
      [0.004, 0.55],
    ],
    20,
    22,
    1.08,
    0.68
  );

  // Male pelvis & hips
  const malePelvis = makeSmoothLathe(
    [
      [0.004, -0.11],
      [0.138, -0.07],
      [0.168, 0.01],
      [0.162, 0.09],
      [0.148, 0.14],
      [0.004, 0.15],
    ],
    18,
    16,
    1.12,
    0.72
  );

  // Female contoured hips/pelvis
  const femalePelvis = makeSmoothLathe(
    [
      [0.004, -0.11],
      [0.152, -0.06],
      [0.184, 0.02],
      [0.164, 0.095],
      [0.126, 0.14],
      [0.004, 0.15],
    ],
    18,
    16,
    1.14,
    0.74
  );

  // Anatomical thigh: y=0 (hip socket) down to y=-0.44 (knee center) — wide quad tapering smoothly to knee
  const thigh = makeSmoothLathe(
    [
      [0.004, 0.03],
      [0.088, 0.0],
      [0.092, -0.09],
      [0.084, -0.22],
      [0.072, -0.34],
      [0.061, -0.43],
      [0.004, -0.455],
    ],
    16,
    18,
    0.96,
    1.06
  );

  // Anatomical shin/calf: y=0 (knee) -> gastrocnemius calf curve -> slender ankle (y=-0.42)
  const shin = makeSmoothLathe(
    [
      [0.004, 0.02],
      [0.058, 0.0],
      [0.067, -0.11],
      [0.063, -0.2],
      [0.049, -0.31],
      [0.039, -0.4],
      [0.004, -0.425],
    ],
    16,
    18,
    0.94,
    1.04
  );

  // Anatomical upper arm: y=0 (deltoid shoulder) -> bicep/tricep swell -> elbow (y=-0.30)
  const upperArm = makeSmoothLathe(
    [
      [0.004, 0.03],
      [0.064, 0.0],
      [0.059, -0.08],
      [0.056, -0.18],
      [0.047, -0.28],
      [0.004, -0.31],
    ],
    14,
    16,
    0.95,
    1.02
  );

  // Anatomical forearm: y=0 (elbow) -> brachioradialis swell -> slender wrist (y=-0.27)
  const forearm = makeSmoothLathe(
    [
      [0.004, 0.02],
      [0.046, 0.0],
      [0.05, -0.065],
      [0.043, -0.15],
      [0.033, -0.25],
      [0.004, -0.275],
    ],
    14,
    16,
    0.96,
    0.92
  );

  // Anatomically proportioned human head: chin (y=0.07) -> jaw -> cheeks -> temples -> rounded cranium (y=0.35)
  const head = makeSmoothLathe(
    [
      [0.004, 0.075],
      [0.058, 0.088],
      [0.094, 0.13],
      [0.118, 0.195],
      [0.125, 0.255],
      [0.118, 0.308],
      [0.082, 0.345],
      [0.004, 0.36],
    ],
    20,
    22,
    0.92,
    1.06
  );

  // Realistic human neck flaring gently into shoulders/trapezius
  const neck = makeSmoothLathe(
    [
      [0.078, -0.02],
      [0.062, 0.03],
      [0.057, 0.08],
      [0.059, 0.12],
    ],
    14,
    10,
    1.0,
    0.98
  );

  // Contoured scalp hair cap that hugs the natural head silhouette
  const hairCap = makeSmoothLathe(
    [
      [0.122, 0.21],
      [0.134, 0.265],
      [0.132, 0.32],
      [0.096, 0.362],
      [0.004, 0.376],
    ],
    18,
    14,
    0.96,
    1.1
  );

  // Contoured sneaker/shoe profile (rotated horizontally)
  const foot = makeSmoothLathe(
    [
      [0.004, -0.065],
      [0.044, -0.05],
      [0.052, 0.02],
      [0.048, 0.11],
      [0.034, 0.175],
      [0.004, 0.195],
    ],
    14,
    14,
    1.02,
    0.68
  );
  foot.rotateX(Math.PI * 0.5);
  foot.computeVertexNormals();

  _humanGeos = {
    maleTorso,
    femaleTorso,
    malePelvis,
    femalePelvis,
    thigh,
    shin,
    upperArm,
    forearm,
    head,
    neck,
    hairCap,
    foot,
  };
  return _humanGeos;
}

function makeWeaponMesh(weapon: WeaponId): THREE.Group {
  const g = new THREE.Group();
  const darkMetal = new THREE.MeshStandardMaterial({
    color: '#1e293b',
    roughness: 0.28,
    metalness: 0.86,
  });
  const woodOrGrip = new THREE.MeshStandardMaterial({
    color: '#78350f',
    roughness: 0.72,
    metalness: 0.08,
  });
  const steelMat = new THREE.MeshStandardMaterial({
    color: '#94a3b8',
    roughness: 0.22,
    metalness: 0.9,
  });

  if (weapon === 'fists') {
    const batPts = [
      new THREE.Vector2(0.016, 0),
      new THREE.Vector2(0.02, 0.22),
      new THREE.Vector2(0.042, 0.65),
      new THREE.Vector2(0.038, 0.8),
      new THREE.Vector2(0.005, 0.83),
    ];
    const bat = new THREE.Mesh(new THREE.LatheGeometry(batPts, 12), woodOrGrip);
    bat.rotation.x = Math.PI * 0.44;
    bat.position.set(0, 0.0, 0.02);
    g.add(bat);
    return g;
  }

  if (weapon === 'pistol') {
    const slide = new THREE.Mesh(new THREE.BoxGeometry(0.048, 0.068, 0.26), darkMetal);
    slide.position.set(0, 0.03, 0.13);
    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.08, 10), steelMat);
    barrel.rotation.x = Math.PI * 0.5;
    barrel.position.set(0, 0.035, 0.27);
    const grip = new THREE.Mesh(new THREE.BoxGeometry(0.042, 0.13, 0.068), woodOrGrip);
    grip.position.set(0, -0.05, 0.04);
    grip.rotation.x = -0.24;
    g.add(slide, barrel, grip);
    return g;
  }

  if (weapon === 'smg') {
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.068, 0.095, 0.42), darkMetal);
    body.position.set(0, 0.025, 0.2);
    const mag = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.21, 0.06), darkMetal);
    mag.position.set(0, -0.11, 0.22);
    mag.rotation.x = 0.15;
    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.24, 10), steelMat);
    barrel.rotation.x = Math.PI * 0.5;
    barrel.position.set(0, 0.03, 0.48);
    g.add(body, mag, barrel);
    return g;
  }

  if (weapon === 'shotgun') {
    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.72, 12), darkMetal);
    barrel.rotation.x = Math.PI * 0.5;
    barrel.position.set(0, 0.04, 0.36);
    const underTube = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.52, 10), steelMat);
    underTube.rotation.x = Math.PI * 0.5;
    underTube.position.set(0, 0.005, 0.34);
    const pump = new THREE.Mesh(new THREE.CapsuleGeometry(0.03, 0.16, 4, 10), woodOrGrip);
    pump.rotation.x = Math.PI * 0.5;
    pump.position.set(0, 0.0, 0.42);
    const stock = new THREE.Mesh(new THREE.BoxGeometry(0.058, 0.1, 0.28), woodOrGrip);
    stock.position.set(0, -0.015, -0.04);
    g.add(barrel, underTube, pump, stock);
    return g;
  }

  // Sin Assault Carbine
  const receiver = new THREE.Mesh(new THREE.BoxGeometry(0.072, 0.1, 0.58), darkMetal);
  receiver.position.set(0, 0.03, 0.28);
  const accentMat = new THREE.MeshStandardMaterial({
    color: '#f43f5e',
    emissive: '#f43f5e',
    emissiveIntensity: 0.45,
    roughness: 0.25,
    metalness: 0.7,
  });
  const optic = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.14, 10), accentMat);
  optic.rotation.x = Math.PI * 0.5;
  optic.position.set(0, 0.1, 0.24);
  const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.32, 10), steelMat);
  barrel.rotation.x = Math.PI * 0.5;
  barrel.position.set(0, 0.035, 0.68);
  const mag = new THREE.Mesh(new THREE.BoxGeometry(0.044, 0.22, 0.075), darkMetal);
  mag.position.set(0, -0.11, 0.3);
  mag.rotation.x = 0.24;
  g.add(receiver, optic, barrel, mag);
  return g;
}

/**
 * Builds an organically contoured, anatomically proportioned 3D human character rig
 * with smooth SplineCurve LatheGeometry limbs/torso/head and full multi-joint articulation
 * (Pelvis -> Spine -> Neck/Head + Hip->Knee->Ankle legs + Shoulder->Elbow->Wrist arms).
 */
export function buildCartoonCharacter(
  palette: CharacterPalette,
  contactShadowMap: THREE.Texture
): CharacterRig {
  const geos = getHumanGeometries();
  const root = new THREE.Group();
  const bodyGroup = new THREE.Group();
  root.add(bodyGroup);

  const scale = palette.scale ?? 1.0;
  bodyGroup.scale.setScalar(scale);

  // Soft contact shadow disc grounded at y = 0.02
  const shadowMat = new THREE.MeshBasicMaterial({
    map: contactShadowMap,
    transparent: true,
    depthWrite: false,
    opacity: 0.5,
  });
  const shadowDisc = new THREE.Mesh(new THREE.CircleGeometry(0.58 * scale, 18), shadowMat);
  shadowDisc.rotation.x = -Math.PI * 0.5;
  shadowDisc.position.y = 0.02;
  root.add(shadowDisc);

  const skinMat = new THREE.MeshStandardMaterial({ color: palette.skin, roughness: 0.54, metalness: 0.02 });
  const shirtMat = new THREE.MeshStandardMaterial({ color: palette.shirt, roughness: 0.72, metalness: 0.05 });
  const pantsMat = new THREE.MeshStandardMaterial({ color: palette.pants, roughness: 0.82, metalness: 0.04 });
  const hairMat = new THREE.MeshStandardMaterial({ color: palette.hair, roughness: 0.48, metalness: 0.1 });
  const shoeMat = new THREE.MeshStandardMaterial({ color: '#f1f5f9', roughness: 0.45, metalness: 0.1 });
  const soleMat = new THREE.MeshStandardMaterial({ color: '#18181b', roughness: 0.88, metalness: 0.05 });
  const accentMat = new THREE.MeshStandardMaterial({
    color: palette.accent ?? '#fbbf24',
    roughness: 0.42,
    metalness: 0.22,
  });
  const leatherMat = new THREE.MeshStandardMaterial({ color: '#1c1917', roughness: 0.48, metalness: 0.22 });
  const lipMat = new THREE.MeshStandardMaterial({
    color: palette.isFemale ? '#be4b5c' : '#a96a5b',
    roughness: 0.45,
    metalness: 0.02,
  });

  const hitFlashMaterials = [skinMat, shirtMat, pantsMat];

  // === 1. PELVIS ROOT (y = 0.92 — natural 7.5-head human hip height) ===
  const pelvis = new THREE.Group();
  pelvis.position.set(0, 0.92, 0);
  bodyGroup.add(pelvis);

  const pelvisMesh = new THREE.Mesh(palette.isFemale ? geos.femalePelvis : geos.malePelvis, pantsMat);
  pelvisMesh.castShadow = true;
  pelvis.add(pelvisMesh);

  // Fitted belt & brushed buckle
  const belt = new THREE.Mesh(new THREE.TorusGeometry(palette.isFemale ? 0.145 : 0.16, 0.02, 10, 22), leatherMat);
  belt.rotation.x = Math.PI * 0.5;
  belt.scale.set(1.1, 0.72, 1);
  belt.position.y = 0.11;
  const buckle = new THREE.Mesh(
    new THREE.BoxGeometry(0.06, 0.04, 0.024),
    new THREE.MeshStandardMaterial({ color: '#fbbf24', roughness: 0.22, metalness: 0.9 })
  );
  buckle.position.set(0, 0.11, 0.125);
  pelvis.add(belt, buckle);

  // === 2. ARTICULATED ANATOMICAL LEGS (Hip -> Sculpted Thigh -> Knee -> Sculpted Calf -> Shoe) ===
  const hipSpacing = palette.isFemale ? 0.108 : 0.112;
  const buildLeg = (side: -1 | 1) => {
    const hip = new THREE.Group();
    hip.position.set(side * hipSpacing, -0.02, 0);
    pelvis.add(hip);

    const thigh = new THREE.Mesh(geos.thigh, pantsMat);
    if (palette.isFemale) thigh.scale.set(0.95, 1.0, 0.95);
    thigh.castShadow = true;
    hip.add(thigh);

    const knee = new THREE.Group();
    knee.position.set(0, -0.435, 0);
    hip.add(knee);

    const kneeBlend = new THREE.Mesh(new THREE.SphereGeometry(0.059, 12, 10), pantsMat);
    knee.add(kneeBlend);

    const shin = new THREE.Mesh(geos.shin, pantsMat);
    if (palette.isFemale) shin.scale.set(0.92, 1.0, 0.92);
    shin.castShadow = true;
    knee.add(shin);

    // Subtle skin ankle cuff + contoured sneaker/shoe
    const ankle = new THREE.Mesh(new THREE.CylinderGeometry(0.037, 0.036, 0.05, 12), skinMat);
    ankle.position.y = -0.42;
    knee.add(ankle);

    const footGroup = new THREE.Group();
    footGroup.position.set(0, -0.445, 0.02);
    const shoeUpper = new THREE.Mesh(geos.foot, shoeMat);
    shoeUpper.position.y = 0.015;
    shoeUpper.castShadow = true;
    const shoeSole = new THREE.Mesh(geos.foot, soleMat);
    shoeSole.scale.set(1.04, 0.36, 1.03);
    shoeSole.position.y = -0.014;
    footGroup.add(shoeUpper, shoeSole);
    knee.add(footGroup);

    return { hip, knee };
  };

  const leftLeg = buildLeg(-1);
  const rightLeg = buildLeg(1);

  // === 3. ARTICULATED SPINE & ANATOMICAL SCULPTED TORSO ===
  const spine = new THREE.Group();
  spine.position.set(0, 0.125, 0);
  pelvis.add(spine);

  const torsoMesh = new THREE.Mesh(palette.isFemale ? geos.femaleTorso : geos.maleTorso, shirtMat);
  torsoMesh.castShadow = true;
  spine.add(torsoMesh);

  // Layered open-shirt V-neck undershirt + smooth collar contour
  const innerShirt = new THREE.Mesh(
    new THREE.CylinderGeometry(0.068, 0.058, 0.42, 14),
    accentMat
  );
  innerShirt.scale.set(1.05, 1.0, 0.55);
  innerShirt.position.set(0, 0.28, palette.isFemale ? 0.095 : 0.112);
  spine.add(innerShirt);

  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.09, 0.02, 10, 18, Math.PI * 1.45), shirtMat);
  collar.rotation.x = Math.PI * 0.52;
  collar.rotation.z = Math.PI * 0.78;
  collar.position.set(0, 0.535, 0.005);
  spine.add(collar);

  // === 4. ANATOMICAL NECK & SCULPTED REALISTIC HEAD ===
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 0.555, 0);
  spine.add(headGroup);

  const neck = new THREE.Mesh(geos.neck, skinMat);
  if (palette.isFemale) neck.scale.set(0.86, 1.02, 0.86);
  headGroup.add(neck);

  // Single seamless anatomically contoured head mesh (chin -> jaw -> cheeks -> cranium)
  const headMesh = new THREE.Mesh(geos.head, skinMat);
  if (palette.isFemale) headMesh.scale.set(0.94, 0.97, 0.95);
  headMesh.castShadow = true;
  headGroup.add(headMesh);

  // Subtle sculpted nose bridge, soft lips, and anatomical ears
  const nose = new THREE.Mesh(new THREE.CapsuleGeometry(0.012, 0.032, 6, 8), skinMat);
  nose.rotation.x = -0.22;
  nose.position.set(0, 0.21, 0.128);
  const mouth = new THREE.Mesh(new THREE.CapsuleGeometry(0.007, 0.03, 6, 8), lipMat);
  mouth.rotation.z = Math.PI * 0.5;
  mouth.position.set(0, 0.148, 0.112);
  const earL = new THREE.Mesh(new THREE.SphereGeometry(0.025, 10, 8), skinMat);
  earL.scale.set(0.45, 1.15, 0.72);
  earL.position.set(-0.114, 0.215, -0.006);
  const earR = earL.clone();
  earR.position.x = 0.114;
  headGroup.add(nose, mouth, earL, earR);

  // Contoured natural hairstyle (smooth scalp + swept fringe / ponytail)
  const hairMain = new THREE.Mesh(geos.hairCap, hairMat);
  hairMain.position.set(0, 0.004, -0.012);
  const hairFront = new THREE.Mesh(new THREE.CapsuleGeometry(0.044, 0.095, 8, 12), hairMat);
  hairFront.rotation.z = Math.PI * 0.44;
  hairFront.rotation.y = 0.25;
  hairFront.scale.set(1.0, 1.0, 0.72);
  hairFront.position.set(0.015, 0.34, 0.052);
  headGroup.add(hairMain, hairFront);

  if (palette.isFemale) {
    const hairBack = new THREE.Mesh(new THREE.CapsuleGeometry(0.056, 0.2, 8, 12), hairMat);
    hairBack.position.set(0, 0.16, -0.13);
    hairBack.rotation.x = 0.22;
    headGroup.add(hairBack);
  }

  // Realistic Aviator Sunglasses or Expressive Eyes + Brows
  if (palette.hasSunglasses) {
    const lensMat = new THREE.MeshPhysicalMaterial({
      color: '#090d16',
      roughness: 0.08,
      metalness: 0.85,
      clearcoat: 1.0,
    });
    const frameMat = new THREE.MeshStandardMaterial({ color: '#fbbf24', roughness: 0.2, metalness: 0.92 });
    const lensL = new THREE.Mesh(new THREE.SphereGeometry(0.038, 12, 10), lensMat);
    lensL.scale.set(1.16, 0.76, 0.32);
    lensL.position.set(-0.044, 0.232, 0.122);
    const lensR = lensL.clone();
    lensR.position.x = 0.044;
    const bridge = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.045, 8), frameMat);
    bridge.rotation.z = Math.PI * 0.5;
    bridge.position.set(0, 0.242, 0.13);
    headGroup.add(lensL, lensR, bridge);
  } else {
    const eyeWhite = new THREE.MeshBasicMaterial({ color: '#f8fafc' });
    const pupilMat = new THREE.MeshBasicMaterial({ color: '#111827' });
    for (const side of [-1, 1]) {
      const sclera = new THREE.Mesh(new THREE.SphereGeometry(0.016, 10, 8), eyeWhite);
      sclera.scale.set(1.15, 0.85, 0.7);
      sclera.position.set(side * 0.04, 0.232, 0.115);
      const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.009, 8, 8), pupilMat);
      pupil.position.set(side * 0.04, 0.232, 0.124);
      const brow = new THREE.Mesh(new THREE.CapsuleGeometry(0.006, 0.032, 4, 8), hairMat);
      brow.rotation.z = Math.PI * 0.5 + side * 0.08;
      brow.position.set(side * 0.042, 0.258, 0.118);
      headGroup.add(sclera, pupil, brow);
    }
  }

  // Headgear
  if (palette.hasHat === 'cap') {
    const capMat = new THREE.MeshStandardMaterial({ color: '#1d4ed8', roughness: 0.6, metalness: 0.12 });
    const dome = new THREE.Mesh(new THREE.SphereGeometry(0.138, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.54), capMat);
    dome.scale.set(0.95, 1.0, 1.08);
    dome.position.set(0, 0.265, -0.005);
    const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.14, 0.015, 14, 1, false, -Math.PI * 0.45, Math.PI * 0.9), capMat);
    brim.position.set(0, 0.27, 0.068);
    brim.rotation.x = 0.08;
    headGroup.add(dome, brim);
  } else if (palette.hasHat === 'panama') {
    const hatMat = new THREE.MeshStandardMaterial({ color: '#fef3c7', roughness: 0.78 });
    const bandMat = new THREE.MeshStandardMaterial({ color: '#7e22ce', roughness: 0.5 });
    const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.26, 0.018, 20), hatMat);
    brim.position.y = 0.295;
    const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.118, 0.14, 0.125, 16), hatMat);
    crown.position.y = 0.355;
    const ribbon = new THREE.Mesh(new THREE.CylinderGeometry(0.136, 0.141, 0.028, 16), bandMat);
    ribbon.position.y = 0.312;
    headGroup.add(brim, crown, ribbon);
  } else if (palette.hasHat === 'helmet') {
    const helmMat = new THREE.MeshStandardMaterial({ color: '#0f172a', roughness: 0.28, metalness: 0.65 });
    const dome = new THREE.Mesh(new THREE.SphereGeometry(0.156, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.68), helmMat);
    dome.position.y = 0.245;
    const visor = new THREE.Mesh(
      new THREE.CylinderGeometry(0.148, 0.148, 0.068, 16, 1, true, -Math.PI * 0.36, Math.PI * 0.72),
      new THREE.MeshStandardMaterial({ color: '#ef4444', emissive: '#ef4444', emissiveIntensity: 0.65, roughness: 0.15, side: THREE.DoubleSide })
    );
    visor.position.set(0, 0.23, 0.01);
    headGroup.add(dome, visor);
  } else if (palette.hasHat === 'bandana') {
    const bandMat = new THREE.MeshStandardMaterial({ color: '#dc2626', roughness: 0.75 });
    const band = new THREE.Mesh(new THREE.TorusGeometry(0.126, 0.022, 8, 18), bandMat);
    band.rotation.x = Math.PI * 0.48;
    band.position.set(0, 0.288, 0);
    headGroup.add(band);
  }

  // === 5. ARTICULATED ANATOMICAL ARMS (Shoulder -> Upper Arm -> Elbow -> Forearm -> Sculpted Hand) ===
  const shoulderX = palette.isFemale ? 0.195 : 0.238;
  const buildArm = (side: -1 | 1) => {
    const shoulder = new THREE.Group();
    shoulder.position.set(side * shoulderX, 0.465, 0);
    spine.add(shoulder);

    const deltoid = new THREE.Mesh(new THREE.SphereGeometry(palette.isFemale ? 0.056 : 0.065, 12, 10), shirtMat);
    shoulder.add(deltoid);

    const upperArm = new THREE.Mesh(geos.upperArm, shirtMat);
    if (palette.isFemale) upperArm.scale.set(0.86, 0.96, 0.86);
    upperArm.castShadow = true;
    shoulder.add(upperArm);

    const elbow = new THREE.Group();
    elbow.position.set(0, palette.isFemale ? -0.28 : -0.295, 0);
    shoulder.add(elbow);

    const elbowCap = new THREE.Mesh(new THREE.SphereGeometry(palette.isFemale ? 0.04 : 0.046, 10, 8), skinMat);
    elbow.add(elbowCap);

    const forearm = new THREE.Mesh(geos.forearm, skinMat);
    if (palette.isFemale) forearm.scale.set(0.86, 0.96, 0.86);
    forearm.castShadow = true;
    elbow.add(forearm);

    // Sculpted human hand (palm + subtle thumb)
    const handGroup = new THREE.Group();
    handGroup.position.set(0, palette.isFemale ? -0.26 : -0.27, 0.008);
    const palm = new THREE.Mesh(new THREE.SphereGeometry(0.04, 10, 8), skinMat);
    palm.scale.set(0.74, 1.25, 0.65);
    const thumb = new THREE.Mesh(new THREE.CapsuleGeometry(0.011, 0.028, 4, 6), skinMat);
    thumb.position.set(-side * 0.025, 0.005, 0.022);
    thumb.rotation.x = 0.5;
    handGroup.add(palm, thumb);
    elbow.add(handGroup);

    return { shoulder, elbow };
  };

  const leftArm = buildArm(-1);
  const rightArm = buildArm(1);

  const weaponMount = new THREE.Group();
  weaponMount.position.set(0, -0.275, 0.035);
  rightArm.elbow.add(weaponMount);

  let currentWeaponMesh: THREE.Group | null = null;
  const setWeapon = (weapon: WeaponId) => {
    if (currentWeaponMesh) {
      weaponMount.remove(currentWeaponMesh);
    }
    currentWeaponMesh = makeWeaponMesh(weapon);
    weaponMount.add(currentWeaponMesh);
  };

  const setHitFlash = (active: boolean) => {
    for (const mat of hitFlashMaterials) {
      mat.emissive.setHex(active ? 0xffffff : 0x000000);
      mat.emissiveIntensity = active ? 0.85 : 0;
    }
  };

  return {
    root,
    bodyGroup,
    pelvis,
    spine,
    headGroup,
    leftHip: leftLeg.hip,
    leftKnee: leftLeg.knee,
    rightHip: rightLeg.hip,
    rightKnee: rightLeg.knee,
    leftShoulder: leftArm.shoulder,
    leftElbow: leftArm.elbow,
    rightShoulder: rightArm.shoulder,
    rightElbow: rightArm.elbow,
    weaponMount,
    hitFlashMaterials,
    setWeapon,
    setHitFlash,
  };
}

/**
 * Multi-joint procedural human animation solver:
 * Drives hip-knee gait kinematics, pelvis bob, spine counter-twist, sprint lean,
 * breathing idle, tactical weapon aiming with elbow bend & recoil kick.
 */
export function animateHumanRig(rig: CharacterRig, p: HumanAnimParams): void {
  const m = Math.max(0, Math.min(1, p.moveRatio));
  const phase = p.walkPhase;
  const sinP = Math.sin(phase);
  const cosP = Math.cos(phase);

  // Subtle breathing when idle + rhythmic vertical gait bounce when moving
  const breath = Math.sin(p.time * 2.4) * 0.015;
  const walkBob = Math.abs(sinP) * 0.07 * m;
  rig.pelvis.position.y = 0.92 + walkBob + (p.airborne ? 0.04 : 0);
  rig.pelvis.rotation.z = sinP * 0.055 * m;

  // Spine counter-rotation against hips + forward athletic sprint lean
  rig.spine.rotation.y = -sinP * 0.18 * m;
  rig.spine.rotation.x = m * 0.16 + breath;
  rig.headGroup.rotation.y = sinP * 0.1 * m;
  rig.headGroup.rotation.x = -m * 0.1 + Math.sin(p.time * 1.3) * 0.03 * (1 - m);

  if (p.airborne) {
    // Athletic jump pose: tucked knees & raised arms
    rig.leftHip.rotation.x = -0.52;
    rig.leftKnee.rotation.x = 0.92;
    rig.rightHip.rotation.x = 0.24;
    rig.rightKnee.rotation.x = 0.55;
  } else {
    // Realistic human gait: thigh swings + knee bends cleanly on leg lift!
    const swingAmp = 0.52 + m * 0.34;
    const leftThigh = sinP * swingAmp * m;
    const rightThigh = -sinP * swingAmp * m;
    rig.leftHip.rotation.x = leftThigh;
    rig.rightHip.rotation.x = rightThigh;

    const leftKneeBend = Math.max(0, cosP * 0.85 + 0.25) * m * 1.05;
    const rightKneeBend = Math.max(0, -cosP * 0.85 + 0.25) * m * 1.05;
    rig.leftKnee.rotation.x = leftKneeBend;
    rig.rightKnee.rotation.x = rightKneeBend;
  }

  // Arms: tactical aiming stance vs natural bent-elbow running swing
  if (p.meleeSwingTimer > 0) {
    const swing = Math.sin(p.meleeSwingTimer * 26);
    rig.rightShoulder.rotation.x = -1.45 + swing * 1.1;
    rig.rightShoulder.rotation.z = -0.3;
    rig.rightElbow.rotation.x = -0.35;
    rig.leftShoulder.rotation.x = -0.4;
    rig.leftElbow.rotation.x = -0.8;
  } else if (p.aiming) {
    // Realistic shooting stance: right arm extended with recoil, left support elbow tucked
    rig.rightShoulder.rotation.x = -Math.PI * 0.47 - p.recoilKick * 0.25;
    rig.rightShoulder.rotation.z = -0.06;
    rig.rightElbow.rotation.x = -0.14 - p.recoilKick * 0.2;
    rig.leftShoulder.rotation.x = -Math.PI * 0.34;
    rig.leftShoulder.rotation.z = 0.35;
    rig.leftElbow.rotation.x = -0.78;
    rig.spine.rotation.y += 0.14;
  } else {
    const armSwing = 0.58 * m;
    rig.leftShoulder.rotation.x = -sinP * armSwing;
    rig.leftShoulder.rotation.z = 0.08;
    rig.leftElbow.rotation.x = -(0.22 + m * 0.65 + Math.max(0, sinP) * 0.25 * m);

    rig.rightShoulder.rotation.x = sinP * armSwing;
    rig.rightShoulder.rotation.z = -0.08;
    rig.rightElbow.rotation.x = -(0.22 + m * 0.65 + Math.max(0, -sinP) * 0.25 * m);
  }

  if (p.squashY !== undefined) {
    const invXZ = 1 / Math.sqrt(Math.max(0.55, p.squashY));
    rig.bodyGroup.scale.set(invXZ, p.squashY, invXZ);
  }
}

export interface VehicleRig {
  root: THREE.Group;
  chassisGroup: THREE.Group;
  bodyMat: THREE.MeshPhysicalMaterial;
  rimMat: THREE.MeshStandardMaterial;
  wheels: THREE.Group[];
  spoilerMount: THREE.Group;
  underglowMesh: THREE.Mesh;
  underglowMat: THREE.MeshBasicMaterial;
  brakeLightMat: THREE.MeshStandardMaterial;
  driverSilhouette: THREE.Group;
  policeBar?: { red: THREE.MeshStandardMaterial; blue: THREE.MeshStandardMaterial };
  applyCustomization: (custom: CarCustomization) => void;
}

function buildSculptedCarHullGeometry(
  archetype: 'muscle' | 'sports' | 'cruiser' | 'police' | 'supercar',
  width: number,
  length: number
): THREE.BufferGeometry {
  const halfL = length * 0.5;
  const isLow = archetype === 'sports' || archetype === 'supercar';
  const noseH = isLow ? 0.44 : 0.52;
  const hoodH = isLow ? 0.62 : 0.72;
  const roofH = isLow ? 1.12 : 1.3;
  const deckH = isLow ? 0.72 : 0.8;

  // Automotive side profile in 2D (X = along car length -halfL..+halfL, Y = height above ground)
  const s = new THREE.Shape();
  s.moveTo(-halfL + 0.14, 0.26);
  s.lineTo(halfL - 0.18, 0.26); // Underbody skirt
  s.quadraticCurveTo(halfL + 0.08, 0.28, halfL + 0.04, noseH); // Curved front splitter/bumper
  s.quadraticCurveTo(halfL - 0.15, hoodH + 0.04, halfL * 0.36, hoodH); // Sculpted sloped hood
  s.lineTo(halfL * 0.06, roofH); // Raked A-pillar windshield
  s.quadraticCurveTo(-halfL * 0.18, roofH + 0.07, -halfL * 0.46, roofH - 0.03); // Sleek arched roofline
  s.lineTo(-halfL * 0.82, deckH); // Fastback rear glass slope
  s.lineTo(-halfL + 0.04, deckH - 0.04); // Rear decklid
  s.quadraticCurveTo(-halfL - 0.06, 0.48, -halfL + 0.14, 0.26); // Curved rear bumper

  const bevel = 0.14;
  const extrudeWidth = Math.max(0.6, width - bevel * 2);
  const geo = new THREE.ExtrudeGeometry(s, {
    depth: extrudeWidth,
    bevelEnabled: true,
    bevelThickness: bevel,
    bevelSize: 0.09,
    bevelSegments: 3,
    curveSegments: 10,
  });

  // Center extrusion on Z, then rotate so car nose (+X in shape) faces +Z locally!
  geo.translate(0, 0, -extrudeWidth * 0.5);
  geo.rotateY(-Math.PI * 0.5);
  geo.computeVertexNormals();
  return geo;
}

function buildSpoiler(style: SpoilerStyle, bodyMat: THREE.Material): THREE.Group {
  const g = new THREE.Group();
  if (style === 'none') return g;

  const carbonMat = new THREE.MeshStandardMaterial({
    color: '#18181b',
    roughness: 0.3,
    metalness: 0.72,
  });

  if (style === 'street') {
    const lip = new THREE.Mesh(new THREE.CapsuleGeometry(0.06, 1.72, 4, 8), bodyMat);
    lip.rotation.z = Math.PI * 0.5;
    lip.position.set(0, 0.08, 0.06);
    g.add(lip);
    return g;
  }

  if (style === 'gt_wing') {
    const strutL = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.42, 0.24), carbonMat);
    strutL.position.set(-0.62, 0.22, 0);
    const strutR = strutL.clone();
    strutR.position.x = 0.62;
    const wing = new THREE.Mesh(new THREE.BoxGeometry(2.14, 0.065, 0.42), carbonMat);
    wing.position.set(0, 0.44, -0.04);
    wing.rotation.x = 0.14;
    const endL = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.26, 0.48), bodyMat);
    endL.position.set(-1.06, 0.44, -0.04);
    const endR = endL.clone();
    endR.position.x = 1.06;
    g.add(strutL, strutR, wing, endL, endR);
    return g;
  }

  // Twin-turbo GT Aero + chrome tailpipes
  const strutL = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.54, 0.26), carbonMat);
  strutL.position.set(-0.68, 0.28, 0);
  const strutR = strutL.clone();
  strutR.position.x = 0.68;
  const wing = new THREE.Mesh(new THREE.BoxGeometry(2.28, 0.08, 0.5), bodyMat);
  wing.position.set(0, 0.54, -0.06);
  const turboL = new THREE.Mesh(
    new THREE.CylinderGeometry(0.09, 0.11, 0.42, 10),
    new THREE.MeshStandardMaterial({ color: '#e2e8f0', roughness: 0.18, metalness: 0.95 })
  );
  turboL.rotation.x = Math.PI * 0.5;
  turboL.position.set(-0.44, -0.44, -0.22);
  const turboR = turboL.clone();
  turboR.position.x = 0.44;
  g.add(strutL, strutR, wing, turboL, turboR);
  return g;
}

function getRimColor(style: RimStyle): { color: string; roughness: number; metalness: number } {
  switch (style) {
    case 'gold':
      return { color: '#fbbf24', roughness: 0.2, metalness: 0.94 };
    case 'matte_black':
      return { color: '#18181b', roughness: 0.72, metalness: 0.28 };
    case 'vice_teal':
      return { color: '#06b6d4', roughness: 0.24, metalness: 0.82 };
    default:
      return { color: '#e2e8f0', roughness: 0.16, metalness: 0.95 };
  }
}

/**
 * Builds a sleek, curved, aerodynamic customizable 3D vehicle using beveled ExtrudeGeometry
 * with suspension chassisGroup, glass canopy, mirrors, LED lightbars, alloy wheels, and driver silhouette.
 */
export function buildCustomizableCar(
  archetype: 'muscle' | 'sports' | 'cruiser' | 'police' | 'supercar',
  initialColor: string,
  contactShadowMap: THREE.Texture
): VehicleRig {
  const root = new THREE.Group();
  const chassisGroup = new THREE.Group();
  root.add(chassisGroup);

  const length = archetype === 'cruiser' ? 4.85 : archetype === 'supercar' ? 4.65 : 4.55;
  const width = archetype === 'supercar' ? 2.16 : 2.0;
  const isLow = archetype === 'sports' || archetype === 'supercar';

  // Ground contact shadow
  const shadow = new THREE.Mesh(
    new THREE.PlaneGeometry(width + 1.0, length + 1.0),
    new THREE.MeshBasicMaterial({
      map: contactShadowMap,
      transparent: true,
      depthWrite: false,
      opacity: 0.6,
    })
  );
  shadow.rotation.x = -Math.PI * 0.5;
  shadow.position.y = 0.025;
  root.add(shadow);

  const bodyMat = new THREE.MeshPhysicalMaterial({
    color: initialColor,
    roughness: 0.22,
    metalness: 0.58,
    clearcoat: 0.95,
    clearcoatRoughness: 0.1,
  });

  const darkTrimMat = new THREE.MeshStandardMaterial({
    color: '#18181b',
    roughness: 0.55,
    metalness: 0.35,
  });

  const glassMat = new THREE.MeshPhysicalMaterial({
    color: '#0c1526',
    roughness: 0.08,
    metalness: 0.2,
    clearcoat: 1.0,
  });

  const chromeMat = new THREE.MeshStandardMaterial({
    color: '#e2e8f0',
    roughness: 0.15,
    metalness: 0.94,
  });

  const headlightMat = new THREE.MeshStandardMaterial({
    color: '#fef9c3',
    emissive: '#fef08a',
    emissiveIntensity: 1.6,
    roughness: 0.12,
  });

  const brakeLightMat = new THREE.MeshStandardMaterial({
    color: '#ef4444',
    emissive: '#dc2626',
    emissiveIntensity: 1.1,
    roughness: 0.18,
  });

  // 1. Sculpted Aerodynamic Beveled Hull (ExtrudeGeometry)
  const hullGeo = buildSculptedCarHullGeometry(archetype, width, length);
  const hullMesh = new THREE.Mesh(hullGeo, bodyMat);
  hullMesh.castShadow = true;
  hullMesh.receiveShadow = true;
  chassisGroup.add(hullMesh);

  // 2. Sculpted Recessed Tinted Canopy Glass (Windshield + Side Windows + Rear Glass)
  const roofH = isLow ? 1.12 : 1.3;
  const windshield = new THREE.Mesh(new THREE.BoxGeometry(width * 0.74, 0.36, 0.06), glassMat);
  windshield.position.set(0, roofH - 0.25, length * 0.14);
  windshield.rotation.x = -0.92;
  const sideGlass = new THREE.Mesh(new THREE.BoxGeometry(width * 0.94, 0.28, length * 0.38), glassMat);
  sideGlass.position.set(0, roofH - 0.2, -length * 0.12);
  const rearGlass = new THREE.Mesh(new THREE.BoxGeometry(width * 0.72, 0.4, 0.06), glassMat);
  rearGlass.position.set(0, roofH - 0.24, -length * 0.34);
  rearGlass.rotation.x = 0.88;
  chassisGroup.add(windshield, sideGlass, rearGlass);

  // 3. Aerodynamic Side Mirrors + Front Grille Intake + Rear Diffuser
  const mirrorL = new THREE.Mesh(new THREE.CapsuleGeometry(0.055, 0.1, 4, 8), bodyMat);
  mirrorL.rotation.z = Math.PI * 0.5;
  mirrorL.position.set(-width * 0.54, roofH - 0.34, length * 0.14);
  const mirrorR = mirrorL.clone();
  mirrorR.position.x = width * 0.54;

  const intake = new THREE.Mesh(new THREE.BoxGeometry(width * 0.72, 0.16, 0.12), darkTrimMat);
  intake.position.set(0, 0.36, length * 0.5 + 0.04);
  const diffuser = new THREE.Mesh(new THREE.BoxGeometry(width * 0.78, 0.18, 0.16), darkTrimMat);
  diffuser.position.set(0, 0.33, -length * 0.5 + 0.02);
  chassisGroup.add(mirrorL, mirrorR, intake, diffuser);

  // 4. Sleek Wrap-Around LED Headlights & Full-Width Taillight Strip
  const hlL = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.1, 0.12), headlightMat);
  hlL.position.set(-width * 0.32, isLow ? 0.5 : 0.58, length * 0.49);
  hlL.rotation.y = -0.18;
  const hlR = hlL.clone();
  hlR.position.x = width * 0.32;
  hlR.rotation.y = 0.18;

  const tailBar = new THREE.Mesh(new THREE.BoxGeometry(width * 0.86, 0.11, 0.09), brakeLightMat);
  tailBar.position.set(0, isLow ? 0.64 : 0.72, -length * 0.49);
  chassisGroup.add(hlL, hlR, tailBar);

  // 5. Twin Chrome Exhaust Pipes
  const exL = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.24, 10), chromeMat);
  exL.rotation.x = Math.PI * 0.5;
  exL.position.set(-0.54, 0.3, -length * 0.5 - 0.04);
  const exR = exL.clone();
  exR.position.x = 0.54;
  chassisGroup.add(exL, exR);

  // 6. Visible Driver Silhouette inside cockpit (toggled when player enters)
  const driverSilhouette = new THREE.Group();
  const driverMat = new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.6 });
  const driverHead = new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 8), driverMat);
  driverHead.position.set(-0.28, roofH - 0.16, -0.05);
  const driverShoulders = new THREE.Mesh(new THREE.CapsuleGeometry(0.14, 0.2, 4, 8), driverMat);
  driverShoulders.rotation.z = Math.PI * 0.5;
  driverShoulders.position.set(-0.28, roofH - 0.34, -0.05);
  driverSilhouette.add(driverHead, driverShoulders);
  driverSilhouette.visible = false;
  chassisGroup.add(driverSilhouette);

  // 7. 4 Deep-Dish Alloy Wheels with Spokes & Brake Calipers
  const tireMat = new THREE.MeshStandardMaterial({ color: '#141417', roughness: 0.86, metalness: 0.05 });
  const rimMat = new THREE.MeshStandardMaterial({ color: '#e2e8f0', roughness: 0.18, metalness: 0.94 });
  const caliperMat = new THREE.MeshStandardMaterial({ color: '#ef4444', roughness: 0.3, metalness: 0.6 });
  const wheels: THREE.Group[] = [];
  const wheelOffsets: [number, number][] = [
    [-width * 0.5 - 0.02, length * 0.31],
    [width * 0.5 + 0.02, length * 0.31],
    [-width * 0.5 - 0.02, -length * 0.3],
    [width * 0.5 + 0.02, -length * 0.3],
  ];
  for (const [wx, wz] of wheelOffsets) {
    const wGroup = new THREE.Group();
    wGroup.position.set(wx, 0.37, wz);
    const tire = new THREE.Mesh(new THREE.CylinderGeometry(0.37, 0.37, 0.28, 18), tireMat);
    tire.rotation.z = Math.PI * 0.5;
    tire.castShadow = true;
    const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.3, 14), rimMat);
    rim.rotation.z = Math.PI * 0.5;
    // Wheel spoke crossbar so rotation is visibly crisp while driving!
    const spoke = new THREE.Mesh(new THREE.BoxGeometry(0.315, 0.4, 0.06), darkTrimMat);
    const spoke2 = new THREE.Mesh(new THREE.BoxGeometry(0.315, 0.06, 0.4), darkTrimMat);
    const caliper = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.14, 0.12), caliperMat);
    caliper.position.set(wx < 0 ? 0.08 : -0.08, 0.06, 0.06);
    wGroup.add(tire, rim, spoke, spoke2, caliper);
    root.add(wGroup);
    wheels.push(wGroup);
  }

  // 8. Police Roof Lightbar
  let policeBar: VehicleRig['policeBar'];
  if (archetype === 'police') {
    const redMat = new THREE.MeshStandardMaterial({
      color: '#ef4444',
      emissive: '#ef4444',
      emissiveIntensity: 1.6,
      roughness: 0.2,
    });
    const blueMat = new THREE.MeshStandardMaterial({
      color: '#3b82f6',
      emissive: '#2563eb',
      emissiveIntensity: 1.6,
      roughness: 0.2,
    });
    const barY = roofH + 0.12;
    const barRed = new THREE.Mesh(new THREE.CapsuleGeometry(0.065, 0.38, 4, 8), redMat);
    barRed.rotation.z = Math.PI * 0.5;
    barRed.position.set(-0.28, barY, -0.15);
    const barBlue = new THREE.Mesh(new THREE.CapsuleGeometry(0.065, 0.38, 4, 8), blueMat);
    barBlue.rotation.z = Math.PI * 0.5;
    barBlue.position.set(0.28, barY, -0.15);
    chassisGroup.add(barRed, barBlue);
    policeBar = { red: redMat, blue: blueMat };
  }

  // 9. Underglow Neon
  const underglowMat = new THREE.MeshBasicMaterial({
    color: '#00e5ff',
    transparent: true,
    opacity: 0.45,
    depthWrite: false,
  });
  const underglowMesh = new THREE.Mesh(new THREE.PlaneGeometry(width + 0.65, length + 0.55), underglowMat);
  underglowMesh.rotation.x = -Math.PI * 0.5;
  underglowMesh.position.y = 0.04;
  underglowMesh.visible = false;
  root.add(underglowMesh);

  // 10. Dynamic Spoiler Mount
  const spoilerMount = new THREE.Group();
  spoilerMount.position.set(0, isLow ? 0.78 : 0.88, -length * 0.43);
  chassisGroup.add(spoilerMount);

  let currentSpoiler: THREE.Group | null = null;
  const applyCustomization = (custom: CarCustomization) => {
    bodyMat.color.set(custom.bodyColor);
    const rimSpec = getRimColor(custom.rimStyle);
    rimMat.color.set(rimSpec.color);
    rimMat.roughness = rimSpec.roughness;
    rimMat.metalness = rimSpec.metalness;

    if (currentSpoiler) {
      spoilerMount.remove(currentSpoiler);
    }
    currentSpoiler = buildSpoiler(custom.spoiler, bodyMat);
    spoilerMount.add(currentSpoiler);

    if (custom.underglow === 'none') {
      underglowMesh.visible = false;
    } else {
      underglowMesh.visible = true;
      underglowMat.color.set(custom.underglow);
    }
  };

  if (archetype === 'supercar') {
    applyCustomization({
      bodyColor: initialColor,
      rimStyle: 'gold',
      spoiler: 'gt_wing',
      underglow: '#ff9e00',
      engineTier: 3,
    });
  }

  return {
    root,
    chassisGroup,
    bodyMat,
    rimMat,
    wheels,
    spoilerMount,
    underglowMesh,
    underglowMat,
    brakeLightMat,
    driverSilhouette,
    policeBar,
    applyCustomization,
  };
}
