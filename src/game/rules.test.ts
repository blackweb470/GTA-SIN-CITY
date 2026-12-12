import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeRoadPath,
  DISTRICT_BARRIERS,
  getBuildingAABBs,
  getDistrictAt,
  JOSEPH_LINE_MISSIONS,
  PLAYER_SPAWN,
  POLICE_STORY_MISSIONS,
  resolveWorldCollision,
  ROAD_X_LINES,
  ROAD_Z_LINES,
} from './cityData';
import { buildNpcConversation, resolvePostDialogueTransition } from './npcDialogue';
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

test('all city blocks are 100% open with zero barriers and road GPS routes strictly along city roads', () => {
  const boxes = getBuildingAABBs();
  assert.equal(DISTRICT_BARRIERS.length, 0);

  const p0 = createDefaultProgress('police_story');
  assert.deepEqual(p0.unlockedDistricts, ['ocean_strip', 'downtown_harbor', 'mesa_strip']);

  // Crossing into Downtown Harbor & Mesa Strip succeeds immediately with zero locked gate hits
  const harbor = resolveWorldCollision(-24, -22, 0.8, p0.unlockedDistricts, boxes);
  assert.equal(harbor.hitLockedGate, false);
  assert.equal(harbor.z, -22);
  const mesa = resolveWorldCollision(72, -48, 0.8, p0.unlockedDistricts, boxes);
  assert.equal(mesa.hitLockedGate, false);

  // Road GPS pathfinder routes along ROAD_X_LINES / ROAD_Z_LINES between distant landmarks
  const path = computeRoadPath(-7.5, 24, 72, -52);
  assert.ok(path.length >= 3, 'Expected multi-segment road path');
  assert.deepEqual(path[0], { x: -7.5, z: 24 });
  assert.deepEqual(path[path.length - 1], { x: 72, z: -52 });
  // Every intermediate corner lies directly on an official road centerline
  for (let i = 1; i < path.length - 1; i++) {
    const pt = path[i];
    const onRoadX = ROAD_X_LINES.some((rx) => Math.abs(pt.x - rx) < 0.01);
    const onRoadZ = ROAD_Z_LINES.some((rz) => Math.abs(pt.z - rz) < 0.01);
    assert.ok(onRoadX || onRoadZ, `Intermediate GPS node (${pt.x}, ${pt.z}) must lie on a road line`);
  }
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

test('press-to-speak NPC conversations explain why the player is at each location and adapt to play mode', () => {
  // Police Story inside First Sin National Bank
  const bankPolice = buildNpcConversation({
    npcId: 'bank_guard',
    npcLabel: 'Armed Security Guard',
    npcRole: 'interior_npc',
    interiorKind: 'bank',
    playMode: 'police_story',
    activeMission: null,
  });
  assert.equal(bankPolice.locationName, 'First Sin National Bank');
  assert.ok(bankPolice.placeContext.includes('Officer Mateo'));
  assert.ok(bankPolice.options.some((o) => o.action === 'bank_action'));

  // Joseph Line inside First Sin National Bank
  const bankJoseph = buildNpcConversation({
    npcId: 'bank_teller_1',
    npcLabel: 'Head Teller',
    npcRole: 'interior_npc',
    interiorKind: 'bank',
    playMode: 'joseph_line',
    activeMission: null,
  });
  assert.ok(bankJoseph.placeContext.includes('Joseph Line'));

  // Level 1 Market Informant offers direct ledger progression inside Sin City Public Market
  const marketL1 = buildNpcConversation({
    npcId: 'mkt_informant',
    npcLabel: 'Market Informant',
    npcRole: 'interior_npc',
    interiorKind: 'market',
    playMode: 'police_story',
    activeMission: {
      missionId: 'l1_market_sweep',
      line: 'police_story',
      levelNumber: 1,
      title: 'Level 1: Market Undercover',
      objectiveText: 'Walk into Sin City Public Market',
      travelRule: 'foot_required',
      progress: 0,
      target: 4,
      stage: 0,
    },
  });
  assert.ok(marketL1.options.some((o) => o.action === 'advance_l1_market'));

  // Outdoor mission giver explains why we meet them
  const rico = buildNpcConversation({
    npcId: 'npc_lm_mission_rico',
    npcLabel: 'Rico Delgado',
    npcRole: 'mission_giver',
    interiorKind: null,
    playMode: 'police_story',
    activeMission: null,
    missionId: 'l1_market_sweep',
  });
  assert.equal(rico.speakerName, 'Rico Delgado');
  assert.ok(rico.placeContext.includes('Level 1'));
  assert.ok(rico.options.some((o) => o.action === 'launch_mission'));

  // Street local shares helpful tips
  const local = buildNpcConversation({
    npcId: 'civ_0',
    npcLabel: 'Camila',
    npcRole: 'civilian',
    interiorKind: null,
    playMode: 'police_story',
    activeMission: null,
  });
  assert.equal(local.speakerName, 'Camila');
  assert.ok(local.options.length >= 3);
});

test('speaking with a GPS mission contact automatically redirects to the next phase instead of looping back', () => {
  // 1. Speaking to Rico (Level 1 Start) when Level 1 is not active -> activates l1_market_sweep on dialogue close
  const ricoTransition = resolvePostDialogueTransition({
    npcRole: 'mission_giver',
    interiorKind: null,
    playMode: 'police_story',
    activeMission: null,
    completedMissions: [],
    missionId: 'l1_market_sweep',
  });
  assert.equal(ricoTransition.kind, 'activate_mission');
  if (ricoTransition.kind === 'activate_mission') {
    assert.equal(ricoTransition.missionId, 'l1_market_sweep');
    assert.ok(ricoTransition.nextPhaseHint.includes('Market'));
  }

  // 2. Speaking to Rico again while Level 1 is ALREADY active -> no duplicate restart, dialogue points onward
  const activeL1 = {
    missionId: 'l1_market_sweep',
    line: 'police_story' as const,
    levelNumber: 1,
    title: 'Level 1: Market Undercover',
    objectiveText: 'Walk into Sin City Public Market',
    travelRule: 'foot_required' as const,
    progress: 0,
    target: 4,
    stage: 0,
  };
  const ricoAlreadyActive = resolvePostDialogueTransition({
    npcRole: 'mission_giver',
    interiorKind: null,
    playMode: 'police_story',
    activeMission: activeL1,
    completedMissions: [],
    missionId: 'l1_market_sweep',
  });
  assert.equal(ricoAlreadyActive.kind, 'none');

  const ricoActiveDialog = buildNpcConversation({
    npcId: 'npc_lm_mission_rico',
    npcLabel: 'Rico Delgado',
    npcRole: 'mission_giver',
    interiorKind: null,
    playMode: 'police_story',
    activeMission: activeL1,
    completedMissions: [],
    missionId: 'l1_market_sweep',
  });
  assert.equal(
    ricoActiveDialog.options.some((o) => o.action === 'launch_mission'),
    false,
    'Active contact should not offer to restart the same mission'
  );

  // 3. Speaking to Rico's contact inside Sin City Public Market during Level 1 Stage 0 -> auto-advances to Stage 1
  const marketTransition = resolvePostDialogueTransition({
    npcRole: 'interior_npc',
    interiorKind: 'market',
    playMode: 'police_story',
    activeMission: activeL1,
    completedMissions: [],
  });
  assert.equal(marketTransition.kind, 'advance_l1_market');

  // 4. Once Stage 1 is active, talking in the market does NOT loop or double-advance
  const marketStage1Transition = resolvePostDialogueTransition({
    npcRole: 'interior_npc',
    interiorKind: 'market',
    playMode: 'police_story',
    activeMission: { ...activeL1, stage: 1, progress: 1 },
    completedMissions: [],
  });
  assert.equal(marketStage1Transition.kind, 'none');

  // 5. Elena (Level 2) stays locked until Level 1 is completed, then auto-activates on speak
  assert.equal(
    resolvePostDialogueTransition({
      npcRole: 'mission_giver',
      interiorKind: null,
      playMode: 'police_story',
      activeMission: null,
      completedMissions: [],
      missionId: 'l2_undercover_drop',
    }).kind,
    'none'
  );
  const elenaUnlocked = resolvePostDialogueTransition({
    npcRole: 'mission_giver',
    interiorKind: null,
    playMode: 'police_story',
    activeMission: null,
    completedMissions: ['l1_market_sweep'],
    missionId: 'l2_undercover_drop',
  });
  assert.equal(elenaUnlocked.kind, 'activate_mission');

  // 6. Speaking to Rico AFTER Level 1 is completed directs player onward to Level 2
  const ricoDoneDialog = buildNpcConversation({
    npcId: 'npc_lm_mission_rico',
    npcLabel: 'Rico Delgado',
    npcRole: 'mission_giver',
    interiorKind: null,
    playMode: 'police_story',
    activeMission: null,
    completedMissions: ['l1_market_sweep'],
    missionId: 'l1_market_sweep',
  });
  assert.ok(ricoDoneDialog.greeting.includes('Level 2'));
});

