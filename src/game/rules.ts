import { MISSIONS, POLICE_STORY_MISSIONS } from './cityData';
import type {
  CarCustomization,
  DistrictId,
  EngineTier,
  PlayMode,
  ProfileStore,
  RimStyle,
  SaveProgress,
  SchoolUpgrades,
  SpoilerStyle,
  TravelRequirement,
  UnderglowColor,
  UserProfileSummary,
  WeaponDef,
  WeaponId,
} from './types';

export const SAVE_STORAGE_KEY = 'gta_sin_city_save_v2';
export const PROFILES_STORAGE_KEY = 'gta_sin_city_profiles_v1';
export const DEFAULT_PROFILE_ID = 'player_1';

export const WEAPONS: Record<WeaponId, WeaponDef> = {
  fists: {
    id: 'fists',
    slot: 1,
    name: 'Police Baton',
    role: 'Melee · Heavy Knockback',
    damage: 34,
    fireRate: 2.2,
    range: 3.4,
    pellets: 1,
    spread: 0,
    cost: 0,
    ammoCost: 0,
    maxAmmo: 999,
    isMelee: true,
    color: '#cbd5e1',
  },
  pistol: {
    id: 'pistol',
    slot: 2,
    name: '9mm Service Pistol',
    role: 'Sidearm · Crisp Precision',
    damage: 28,
    fireRate: 3.6,
    range: 44,
    pellets: 1,
    spread: 0.024,
    cost: 0,
    ammoCost: 40,
    maxAmmo: 120,
    color: '#facc15',
  },
  smg: {
    id: 'smg',
    slot: 3,
    name: 'Sin Tactical SMG',
    role: 'Rapid · Crowd Control',
    damage: 19,
    fireRate: 9.5,
    range: 40,
    pellets: 1,
    spread: 0.062,
    cost: 450,
    ammoCost: 60,
    maxAmmo: 240,
    color: '#22d3ee',
  },
  shotgun: {
    id: 'shotgun',
    slot: 4,
    name: 'Palm Pump Shotgun',
    role: 'Close Range · 5-Pellet Blast',
    damage: 18,
    fireRate: 1.35,
    range: 25,
    pellets: 5,
    spread: 0.14,
    cost: 800,
    ammoCost: 75,
    maxAmmo: 64,
    color: '#fb923c',
  },
  carbine: {
    id: 'carbine',
    slot: 5,
    name: 'Sin Assault Carbine',
    role: 'Rifle · High Impact Auto',
    damage: 36,
    fireRate: 6.5,
    range: 56,
    pellets: 1,
    spread: 0.028,
    cost: 1500,
    ammoCost: 90,
    maxAmmo: 200,
    color: '#f43f5e',
  },
};

export const WEAPON_ORDER: WeaponId[] = ['fists', 'pistol', 'smg', 'shotgun', 'carbine'];

export const CAR_PAINT_OPTIONS = [
  { id: 'coral', name: 'Sunset Coral', hex: '#ff4d6d', price: 0 },
  { id: 'teal', name: 'Vice Teal', hex: '#06b6d4', price: 100 },
  { id: 'gold', name: 'Desert Gold', hex: '#f59e0b', price: 150 },
  { id: 'obsidian', name: 'Midnight Pursuit', hex: '#1e1b2e', price: 150 },
  { id: 'crimson', name: 'Sin Crimson', hex: '#dc2626', price: 200 },
  { id: 'lime', name: 'Turbo Lime', hex: '#84cc16', price: 200 },
];

export const CAR_RIM_OPTIONS: { id: RimStyle; name: string; price: number }[] = [
  { id: 'chrome', name: 'Chrome Alloy', price: 0 },
  { id: 'gold', name: '24K Gold Spoke', price: 200 },
  { id: 'matte_black', name: 'Stealth Matte', price: 150 },
  { id: 'vice_teal', name: 'Vice Teal Trim', price: 250 },
];

export const CAR_SPOILER_OPTIONS: { id: SpoilerStyle; name: string; price: number }[] = [
  { id: 'none', name: 'Stock Deck', price: 0 },
  { id: 'street', name: 'Street Lip Wing', price: 180 },
  { id: 'gt_wing', name: 'GT Carbon Wing', price: 320 },
  { id: 'twin_turbo', name: 'Twin-Turbo Aero', price: 450 },
];

export const CAR_UNDERGLOW_OPTIONS: { id: UnderglowColor; name: string; price: number }[] = [
  { id: 'none', name: 'Off', price: 0 },
  { id: '#ff2a85', name: 'Flamingo Pink', price: 150 },
  { id: '#00e5ff', name: 'Ocean Cyan', price: 150 },
  { id: '#ff9e00', name: 'Sunset Amber', price: 150 },
  { id: '#a3ff12', name: 'Acid Lime', price: 200 },
];

export const ENGINE_TIERS: {
  tier: EngineTier;
  name: string;
  speedMult: number;
  accelMult: number;
  price: number;
}[] = [
  { tier: 1, name: 'Stock V6', speedMult: 1.0, accelMult: 1.0, price: 0 },
  { tier: 2, name: 'Street Turbo', speedMult: 1.22, accelMult: 1.25, price: 350 },
  { tier: 3, name: 'Nitro Supercharger', speedMult: 1.45, accelMult: 1.5, price: 750 },
];

export const BANK_HEIST_REWARD = 1500;
export const BANK_HEIST_DURATION = 10;
export const BANK_HEIST_COOLDOWN = 45;

export const HOSPITAL_PACKAGES = {
  quick_heal: {
    id: 'quick_heal',
    name: 'Emergency Treatment',
    description: 'Restores health to 100 HP immediately.',
    cost: 100,
    hpRestore: 100,
    armorRestore: 0,
  },
  trauma_care: {
    id: 'trauma_care',
    name: 'Trauma Recovery + Kevlar',
    description: 'Restores 100 HP and equips 100 Armor.',
    cost: 250,
    hpRestore: 100,
    armorRestore: 100,
  },
} as const;

export const SCHOOL_COURSES = {
  driving: {
    id: 'driving' as const,
    name: 'Pursuit & Drift Driving',
    description: '+12% top speed & tighter cornering per level (great for Street Races!).',
    baseCost: 150,
    maxLevel: 3,
  },
  marksman: {
    id: 'marksman' as const,
    name: 'Police Range Drill',
    description: '+15% weapon damage & faster reload per level.',
    baseCost: 200,
    maxLevel: 3,
  },
  hustle: {
    id: 'hustle' as const,
    name: 'Sin City Street Economics',
    description: '+20% cash rewards from races, drops, heists & missions, plus $250 grant.',
    baseCost: 100,
    maxLevel: 3,
  },
};

export const MARKET_ITEMS = {
  fresh_meal: {
    id: 'fresh_meal',
    name: 'Street Market Feast',
    description: 'Restores +45 HP at the fresh food stalls.',
    cost: 60,
  },
  ammo_crate: {
    id: 'ammo_crate',
    name: 'Full Ammo Resupply',
    description: 'Refills ammo for every unlocked firearm to max capacity.',
    cost: 120,
  },
  kevlar_vest: {
    id: 'kevlar_vest',
    name: 'Undercover Light Armor',
    description: 'Restores Armor to 75 without drawing heat.',
    cost: 150,
  },
} as const;

export function createDefaultCustomization(): CarCustomization {
  return {
    bodyColor: '#ff4d6d',
    rimStyle: 'chrome',
    spoiler: 'none',
    underglow: 'none',
    engineTier: 1,
  };
}

export function createDefaultProgress(
  playMode: PlayMode = 'police_story',
  profileId = DEFAULT_PROFILE_ID,
  profileName = 'Officer 1'
): SaveProgress {
  return {
    profileId,
    profileName,
    lastSavedAt: Date.now(),
    playMode,
    cash: 550,
    unlockedDistricts: ['ocean_strip'],
    unlockedWeapons: ['fists', 'pistol'],
    completedMissions: [],
    seenScenes: [],
    school: {
      drivingLevel: 0,
      marksmanLevel: 0,
      hustleLevel: 0,
    },
    carCustomization: createDefaultCustomization(),
    bestCash: 550,
    enemiesDefeated: 0,
    banksRobbed: 0,
    racesWon: 0,
    deliveriesCompleted: 0,
    bestRaceTimeSec: null,
    savedActiveMissionId: null,
  };
}

export function computeWeaponDamage(weaponId: WeaponId, school: SchoolUpgrades): number {
  const base = WEAPONS[weaponId].damage;
  return Math.round(base * (1 + school.marksmanLevel * 0.15));
}

export function computeVehiclePerformance(
  baseTopSpeed: number,
  baseAccel: number,
  custom: CarCustomization,
  school: SchoolUpgrades
): { topSpeed: number; accel: number; turnRate: number } {
  const tier = ENGINE_TIERS.find((t) => t.tier === custom.engineTier) ?? ENGINE_TIERS[0];
  const drivingBonus = 1 + school.drivingLevel * 0.12;
  return {
    topSpeed: baseTopSpeed * tier.speedMult * drivingBonus,
    accel: baseAccel * tier.accelMult * drivingBonus,
    turnRate: 2.45 * (1 + school.drivingLevel * 0.08),
  };
}

export function computeCashMultiplier(school: SchoolUpgrades): number {
  return 1 + school.hustleLevel * 0.2;
}

export function checkTravelRequirement(
  rule: TravelRequirement,
  isDriving: boolean
): { allowed: boolean; warning?: string } {
  if (rule === 'car_required' && !isDriving) {
    return { allowed: false, warning: 'CAR REQUIRED! Hop into a car [F] to continue this objective.' };
  }
  if (rule === 'foot_required' && isDriving) {
    return { allowed: false, warning: 'ON FOOT REQUIRED! Exit your vehicle [F] to enter this zone.' };
  }
  return { allowed: true };
}

/**
 * Enforces strict Police Storyline integrity vs Joseph Line street ops:
 * - On-duty Police Story characters protect First Sin Bank (no bank robberies).
 * - Police Story Levels must be played in linked 1 -> 2 -> 3 -> 4 sequence.
 */
export function checkActivityAllowedInMode(
  playMode: PlayMode,
  activity: 'bank_heist' | 'joseph_mission' | 'police_mission'
): { allowed: boolean; reason?: string } {
  if (playMode === 'police_story' && activity === 'bank_heist') {
    return {
      allowed: false,
      reason: 'Officer Mateo protects First Sin Bank during Police Story! Switch to Joseph Line [J] to rob the bank.',
    };
  }
  if (playMode === 'police_story' && activity === 'joseph_mission') {
    return {
      allowed: false,
      reason: 'Street contracts belong to Joseph Line! Switch to Joseph Line [J] to play free street ops.',
    };
  }
  return { allowed: true };
}

export function checkPoliceLevelUnlocked(
  completedMissions: string[],
  missionId: string
): { unlocked: boolean; reason?: string } {
  const ordered = POLICE_STORY_MISSIONS;
  const idx = ordered.findIndex((m) => m.id === missionId);
  if (idx <= 0) return { unlocked: true };
  const prev = ordered[idx - 1];
  if (!completedMissions.includes(prev.id)) {
    return {
      unlocked: false,
      reason: `Stick to Case File 407 order: complete ${prev.title} first to unlock ${ordered[idx].title}!`,
    };
  }
  return { unlocked: true };
}

export function recordRaceWinTime(
  progress: SaveProgress,
  elapsedSec: number
): { progress: SaveProgress; isNewRecord: boolean } {
  const cleanTime = Math.max(1, Math.round(elapsedSec * 10) / 10);
  const prevBest = progress.bestRaceTimeSec;
  const isNewRecord = prevBest === null || cleanTime < prevBest;
  return {
    isNewRecord,
    progress: {
      ...progress,
      bestRaceTimeSec: isNewRecord ? cleanTime : prevBest,
    },
  };
}

export interface RacerStandingInput {
  id: string;
  checkpointIdx: number;
  distToNext: number;
  finished: boolean;
  finishOrder?: number;
}

/**
 * Pure deterministic race standings calculator:
 * Finished racers rank by finishOrder; active racers rank by higher checkpointIdx then smaller distToNext.
 */
export function computeRacePosition(racers: RacerStandingInput[], playerId: string): number {
  const sorted = [...racers].sort((a, b) => {
    if (a.finished && b.finished) return (a.finishOrder ?? 99) - (b.finishOrder ?? 99);
    if (a.finished) return -1;
    if (b.finished) return 1;
    if (a.checkpointIdx !== b.checkpointIdx) return b.checkpointIdx - a.checkpointIdx;
    return a.distToNext - b.distToNext;
  });
  const idx = sorted.findIndex((r) => r.id === playerId);
  return idx >= 0 ? idx + 1 : racers.length;
}

export function applyChurchService(
  cash: number,
  hp: number
): { cash: number; hp: number; wantedStars: number; message: string } {
  return {
    cash: cash + 100,
    hp: Math.min(100, Math.max(hp, 100)),
    wantedStars: 0,
    message: 'Attended St. Jude Church service! Wanted Stars cleared, HP restored & +$100 community blessing.',
  };
}

export function applyMarketPurchase(
  cash: number,
  hp: number,
  armor: number,
  itemKey: keyof typeof MARKET_ITEMS
): { ok: boolean; cash: number; hp: number; armor: number; refillAmmo: boolean; message: string } {
  const item = MARKET_ITEMS[itemKey];
  if (cash < item.cost) {
    return {
      ok: false,
      cash,
      hp,
      armor,
      refillAmmo: false,
      message: `Need $${item.cost} for ${item.name}.`,
    };
  }
  return {
    ok: true,
    cash: cash - item.cost,
    hp: itemKey === 'fresh_meal' ? Math.min(100, hp + 45) : hp,
    armor: itemKey === 'kevlar_vest' ? Math.max(armor, 75) : armor,
    refillAmmo: itemKey === 'ammo_crate',
    message: `Bought ${item.name} at Sin City Market!`,
  };
}

export function applyHospitalTreatment(
  cash: number,
  hp: number,
  armor: number,
  packageKey: keyof typeof HOSPITAL_PACKAGES
): { ok: boolean; cash: number; hp: number; armor: number; message: string } {
  const pkg = HOSPITAL_PACKAGES[packageKey];
  const effectiveCost = packageKey === 'quick_heal' && cash < pkg.cost ? 0 : pkg.cost;
  if (cash < effectiveCost) {
    return { ok: false, cash, hp, armor, message: 'Not enough cash for Trauma + Kevlar package.' };
  }
  const nextHp = Math.min(100, Math.max(hp, pkg.hpRestore));
  const nextArmor = Math.min(100, Math.max(armor, pkg.armorRestore));
  return {
    ok: true,
    cash: cash - effectiveCost,
    hp: nextHp,
    armor: nextArmor,
    message:
      effectiveCost === 0
        ? 'County clinic patched you up to 100 HP.'
        : `${pkg.name} complete! Health & protection restored.`,
  };
}

export function applySchoolCourse(
  progress: SaveProgress,
  courseKey: keyof typeof SCHOOL_COURSES
): { ok: boolean; progress: SaveProgress; message: string } {
  const course = SCHOOL_COURSES[courseKey];
  const school = { ...progress.school };
  const currentLevel =
    courseKey === 'driving'
      ? school.drivingLevel
      : courseKey === 'marksman'
        ? school.marksmanLevel
        : school.hustleLevel;

  if (currentLevel >= course.maxLevel) {
    return { ok: false, progress, message: `${course.name} already mastered (Level ${course.maxLevel}).` };
  }

  const cost = course.baseCost * (currentLevel + 1);
  if (progress.cash < cost) {
    return { ok: false, progress, message: `Need $${cost} tuition for ${course.name}.` };
  }

  let nextCash = progress.cash - cost;
  if (courseKey === 'driving') school.drivingLevel += 1;
  else if (courseKey === 'marksman') school.marksmanLevel += 1;
  else {
    school.hustleLevel += 1;
    nextCash += 250;
  }

  const updated: SaveProgress = {
    ...progress,
    cash: nextCash,
    bestCash: Math.max(progress.bestCash, nextCash),
    school,
  };

  return {
    ok: true,
    progress: updated,
    message:
      courseKey === 'hustle'
        ? `Graduated ${course.name} Lv.${school.hustleLevel}! +20% earnings & $250 grant.`
        : `Completed ${course.name} Lv.${currentLevel + 1}!`,
  };
}

export function applyMissionCompletion(
  progress: SaveProgress,
  missionId: string
): { progress: SaveProgress; rewardPaid: number; unlockedDistrict?: DistrictId; unlockedWeapon?: WeaponId } {
  const mission = MISSIONS.find((m) => m.id === missionId);
  if (!mission) {
    return { progress, rewardPaid: 0 };
  }

  const alreadyDone = progress.completedMissions.includes(missionId);
  const rewardPaid =
    mission.line === 'joseph_line' || !alreadyDone
      ? Math.round(mission.rewardCash * computeCashMultiplier(progress.school))
      : Math.round(mission.rewardCash * 0.4);

  const completedMissions = alreadyDone
    ? progress.completedMissions
    : [...progress.completedMissions, missionId];

  const unlockedDistricts = [...progress.unlockedDistricts];
  let unlockedDistrict: DistrictId | undefined;
  if (mission.unlocksDistrict && !unlockedDistricts.includes(mission.unlocksDistrict)) {
    unlockedDistricts.push(mission.unlocksDistrict);
    unlockedDistrict = mission.unlocksDistrict;
  }

  const unlockedWeapons = [...progress.unlockedWeapons];
  let unlockedWeapon: WeaponId | undefined;
  if (mission.unlocksWeapon && !unlockedWeapons.includes(mission.unlocksWeapon)) {
    unlockedWeapons.push(mission.unlocksWeapon);
    unlockedWeapon = mission.unlocksWeapon;
  }

  const nextCash = progress.cash + rewardPaid;
  const racesWon =
    mission.objectiveType === 'street_race' ? progress.racesWon + 1 : progress.racesWon;
  const deliveriesCompleted =
    mission.objectiveType === 'undercover_delivery'
      ? progress.deliveriesCompleted + 1
      : progress.deliveriesCompleted;

  return {
    progress: {
      ...progress,
      cash: nextCash,
      bestCash: Math.max(progress.bestCash, nextCash),
      completedMissions,
      unlockedDistricts,
      unlockedWeapons,
      racesWon,
      deliveriesCompleted,
    },
    rewardPaid,
    unlockedDistrict,
    unlockedWeapon,
  };
}

export function countCompletedStoryLevels(completedMissions: string[]): number {
  return POLICE_STORY_MISSIONS.filter((m) => completedMissions.includes(m.id)).length;
}

export function applyBankHeistPayout(progress: SaveProgress): {
  progress: SaveProgress;
  payout: number;
} {
  const payout = Math.round(BANK_HEIST_REWARD * computeCashMultiplier(progress.school));
  const nextCash = progress.cash + payout;
  return {
    payout,
    progress: {
      ...progress,
      cash: nextCash,
      bestCash: Math.max(progress.bestCash, nextCash),
      banksRobbed: progress.banksRobbed + 1,
    },
  };
}

export function applyCarUpgrade(
  progress: SaveProgress,
  patch: Partial<CarCustomization>,
  price: number
): { ok: boolean; progress: SaveProgress; message: string } {
  if (progress.cash < price) {
    return { ok: false, progress, message: `Need $${price} for this upgrade.` };
  }
  const nextCash = progress.cash - price;
  return {
    ok: true,
    progress: {
      ...progress,
      cash: nextCash,
      carCustomization: {
        ...progress.carCustomization,
        ...patch,
      },
    },
    message: price > 0 ? `Installed upgrade (-$${price}).` : 'Custom style applied!',
  };
}

export function applyDamageToPlayer(
  hp: number,
  armor: number,
  damage: number
): { hp: number; armor: number; defeated: boolean } {
  if (damage <= 0) return { hp, armor, defeated: hp <= 0 };
  const armorAbsorb = Math.min(armor, Math.ceil(damage * 0.65));
  const nextArmor = Math.max(0, armor - armorAbsorb);
  const remainingDamage = damage - armorAbsorb;
  const nextHp = Math.max(0, hp - remainingDamage);
  return {
    hp: nextHp,
    armor: nextArmor,
    defeated: nextHp <= 0,
  };
}

function hydrateProgress(
  raw: Partial<SaveProgress> | undefined,
  fallbackId = DEFAULT_PROFILE_ID,
  fallbackName = 'Officer 1'
): SaveProgress {
  const def = createDefaultProgress('police_story', fallbackId, fallbackName);
  if (!raw) return def;
  return {
    profileId: typeof raw.profileId === 'string' && raw.profileId.trim() ? raw.profileId : def.profileId,
    profileName:
      typeof raw.profileName === 'string' && raw.profileName.trim() ? raw.profileName.trim() : def.profileName,
    lastSavedAt: typeof raw.lastSavedAt === 'number' ? raw.lastSavedAt : def.lastSavedAt,
    playMode: raw.playMode === 'joseph_line' ? 'joseph_line' : 'police_story',
    cash: typeof raw.cash === 'number' ? raw.cash : def.cash,
    unlockedDistricts:
      Array.isArray(raw.unlockedDistricts) && raw.unlockedDistricts.length > 0
        ? (raw.unlockedDistricts as DistrictId[])
        : def.unlockedDistricts,
    unlockedWeapons:
      Array.isArray(raw.unlockedWeapons) && raw.unlockedWeapons.length > 0
        ? (raw.unlockedWeapons as WeaponId[])
        : def.unlockedWeapons,
    completedMissions: Array.isArray(raw.completedMissions) ? raw.completedMissions : [],
    seenScenes: Array.isArray(raw.seenScenes) ? raw.seenScenes : [],
    school: {
      drivingLevel: raw.school?.drivingLevel ?? 0,
      marksmanLevel: raw.school?.marksmanLevel ?? 0,
      hustleLevel: raw.school?.hustleLevel ?? 0,
    },
    carCustomization: {
      ...def.carCustomization,
      ...(raw.carCustomization ?? {}),
    },
    bestCash: typeof raw.bestCash === 'number' ? raw.bestCash : def.bestCash,
    enemiesDefeated: typeof raw.enemiesDefeated === 'number' ? raw.enemiesDefeated : 0,
    banksRobbed: typeof raw.banksRobbed === 'number' ? raw.banksRobbed : 0,
    racesWon: typeof raw.racesWon === 'number' ? raw.racesWon : 0,
    deliveriesCompleted: typeof raw.deliveriesCompleted === 'number' ? raw.deliveriesCompleted : 0,
    bestRaceTimeSec: typeof raw.bestRaceTimeSec === 'number' ? raw.bestRaceTimeSec : null,
    lastPosition:
      raw.lastPosition &&
      typeof raw.lastPosition.x === 'number' &&
      typeof raw.lastPosition.z === 'number' &&
      typeof raw.lastPosition.yaw === 'number'
        ? raw.lastPosition
        : undefined,
    savedHp: typeof raw.savedHp === 'number' ? raw.savedHp : undefined,
    savedArmor: typeof raw.savedArmor === 'number' ? raw.savedArmor : undefined,
    savedActiveWeapon: raw.savedActiveWeapon,
    savedActiveMissionId:
      typeof raw.savedActiveMissionId === 'string' ? raw.savedActiveMissionId : null,
  };
}

export function loadProfileStore(storage: Pick<Storage, 'getItem'> | null): ProfileStore {
  const defaultProfile = createDefaultProgress('police_story', DEFAULT_PROFILE_ID, 'Player 1');
  if (!storage) {
    return {
      activeProfileId: DEFAULT_PROFILE_ID,
      profiles: { [DEFAULT_PROFILE_ID]: defaultProfile },
    };
  }
  try {
    const rawStore = storage.getItem(PROFILES_STORAGE_KEY);
    if (rawStore) {
      const parsed = JSON.parse(rawStore) as Partial<ProfileStore>;
      const profiles: Record<string, SaveProgress> = {};
      if (parsed.profiles && typeof parsed.profiles === 'object') {
        for (const [id, entry] of Object.entries(parsed.profiles)) {
          profiles[id] = hydrateProgress(entry, id, entry?.profileName ?? id);
        }
      }
      const ids = Object.keys(profiles);
      if (ids.length > 0) {
        const activeId =
          parsed.activeProfileId && profiles[parsed.activeProfileId]
            ? parsed.activeProfileId
            : ids[0];
        return { activeProfileId: activeId, profiles };
      }
    }

    // Migrate legacy single-user save if present
    const legacyRaw = storage.getItem(SAVE_STORAGE_KEY);
    if (legacyRaw) {
      const migrated = hydrateProgress(
        JSON.parse(legacyRaw) as Partial<SaveProgress>,
        DEFAULT_PROFILE_ID,
        'Player 1'
      );
      return {
        activeProfileId: DEFAULT_PROFILE_ID,
        profiles: { [DEFAULT_PROFILE_ID]: migrated },
      };
    }
  } catch {
    // Fall through to default store
  }

  return {
    activeProfileId: DEFAULT_PROFILE_ID,
    profiles: { [DEFAULT_PROFILE_ID]: defaultProfile },
  };
}

export function saveProfileStore(
  storage: Pick<Storage, 'setItem'> | null,
  store: ProfileStore
): void {
  if (!storage) return;
  try {
    storage.setItem(PROFILES_STORAGE_KEY, JSON.stringify(store));
    const active = store.profiles[store.activeProfileId];
    if (active) {
      storage.setItem(SAVE_STORAGE_KEY, JSON.stringify(active));
    }
  } catch {
    // Ignore storage quota errors
  }
}

export function listUserProfiles(storage: Pick<Storage, 'getItem'> | null): UserProfileSummary[] {
  const store = loadProfileStore(storage);
  return Object.values(store.profiles)
    .map((p) => ({
      id: p.profileId,
      name: p.profileName,
      playMode: p.playMode,
      cash: Math.round(p.cash),
      storyLevelsCompleted: countCompletedStoryLevels(p.completedMissions),
      racesWon: p.racesWon,
      bestRaceTimeSec: p.bestRaceTimeSec,
      lastSavedAt: p.lastSavedAt,
    }))
    .sort((a, b) => b.lastSavedAt - a.lastSavedAt);
}

export function createUserProfile(
  storage: Pick<Storage, 'getItem' | 'setItem'> | null,
  rawName: string,
  playMode: PlayMode = 'police_story'
): SaveProgress {
  const store = loadProfileStore(storage);
  const cleanName = rawName.trim().slice(0, 22) || `Player ${Object.keys(store.profiles).length + 1}`;
  const slug = cleanName.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '') || 'player';
  const id = `${slug}_${Date.now().toString(36)}`;
  const created = createDefaultProgress(playMode, id, cleanName);
  store.profiles[id] = created;
  store.activeProfileId = id;
  saveProfileStore(storage, store);
  return created;
}

export function selectUserProfile(
  storage: Pick<Storage, 'getItem' | 'setItem'> | null,
  profileId: string
): SaveProgress {
  const store = loadProfileStore(storage);
  if (store.profiles[profileId]) {
    store.activeProfileId = profileId;
    saveProfileStore(storage, store);
    return store.profiles[profileId];
  }
  return store.profiles[store.activeProfileId];
}

export function deleteUserProfile(
  storage: Pick<Storage, 'getItem' | 'setItem'> | null,
  profileId: string
): SaveProgress {
  const store = loadProfileStore(storage);
  if (Object.keys(store.profiles).length <= 1) {
    // Reset the sole profile rather than leaving zero profiles
    const sole = store.profiles[store.activeProfileId];
    const reset = createDefaultProgress('police_story', sole.profileId, sole.profileName);
    store.profiles[sole.profileId] = reset;
    saveProfileStore(storage, store);
    return reset;
  }
  delete store.profiles[profileId];
  const remainingIds = Object.keys(store.profiles);
  store.activeProfileId = remainingIds[0];
  saveProfileStore(storage, store);
  return store.profiles[store.activeProfileId];
}

export function loadSavedProgress(storage: Pick<Storage, 'getItem'> | null): SaveProgress {
  const store = loadProfileStore(storage);
  return store.profiles[store.activeProfileId];
}

export function saveProgressToStorage(
  storage: Pick<Storage, 'getItem' | 'setItem'> | null,
  progress: SaveProgress
): void {
  if (!storage) return;
  const store = loadProfileStore(storage);
  const updated: SaveProgress = {
    ...progress,
    lastSavedAt: Date.now(),
  };
  store.profiles[updated.profileId] = updated;
  store.activeProfileId = updated.profileId;
  saveProfileStore(storage, store);
}
