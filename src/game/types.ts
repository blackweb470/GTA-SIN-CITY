export type GamePhase = 'title' | 'playing' | 'paused' | 'gameover';

export type PlayMode = 'police_story' | 'joseph_line';

export type ActiveOverlay =
  | 'none'
  | 'garage'
  | 'hospital'
  | 'school'
  | 'church'
  | 'market'
  | 'cutscene'
  | 'story_journal'
  | 'dialogue';

export type PortraitId = 'mateo' | 'joseph' | 'rico' | 'elena' | 'salieri' | 'chief';

export type TravelRequirement = 'choice' | 'car_required' | 'foot_required';

export interface StoryLine {
  speaker: string;
  role: string;
  portrait: PortraitId;
  text: string;
}

export interface StoryScene {
  id: string;
  chapterLabel: string;
  title: string;
  lines: StoryLine[];
}

export type DistrictId = 'ocean_strip' | 'downtown_harbor' | 'mesa_strip';

export type WeaponId = 'fists' | 'pistol' | 'smg' | 'shotgun' | 'carbine';

export type SpoilerStyle = 'none' | 'street' | 'gt_wing' | 'twin_turbo';

export type RimStyle = 'chrome' | 'gold' | 'matte_black' | 'vice_teal';

export type UnderglowColor = 'none' | '#ff2a85' | '#00e5ff' | '#ff9e00' | '#a3ff12';

export type EngineTier = 1 | 2 | 3;

export interface CarCustomization {
  bodyColor: string;
  rimStyle: RimStyle;
  spoiler: SpoilerStyle;
  underglow: UnderglowColor;
  engineTier: EngineTier;
}

export interface WeaponDef {
  id: WeaponId;
  slot: number;
  name: string;
  role: string;
  damage: number;
  fireRate: number;
  range: number;
  pellets: number;
  spread: number;
  cost: number;
  ammoCost: number;
  maxAmmo: number;
  isMelee?: boolean;
  color: string;
}

export interface BuildingDef {
  id: string;
  name: string;
  district: DistrictId;
  x: number;
  z: number;
  w: number;
  d: number;
  h: number;
  color: string;
  accentColor: string;
  roofStyle:
    | 'flat'
    | 'artdeco'
    | 'hospital'
    | 'bank'
    | 'school'
    | 'garage'
    | 'villa'
    | 'church'
    | 'market'
    | 'precinct';
}

export type LandmarkKind =
  | 'hospital'
  | 'bank'
  | 'school'
  | 'garage'
  | 'church'
  | 'market'
  | 'precinct'
  | 'mission_giver';

export interface LandmarkDef {
  id: string;
  kind: LandmarkKind;
  name: string;
  subtitle: string;
  district: DistrictId;
  x: number;
  z: number;
  radius: number;
  color: string;
  mapCode: string;
  missionId?: string;
}

export interface BarrierDef {
  id: string;
  unlocksDistrict: DistrictId;
  x: number;
  z: number;
  w: number;
  d: number;
  label: string;
}

export type MissionObjectiveType =
  | 'foot_investigate_eliminate' // Level 1: Foot visit Market -> eliminate dealers
  | 'undercover_delivery'        // Level 2 & Joseph Drug Run: pickup & drop contraband
  | 'street_race'                // Level 3 & Joseph Street Race: beat 3 AI cars
  | 'final_showdown'             // Level 4: intercept convoy checkpoints + defeat cartel bosses
  | 'bank_heist'                 // Joseph Bank Heist
  | 'church_service'             // Joseph Attend Church (on-foot)
  | 'market_errand'              // Joseph Market Run (on-foot)
  | 'street_shootout';           // Joseph Shootout Contract

export interface MissionDef {
  id: string;
  line: PlayMode;
  levelNumber?: number; // 1..4 for police_story
  giverId: string;
  giverName: string;
  title: string;
  briefing: string;
  district: DistrictId;
  objectiveType: MissionObjectiveType;
  travelRule: TravelRequirement;
  targetCount: number;
  rewardCash: number;
  unlocksWeapon?: WeaponId;
  unlocksDistrict?: DistrictId;
  unlocksSupercar?: boolean;
}

export interface SchoolUpgrades {
  drivingLevel: number;
  marksmanLevel: number;
  hustleLevel: number;
}

export interface SaveProgress {
  profileId: string;
  profileName: string;
  lastSavedAt: number;
  playMode: PlayMode;
  cash: number;
  unlockedDistricts: DistrictId[];
  unlockedWeapons: WeaponId[];
  completedMissions: string[];
  seenScenes: string[];
  school: SchoolUpgrades;
  carCustomization: CarCustomization;
  bestCash: number;
  enemiesDefeated: number;
  banksRobbed: number;
  racesWon: number;
  deliveriesCompleted: number;
  bestRaceTimeSec: number | null;
  lastPosition?: { x: number; z: number; yaw: number };
  savedHp?: number;
  savedArmor?: number;
  savedActiveWeapon?: WeaponId;
  savedActiveMissionId?: string | null;
}

export interface UserProfileSummary {
  id: string;
  name: string;
  playMode: PlayMode;
  cash: number;
  storyLevelsCompleted: number;
  racesWon: number;
  bestRaceTimeSec: number | null;
  lastSavedAt: number;
}

export interface ProfileStore {
  activeProfileId: string;
  profiles: Record<string, SaveProgress>;
}

export type InteriorKind = 'bank' | 'hospital' | 'church' | 'market' | 'school' | 'precinct';

export interface RoadPoint {
  x: number;
  z: number;
}

export interface NearbyPrompt {
  id: string;
  kind:
    | LandmarkKind
    | 'vehicle'
    | 'barrier'
    | 'interior_station'
    | 'interior_exit'
    | 'talk_npc';
  keyLabel: string;
  title: string;
  subtitle: string;
}

export interface MinimapBlip {
  x: number;
  z: number;
  kind: 'player' | 'vehicle' | 'enemy' | 'police' | 'objective' | 'checkpoint' | 'racer';
  color: string;
}

export interface WaypointInfo {
  x: number;
  z: number;
  label: string;
  distanceMeters: number;
  bearingRad: number; // angle from player toward the next turn along the road path
  travelRule: TravelRequirement;
  routePoints: RoadPoint[];
}

export interface RaceHudState {
  active: boolean;
  position: number;
  totalRacers: number;
  checkpoint: number;
  totalCheckpoints: number;
  elapsedSec: number;
}

export interface ActiveMissionState {
  missionId: string;
  line: PlayMode;
  levelNumber?: number;
  title: string;
  objectiveText: string;
  travelRule: TravelRequirement;
  progress: number;
  target: number;
  stage: number; // sub-stage for multi-step missions (e.g. 0=reach market, 1=clear dealers)
  timeRemaining?: number;
}

export interface BankHeistState {
  active: boolean;
  timeRemaining: number;
  totalTime: number;
  cooldownRemaining: number;
}

export interface EndRunSnapshot {
  outcome: 'wasted' | 'mission_failed' | 'case_closed';
  reason: string;
  failedMissionId?: string;
  playMode: PlayMode;
  cash: number;
  storyLevelsCompleted: number;
  totalStoryLevels: number;
  enemiesDefeated: number;
  banksRobbed: number;
  racesWon: number;
  deliveriesCompleted: number;
  bestRaceTimeSec: number | null;
}

export interface HudSnapshot {
  profileId: string;
  profileName: string;
  playMode: PlayMode;
  characterName: string;
  hp: number;
  maxHp: number;
  armor: number;
  maxArmor: number;
  cash: number;
  wantedStars: number;
  district: DistrictId;
  districtLabel: string;
  insideBuilding: {
    kind: InteriorKind;
    name: string;
    npcCount: number;
  } | null;
  mode: 'foot' | 'driving';
  speedMph: number;
  vehicleName: string;
  activeWeapon: WeaponId;
  ammo: Record<WeaponId, number>;
  unlockedWeapons: WeaponId[];
  unlockedDistricts: DistrictId[];
  completedMissions: string[];
  storyChapterTitle: string;
  storyChapterHint: string;
  activeMission: ActiveMissionState | null;
  waypoint: WaypointInfo | null;
  race: RaceHudState;
  bankHeist: BankHeistState;
  nearbyPrompt: NearbyPrompt | null;
  nearbyPerson: { id: string; name: string } | null;
  notification: { text: string; tone: 'gold' | 'emerald' | 'crimson' | 'cyan'; id: number } | null;
  playerX: number;
  playerZ: number;
  playerYaw: number;
  blips: MinimapBlip[];
  school: SchoolUpgrades;
  carCustomization: CarCustomization;
  enemiesDefeated: number;
  banksRobbed: number;
  racesWon: number;
  deliveriesCompleted: number;
  bestRaceTimeSec: number | null;
  muted: boolean;
}
