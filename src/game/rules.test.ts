import test from 'node:test';
import assert from 'node:assert/strict';
import {
  getBuildingAABBs,
  getDistrictAt,
  JOSEPH_LINE_MISSIONS,
  PLAYER_SPAWN,
  POLICE_STORY_MISSIONS,
  resolveWorldCollision,
} from './cityData';
import {
  applyCarUpgrade,
  applyChurchService,
  applyDamageToPlayer,
  applyHospitalTreatment,
  applyMarketPurchase,
  applyMissionCompletion,
  applySchoolCourse,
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
  listUserProfiles,
  loadSavedProgress,
  recordRaceWinTime,
  saveProgressToStorage,
  selectUserProfile,
} from './rules';
import { getCurrentStoryChapter, STORY_CHAPTERS, STORY_SCENES } from './storyData';

function createMemoryStorage(): Pick<Storage, 'getItem' | 'setItem'> {
  const map = new Map<string, string>();
  return {
    getItem: (k: string) => map.get(k) ?? null,
    setItem: (k: string, v: string) => {
      map.set(k, v);
    },
  };
}

test('player spawn sits on open boulevard in Ocean Strip with zero building collision', () => {
  const boxes = getBuildingAABBs();
  assert.equal(getDistrictAt(PLAYER_SPAWN.x, PLAYER_SPAWN.z), 'ocean_strip');
  const res = resolveWorldCollision(PLAYER_SPAWN.x, PLAYER_SPAWN.z, 0.8, ['ocean_strip'], boxes);
  assert.equal(res.hitBuilding, false);
  assert.equal(res.hitLockedGate, false);
});

test('locked districts block crossing until unlocked by 4-level police story progression', () => {
  const boxes = getBuildingAABBs();
  const blocked = resolveWorldCollision(-24, -22, 0.8, ['ocean_strip'], boxes);
  assert.equal(blocked.hitLockedGate, true);
  assert.ok(blocked.z >= -16.5);

  const p0 = createDefaultProgress('police_story');
  const m1 = applyMissionCompletion(p0, 'l1_market_sweep');
  assert.equal(m1.unlockedDistrict, 'downtown_harbor');
  assert.equal(m1.unlockedWeapon, 'smg');

  const allowed = resolveWorldCollision(-24, -22, 0.8, m1.progress.unlockedDistricts, boxes);
  assert.equal(allowed.hitLockedGate, false);
});

test('4-level police story enforces strict sequential order and storyline purity', () => {
  assert.equal(POLICE_STORY_MISSIONS.length, 4);
  assert.equal(STORY_CHAPTERS.length, 4);
  assert.ok(STORY_SCENES.prologue.lines.length >= 3);
  assert.ok(STORY_SCENES.joseph_intro.lines.length >= 2);
  assert.ok(JOSEPH_LINE_MISSIONS.length >= 6);

  // Storyline purity: Police officers cannot rob First Sin Bank; Joseph Line can!
  assert.equal(checkActivityAllowedInMode('police_story', 'bank_heist').allowed, false);
  assert.equal(checkActivityAllowedInMode('joseph_line', 'bank_heist').allowed, true);
  assert.equal(checkActivityAllowedInMode('police_story', 'joseph_mission').allowed, false);

  let p = createDefaultProgress('police_story');
  assert.equal(checkPoliceLevelUnlocked(p.completedMissions, 'l1_market_sweep').unlocked, true);
  assert.equal(checkPoliceLevelUnlocked(p.completedMissions, 'l2_undercover_drop').unlocked, false);
  assert.equal(checkPoliceLevelUnlocked(p.completedMissions, 'l3_midnight_race').unlocked, false);
  assert.equal(getCurrentStoryChapter(p.completedMissions).levelNumber, 1);

  p = applyMissionCompletion(p, 'l1_market_sweep').progress;
  assert.equal(checkPoliceLevelUnlocked(p.completedMissions, 'l2_undercover_drop').unlocked, true);
  assert.equal(getCurrentStoryChapter(p.completedMissions).levelNumber, 2);

  p = applyMissionCompletion(p, 'l2_undercover_drop').progress;
  assert.equal(p.deliveriesCompleted, 1);
  assert.equal(checkPoliceLevelUnlocked(p.completedMissions, 'l3_midnight_race').unlocked, true);
  assert.equal(getCurrentStoryChapter(p.completedMissions).levelNumber, 3);

  p = applyMissionCompletion(p, 'l3_midnight_race').progress;
  assert.equal(p.racesWon, 1);
  assert.equal(checkPoliceLevelUnlocked(p.completedMissions, 'l4_sin_crown').unlocked, true);
  assert.equal(getCurrentStoryChapter(p.completedMissions).levelNumber, 4);

  p = applyMissionCompletion(p, 'l4_sin_crown').progress;
  assert.equal(countCompletedStoryLevels(p.completedMissions), 4);
});

test('multi-user localStorage profiles save, isolate, switch, and continue cleanly', () => {
  const storage = createMemoryStorage();
  const joseph = createUserProfile(storage, 'Joseph', 'joseph_line');
  const josephSaved = {
    ...joseph,
    cash: 2450,
    lastPosition: { x: 24, z: 48, yaw: 1.5 },
    savedHp: 88,
  };
  saveProgressToStorage(storage, josephSaved);

  const ada = createUserProfile(storage, 'Ada', 'police_story');
  const adaProg = applyMissionCompletion(ada, 'l1_market_sweep').progress;
  saveProgressToStorage(storage, adaProg);

  const list = listUserProfiles(storage);
  assert.ok(list.length >= 2);
  assert.ok(list.some((u) => u.name === 'Joseph' && u.cash === 2450));
  assert.ok(list.some((u) => u.name === 'Ada' && u.storyLevelsCompleted === 1));

  // Switch back to Joseph and verify exact saved position & cash restored
  const resumedJoseph = selectUserProfile(storage, joseph.profileId);
  assert.equal(resumedJoseph.profileName, 'Joseph');
  assert.equal(resumedJoseph.cash, 2450);
  assert.equal(resumedJoseph.lastPosition?.x, 24);
  assert.equal(resumedJoseph.savedHp, 88);

  // Active profile in storage matches resumedJoseph
  const active = loadSavedProgress(storage);
  assert.equal(active.profileId, joseph.profileId);

  // Deleting Joseph leaves Ada intact
  const afterDel = deleteUserProfile(storage, joseph.profileId);
  assert.notEqual(afterDel.profileId, joseph.profileId);
});

test('Fast & Furious race position ranking, best time record, and travel mode rules work deterministically', () => {
  const pos1 = computeRacePosition(
    [
      { id: 'player', checkpointIdx: 4, distToNext: 12, finished: false },
      { id: 'ai_1', checkpointIdx: 3, distToNext: 5, finished: false },
      { id: 'ai_2', checkpointIdx: 4, distToNext: 28, finished: false },
    ],
    'player'
  );
  assert.equal(pos1, 1);

  const pos2 = computeRacePosition(
    [
      { id: 'player', checkpointIdx: 5, distToNext: 18, finished: false },
      { id: 'ai_1', checkpointIdx: 6, distToNext: 0, finished: true, finishOrder: 1 },
    ],
    'player'
  );
  assert.equal(pos2, 2);

  let p = createDefaultProgress('joseph_line');
  const r1 = recordRaceWinTime(p, 34.24);
  assert.equal(r1.isNewRecord, true);
  assert.equal(r1.progress.bestRaceTimeSec, 34.2);
  const r2 = recordRaceWinTime(r1.progress, 38.9);
  assert.equal(r2.isNewRecord, false);
  assert.equal(r2.progress.bestRaceTimeSec, 34.2);
  const r3 = recordRaceWinTime(r2.progress, 29.74);
  assert.equal(r3.isNewRecord, true);
  assert.equal(r3.progress.bestRaceTimeSec, 29.7);

  assert.equal(checkTravelRequirement('car_required', false).allowed, false);
  assert.equal(checkTravelRequirement('car_required', true).allowed, true);
  assert.equal(checkTravelRequirement('foot_required', true).allowed, false);
  assert.equal(checkTravelRequirement('foot_required', false).allowed, true);
  assert.equal(checkTravelRequirement('choice', false).allowed, true);
  assert.equal(checkTravelRequirement('choice', true).allowed, true);
});

test('church clears wanted heat & heals; market sells supplies; hospital & school work cleanly', () => {
  const churchRes = applyChurchService(200, 40);
  assert.equal(churchRes.wantedStars, 0);
  assert.equal(churchRes.hp, 100);
  assert.equal(churchRes.cash, 300);

  const marketRes = applyMarketPurchase(300, 50, 10, 'ammo_crate');
  assert.equal(marketRes.ok, true);
  assert.equal(marketRes.refillAmmo, true);
  assert.equal(marketRes.cash, 180);

  const heal = applyHospitalTreatment(300, 35, 0, 'trauma_care');
  assert.equal(heal.ok, true);
  assert.equal(heal.hp, 100);
  assert.equal(heal.armor, 100);

  const p = createDefaultProgress();
  const c1 = applySchoolCourse(p, 'marksman');
  assert.equal(c1.ok, true);
  assert.ok(computeWeaponDamage('pistol', c1.progress.school) > computeWeaponDamage('pistol', p.school));
  const c2 = applySchoolCourse(c1.progress, 'hustle');
  assert.ok(computeCashMultiplier(c2.progress.school) > 1);
});

test('car customization boosts speed and armor absorbs incoming damage', () => {
  const p = { ...createDefaultProgress(), cash: 1000 };
  const basePerf = computeVehiclePerformance(30, 22, p.carCustomization, p.school);
  const up = applyCarUpgrade(p, { engineTier: 3, spoiler: 'gt_wing' }, 750);
  assert.equal(up.ok, true);
  const tunedPerf = computeVehiclePerformance(30, 22, up.progress.carCustomization, up.progress.school);
  assert.ok(tunedPerf.topSpeed > basePerf.topSpeed * 1.35);

  const hit = applyDamageToPlayer(100, 50, 20);
  assert.equal(hit.defeated, false);
  assert.ok(hit.armor < 50);
  const fatal = applyDamageToPlayer(10, 0, 25);
  assert.equal(fatal.defeated, true);
});
