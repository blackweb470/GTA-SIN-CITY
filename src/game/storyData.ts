import type { StoryScene } from './types';

export interface StoryChapterMeta {
  levelNumber: number;
  missionId: string;
  title: string;
  subtitle: string;
  travelBadge: string;
  storyReason: string;
  evidenceUnlocked: string;
  locationHint: string;
  waypointX: number;
  waypointZ: number;
  summary: string;
}

export const STORY_CASE_MOTIVE =
  'Don Salieri’s cartel framed Officer Mateo Cruz’s Precinct 4 partner, seized Downtown Harbor, and hijacked Sin City’s street racing circuit. Complete all 4 sequential levels—sticking to official police undercover protocol—to collect the evidence needed to arrest Salieri.';

export const STORY_CHAPTERS: StoryChapterMeta[] = [
  {
    levelNumber: 1,
    missionId: 'l1_market_sweep',
    title: 'Level 1: Market Undercover',
    subtitle: 'Ocean Strip · Sin City Market (M) & Informant Rico (1)',
    travelBadge: 'ON FOOT AT MARKET · THEN WALK OR DRIVE',
    storyReason: 'Prove Salieri’s street ring is operating out of Ocean Strip and recover the Market Ledger.',
    evidenceUnlocked: 'Cartel Market Ledger -> Opens Downtown Harbor & Level 2',
    locationHint: 'Meet Rico (1) or start Level 1 from Mission Dispatch [J].',
    waypointX: -14,
    waypointZ: 34,
    summary:
      'Officer Mateo Cruz goes undercover at Sin City Public Market to meet street informant Rico Vega on foot, then clears Don Salieri’s armed street dealers terrorizing Ocean Strip to reopen the Harbor bridges.',
  },
  {
    levelNumber: 2,
    missionId: 'l2_undercover_drop',
    title: 'Level 2: Undercover Mule',
    subtitle: 'Downtown Harbor · Detective Elena Cruz (2)',
    travelBadge: 'WALK OR DRIVE (YOUR CHOICE)',
    storyReason: 'Use the Market Ledger to infiltrate Salieri’s Harbor distribution route and plant live GPS trackers.',
    evidenceUnlocked: 'Harbor GPS Wiretap -> Opens Mesa Strip & Level 3 Race Invite',
    locationHint: 'Cross into Downtown Harbor and meet Detective Elena (2).',
    waypointX: -14,
    waypointZ: -34,
    summary:
      'To get inside Don Salieri’s inner circle, Officer Mateo poses as a cartel runner—picking up tagged contraband at Harbor Cargo Depot and completing two live street drops while surviving rival ambushers.',
  },
  {
    levelNumber: 3,
    missionId: 'l3_midnight_race',
    title: 'Level 3: Fast & Furious Syndicate',
    subtitle: 'Ocean Strip · Street Race Grid (3)',
    travelBadge: 'CAR REQUIRED · BEAT 3 AI RACERS',
    storyReason: 'Win 1st place in Salieri’s high-stakes street race to earn inner-circle clearance to his Mesa Strip villa.',
    evidenceUnlocked: 'Syndicate Pink Slip & Penthouse Clearance -> Unlocks Level 4 Finale',
    locationHint: 'Drive to the Street Race Grid (3) on Ocean Boulevard.',
    waypointX: 24,
    waypointZ: 32,
    summary:
      'Salieri’s racing syndicate only trusts drivers who rule the asphalt. Enter the Fast & Furious midnight circuit in a car, hit all 6 boulevard checkpoints, and beat 3 live turbo opponents to 1st place!',
  },
  {
    levelNumber: 4,
    missionId: 'l4_sin_crown',
    title: 'Level 4: Operation Sin Crown',
    subtitle: 'Mesa Strip · Final Showdown with Don Salieri (4)',
    travelBadge: 'FINAL STORYLINE · WALK OR DRIVE & SHOOT',
    storyReason: 'Your cover is blown—use the wiretap and clearance to stop Salieri’s fleeing convoy and clear Precinct 4’s name.',
    evidenceUnlocked: 'Salieri Arrest Warrant & Full Cartel Dismantled -> Case Closed!',
    locationHint: 'Head into Mesa Strip to confront Don Salieri (4).',
    waypointX: 48,
    waypointZ: -34,
    summary:
      'Cover blown! Armed with the wiretap evidence, Officer Mateo leads the final crackdown across Mesa Strip—intercepting Salieri’s fleeing highway convoy and neutralizing his 3 armored Cartel Bosses.',
  },
];

export const STORY_SCENES: Record<string, StoryScene> = {
  prologue: {
    id: 'prologue',
    chapterLabel: 'CASE FILE 407 · POLICE STORY PROLOGUE',
    title: 'Badge Under Cover',
    lines: [
      {
        speaker: 'Chief Marcus Vance',
        role: 'Sin City Police Department · Precinct 4',
        portrait: 'chief',
        text: 'Officer Mateo Cruz—Don Salieri’s cartel has locked down Downtown Harbor, corrupted street racing, and flooded Ocean Strip with contraband.',
      },
      {
        speaker: 'Officer Mateo Cruz',
        role: 'Undercover Police Detective · Badge #407',
        portrait: 'mateo',
        text: 'Give me four operations, Chief. I’ll walk the Public Market undercover, run their drops, beat their street racers, and bring Salieri down.',
      },
      {
        speaker: 'Chief Marcus Vance',
        role: 'Sin City Police Department · Precinct 4',
        portrait: 'chief',
        text: 'Your Police Interceptor and unmarked Vice Stallion are parked right beside you. Follow your GPS beacon to Rico (1) to start Level 1—or press J anytime for Case Files or Joseph Line.',
      },
    ],
  },
  joseph_intro: {
    id: 'joseph_intro',
    chapterLabel: 'JOSEPH LINE · FREE STREET MODE',
    title: 'Joseph’s Rules',
    lines: [
      {
        speaker: 'Joseph',
        role: 'Sin City Freelancer',
        portrait: 'joseph',
        text: 'No badges, no rules—just Sin City streets. Today I might race Fast & Furious style, rob First Sin Bank, push a hot stash, grab supplies at the Market, or clear my conscience at St. Jude Church.',
      },
      {
        speaker: 'Rico Vega',
        role: 'Street Broker',
        portrait: 'rico',
        text: 'Open the Joseph Line Dispatch [J] anytime to pick a street race, bank job, contraband run, church visit, market errand, or shootout contract!',
      },
    ],
  },
  l1_intro: {
    id: 'l1_intro',
    chapterLabel: 'LEVEL 1 · MARKET UNDERCOVER',
    title: 'Whisper at the Stalls',
    lines: [
      {
        speaker: 'Rico Vega',
        role: 'Police Informant',
        portrait: 'rico',
        text: 'Officer Cruz! Keep your cruiser parked outside—walk into Sin City Public Market (M) ON FOOT so Salieri’s lookouts don’t spot the badge.',
      },
      {
        speaker: 'Officer Mateo Cruz',
        role: 'Undercover Detective',
        portrait: 'mateo',
        text: 'Got it. Once I grab the ledger intel at the market stalls, I’m clearing Salieri’s three street dealers off Ocean Boulevard.',
      },
    ],
  },
  l1_complete: {
    id: 'l1_complete',
    chapterLabel: 'LEVEL 1 COMPLETE',
    title: 'Harbor Bridges Reopened',
    lines: [
      {
        speaker: 'Chief Marcus Vance',
        role: 'Sin City Police Department',
        portrait: 'chief',
        text: 'Outstanding police work, Mateo! Ocean Strip is secure, your Sin SMG requisition is approved, and the barricades to Downtown Harbor are open.',
      },
      {
        speaker: 'Detective Elena Cruz',
        role: 'Undercover Intelligence · Radio',
        portrait: 'elena',
        text: 'Mateo, meet me in Downtown Harbor (2). To reach Salieri, you’re going deep undercover as a cartel runner.',
      },
    ],
  },
  l2_intro: {
    id: 'l2_intro',
    chapterLabel: 'LEVEL 2 · UNDERCOVER MULE',
    title: 'Deep Cover Delivery',
    lines: [
      {
        speaker: 'Detective Elena Cruz',
        role: 'Undercover Intelligence',
        portrait: 'elena',
        text: 'We planted GPS trackers inside Salieri’s contraband crates at Harbor Cargo Depot. Pick up the stash and deliver it to two street drop points to win the cartel’s trust.',
      },
      {
        speaker: 'Officer Mateo Cruz',
        role: 'Undercover Detective',
        portrait: 'mateo',
        text: 'Delivering cartel contraband as a cop? Risky—especially with rival crews trying to hijack the drop. Walk or drive, I’ll get it done.',
      },
    ],
  },
  l2_complete: {
    id: 'l2_complete',
    chapterLabel: 'LEVEL 2 COMPLETE',
    title: 'Inside the Syndicate',
    lines: [
      {
        speaker: 'Detective Elena Cruz',
        role: 'Undercover Intelligence',
        portrait: 'elena',
        text: 'The trackers lit up Mesa Strip! You earned a Pump Shotgun and Salieri’s crew invited you to their Fast & Furious street race.',
      },
      {
        speaker: 'Officer Mateo Cruz',
        role: 'Undercover Detective',
        portrait: 'mateo',
        text: 'Time to tune my ride at Sin Customs and meet them at the Street Race Grid (3).',
      },
    ],
  },
  l3_intro: {
    id: 'l3_intro',
    chapterLabel: 'LEVEL 3 · FAST & FURIOUS SYNDICATE',
    title: 'Pink Slips & Sirens',
    lines: [
      {
        speaker: 'Don Salieri',
        role: 'Cartel Kingpin · Street Radio',
        portrait: 'salieri',
        text: 'So you’re the new hotshot driver? Talk is cheap in Sin City. Get in a car and beat my three turbo racers around the 6-checkpoint Grand Circuit!',
      },
      {
        speaker: 'Officer Mateo Cruz',
        role: 'Undercover Detective',
        portrait: 'mateo',
        text: 'Line them up. When I cross the finish line in 1st place, you’re taking me straight to your Mesa Strip penthouse.',
      },
    ],
  },
  l3_complete: {
    id: 'l3_complete',
    chapterLabel: 'LEVEL 3 COMPLETE',
    title: 'King of the Asphalt',
    lines: [
      {
        speaker: 'Chief Marcus Vance',
        role: 'Sin City Police Department',
        portrait: 'chief',
        text: 'You smoked all three syndicate racers! The Assault Carbine and El Dorado Supercar are yours—now head to Mesa Strip (4) for the final takedown!',
      },
    ],
  },
  l4_intro: {
    id: 'l4_intro',
    chapterLabel: 'LEVEL 4 FINAL · OPERATION SIN CROWN',
    title: 'Cover Blown',
    lines: [
      {
        speaker: 'Don Salieri',
        role: 'Cartel Kingpin',
        portrait: 'salieri',
        text: 'A cop?! Badge #407?! My lieutenants are launching the armored convoy right now—you will never leave Mesa Strip alive!',
      },
      {
        speaker: 'Officer Mateo Cruz',
        role: 'Undercover Detective · Badge #407',
        portrait: 'mateo',
        text: 'It’s over, Salieri! Intercepting your convoy checkpoints and taking down your bosses right now!',
      },
    ],
  },
  l4_complete: {
    id: 'l4_complete',
    chapterLabel: 'CASE CLOSED · FINAL STORYLINE COMPLETE',
    title: 'Justice on Ocean Strip',
    lines: [
      {
        speaker: 'Chief Marcus Vance',
        role: 'Sin City Police Department',
        portrait: 'chief',
        text: 'Don Salieri is in cuffs, his cartel is dismantled, and Sin City is safe again. Badge #407—you’re a legend.',
      },
      {
        speaker: 'Officer Mateo Cruz',
        role: 'Undercover Detective · Badge #407',
        portrait: 'mateo',
        text: 'All four levels cleared. Now I can keep patrolling Sin City—or switch to Joseph Line anytime for street races and wild side jobs!',
      },
    ],
  },
};

export function getCurrentStoryChapter(completedMissions: string[]): StoryChapterMeta {
  for (const ch of STORY_CHAPTERS) {
    if (!completedMissions.includes(ch.missionId)) {
      return ch;
    }
  }
  return STORY_CHAPTERS[STORY_CHAPTERS.length - 1];
}
