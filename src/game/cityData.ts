import type { BarrierDef, BuildingDef, DistrictId, LandmarkDef, MissionDef, RoadPoint } from './types';

export const WORLD_HALF_SIZE = 120; // Playable city spans -120..+120 on X and Z (240m x 240m)

export const DISTRICT_LABELS: Record<DistrictId, string> = {
  ocean_strip: 'Ocean Strip',
  downtown_harbor: 'Downtown Harbor',
  mesa_strip: 'Mesa Strip',
};

export function getDistrictAt(x: number, z: number): DistrictId {
  if (z >= -18) return 'ocean_strip';
  if (x < 24) return 'downtown_harbor';
  return 'mesa_strip';
}

// Major road centerlines (roads are 14m wide, sidewalks extend 4m on each side)
export const ROAD_X_LINES = [-72, -24, 24, 72];
export const ROAD_Z_LINES = [-72, -24, 24, 72];
export const ROAD_WIDTH = 14;

// Full open-world freedom: all city blocks and avenues are open to explore from the start!
export const DISTRICT_BARRIERS: BarrierDef[] = [];

// Every road (-72, -24, 24, 72) is completely clear (>= 14m wide)
export const CITY_BUILDINGS: BuildingDef[] = [
  // === OCEAN STRIP (District 1 - South & Center, z >= -18) ===
  {
    id: 'b_hospital',
    name: 'Sin City General Hospital',
    district: 'ocean_strip',
    x: -48,
    z: 0,
    w: 24,
    d: 20,
    h: 15,
    color: '#f4f6f8',
    accentColor: '#e11d48',
    roofStyle: 'hospital',
  },
  {
    id: 'b_bank',
    name: 'First Sin National Bank',
    district: 'ocean_strip',
    x: 0,
    z: 0,
    w: 24,
    d: 20,
    h: 16,
    color: '#efe7d6',
    accentColor: '#d97706',
    roofStyle: 'bank',
  },
  {
    id: 'b_garage',
    name: 'Sin Customs Garage',
    district: 'ocean_strip',
    x: 48,
    z: 0,
    w: 22,
    d: 18,
    h: 9,
    color: '#2b2538',
    accentColor: '#ff3b8d',
    roofStyle: 'garage',
  },
  {
    id: 'b_school',
    name: 'Sin City Academy',
    district: 'ocean_strip',
    x: -48,
    z: 48,
    w: 26,
    d: 20,
    h: 11,
    color: '#e8c49a',
    accentColor: '#0284c7',
    roofStyle: 'school',
  },
  // Sin City Open-Air Market (South Center — busy street market with awnings & stalls!)
  {
    id: 'b_market',
    name: 'Sin City Public Market',
    district: 'ocean_strip',
    x: 0,
    z: 48,
    w: 24,
    d: 18,
    h: 7.5,
    color: '#fef3c7',
    accentColor: '#10b981',
    roofStyle: 'market',
  },
  // St. Jude Sin City Church (South East — tall cathedral bell tower & stained glass!)
  {
    id: 'b_church',
    name: 'St. Jude Sin City Church',
    district: 'ocean_strip',
    x: 48,
    z: 48,
    w: 22,
    d: 20,
    h: 14,
    color: '#f8f5ef',
    accentColor: '#eab308',
    roofStyle: 'church',
  },
  // Sin City Police Precinct HQ (West Boulevard — Officer Mateo's home station!)
  {
    id: 'b_precinct',
    name: 'Sin City PD Precinct 4',
    district: 'ocean_strip',
    x: -96,
    z: 0,
    w: 20,
    d: 22,
    h: 14,
    color: '#dbeafe',
    accentColor: '#2563eb',
    roofStyle: 'precinct',
  },
  {
    id: 'b_sunset_club',
    name: 'Sunset Flamingo Club',
    district: 'ocean_strip',
    x: -96,
    z: 48,
    w: 18,
    d: 20,
    h: 16,
    color: '#f8a5b8',
    accentColor: '#06b6d4',
    roofStyle: 'artdeco',
  },
  {
    id: 'b_boardwalk_tower',
    name: 'Coral Reef Hotel',
    district: 'ocean_strip',
    x: 96,
    z: 0,
    w: 18,
    d: 22,
    h: 24,
    color: '#fde68a',
    accentColor: '#ec4899',
    roofStyle: 'artdeco',
  },
  {
    id: 'b_marina_inn',
    name: 'Marina Beach Club',
    district: 'ocean_strip',
    x: 96,
    z: 48,
    w: 18,
    d: 18,
    h: 15,
    color: '#7dd3c8',
    accentColor: '#f59e0b',
    roofStyle: 'artdeco',
  },

  // === DOWNTOWN HARBOR (District 2 - North-West, z < -18, x < 24) ===
  {
    id: 'b_downtown_spire',
    name: 'Sin Financial Spire',
    district: 'downtown_harbor',
    x: 0,
    z: -48,
    w: 22,
    d: 22,
    h: 36,
    color: '#334155',
    accentColor: '#38bdf8',
    roofStyle: 'artdeco',
  },
  {
    id: 'b_harbor_depot',
    name: 'Harbor Cargo Depot',
    district: 'downtown_harbor',
    x: -48,
    z: -48,
    w: 24,
    d: 20,
    h: 22,
    color: '#475569',
    accentColor: '#f59e0b',
    roofStyle: 'flat',
  },
  {
    id: 'b_ammo_depot',
    name: 'Harbor Armory',
    district: 'downtown_harbor',
    x: -96,
    z: -48,
    w: 18,
    d: 20,
    h: 15,
    color: '#64748b',
    accentColor: '#ef4444',
    roofStyle: 'flat',
  },
  {
    id: 'b_harbor_north',
    name: 'Pier Nine Exchange',
    district: 'downtown_harbor',
    x: -48,
    z: -96,
    w: 24,
    d: 16,
    h: 22,
    color: '#94a3b8',
    accentColor: '#06b6d4',
    roofStyle: 'artdeco',
  },
  {
    id: 'b_harbor_plaza',
    name: 'Bayfront Lofts',
    district: 'downtown_harbor',
    x: 0,
    z: -96,
    w: 22,
    d: 16,
    h: 28,
    color: '#e2e8f0',
    accentColor: '#ec4899',
    roofStyle: 'artdeco',
  },

  // === MESA STRIP (District 3 - North-East, z < -18, x >= 24) ===
  {
    id: 'b_mesa_casino',
    name: 'El Dorado Sin Resort',
    district: 'mesa_strip',
    x: 48,
    z: -48,
    w: 24,
    d: 20,
    h: 30,
    color: '#d97757',
    accentColor: '#fbbf24',
    roofStyle: 'artdeco',
  },
  {
    id: 'b_mesa_villa',
    name: 'Salieri Red-Rock Villa',
    district: 'mesa_strip',
    x: 96,
    z: -48,
    w: 20,
    d: 20,
    h: 14,
    color: '#e59866',
    accentColor: '#f43f5e',
    roofStyle: 'villa',
  },
  {
    id: 'b_mesa_penthouse',
    name: 'Canyon Crown Tower',
    district: 'mesa_strip',
    x: 48,
    z: -96,
    w: 22,
    d: 16,
    h: 34,
    color: '#c26d4a',
    accentColor: '#22d3ee',
    roofStyle: 'artdeco',
  },
  {
    id: 'b_mesa_showroom',
    name: 'Mesa Supercar Club',
    district: 'mesa_strip',
    x: 96,
    z: -96,
    w: 20,
    d: 16,
    h: 16,
    color: '#f3d5b5',
    accentColor: '#eab308',
    roofStyle: 'villa',
  },
];

// Interactive Landmarks — all positioned on open sidewalks outside their buildings
export const CITY_LANDMARKS: LandmarkDef[] = [
  {
    id: 'lm_hospital',
    kind: 'hospital',
    name: 'Sin City General Hospital',
    subtitle: 'Medical treatment & trauma armor',
    district: 'ocean_strip',
    x: -48,
    z: 13.5,
    radius: 5.5,
    color: '#ef4444',
    mapCode: 'H',
  },
  {
    id: 'lm_bank',
    kind: 'bank',
    name: 'First Sin National Bank',
    subtitle: 'Rob the vault for $1,500 cash',
    district: 'ocean_strip',
    x: 0,
    z: 13.5,
    radius: 5.5,
    color: '#f59e0b',
    mapCode: '$',
  },
  {
    id: 'lm_garage',
    kind: 'garage',
    name: 'Sin Customs Garage',
    subtitle: 'Customize paint, rims, spoilers & turbo',
    district: 'ocean_strip',
    x: 48,
    z: 13.5,
    radius: 6.5,
    color: '#ec4899',
    mapCode: 'G',
  },
  {
    id: 'lm_school',
    kind: 'school',
    name: 'Sin City Academy',
    subtitle: 'Train driving, marksman & street skills',
    district: 'ocean_strip',
    x: -48,
    z: 34.5,
    radius: 5.5,
    color: '#38bdf8',
    mapCode: 'S',
  },
  {
    id: 'lm_market',
    kind: 'market',
    name: 'Sin City Public Market',
    subtitle: 'On-foot market stalls · Supplies & intel',
    district: 'ocean_strip',
    x: 0,
    z: 35.5,
    radius: 6.0,
    color: '#10b981',
    mapCode: 'M',
  },
  {
    id: 'lm_church',
    kind: 'church',
    name: 'St. Jude Sin City Church',
    subtitle: 'Attend service on foot · Clear heat & heal',
    district: 'ocean_strip',
    x: 48,
    z: 35.5,
    radius: 6.0,
    color: '#fde047',
    mapCode: 'C',
  },
  {
    id: 'lm_precinct',
    kind: 'precinct',
    name: 'Sin City PD Precinct 4',
    subtitle: 'Police HQ · Case Files & Mission Dispatch',
    district: 'ocean_strip',
    x: -83,
    z: 0,
    radius: 6.0,
    color: '#3b82f6',
    mapCode: 'P',
  },
  {
    id: 'lm_mission_rico',
    kind: 'mission_giver',
    name: 'Rico Vega (Level 1)',
    subtitle: 'Level 1: Market Undercover Sweep',
    district: 'ocean_strip',
    x: -14,
    z: 34,
    radius: 4.8,
    color: '#facc15',
    mapCode: '1',
    missionId: 'l1_market_sweep',
  },
  {
    id: 'lm_mission_elena',
    kind: 'mission_giver',
    name: 'Elena Cruz (Level 2)',
    subtitle: 'Level 2: Undercover Contraband Drop',
    district: 'downtown_harbor',
    x: -14,
    z: -34,
    radius: 4.8,
    color: '#fb923c',
    mapCode: '2',
    missionId: 'l2_undercover_drop',
  },
  {
    id: 'lm_mission_race',
    kind: 'mission_giver',
    name: 'Street Race Grid (Level 3)',
    subtitle: 'Level 3: Fast & Furious Midnight Race (Car Required)',
    district: 'ocean_strip',
    x: 24,
    z: 32,
    radius: 6.0,
    color: '#22d3ee',
    mapCode: '3',
    missionId: 'l3_midnight_race',
  },
  {
    id: 'lm_mission_salieri',
    kind: 'mission_giver',
    name: 'Don Salieri (Level 4)',
    subtitle: 'Level 4 Final: Operation Sin Crown',
    district: 'mesa_strip',
    x: 48,
    z: -34,
    radius: 5.0,
    color: '#a855f7',
    mapCode: '4',
    missionId: 'l4_sin_crown',
  },
];

// 4-Level Police Story Campaign + 6 Joseph Line Free-Play Missions
export const MISSIONS: MissionDef[] = [
  // === POLICE STORY CAMPAIGN (4 DISTINCT LEVELS) ===
  {
    id: 'l1_market_sweep',
    line: 'police_story',
    levelNumber: 1,
    giverId: 'lm_mission_rico',
    giverName: 'Chief Vance & Rico Vega',
    title: 'Level 1: Market Undercover',
    briefing:
      'Step 1 (ON FOOT): Walk into Sin City Public Market (M) to meet informant Rico without spooking the cartel. Step 2 (WALK OR DRIVE): Take down 3 cartel enforcers patrolling Ocean Boulevard. Unlocks Sin SMG & Downtown Harbor.',
    district: 'ocean_strip',
    objectiveType: 'foot_investigate_eliminate',
    travelRule: 'foot_required',
    targetCount: 4, // 1 foot market meet + 3 enforcers
    rewardCash: 750,
    unlocksWeapon: 'smg',
    unlocksDistrict: 'downtown_harbor',
  },
  {
    id: 'l2_undercover_drop',
    line: 'police_story',
    levelNumber: 2,
    giverId: 'lm_mission_elena',
    giverName: 'Detective Elena Cruz',
    title: 'Level 2: Undercover Mule',
    briefing:
      'Go deep undercover as a cartel courier to expose Don Salieri’s distribution ring. Pick up the tagged contraband package at Harbor Cargo Depot and deliver it to 2 street drop zones while dodging rival hijackers. Unlocks Pump Shotgun & Mesa Strip.',
    district: 'downtown_harbor',
    objectiveType: 'undercover_delivery',
    travelRule: 'choice',
    targetCount: 3, // 1 pickup + 2 deliveries
    rewardCash: 1350,
    unlocksWeapon: 'shotgun',
    unlocksDistrict: 'mesa_strip',
  },
  {
    id: 'l3_midnight_race',
    line: 'police_story',
    levelNumber: 3,
    giverId: 'lm_mission_race',
    giverName: 'Underground Race Marshal',
    title: 'Level 3: Fast & Furious Syndicate',
    briefing:
      'CAR REQUIRED: Salieri’s inner circle only respects drivers who win the Sin City Street Circuit. Get behind the wheel, blast through 6 boulevard checkpoints, and beat 3 rival turbo racers to 1st place! Unlocks Assault Carbine & Golden Supercar.',
    district: 'ocean_strip',
    objectiveType: 'street_race',
    travelRule: 'car_required',
    targetCount: 6,
    rewardCash: 1800,
    unlocksWeapon: 'carbine',
    unlocksSupercar: true,
  },
  {
    id: 'l4_sin_crown',
    line: 'police_story',
    levelNumber: 4,
    giverId: 'lm_mission_salieri',
    giverName: 'Chief Vance (Final Takedown)',
    title: 'Level 4: Operation Sin Crown',
    briefing:
      'FINAL STORYLINE: Your undercover wiretap worked—Don Salieri is fleeing Mesa Strip with the syndicate ledger! Intercept 3 highway convoy checkpoints (car or foot) and arrest/neutralize his 3 armored Cartel Lieutenants to close the case!',
    district: 'mesa_strip',
    objectiveType: 'final_showdown',
    travelRule: 'choice',
    targetCount: 6, // 3 convoy checkpoints + 3 bosses
    rewardCash: 3500,
  },

  // === JOSEPH LINE (OPEN-WORLD FREE-PLAY MISSIONS) ===
  {
    id: 'j_fast_race',
    line: 'joseph_line',
    giverId: 'lm_mission_race',
    giverName: 'Joseph Line · Turbo Circuit',
    title: 'Fast & Furious Street Race',
    briefing:
      'CAR REQUIRED: Line up against 3 rival street racers on the Sin City Grand Circuit. Hit all 6 checkpoints and finish 1st to win $1,200!',
    district: 'ocean_strip',
    objectiveType: 'street_race',
    travelRule: 'car_required',
    targetCount: 6,
    rewardCash: 1200,
  },
  {
    id: 'j_push_drugs',
    line: 'joseph_line',
    giverId: 'lm_market',
    giverName: 'Joseph Line · Street Hustle',
    title: 'Push Contraband Run',
    briefing:
      'WALK OR DRIVE: Pick up a street stash near Ocean Strip and push 2 hot drops before Sin PD corners you. Pays $950!',
    district: 'ocean_strip',
    objectiveType: 'undercover_delivery',
    travelRule: 'choice',
    targetCount: 3,
    rewardCash: 950,
  },
  {
    id: 'j_rob_bank',
    line: 'joseph_line',
    giverId: 'lm_bank',
    giverName: 'Joseph Line · Big Score',
    title: 'Rob First Sin Bank',
    briefing:
      'WALK OR DRIVE: Storm First Sin National Bank ($), crack the vault during a 10-second police standoff, and escape with $1,500+!',
    district: 'ocean_strip',
    objectiveType: 'bank_heist',
    travelRule: 'choice',
    targetCount: 1,
    rewardCash: 600,
  },
  {
    id: 'j_attend_church',
    line: 'joseph_line',
    giverId: 'lm_church',
    giverName: 'Joseph Line · Sanctuary',
    title: 'Attend St. Jude Church',
    briefing:
      'ON FOOT REQUIRED: Park your ride, walk up the steps of St. Jude Sin City Church (C), and attend service to clear ALL Wanted Stars, restore full health, and earn $350.',
    district: 'ocean_strip',
    objectiveType: 'church_service',
    travelRule: 'foot_required',
    targetCount: 1,
    rewardCash: 350,
  },
  {
    id: 'j_market_run',
    line: 'joseph_line',
    giverId: 'lm_market',
    giverName: 'Joseph Line · Market Day',
    title: 'Sin City Market Errand',
    briefing:
      'ON FOOT REQUIRED: Walk through Sin City Public Market (M), visit the open-air vendors to pick up street supplies, refill ammo, and collect $400.',
    district: 'ocean_strip',
    objectiveType: 'market_errand',
    travelRule: 'foot_required',
    targetCount: 1,
    rewardCash: 400,
  },
  {
    id: 'j_street_shootout',
    line: 'joseph_line',
    giverId: 'lm_mission_rico',
    giverName: 'Joseph Line · Hit Contract',
    title: 'Boulevard Shootout',
    briefing:
      'WALK OR DRIVE & SHOOT: Four armed rival crew members are roaming Ocean Strip. Take them all down for an $850 bounty!',
    district: 'ocean_strip',
    objectiveType: 'street_shootout',
    travelRule: 'choice',
    targetCount: 4,
    rewardCash: 850,
  },
];

export const POLICE_STORY_MISSIONS = MISSIONS.filter((m) => m.line === 'police_story');
export const JOSEPH_LINE_MISSIONS = MISSIONS.filter((m) => m.line === 'joseph_line');

// Spawn player on open Ocean Boulevard facing North toward Bank, Hospital, and Downtown skyline
export const PLAYER_SPAWN = {
  x: -7.5,
  z: 24,
  yaw: Math.PI,
};

export interface VehicleSpawnDef {
  id: string;
  name: string;
  archetype: 'muscle' | 'sports' | 'cruiser' | 'police' | 'supercar';
  x: number;
  z: number;
  yaw: number;
  color: string;
  topSpeed: number;
  accel: number;
  requiresSupercarUnlock?: boolean;
}

export const INITIAL_VEHICLES: VehicleSpawnDef[] = [
  {
    id: 'veh_starter_muscle',
    name: 'Vice Stallion GT',
    archetype: 'muscle',
    x: -2.2,
    z: 24,
    yaw: Math.PI * 0.5,
    color: '#ff4d6d',
    topSpeed: 33,
    accel: 24,
  },
  {
    id: 'veh_police_1',
    name: 'Sin PD Interceptor',
    archetype: 'police',
    x: -14.5,
    z: 24,
    yaw: Math.PI * 0.5,
    color: '#1e293b',
    topSpeed: 36,
    accel: 27,
  },
  {
    id: 'veh_sports_teal',
    name: 'Miami Comet Turbo',
    archetype: 'sports',
    x: 24,
    z: 42,
    yaw: 0,
    color: '#06b6d4',
    topSpeed: 37,
    accel: 27,
  },
  {
    id: 'veh_cruiser_gold',
    name: 'Sunset Cruiser',
    archetype: 'cruiser',
    x: -24,
    z: 46,
    yaw: Math.PI,
    color: '#f59e0b',
    topSpeed: 29,
    accel: 20,
  },
  {
    id: 'veh_harbor_sports',
    name: 'Harbor Viper',
    archetype: 'sports',
    x: -24,
    z: -48,
    yaw: 0,
    color: '#a855f7',
    topSpeed: 38,
    accel: 28,
  },
  {
    id: 'veh_mesa_super',
    name: 'El Dorado Apex',
    archetype: 'supercar',
    x: 72,
    z: -48,
    yaw: Math.PI,
    color: '#fbbf24',
    topSpeed: 44,
    accel: 34,
  },
];

// Fast & Furious Street Race Circuit (runs strictly along open Ocean Strip 14m boulevards so it works at ANY unlock state!)
export const STREET_RACE_CIRCUIT = [
  { x: 72, z: 24, label: 'Turn 1: Coral Reef Straight' },
  { x: 72, z: 72, label: 'Turn 2: Marina Hairpin' },
  { x: 24, z: 72, label: 'Turn 3: St. Jude Chicane' },
  { x: -24, z: 72, label: 'Turn 4: Academy Stretch' },
  { x: -72, z: 72, label: 'Turn 5: Sunset Corner' },
  { x: -72, z: 24, label: 'Final Turn: Precinct Sprint' },
  { x: 12, z: 24, label: 'FINISH LINE · Ocean Strip' },
];

// Undercover / Contraband Delivery Routes
export const UNDERCOVER_HARBOR_ROUTE = [
  { x: -48, z: -34, label: 'Pickup: Harbor Cargo Depot' },
  { x: 0, z: 35.5, label: 'Drop 1: Sin City Market' },
  { x: 48, z: 35.5, label: 'Drop 2: St. Jude Back Alley' },
];

export const JOSEPH_DRUG_ROUTE = [
  { x: -72, z: 48, label: 'Pickup: Sunset Club Stash' },
  { x: 24, z: 72, label: 'Drop 1: Boardwalk Pier' },
  { x: 72, z: 24, label: 'Drop 2: Coral Reef Corner' },
];

export const MESA_CHECKPOINTS = [
  { x: 72, z: -26, label: 'Convoy Point 1: Mesa Entry' },
  { x: 72, z: -72, label: 'Convoy Point 2: Red-Rock Bend' },
  { x: 24, z: -72, label: 'Convoy Point 3: Salieri Ambush' },
];

export interface AABB {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
}

export function getBuildingAABBs(): AABB[] {
  return CITY_BUILDINGS.map((b) => ({
    minX: b.x - b.w * 0.5,
    maxX: b.x + b.w * 0.5,
    minZ: b.z - b.d * 0.5,
    maxZ: b.z + b.d * 0.5,
  }));
}

export function getLockedBarrierAABBs(unlockedDistricts: DistrictId[]): AABB[] {
  const unlocked = new Set(unlockedDistricts);
  const boxes: AABB[] = [];
  for (const gate of DISTRICT_BARRIERS) {
    if (!unlocked.has(gate.unlocksDistrict)) {
      boxes.push({
        minX: gate.x - gate.w * 0.5,
        maxX: gate.x + gate.w * 0.5,
        minZ: gate.z - gate.d * 0.5,
        maxZ: gate.z + gate.d * 0.5,
      });
    }
  }
  return boxes;
}

export function isPointInLockedDistrict(
  _x: number,
  _z: number,
  _unlockedDistricts: DistrictId[]
): boolean {
  return false;
}

export function resolveWorldCollision(
  x: number,
  z: number,
  radius: number,
  _unlockedDistricts: DistrictId[],
  buildingBoxes: AABB[]
): { x: number; z: number; hitBuilding: boolean; hitLockedGate: boolean } {
  let nx = Math.max(-WORLD_HALF_SIZE + radius, Math.min(WORLD_HALF_SIZE - radius, x));
  let nz = Math.max(-WORLD_HALF_SIZE + radius, Math.min(WORLD_HALF_SIZE - radius, z));
  let hitBuilding = false;
  const hitLockedGate = false;

  for (const box of buildingBoxes) {
    const closestX = Math.max(box.minX, Math.min(nx, box.maxX));
    const closestZ = Math.max(box.minZ, Math.min(nz, box.maxZ));
    const dx = nx - closestX;
    const dz = nz - closestZ;
    const distSq = dx * dx + dz * dz;
    if (distSq < radius * radius) {
      hitBuilding = true;
      if (distSq > 1e-6) {
        const dist = Math.sqrt(distSq);
        const push = radius - dist;
        nx += (dx / dist) * push;
        nz += (dz / dist) * push;
      } else {
        const dLeft = Math.abs(nx - box.minX);
        const dRight = Math.abs(box.maxX - nx);
        const dTop = Math.abs(nz - box.minZ);
        const dBot = Math.abs(box.maxZ - nz);
        const m = Math.min(dLeft, dRight, dTop, dBot);
        if (m === dLeft) nx = box.minX - radius;
        else if (m === dRight) nx = box.maxX + radius;
        else if (m === dTop) nz = box.minZ - radius;
        else nz = box.maxZ + radius;
      }
    }
  }

  return { x: nx, z: nz, hitBuilding, hitLockedGate };
}

/**
 * Projects any world coordinate onto the nearest point on the orthogonal Sin City road network.
 */
function snapToRoadNetwork(x: number, z: number): {
  point: RoadPoint;
  axis: 'x' | 'z';
  lineVal: number;
  neighbors: number[]; // intersection indices in the 4x4 grid (row * 4 + col)
} {
  let bestDist = Infinity;
  let bestPt: RoadPoint = { x: ROAD_X_LINES[0], z: ROAD_Z_LINES[0] };
  let bestAxis: 'x' | 'z' = 'z';
  let bestLineVal = ROAD_Z_LINES[0];
  let bestNeighbors: number[] = [0];

  const clampedX = Math.max(ROAD_X_LINES[0], Math.min(ROAD_X_LINES[ROAD_X_LINES.length - 1], x));
  const clampedZ = Math.max(ROAD_Z_LINES[0], Math.min(ROAD_Z_LINES[ROAD_Z_LINES.length - 1], z));

  // Check horizontal roads (constant z = ROAD_Z_LINES[r])
  for (let r = 0; r < ROAD_Z_LINES.length; r++) {
    const rz = ROAD_Z_LINES[r];
    const d = Math.hypot(x - clampedX, z - rz);
    if (d < bestDist) {
      bestDist = d;
      bestPt = { x: clampedX, z: rz };
      bestAxis = 'z';
      bestLineVal = rz;
      // Adjacent columns along row r
      let colL = 0;
      let colR = ROAD_X_LINES.length - 1;
      for (let c = 0; c < ROAD_X_LINES.length; c++) {
        if (ROAD_X_LINES[c] <= clampedX) colL = c;
      }
      for (let c = ROAD_X_LINES.length - 1; c >= 0; c--) {
        if (ROAD_X_LINES[c] >= clampedX) colR = c;
      }
      bestNeighbors = colL === colR ? [r * 4 + colL] : [r * 4 + colL, r * 4 + colR];
    }
  }

  // Check vertical roads (constant x = ROAD_X_LINES[c])
  for (let c = 0; c < ROAD_X_LINES.length; c++) {
    const rx = ROAD_X_LINES[c];
    const d = Math.hypot(x - rx, z - clampedZ);
    if (d < bestDist) {
      bestDist = d;
      bestPt = { x: rx, z: clampedZ };
      bestAxis = 'x';
      bestLineVal = rx;
      let rowT = 0;
      let rowB = ROAD_Z_LINES.length - 1;
      for (let r = 0; r < ROAD_Z_LINES.length; r++) {
        if (ROAD_Z_LINES[r] <= clampedZ) rowT = r;
      }
      for (let r = ROAD_Z_LINES.length - 1; r >= 0; r--) {
        if (ROAD_Z_LINES[r] >= clampedZ) rowB = r;
      }
      bestNeighbors = rowT === rowB ? [rowT * 4 + c] : [rowT * 4 + c, rowB * 4 + c];
    }
  }

  return { point: bestPt, axis: bestAxis, lineVal: bestLineVal, neighbors: bestNeighbors };
}

/**
 * Computes a clean, shortest street-by-street GPS route along Sin City's road grid
 * so directional arrows stay painted strictly on open roads and never cut through buildings.
 */
export function computeRoadPath(
  startX: number,
  startZ: number,
  targetX: number,
  targetZ: number
): RoadPoint[] {
  const directDist = Math.hypot(targetX - startX, targetZ - startZ);
  if (directDist < 12) {
    return [
      { x: startX, z: startZ },
      { x: targetX, z: targetZ },
    ];
  }

  const sSnap = snapToRoadNetwork(startX, startZ);
  const tSnap = snapToRoadNetwork(targetX, targetZ);

  // Build 18-node graph: 0..15 are the 4x4 road intersections, 16 is sSnap.point, 17 is tSnap.point
  const nodes: RoadPoint[] = [];
  for (let r = 0; r < 4; r++) {
    for (let c = 0; c < 4; c++) {
      nodes.push({ x: ROAD_X_LINES[c], z: ROAD_Z_LINES[r] });
    }
  }
  const START_IDX = 16;
  const TARGET_IDX = 17;
  nodes.push(sSnap.point);
  nodes.push(tSnap.point);

  const adj: { to: number; w: number }[][] = Array.from({ length: 18 }, () => []);
  const addEdge = (a: number, b: number) => {
    const w = Math.hypot(nodes[a].x - nodes[b].x, nodes[a].z - nodes[b].z);
    adj[a].push({ to: b, w });
    adj[b].push({ to: a, w });
  };

  // Connect 4x4 orthogonal road grid
  for (let r = 0; r < 4; r++) {
    for (let c = 0; c < 4; c++) {
      const idx = r * 4 + c;
      if (c + 1 < 4) addEdge(idx, r * 4 + (c + 1));
      if (r + 1 < 4) addEdge(idx, (r + 1) * 4 + c);
    }
  }

  // Connect start/target projections to their immediate road segment intersections
  for (const n of sSnap.neighbors) addEdge(START_IDX, n);
  for (const n of tSnap.neighbors) addEdge(TARGET_IDX, n);

  // If both projections lie on the exact same straight road centerline, connect directly!
  if (sSnap.axis === tSnap.axis && sSnap.lineVal === tSnap.lineVal) {
    addEdge(START_IDX, TARGET_IDX);
  }

  // Dijkstra shortest path from START_IDX (16) to TARGET_IDX (17)
  const dist = new Array<number>(18).fill(Infinity);
  const prev = new Array<number>(18).fill(-1);
  const visited = new Array<boolean>(18).fill(false);
  dist[START_IDX] = 0;

  for (let step = 0; step < 18; step++) {
    let u = -1;
    let best = Infinity;
    for (let i = 0; i < 18; i++) {
      if (!visited[i] && dist[i] < best) {
        best = dist[i];
        u = i;
      }
    }
    if (u === -1 || u === TARGET_IDX) break;
    visited[u] = true;
    for (const edge of adj[u]) {
      if (!visited[edge.to] && dist[u] + edge.w < dist[edge.to]) {
        dist[edge.to] = dist[u] + edge.w;
        prev[edge.to] = u;
      }
    }
  }

  const rawPath: RoadPoint[] = [];
  let cur = TARGET_IDX;
  while (cur !== -1) {
    rawPath.push(nodes[cur]);
    cur = prev[cur];
  }
  rawPath.reverse();

  // Prepend player pos if off-road & append exact destination if off-road
  const full: RoadPoint[] = [];
  const pushClean = (pt: RoadPoint) => {
    const last = full[full.length - 1];
    if (!last || Math.hypot(pt.x - last.x, pt.z - last.z) > 1.8) {
      full.push(pt);
    }
  };
  pushClean({ x: startX, z: startZ });
  for (const p of rawPath) pushClean(p);
  pushClean({ x: targetX, z: targetZ });

  return full;
}
