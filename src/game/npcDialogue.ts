import { checkPoliceLevelUnlocked } from './rules';
import { getCurrentStoryChapter } from './storyData';
import type { ActiveMissionState, InteriorKind, PlayMode } from './types';

export interface DialogueOption {
  id: string;
  label: string;
  reply: string;
  action?:
    | 'close'
    | 'open_hospital'
    | 'open_church'
    | 'attend_church_now'
    | 'open_market'
    | 'open_school'
    | 'open_dispatch'
    | 'open_garage'
    | 'bank_action'
    | 'advance_l1_market'
    | 'launch_mission';
  missionId?: string;
}

export interface NpcConversation {
  npcId: string;
  speakerName: string;
  speakerRole: string;
  locationName: string;
  placeContext: string;
  greeting: string;
  accentHex: string;
  /** Optional hint shown on the Leave/Continue button when closing advances the next mission phase */
  autoAdvanceLabel?: string;
  options: DialogueOption[];
}

export interface DialogueLookupInput {
  npcId: string;
  npcLabel: string;
  npcRole: 'civilian' | 'mission_giver' | 'interior_npc';
  interiorKind: InteriorKind | null;
  playMode: PlayMode;
  activeMission: ActiveMissionState | null;
  completedMissions?: string[];
  missionId?: string;
}

export type PostDialogueTransition =
  | { kind: 'none' }
  | { kind: 'activate_mission'; missionId: string; nextPhaseHint: string }
  | { kind: 'advance_l1_market'; nextPhaseHint: string };

const INTERIOR_LOCATION_NAMES: Record<InteriorKind, string> = {
  bank: 'First Sin National Bank',
  hospital: 'Sin City General Hospital',
  church: 'St. Jude Sin City Church',
  market: 'Sin City Public Market',
  school: 'Sin City Academy',
  precinct: 'Sin City PD Precinct 4',
};

const MISSION_NEXT_PHASE_HINTS: Record<string, string> = {
  l1_market_sweep: 'Sin City Public Market (ON FOOT)',
  l2_undercover_drop: 'Harbor Cargo Depot (Pickup 1)',
  l3_midnight_race: 'Fast & Furious Street Race Grid (Checkpoint 1)',
  l4_sin_crown: 'Mesa Strip Convoy Intercept (Checkpoint 1)',
};

/**
 * Pure progression rule: whenever the player speaks with the person their GPS arrow
 * led them to, finishing the conversation automatically advances to the next mission
 * phase so the GPS arrow never keeps redirecting back to the same person.
 */
export function resolvePostDialogueTransition(input: {
  npcRole: 'civilian' | 'mission_giver' | 'interior_npc';
  interiorKind: InteriorKind | null;
  playMode: PlayMode;
  activeMission: ActiveMissionState | null;
  completedMissions: string[];
  missionId?: string;
}): PostDialogueTransition {
  const { npcRole, interiorKind, playMode, activeMission, completedMissions, missionId } = input;

  // 1. Speaking to an outdoor Police Story contact activates their level if it is the next unlocked chapter
  if (
    npcRole === 'mission_giver' &&
    missionId &&
    playMode === 'police_story' &&
    !activeMission &&
    !completedMissions.includes(missionId)
  ) {
    const unlocked = checkPoliceLevelUnlocked(completedMissions, missionId).unlocked;
    if (unlocked) {
      return {
        kind: 'activate_mission',
        missionId,
        nextPhaseHint: MISSION_NEXT_PHASE_HINTS[missionId] ?? 'Next Mission Objective',
      };
    }
  }

  // 2. Speaking with Rico's contact (or any market NPC) inside Sin City Public Market during Level 1 Stage 0
  //    automatically secures the Cartel Ledger and redirects GPS outside to the 3 Cartel Dealers.
  if (
    npcRole === 'interior_npc' &&
    interiorKind === 'market' &&
    activeMission?.missionId === 'l1_market_sweep' &&
    activeMission.stage === 0
  ) {
    return {
      kind: 'advance_l1_market',
      nextPhaseHint: 'Exit Market -> Eliminate 3 Cartel Dealers on Ocean Blvd',
    };
  }

  return { kind: 'none' };
}

export function buildNpcConversation(input: DialogueLookupInput): NpcConversation {
  const {
    npcId,
    npcLabel,
    npcRole,
    interiorKind,
    playMode,
    activeMission,
    completedMissions = [],
    missionId,
  } = input;
  const isPolice = playMode === 'police_story';

  const autoTransition = resolvePostDialogueTransition({
    npcRole,
    interiorKind,
    playMode,
    activeMission,
    completedMissions,
    missionId,
  });

  // === 1. OUTDOOR MISSION CONTACTS ===
  if (npcRole === 'mission_giver') {
    const isAlreadyActive = Boolean(missionId && activeMission?.missionId === missionId);
    const isAlreadyCompleted = Boolean(missionId && completedMissions.includes(missionId));
    const nextChapter = getCurrentStoryChapter(completedMissions);

    if (missionId === 'l1_market_sweep') {
      if (isAlreadyActive) {
        const nextWhere =
          activeMission?.stage === 0
            ? 'Walk ON FOOT into Sin City Public Market right across the road to collect the Cartel Ledger!'
            : 'Take down the remaining Cartel Dealers on Ocean Boulevard—follow the glowing arrows on the road!';
        return {
          npcId,
          speakerName: 'Rico Delgado',
          speakerRole: 'Undercover Street Informant · Level 1 Active',
          locationName: 'Ocean Strip Plaza',
          placeContext: `Level 1 is already active! Your GPS arrow has moved on from Rico—${nextWhere}`,
          greeting: `We already talked, Officer Mateo! ${nextWhere}`,
          accentHex: '#34d399',
          options: [
            {
              id: 'follow_next',
              label: 'On my way — follow GPS arrows',
              reply: 'Move fast, Officer. The glowing road arrows will guide you straight there.',
              action: 'close',
            },
            {
              id: 'open_board',
              label: 'Review Case File 407 [J]',
              reply: 'Pulling up your Police Story dossier.',
              action: 'open_dispatch',
            },
          ],
        };
      }

      if (isAlreadyCompleted && isPolice) {
        return {
          npcId,
          speakerName: 'Rico Delgado',
          speakerRole: 'Undercover Street Informant · Level 1 Cleared',
          locationName: 'Ocean Strip Plaza',
          placeContext: `Level 1 is complete! Follow your GPS arrows to ${nextChapter.title} (${nextChapter.locationHint}).`,
          greeting: `Ocean Strip is clean thanks to you, Mateo! Follow the road arrows to ${nextChapter.title}—my part here is done.`,
          accentHex: '#34d399',
          options: [
            {
              id: 'follow_next',
              label: `Head to ${nextChapter.title}`,
              reply: 'Stay sharp out there, Badge #407!',
              action: 'close',
            },
            {
              id: 'open_board',
              label: 'Open Mission Dispatch [J]',
              reply: 'Checking all active files now.',
              action: 'open_dispatch',
            },
          ],
        };
      }

      return {
        npcId,
        speakerName: 'Rico Delgado',
        speakerRole: 'Undercover Street Informant · Level 1 Contact',
        locationName: 'Ocean Strip Plaza',
        placeContext:
          'You met Rico on Ocean Strip for Level 1: Market Undercover. Next phase: walk ON FOOT into Sin City Public Market across the road to grab the Cartel Ledger.',
        greeting: isPolice
          ? 'Officer Mateo! Keep your badge tucked away. Salieri’s runners are passing a ledger inside Sin City Public Market right across the street—head inside on foot now!'
          : 'Yo Joseph! If you want the official undercover police case, switch to Officer Mateo—or hit the Mission Board for Joseph Line hustles.',
        accentHex: '#facc15',
        autoAdvanceLabel:
          autoTransition.kind === 'activate_mission' ? 'Next: Go to Market' : undefined,
        options: [
          {
            id: 'start_l1',
            label: isPolice
              ? 'Next Phase: Walk to Sin City Public Market (ON FOOT)'
              : 'Open Mission Board [J]',
            reply: isPolice
              ? 'GPS redirected! Follow the glowing green road arrows straight into Sin City Public Market on foot.'
              : 'Let’s pull up the Mission Board so you can pick your next move.',
            action: isPolice ? 'launch_mission' : 'open_dispatch',
            missionId: 'l1_market_sweep',
          },
          {
            id: 'why_here',
            label: 'Why am I going inside the Market?',
            reply:
              'Ocean Strip Plaza sits right across from Sin City Public Market. Go inside on foot so you don’t spook the runners, grab the ledger from my contact, then clear the 3 dealers outside.',
          },
          {
            id: 'bye',
            label: isPolice ? 'Got it — redirect my GPS to the Market' : 'Got it — catch you later',
            reply: 'GPS updated—head straight to Sin City Public Market!',
            action: 'close',
          },
        ],
      };
    }

    if (missionId === 'l2_undercover_drop') {
      if (isAlreadyActive) {
        return {
          npcId,
          speakerName: 'Elena Vance',
          speakerRole: 'Deep-Cover Narcotics Contact · Level 2 Active',
          locationName: 'Downtown Harbor Pier',
          placeContext:
            'Level 2 is already active! Follow your glowing GPS arrows along the Harbor cargo pickup and delivery drop points.',
          greeting:
            'You’ve got the tracked drop coordinates already, Mateo! Follow the road arrows to the next Harbor drop zone.',
          accentHex: '#34d399',
          options: [
            {
              id: 'follow_next',
              label: 'Back to the Harbor drop route',
              reply: 'Watch for rival hijackers along the docks!',
              action: 'close',
            },
            {
              id: 'open_board',
              label: 'Open Mission Dispatch [J]',
              reply: 'Opening Case File 407.',
              action: 'open_dispatch',
            },
          ],
        };
      }

      if (isAlreadyCompleted && isPolice) {
        return {
          npcId,
          speakerName: 'Elena Vance',
          speakerRole: 'Deep-Cover Narcotics Contact · Level 2 Cleared',
          locationName: 'Downtown Harbor Pier',
          placeContext: `Level 2 is complete! Your GPS is now guiding you toward ${nextChapter.title} (${nextChapter.locationHint}).`,
          greeting: `The Harbor wiretap worked, Mateo! Head toward ${nextChapter.title}—follow your road arrows.`,
          accentHex: '#34d399',
          options: [
            {
              id: 'follow_next',
              label: `Follow GPS to ${nextChapter.title}`,
              reply: 'Good luck on the next operation!',
              action: 'close',
            },
            {
              id: 'open_board',
              label: 'Open Mission Dispatch [J]',
              reply: 'Opening Case File 407.',
              action: 'open_dispatch',
            },
          ],
        };
      }

      const l2Unlock = checkPoliceLevelUnlocked(completedMissions, 'l2_undercover_drop');
      return {
        npcId,
        speakerName: 'Elena Vance',
        speakerRole: 'Deep-Cover Narcotics Contact · Level 2',
        locationName: 'Downtown Harbor Pier',
        placeContext: l2Unlock.unlocked
          ? 'You met Elena in Downtown Harbor for Level 2: Undercover Mule. Next phase: pick up the tracked crate at Harbor Cargo Depot and complete two drops.'
          : `Finish Level 1: Market Undercover first before starting Elena’s Level 2 Harbor sting.`,
        greeting: isPolice
          ? l2Unlock.unlocked
            ? 'Mateo, you made it to the Harbor. Pick up the tracked decoy crate at Harbor Cargo Depot and complete two drops—by car or on foot.'
            : 'Hold on, Mateo! Finish Level 1 at Sin City Public Market first—we need the Market Ledger before running the Harbor sting.'
          : 'Joseph! Elena only runs sanctioned undercover stings with Officer Mateo. Switch to Police Story or grab Joseph’s Harbor Drug Run from Dispatch.',
        accentHex: '#fb923c',
        autoAdvanceLabel:
          autoTransition.kind === 'activate_mission' ? 'Next: Harbor Pickup' : undefined,
        options: [
          {
            id: 'start_l2',
            label:
              isPolice && l2Unlock.unlocked
                ? 'Next Phase: Head to Harbor Cargo Depot'
                : 'Open Mission Board [J]',
            reply:
              isPolice && l2Unlock.unlocked
                ? 'GPS route loaded on the road. Head to Harbor Cargo Depot and watch for hijackers!'
                : 'Opening your Mission Board so you can track your current level.',
            action: isPolice && l2Unlock.unlocked ? 'launch_mission' : 'open_dispatch',
            missionId: 'l2_undercover_drop',
          },
          {
            id: 'why_here',
            label: 'Why do I need to deliver packages here?',
            reply:
              'Salieri only trusts drivers who move his harbor shipments. Running this tracked delivery under cover unlocks the identity of his midnight racing syndicate.',
          },
          {
            id: 'bye',
            label:
              isPolice && l2Unlock.unlocked
                ? 'Got it — redirect my GPS to Cargo Depot'
                : 'Got it — back to the streets',
            reply: 'Stay alert along Downtown Harbor.',
            action: 'close',
          },
        ],
      };
    }

    if (missionId === 'l3_midnight_race') {
      if (isAlreadyActive) {
        return {
          npcId,
          speakerName: 'Vega "Nitro" Cruz',
          speakerRole: 'Midnight Street Racing Promoter · Race Live',
          locationName: 'Ocean Strip Starting Grid',
          placeContext:
            'The street race is already live! Follow the glowing cyan checkpoints around Sin City to finish 1st!',
          greeting: 'Quit talking and hit the gas! Follow the cyan road arrows to the next checkpoint!',
          accentHex: '#22d3ee',
          options: [
            {
              id: 'follow_next',
              label: 'Back to the race!',
              reply: 'Floor it!',
              action: 'close',
            },
          ],
        };
      }

      if (isAlreadyCompleted && isPolice) {
        return {
          npcId,
          speakerName: 'Vega "Nitro" Cruz',
          speakerRole: 'Midnight Street Racing Promoter · Level 3 Won',
          locationName: 'Ocean Strip Starting Grid',
          placeContext: `You already won Level 3! Follow your GPS arrows to ${nextChapter.title} (${nextChapter.locationHint})—or replay the street race anytime.`,
          greeting: `You smoked my whole crew, Officer! Salieri’s Mesa Strip villa is wide open now—follow your GPS to ${nextChapter.title}!`,
          accentHex: '#22d3ee',
          options: [
            {
              id: 'follow_next',
              label: `Follow GPS to ${nextChapter.title}`,
              reply: 'Go take Don Salieri down!',
              action: 'close',
            },
            {
              id: 'replay_race',
              label: 'Replay Fast & Furious Street Race',
              reply: 'Rematch! Engines hot on the grid!',
              action: 'launch_mission',
              missionId: 'l3_midnight_race',
            },
          ],
        };
      }

      const l3Unlock = !isPolice || checkPoliceLevelUnlocked(completedMissions, 'l3_midnight_race').unlocked;
      return {
        npcId,
        speakerName: 'Vega "Nitro" Cruz',
        speakerRole: 'Midnight Street Racing Promoter · Level 3',
        locationName: 'Ocean Strip Starting Grid',
        placeContext: l3Unlock
          ? 'You met Vega at the Fast & Furious starting line. Next phase: line up in your car and beat 3 rival supercars across 6 checkpoints!'
          : 'Finish Level 2: Undercover Mule first to unlock the Level 3 Police Story race invite.',
        greeting: l3Unlock
          ? 'Engines warm? Three of Sin City’s fastest street racers are lined up right here. Win 1st place around the boulevard circuit and the whole city respects your name.'
          : 'Slow down, rookie! Finish Level 2 in Downtown Harbor first before Salieri puts your name on the Level 3 race sheet.',
        accentHex: '#22d3ee',
        autoAdvanceLabel:
          autoTransition.kind === 'activate_mission' ? 'Next: Start Race' : undefined,
        options: [
          {
            id: 'start_race',
            label: l3Unlock
              ? isPolice
                ? 'Next Phase: Launch Level 3 Street Race (Car Required)'
                : 'Start Fast & Furious Street Race'
              : 'Open Mission Board [J]',
            reply: l3Unlock
              ? 'Line up on the grid—follow the glowing cyan road arrows and don’t lift off the gas!'
              : 'Check your active Police Story level on the Mission Board.',
            action: l3Unlock ? 'launch_mission' : 'open_dispatch',
            missionId: isPolice ? 'l3_midnight_race' : 'j_fast_race',
          },
          {
            id: 'tune_garage',
            label: 'Tune my car at Sin Customs Garage [G] first',
            reply: 'Opening Sin Customs Garage—install Turbo Engine & GT Wing to dominate the circuit!',
            action: 'open_garage',
          },
          {
            id: 'why_here',
            label: 'Why is this race important?',
            reply:
              'Don Salieri recruits his getaway drivers from this midnight circuit. Beat Vega Nitro, Kira Apex, and Dante Fury in your tuned car to crack Level 3—or set a track record in Joseph Line!',
          },
        ],
      };
    }

    // Level 4: Don Salieri's Envoy
    if (isAlreadyActive) {
      return {
        npcId,
        speakerName: 'Don Salieri’s Envoy',
        speakerRole: 'Mesa Cartel Lieutenant · Level 4 Live',
        locationName: 'Mesa Strip Overlook',
        placeContext:
          'Level 4 is already underway! Follow the glowing GPS arrows to intercept Salieri’s fleeing convoy and neutralize his 3 armored bosses.',
        greeting: 'Salieri’s armored convoy is already rolling across Mesa Strip—you’ll never catch us!',
        accentHex: '#a855f7',
        options: [
          {
            id: 'follow_next',
            label: 'Chase the convoy!',
            reply: 'Follow the road arrows across Mesa Strip!',
            action: 'close',
          },
        ],
      };
    }

    if (isAlreadyCompleted && isPolice) {
      return {
        npcId,
        speakerName: 'Don Salieri’s Envoy',
        speakerRole: 'Mesa Cartel Lieutenant · Case Closed',
        locationName: 'Mesa Strip Overlook',
        placeContext:
          'Case File 407 is closed! All 4 Police Story levels are complete—patrol freely or switch to Joseph Line [J] for races, heists, and free ops.',
        greeting: 'Salieri is behind bars and the cartel is finished... Sin City belongs to Badge #407 now.',
        accentHex: '#34d399',
        options: [
          {
            id: 'open_board',
            label: 'Open Mission Board / Switch to Joseph Line [J]',
            reply: 'Opening Dispatch so you can replay any level or jump into Joseph Line.',
            action: 'open_dispatch',
          },
          {
            id: 'bye',
            label: 'Patrol Sin City',
            reply: 'Mesa Strip is quiet tonight.',
            action: 'close',
          },
        ],
      };
    }

    const l4Unlock = checkPoliceLevelUnlocked(completedMissions, 'l4_sin_crown');
    return {
      npcId,
      speakerName: 'Don Salieri’s Envoy',
      speakerRole: 'Mesa Cartel Lieutenant · Level 4 Finale',
      locationName: 'Mesa Strip Overlook',
      placeContext: l4Unlock.unlocked
        ? 'You confronted Salieri’s lieutenant on Mesa Strip for Level 4: Final Showdown. Next phase: intercept Salieri’s convoy checkpoints and defeat his 3 armored bosses!'
        : 'Complete Levels 1, 2, and 3 first to gather the evidence needed for the Level 4 Mesa Strip raid.',
      greeting: isPolice
        ? l4Unlock.unlocked
          ? 'Officer Mateo Cruz... Don Salieri knows your cover is blown. His armored convoy is rolling across Mesa Strip right now—try stopping us!'
          : 'You don’t have the warrant yet, cop! Complete Levels 1–3 before stepping onto Salieri’s Mesa Strip compound.'
        : 'Joseph, Mesa Strip belongs to the Cartel. Only Officer Mateo can trigger the final Police Story arrest raid here.',
      accentHex: '#a855f7',
      autoAdvanceLabel:
        autoTransition.kind === 'activate_mission' ? 'Next: Intercept Convoy' : undefined,
      options: [
        {
          id: 'start_l4',
          label:
            isPolice && l4Unlock.unlocked
              ? 'Next Phase: Intercept Salieri’s Convoy'
              : 'Open Mission Board [J]',
          reply:
            isPolice && l4Unlock.unlocked
              ? 'GPS redirected! Intercept the convoy waypoints across Mesa Strip!'
              : 'Check the Mission Board for your current case file.',
          action: isPolice && l4Unlock.unlocked ? 'launch_mission' : 'open_dispatch',
          missionId: 'l4_sin_crown',
        },
        {
          id: 'why_here',
          label: 'Why is the final showdown in Mesa Strip?',
          reply:
            'Mesa Strip is Salieri’s high-desert compound where all laundered cash and shipments converge. Stop the convoy and take down his 3 armored bosses to finish the story.',
        },
        {
          id: 'bye',
          label:
            isPolice && l4Unlock.unlocked
              ? 'Got it — redirect GPS to Convoy Checkpoint 1'
              : 'I’ll come back ready',
          reply: 'All units standing by on Mesa Strip!',
          action: 'close',
        },
      ],
    };
  }

  // === 2. INDOOR BUILDING NPCS ===
  if (npcRole === 'interior_npc' && interiorKind) {
    const locationName = INTERIOR_LOCATION_NAMES[interiorKind];

    if (interiorKind === 'bank') {
      const isGuard = npcId.includes('guard');
      const isTeller = npcId.includes('teller');
      return {
        npcId,
        speakerName: npcLabel,
        speakerRole: isGuard ? 'Bank Security' : isTeller ? 'Bank Staff' : 'Bank Visitor',
        locationName,
        placeContext: isPolice
          ? 'You are inside First Sin National Bank as Officer Mateo—inspect the Federal Reserve vault desk to verify security and earn a patrol bonus.'
          : 'You are inside First Sin National Bank in Joseph Line—start the Vault Heist to crack the vault for $1,500 (watch for police response!).',
        greeting: isGuard
          ? isPolice
            ? 'Afternoon, Officer Cruz! All vault locks are sealed. Step up to the main teller desk to sign the Sin PD security log.'
            : 'Keep your hands visible near the steel vault, pal. One alarm trip and Sin PD swarms this lobby.'
          : isTeller
            ? isPolice
              ? 'Thank goodness Sin PD patrols this branch! We’ve had tips about Cartel scouts casing the vault.'
              : 'Welcome to First Sin National Bank. Standard accounts are at the counter—the vault stays locked unless someone triggers the alarm.'
            : 'I’m just waiting in line to deposit cash. This bank is the richest target in Ocean Strip!',
        accentHex: '#facc15',
        options: [
          {
            id: 'bank_go',
            label: isPolice ? 'Run Sin PD Vault Inspection (+$50)' : 'Start Bank Vault Heist ($1,500)',
            reply: isPolice
              ? 'Security inspection logged—vault confirmed secure!'
              : 'Alarm tripped! Hold your ground until the vault pops open!',
            action: 'bank_action',
          },
          {
            id: 'why_here',
            label: 'Why am I at First Sin National Bank?',
            reply: isPolice
              ? 'As Officer Mateo, you protect Sin City’s central bank. Inspect the golden desk ring to log a patrol bonus (+$50), or switch to Joseph Line to try a heist.'
              : 'In Joseph Line, First Sin National Bank is where you pull off high-stakes vault heists ($1,500 payout).',
          },
          {
            id: 'bye',
            label: 'Thanks, I’ll look around',
            reply: 'Head through the glowing green Exit Door whenever you want to return to the street.',
            action: 'close',
          },
        ],
      };
    }

    if (interiorKind === 'hospital') {
      return {
        npcId,
        speakerName: npcLabel,
        speakerRole: npcId.includes('doctor')
          ? 'Emergency Physician'
          : npcId.includes('nurse')
            ? 'Trauma Nurse'
            : 'Hospital Visitor',
        locationName,
        placeContext:
          'You are inside Sin City General Hospital—talk to medical staff or use the Triage Desk to heal HP and restore Kevlar Armor before tough firefights.',
        greeting: npcId.includes('patient')
          ? 'Caught in crossfire down on Ocean Boulevard... the doctors here patched me right back up.'
          : 'Welcome to Sin City General ER! If you took gunfire out on the streets, we can restore your health and issue fresh trauma armor right now.',
        accentHex: '#34d399',
        options: [
          {
            id: 'treat_now',
            label: 'Open Medical Treatment Menu',
            reply: 'Step right up to triage—let’s get you back to 100%!',
            action: 'open_hospital',
          },
          {
            id: 'why_here',
            label: 'Why should I visit the Hospital?',
            reply:
              'Whenever your HP or Armor drops low during shootouts, police chases, or cartel ambushes, come inside the ER to heal up fast so you don’t get Wasted.',
          },
          {
            id: 'bye',
            label: 'Just checking in, thanks',
            reply: 'Stay safe out there in Sin City.',
            action: 'close',
          },
        ],
      };
    }

    if (interiorKind === 'church') {
      const isChurchMission = activeMission?.missionId === 'j_attend_church';
      return {
        npcId,
        speakerName: npcLabel,
        speakerRole: npcId.includes('pastor') ? 'Sanctuary Pastor' : 'Community Member',
        locationName,
        placeContext: isChurchMission
          ? 'ACTIVE MISSION: Attend Sanctuary Service here to clear all Wanted Stars, restore 100 HP, and complete your Church mission!'
          : 'You are inside St. Jude Sin City Church (on-foot sanctuary)—attend service at the altar to heal to 100 HP, clear all Wanted Stars, and receive a community blessing.',
        greeting: npcId.includes('pastor')
          ? 'Peace be with you, traveler. Leave weapons and chaos at the door—attend service right now to restore your health and wash away your Wanted heat.'
          : 'St. Jude Church is the quietest refuge in Ocean Strip. Whenever police sirens are chasing you, coming here on foot resets everything.',
        accentHex: '#fde047',
        options: [
          {
            id: 'church_go',
            label: isChurchMission
              ? 'Attend Sanctuary Service (Complete Mission)'
              : 'Attend Sanctuary Service (Heal + Clear Wanted)',
            reply: 'Welcome to the altar—may peace follow you back onto the streets.',
            action: isChurchMission ? 'attend_church_now' : 'open_church',
          },
          {
            id: 'why_here',
            label: 'Why do people come to St. Jude Church?',
            reply:
              'Attending service here completely clears all 5 Wanted Stars, restores full health, and completes Joseph’s Sunday Church mission.',
          },
          {
            id: 'bye',
            label: 'Thank you, goodbye',
            reply: 'Walk in peace.',
            action: 'close',
          },
        ],
      };
    }

    if (interiorKind === 'market') {
      const isLevel1Intel = activeMission?.missionId === 'l1_market_sweep' && activeMission.stage === 0;
      const isLevel1Stage1 = activeMission?.missionId === 'l1_market_sweep' && activeMission.stage === 1;
      const isInformant = npcId.includes('informant');
      return {
        npcId,
        speakerName: npcLabel,
        speakerRole: isInformant
          ? 'Rico’s Undercover Contact'
          : npcId.includes('vendor')
            ? 'Market Merchant'
            : 'Local Shopper',
        locationName,
        placeContext: isLevel1Intel
          ? 'ACTIVE MISSION: You found Rico’s Market contact! Taking the Cartel Ledger immediately redirects your GPS outside to eliminate the 3 Cartel Dealers on Ocean Boulevard.'
          : isLevel1Stage1
            ? 'LEDGER ALREADY SECURED! Head out the glowing green Exit Door—your GPS is now pointing to the 3 Cartel Dealers on Ocean Boulevard!'
            : 'You are inside Sin City Public Market—buy street snacks, tactical Kevlar vests, and full ammo crates from local merchants.',
        greeting: isLevel1Intel
          ? 'Psst—Officer Mateo! Good thing you walked in on foot. Take this Cartel Dealer Ledger right now—the 3 dealers are waiting outside on Ocean Boulevard!'
          : isLevel1Stage1
            ? 'You already have the ledger, Officer! Head out the green Exit Door—follow the road arrows straight to the 3 Cartel Dealers on Ocean Boulevard!'
            : isInformant
              ? 'Keep your eyes open in the bazaar—half the street rumors in Sin City start right between these produce stalls.'
              : 'Welcome to Sin City Public Market! Fresh snacks, Kevlar vests, and ammo crates—best prices in Ocean Strip!',
        accentHex: '#fb923c',
        autoAdvanceLabel:
          autoTransition.kind === 'advance_l1_market' ? 'Next: Exit to Dealers' : undefined,
        options: [
          ...(isLevel1Intel
            ? [
                {
                  id: 'collect_intel',
                  label: 'Next Phase: Take Cartel Ledger -> Exit to Ocean Blvd Dealers',
                  reply:
                    'Ledger secured! Head out the green Exit Door—your GPS arrows now point directly to the 3 Cartel Dealers!',
                  action: 'advance_l1_market' as const,
                },
              ]
            : [
                {
                  id: 'shop_now',
                  label: 'Browse Market Supplies & Ammo',
                  reply: 'Let’s see what supplies you need today!',
                  action: 'open_market' as const,
                },
              ]),
          {
            id: 'why_here',
            label: 'Why am I visiting the Public Market?',
            reply: isLevel1Intel
              ? 'Level 1 requires meeting Rico’s contact on foot inside the market to get dealer locations without alerting Salieri’s crew.'
              : 'Merchants here sell affordable snacks (+45 HP), armor vests (+50 Armor), and full ammo refills for every gun you’ve unlocked.',
          },
          {
            id: 'bye',
            label: isLevel1Intel ? 'Got the ledger — head outside!' : 'Just browsing, thanks',
            reply: isLevel1Intel
              ? 'GPS redirected! Head out the green Exit Door to find the 3 dealers.'
              : 'Come back anytime you need ammo or snacks!',
            action: 'close',
          },
        ],
      };
    }

    if (interiorKind === 'school') {
      return {
        npcId,
        speakerName: npcLabel,
        speakerRole: npcId.includes('teacher') ? 'Lead Academy Instructor' : 'Academy Cadet',
        locationName,
        placeContext:
          'You are inside Sin City Academy—enroll in Driving, Marksmanship, and Street Hustle courses for permanent stat upgrades across all missions.',
        greeting: npcId.includes('teacher')
          ? 'Welcome to Sin City Academy! Training here permanently boosts your top driving speed, weapon damage, and mission cash payouts.'
          : 'I just finished Stunt Driving class—my cornering around Ocean Strip is way sharper now!',
        accentHex: '#38bdf8',
        options: [
          {
            id: 'enroll_now',
            label: 'Open Academy Course Catalog',
            reply: 'Take a seat—let’s pick your next certification.',
            action: 'open_school',
          },
          {
            id: 'why_here',
            label: 'Why should I train at Sin City Academy?',
            reply:
              'Every course permanently upgrades your character: Driving helps you win Fast & Furious races, Marksmanship melts tough cartel bosses, and Hustle increases cash rewards.',
          },
          {
            id: 'bye',
            label: 'I’ll enroll later',
            reply: 'The classroom doors are always open.',
            action: 'close',
          },
        ],
      };
    }

    // PRECINCT 4
    return {
      npcId,
      speakerName: npcLabel,
      speakerRole: npcId.includes('chief')
        ? 'Precinct Commander'
        : npcId.includes('suspect')
          ? 'Detained Cartel Runner'
          : 'Sin City PD Officer',
      locationName,
      placeContext:
        'You are inside Sin City PD Precinct 4—Chief Vance’s headquarters for Case File 407, tracking all 4 Police Story levels and Joseph Line free ops.',
      greeting: npcId.includes('suspect')
        ? 'I ain’t saying nothing! Wait till Don Salieri hears you locked me up in Precinct 4...'
        : npcId.includes('chief')
          ? 'Officer Mateo! Case File 407 is live on my desk. Follow the 4 undercover levels in order to bring Don Salieri down for good.'
          : 'Precinct 4 bullpen is busy tonight. Chief Vance has all mission dossiers ready at the front desk.',
      accentHex: '#38bdf8',
      options: [
        {
          id: 'open_case',
          label: 'Open Case File 407 & Mission Dispatch',
          reply: 'Pulling up the active Case File 407 board now.',
          action: 'open_dispatch',
        },
        {
          id: 'why_here',
          label: 'Why am I at Precinct 4 HQ?',
          reply:
            'Precinct 4 is where Officer Mateo gets briefed on Case File 407—you can review all 4 Police Story chapters, replay cutscenes, or switch to Joseph Line.',
        },
        {
          id: 'bye',
          label: 'Back to patrol',
          reply: 'Stay safe out on the boulevard, Officer.',
          action: 'close',
        },
      ],
    };
  }

  // === 3. OUTDOOR STREET CITIZENS ===
  const tips = [
    'Follow the glowing road arrows right on the asphalt—they guide you around every block to your current mission!',
    'You can walk inside the Bank, Hospital, Church, Public Market, Academy, and Precinct 4 just by pressing E at the entrance ring.',
    'All 3 areas of Sin City—Ocean Strip, Downtown Harbor, and Mesa Strip—are wide open to explore by car or on foot.',
    'Looking to upgrade your car speed for Fast & Furious street races? Tap Garage [G] anytime to install a Turbo Engine and GT Wing!',
    'If police stars pile up during Joseph Line chaos, walk into St. Jude Church on foot to clear your Wanted level completely.',
  ];
  const hash = npcId.split('').reduce((acc, ch) => acc + ch.charCodeAt(0), 0);
  const localTip = tips[hash % tips.length];

  return {
    npcId,
    speakerName: npcLabel || 'Sin City Local',
    speakerRole: 'Ocean Strip Resident',
    locationName: 'Sin City Streets',
    placeContext:
      'You stopped to talk with a local Sin City resident—locals share tips about nearby buildings, road routes, and what’s happening in town.',
    greeting: isPolice
      ? `Hey Officer! Good seeing Sin PD walking the beat. ${localTip}`
      : `Yo Joseph! Streets are hot tonight. ${localTip}`,
    accentHex: '#22d3ee',
    options: [
      {
        id: 'where_go',
        label: 'Where should I go next?',
        reply: activeMission
          ? `Looks like you’re busy with "${activeMission.title}"! Follow the glowing arrow path painted on the road.`
          : isPolice
            ? 'Follow the golden arrow path on the road to your next Police Story contact, or open Missions to launch a level!'
            : 'Open Missions to jump into a Fast & Furious Street Race, Bank Heist, Drug Drop, Church visit, or Market run!',
      },
      {
        id: 'buildings_info',
        label: 'Which buildings can I walk inside?',
        reply:
          'You can walk right inside First Sin Bank ($), General Hospital (H), St. Jude Church (C), Public Market (M), Sin City Academy (S), and Precinct 4 (P)!',
      },
      {
        id: 'bye',
        label: 'Appreciate the tip!',
        reply: 'Take care out there in Sin City!',
        action: 'close',
      },
    ],
  };
}
