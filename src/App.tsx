import { useEffect, useRef, useState } from 'react';
import { ChurchModal, MarketModal } from './components/ChurchMarketModals';
import { GarageModal } from './components/GarageModal';
import { GameHud } from './components/GameHud';
import { HospitalModal } from './components/HospitalModal';
import { MobileControls } from './components/MobileControls';
import { NpcDialogueModal } from './components/NpcDialogueModal';
import { SchoolModal } from './components/SchoolModal';
import { GameOverModal, PauseModal } from './components/StatusModals';
import { CutsceneOverlay, StoryJournalModal } from './components/StoryOverlay';
import { TitleScreen } from './components/TitleScreen';
import type { NpcConversation } from './game/npcDialogue';
import { createDefaultCustomization, DEFAULT_PROFILE_ID } from './game/rules';
import type {
  ActiveOverlay,
  EndRunSnapshot,
  GamePhase,
  HudSnapshot,
  PlayMode,
  StoryScene,
  UserProfileSummary,
} from './game/types';
import { SinCityEngine } from './three/SinCityEngine';

const INITIAL_HUD: HudSnapshot = {
  profileId: DEFAULT_PROFILE_ID,
  profileName: 'Player 1',
  playMode: 'police_story',
  characterName: 'Officer Mateo Cruz (#407)',
  hp: 100,
  maxHp: 100,
  armor: 25,
  maxArmor: 100,
  cash: 550,
  wantedStars: 0,
  district: 'ocean_strip',
  districtLabel: 'Ocean Strip',
  mode: 'foot',
  speedMph: 0,
  vehicleName: '',
  activeWeapon: 'pistol',
  ammo: { fists: 999, pistol: 120, smg: 240, shotgun: 64, carbine: 200 },
  unlockedWeapons: ['fists', 'pistol'],
  unlockedDistricts: ['ocean_strip', 'downtown_harbor', 'mesa_strip'],
  completedMissions: [],
  storyChapterTitle: 'Level 1: Market Undercover',
  storyChapterHint: 'Meet Rico (1) or press J for Mission Dispatch.',
  activeMission: null,
  waypoint: null,
  race: { active: false, position: 1, totalRacers: 4, checkpoint: 0, totalCheckpoints: 7, elapsedSec: 0 },
  bankHeist: { active: false, timeRemaining: 0, totalTime: 10, cooldownRemaining: 0 },
  nearbyPrompt: null,
  nearbyPerson: null,
  notification: null,
  playerX: -7.5,
  playerZ: 24,
  playerYaw: Math.PI,
  blips: [],
  school: { drivingLevel: 0, marksmanLevel: 0, hustleLevel: 0 },
  carCustomization: createDefaultCustomization(),
  enemiesDefeated: 0,
  banksRobbed: 0,
  racesWon: 0,
  deliveriesCompleted: 0,
  bestRaceTimeSec: null,
  insideBuilding: null,
  muted: false,
};

export default function App() {
  const canvasMountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<SinCityEngine | null>(null);

  const [phase, setPhase] = useState<GamePhase>('title');
  const [overlay, setOverlay] = useState<ActiveOverlay>('none');
  const [activeStoryScene, setActiveStoryScene] = useState<StoryScene | null>(null);
  const [activeConversation, setActiveConversation] = useState<NpcConversation | null>(null);
  const [hud, setHud] = useState<HudSnapshot>(INITIAL_HUD);
  const [endSnapshot, setEndSnapshot] = useState<EndRunSnapshot | null>(null);
  const [profiles, setProfiles] = useState<UserProfileSummary[]>([]);
  const [touchControlsEnabled, setTouchControlsEnabled] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    return (
      window.matchMedia?.('(pointer: coarse)').matches ||
      navigator.maxTouchPoints > 0 ||
      window.innerWidth < 820
    );
  });

  const refreshProfiles = () => {
    if (engineRef.current) {
      setProfiles(engineRef.current.getProfileSummaries());
    }
  };

  useEffect(() => {
    document.body.dataset.state = phase;
  }, [phase]);

  // Mount WebGLRenderer & 3D World Engine exactly once
  useEffect(() => {
    const mountEl = canvasMountRef.current;
    if (!mountEl) return;

    const engine = new SinCityEngine(mountEl, {
      onHudUpdate: (nextHud) => setHud(nextHud),
      onOverlayChange: (nextOverlay, _landmark, scene, conversation) => {
        setOverlay(nextOverlay);
        if (scene) setActiveStoryScene(scene);
        if (conversation) setActiveConversation(conversation);
        if (nextOverlay === 'story_journal') {
          setProfiles(engine.getProfileSummaries());
        }
      },
      onPhaseChange: (nextPhase, snap) => {
        setPhase(nextPhase);
        if (snap) setEndSnapshot(snap);
        if (nextPhase === 'title' || nextPhase === 'paused') {
          setProfiles(engine.getProfileSummaries());
        }
      },
    });
    engineRef.current = engine;
    setProfiles(engine.getProfileSummaries());

    const params = new URLSearchParams(window.location.search);
    if (params.get('autostart') === '1') {
      const requestedMode: PlayMode =
        params.get('mode') === 'joseph' ? 'joseph_line' : 'police_story';
      engine.startGame(false, params.get('prologue') !== '1', requestedMode);
      if (params.get('race') === '1') {
        engine.acceptMission('j_fast_race');
      } else if (params.get('mission')) {
        engine.acceptMission(params.get('mission')!);
      }
      const enterKind = params.get('enter');
      if (
        enterKind === 'bank' ||
        enterKind === 'hospital' ||
        enterKind === 'church' ||
        enterKind === 'market' ||
        enterKind === 'school' ||
        enterKind === 'precinct'
      ) {
        engine.enterBuilding(enterKind);
      }
      if (params.get('talk') === '1') {
        engine.talkToNearbyPerson(true);
      }
    }

    return () => {
      engine.dispose();
      engineRef.current = null;
    };
  }, []);

  return (
    <main className="relative w-screen h-screen overflow-hidden bg-[#160f24]">
      {/* Isolated WebGL canvas mount container */}
      <div
        ref={canvasMountRef}
        data-testid="sin-city-canvas-mount"
        className="absolute inset-0 w-full h-full"
      />

      {/* Title Screen with Individual Local Storage Profiles */}
      {phase === 'title' && (
        <TitleScreen
          profiles={profiles}
          activeProfileId={hud.profileId}
          onSelectProfile={(id) => {
            if (engineRef.current) {
              setProfiles(engineRef.current.selectProfile(id));
            }
          }}
          onCreateProfile={(name) => {
            if (engineRef.current) {
              setProfiles(engineRef.current.createProfile(name, 'police_story'));
            }
          }}
          onDeleteProfile={(id) => {
            if (engineRef.current) {
              setProfiles(engineRef.current.deleteProfile(id));
            }
          }}
          onStart={(reset, mode) => {
            engineRef.current?.startGame(reset, false, mode);
            refreshProfiles();
          }}
        />
      )}

      {/* Active Playing HUD */}
      {phase === 'playing' && overlay === 'none' && (
        <>
          <GameHud
            hud={hud}
            touchControlsEnabled={touchControlsEnabled}
            onToggleTouchControls={() => setTouchControlsEnabled((v) => !v)}
            onSelectWeapon={(w) => engineRef.current?.selectWeapon(w)}
            onInteract={() => engineRef.current?.triggerInteract()}
            onTalk={() => engineRef.current?.talkToNearbyPerson()}
            onToggleVehicle={() => engineRef.current?.toggleVehicle()}
            onExitBuilding={() => engineRef.current?.exitBuilding()}
            onOpenGarage={() => engineRef.current?.openGarageOverlay()}
            onOpenStory={() => engineRef.current?.openStoryJournal()}
            onToggleMute={() => engineRef.current?.toggleMute()}
            onPause={() => engineRef.current?.setPaused(true)}
          />
          {touchControlsEnabled && (
            <MobileControls
              mode={hud.mode}
              insideBuilding={Boolean(hud.insideBuilding)}
              nearbyPrompt={hud.nearbyPrompt}
              nearbyPerson={hud.nearbyPerson}
              onVirtualInput={(patch) => engineRef.current?.setVirtualInput(patch)}
              onJump={() => engineRef.current?.triggerJump()}
              onToggleVehicle={() => engineRef.current?.toggleVehicle()}
              onInteract={() => engineRef.current?.triggerInteract()}
              onTalk={() => engineRef.current?.talkToNearbyPerson()}
              onExitBuilding={() => engineRef.current?.exitBuilding()}
            />
          )}
        </>
      )}

      {/* Press-to-Speak NPC Conversation Modal (explains why you meet this person & place) */}
      {phase === 'playing' && overlay === 'dialogue' && activeConversation && (
        <NpcDialogueModal
          conversation={activeConversation}
          onChooseAction={(opt) => engineRef.current?.handleDialogueAction(opt)}
          onClose={() => engineRef.current?.closeOverlay()}
        />
      )}

      {/* Cinematic Story Cutscene Overlay */}
      {phase === 'playing' && overlay === 'cutscene' && activeStoryScene && (
        <CutsceneOverlay
          scene={activeStoryScene}
          onFinish={() => engineRef.current?.finishCutscene()}
        />
      )}

      {/* 2-Tab Mission Dispatch & Case Files Modal */}
      {phase === 'playing' && overlay === 'story_journal' && (
        <StoryJournalModal
          playMode={hud.playMode}
          profileName={hud.profileName}
          profiles={profiles}
          bestRaceTimeSec={hud.bestRaceTimeSec}
          racesWon={hud.racesWon}
          completedMissions={hud.completedMissions}
          unlockedDistricts={hud.unlockedDistricts}
          activeMissionId={hud.activeMission?.missionId ?? null}
          onStartMission={(missionId, requiredMode) => {
            const engine = engineRef.current;
            if (!engine) return;
            if (hud.playMode !== requiredMode) {
              engine.switchPlayMode(requiredMode);
            }
            engine.closeOverlay();
            engine.launchMissionWithIntro(missionId);
          }}
          onSwitchMode={(mode) => engineRef.current?.switchPlayMode(mode)}
          onReplayScene={(sceneId) => {
            engineRef.current?.playStoryScene(sceneId, hud.playerX, hud.playerZ);
          }}
          onClose={() => engineRef.current?.closeOverlay()}
        />
      )}

      {/* Interactive Landmark Overlays */}
      {phase === 'playing' && overlay === 'garage' && (
        <GarageModal
          cash={hud.cash}
          customization={hud.carCustomization}
          onApplyPatch={(patch, price) =>
            engineRef.current?.applyCustomizationPatch(patch, price) ?? ''
          }
          onClose={() => engineRef.current?.closeOverlay()}
        />
      )}

      {phase === 'playing' && overlay === 'hospital' && (
        <HospitalModal
          cash={hud.cash}
          hp={hud.hp}
          armor={hud.armor}
          onTreat={(pkg) => engineRef.current?.purchaseHospitalTreatment(pkg) ?? ''}
          onClose={() => engineRef.current?.closeOverlay()}
        />
      )}

      {phase === 'playing' && overlay === 'school' && (
        <SchoolModal
          cash={hud.cash}
          school={hud.school}
          onEnroll={(course) => engineRef.current?.enrollSchoolCourse(course) ?? ''}
          onClose={() => engineRef.current?.closeOverlay()}
        />
      )}

      {phase === 'playing' && overlay === 'church' && (
        <ChurchModal
          hp={hud.hp}
          wantedStars={hud.wantedStars}
          onAttendService={() => engineRef.current?.attendChurchService() ?? ''}
          onClose={() => engineRef.current?.closeOverlay()}
        />
      )}

      {phase === 'playing' && overlay === 'market' && (
        <MarketModal
          cash={hud.cash}
          hp={hud.hp}
          armor={hud.armor}
          onBuyItem={(key) => engineRef.current?.buyMarketItem(key) ?? ''}
          onClose={() => engineRef.current?.closeOverlay()}
        />
      )}

      {/* Pause Modal with Save Progress Now */}
      {phase === 'paused' && (
        <PauseModal
          profileName={hud.profileName}
          playMode={hud.playMode}
          onResume={() => engineRef.current?.setPaused(false)}
          onSaveNow={() => {
            engineRef.current?.saveNow();
            refreshProfiles();
          }}
          onOpenDispatch={() => engineRef.current?.openStoryJournal()}
          onSwitchMode={(mode) => engineRef.current?.switchPlayMode(mode)}
          onOpenGarage={() => engineRef.current?.openGarageOverlay()}
          onResetSave={() => {
            engineRef.current?.startGame(true, false, hud.playMode);
            refreshProfiles();
          }}
          onReturnTitle={() => engineRef.current?.returnToTitle()}
        />
      )}

      {/* Wasted / Mission Failed / Case Closed Modal */}
      {phase === 'gameover' && endSnapshot && (
        <GameOverModal
          snapshot={endSnapshot}
          onRespawnHospital={() => engineRef.current?.respawnAtHospital()}
          onRetryMission={() => engineRef.current?.retryFailedMission()}
          onContinueFreeRoam={() => engineRef.current?.startGame(false, true, hud.playMode)}
          onSwitchToJoseph={() => engineRef.current?.startGame(false, false, 'joseph_line')}
          onReturnTitle={() => engineRef.current?.returnToTitle()}
        />
      )}
    </main>
  );
}
