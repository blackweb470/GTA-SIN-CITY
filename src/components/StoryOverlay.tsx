import React, { useEffect, useState } from 'react';
import { JOSEPH_LINE_MISSIONS } from '../game/cityData';
import { STORY_CASE_MOTIVE, STORY_CHAPTERS, STORY_SCENES } from '../game/storyData';
import type {
  PlayMode,
  PortraitId,
  StoryScene,
  TravelRequirement,
  UserProfileSummary,
} from '../game/types';

/**
 * High-contrast graphic-novel SVG portraits for GTA Sin City's cast.
 */
const CharacterPortrait: React.FC<{ portrait: PortraitId }> = ({ portrait }) => {
  if (portrait === 'mateo') {
    return (
      <svg viewBox="0 0 96 96" className="w-20 h-20 rounded-md border-2 border-cyan-400/80 shrink-0 bg-[#0f172a]">
        <defs>
          <linearGradient id="bgMateo" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#1d4ed8" />
            <stop offset="100%" stopColor="#1e1b4b" />
          </linearGradient>
        </defs>
        <rect width="96" height="96" fill="url(#bgMateo)" />
        <path d="M12 96 C14 70 28 64 48 64 C68 64 82 70 84 96 Z" fill="#1e3a8a" />
        <path d="M37 64 L48 86 L59 64 Z" fill="#38bdf8" />
        <circle cx="64" cy="79" r="5" fill="#facc15" stroke="#92400e" strokeWidth="1.2" />
        <rect x="41" y="52" width="14" height="16" rx="5" fill="#e6b08a" />
        <ellipse cx="48" cy="39" rx="16" ry="20" fill="#f1c29b" />
        <path d="M31 35 C30 18 40 13 50 14 C61 15 66 22 65 35 C62 27 56 24 47 25 C39 25 34 29 31 35 Z" fill="#291d18" />
        <rect x="34" y="34" width="12" height="8" rx="3" fill="#090d16" stroke="#fbbf24" strokeWidth="1.5" />
        <rect x="50" y="34" width="12" height="8" rx="3" fill="#090d16" stroke="#fbbf24" strokeWidth="1.5" />
        <line x1="46" y1="37" x2="50" y2="37" stroke="#fbbf24" strokeWidth="1.5" />
        <path d="M43 49 Q48 52 54 49" fill="none" stroke="#8a563c" strokeWidth="1.8" strokeLinecap="round" />
      </svg>
    );
  }

  if (portrait === 'joseph') {
    return (
      <svg viewBox="0 0 96 96" className="w-20 h-20 rounded-md border-2 border-rose-400/90 shrink-0 bg-[#250b16]">
        <defs>
          <linearGradient id="bgJoseph" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#e11d48" />
            <stop offset="100%" stopColor="#2e1065" />
          </linearGradient>
        </defs>
        <rect width="96" height="96" fill="url(#bgJoseph)" />
        <path d="M10 96 C14 69 28 64 48 64 C68 64 82 69 86 96 Z" fill="#be123c" />
        <path d="M37 64 L48 86 L59 64 Z" fill="#18181b" />
        <path d="M40 70 Q48 82 56 70" fill="none" stroke="#facc15" strokeWidth="2.4" />
        <rect x="41" y="52" width="14" height="16" rx="5" fill="#9a6342" />
        <ellipse cx="48" cy="39" rx="16" ry="19.5" fill="#a86d49" />
        <path d="M32 34 C32 18 40 14 48 14 C57 14 64 18 64 34 C60 25 36 25 32 34 Z" fill="#140f0d" />
        <rect x="34" y="34" width="12" height="7.5" rx="2.5" fill="#090d16" stroke="#fb7185" strokeWidth="1.5" />
        <rect x="50" y="34" width="12" height="7.5" rx="2.5" fill="#090d16" stroke="#fb7185" strokeWidth="1.5" />
        <line x1="46" y1="37" x2="50" y2="37" stroke="#fb7185" strokeWidth="1.5" />
        <path d="M42 49 Q48 53 54 49" fill="none" stroke="#3b1f14" strokeWidth="2" strokeLinecap="round" />
      </svg>
    );
  }

  if (portrait === 'chief') {
    return (
      <svg viewBox="0 0 96 96" className="w-20 h-20 rounded-md border-2 border-blue-400/90 shrink-0 bg-[#0b132b]">
        <defs>
          <linearGradient id="bgChief" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#1e40af" />
            <stop offset="100%" stopColor="#0f172a" />
          </linearGradient>
        </defs>
        <rect width="96" height="96" fill="url(#bgChief)" />
        <path d="M10 96 C14 68 28 64 48 64 C68 64 82 68 86 96 Z" fill="#172554" />
        <path d="M41 64 L48 88 L55 64 Z" fill="#e2e8f0" />
        <path d="M46 68 L50 68 L49 86 L47 86 Z" fill="#0f172a" />
        <circle cx="64" cy="79" r="5" fill="#facc15" />
        <rect x="41" y="52" width="14" height="15" rx="5" fill="#8b5a3c" />
        <ellipse cx="48" cy="40" rx="16" ry="18.5" fill="#9c6747" />
        <path d="M29 27 L34 13 L62 13 L67 27 Z" fill="#172554" />
        <ellipse cx="48" cy="27" rx="22" ry="4" fill="#090d16" />
        <circle cx="48" cy="19" r="3.5" fill="#facc15" />
        <circle cx="42" cy="39" r="2.1" fill="#0f172a" />
        <circle cx="54" cy="39" r="2.1" fill="#0f172a" />
        <path d="M37 35 L45 36 M51 36 L59 35" stroke="#1e293b" strokeWidth="1.8" strokeLinecap="round" />
        <path d="M41 48 Q48 46 55 48" fill="none" stroke="#1e293b" strokeWidth="2.8" strokeLinecap="round" />
      </svg>
    );
  }

  if (portrait === 'rico') {
    return (
      <svg viewBox="0 0 96 96" className="w-20 h-20 rounded-md border-2 border-amber-400/80 shrink-0 bg-[#1c130a]">
        <defs>
          <linearGradient id="bgRico" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#d97706" />
            <stop offset="100%" stopColor="#27142b" />
          </linearGradient>
        </defs>
        <rect width="96" height="96" fill="url(#bgRico)" />
        <path d="M10 96 C14 70 28 64 48 64 C68 64 82 70 86 96 Z" fill="#facc15" />
        <path d="M38 64 L48 84 L58 64 Z" fill="#1e293b" />
        <rect x="41" y="52" width="14" height="16" rx="5" fill="#d9a176" />
        <ellipse cx="48" cy="39" rx="16.5" ry="19.5" fill="#e7b58a" />
        <path d="M31 33 C32 18 42 15 51 16 C61 17 65 23 65 34 C60 25 40 24 31 33 Z" fill="#1f1612" />
        <rect x="34" y="34" width="12" height="7.5" rx="2.5" fill="#111827" stroke="#facc15" strokeWidth="1.4" />
        <rect x="50" y="34" width="12" height="7.5" rx="2.5" fill="#111827" stroke="#facc15" strokeWidth="1.4" />
        <line x1="46" y1="37" x2="50" y2="37" stroke="#facc15" strokeWidth="1.4" />
        <path d="M42 48 Q48 56 54 48" fill="none" stroke="#1f1612" strokeWidth="2.4" strokeLinecap="round" />
      </svg>
    );
  }

  if (portrait === 'elena') {
    return (
      <svg viewBox="0 0 96 96" className="w-20 h-20 rounded-md border-2 border-orange-400/80 shrink-0 bg-[#1f1024]">
        <defs>
          <linearGradient id="bgElena" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#ea580c" />
            <stop offset="100%" stopColor="#311042" />
          </linearGradient>
        </defs>
        <rect width="96" height="96" fill="url(#bgElena)" />
        <path d="M27 36 C25 56 26 70 32 76 L64 76 C70 70 71 56 69 36 Z" fill="#1f1410" />
        <path d="M16 96 C20 71 32 65 48 65 C64 65 76 71 80 96 Z" fill="#fb923c" />
        <path d="M40 65 L48 80 L56 65 Z" fill="#0f172a" />
        <rect x="42" y="52" width="12" height="15" rx="5" fill="#e6b08a" />
        <ellipse cx="48" cy="39" rx="14.5" ry="18.5" fill="#f1c29b" />
        <path d="M33 36 C33 19 42 15 51 16 C61 17 64 25 63 36 C58 27 42 25 33 36 Z" fill="#1f1410" />
        <circle cx="42" cy="38" r="2.2" fill="#0f172a" />
        <circle cx="54" cy="38" r="2.2" fill="#0f172a" />
        <path d="M38 33 L45 34 M51 34 L58 33" stroke="#1f1410" strokeWidth="1.6" strokeLinecap="round" />
        <path d="M43 49 Q48 52 53 49" fill="none" stroke="#be4b5c" strokeWidth="2.1" strokeLinecap="round" />
      </svg>
    );
  }

  return (
    <svg viewBox="0 0 96 96" className="w-20 h-20 rounded-md border-2 border-purple-400/80 shrink-0 bg-[#1a0b2e]">
      <defs>
        <linearGradient id="bgSalieri" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#7e22ce" />
          <stop offset="100%" stopColor="#140821" />
        </linearGradient>
      </defs>
      <rect width="96" height="96" fill="url(#bgSalieri)" />
      <path d="M10 96 C14 68 28 64 48 64 C68 64 82 68 86 96 Z" fill="#a855f7" />
      <path d="M38 64 L48 86 L58 64 Z" fill="#f8fafc" />
      <rect x="41" y="52" width="14" height="15" rx="5" fill="#d8a27c" />
      <ellipse cx="48" cy="40" rx="16" ry="18.5" fill="#e7b58a" />
      <ellipse cx="48" cy="25" rx="28" ry="5" fill="#fef3c7" />
      <path d="M33 25 L36 12 L60 12 L63 25 Z" fill="#fef3c7" />
      <rect x="34" y="21" width="28" height="3.5" fill="#7e22ce" />
      <rect x="35" y="35" width="11" height="7" rx="2" fill="#090d16" stroke="#c084fc" strokeWidth="1.4" />
      <rect x="50" y="35" width="11" height="7" rx="2" fill="#090d16" stroke="#c084fc" strokeWidth="1.4" />
      <path d="M41 48 Q48 45 55 48" fill="none" stroke="#27272a" strokeWidth="2.6" strokeLinecap="round" />
    </svg>
  );
};

function travelRuleBadge(rule: TravelRequirement): { label: string; className: string } {
  if (rule === 'car_required') {
    return {
      label: 'CAR REQUIRED',
      className: 'bg-cyan-500/20 text-cyan-200 border border-cyan-400/50',
    };
  }
  if (rule === 'foot_required') {
    return {
      label: 'ON FOOT ONLY',
      className: 'bg-amber-500/20 text-amber-200 border border-amber-400/50',
    };
  }
  return {
    label: 'WALK OR DRIVE',
    className: 'bg-emerald-500/20 text-emerald-200 border border-emerald-400/50',
  };
}

interface CutsceneOverlayProps {
  scene: StoryScene;
  onFinish: () => void;
}

export const CutsceneOverlay: React.FC<CutsceneOverlayProps> = ({ scene, onFinish }) => {
  const [lineIdx, setLineIdx] = useState(0);

  useEffect(() => {
    setLineIdx(0);
  }, [scene.id]);

  const currentLine = scene.lines[Math.min(lineIdx, scene.lines.length - 1)];
  const isLastLine = lineIdx >= scene.lines.length - 1;

  const advance = () => {
    if (isLastLine) {
      onFinish();
    } else {
      setLineIdx((i) => i + 1);
    }
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.code === 'Enter' || e.code === 'Space') {
        e.preventDefault();
        advance();
      } else if (e.code === 'Escape') {
        e.preventDefault();
        onFinish();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  return (
    <div
      data-testid="cutscene-overlay"
      className="fixed inset-0 z-30 flex flex-col justify-between pointer-events-none select-none"
    >
      <div className="min-h-[60px] sm:h-[11vh] sm:min-h-[68px] bg-[#0b0714]/96 border-b border-amber-300/25 px-3.5 sm:px-6 py-2.5 flex items-center justify-between gap-2 pointer-events-auto">
        <div className="min-w-0">
          <div className="text-[10px] sm:text-[11px] font-mono-num uppercase tracking-[0.18em] text-amber-300 font-bold truncate">
            {scene.chapterLabel}
          </div>
          <h2 className="font-display text-lg sm:text-2xl font-extrabold uppercase tracking-wide text-white leading-tight truncate">
            {scene.title}
          </h2>
        </div>

        <button
          type="button"
          onClick={onFinish}
          className="shrink-0 px-3 py-1.5 rounded bg-white/10 hover:bg-white/20 border border-white/20 text-[11px] sm:text-xs font-bold uppercase tracking-wider text-slate-200 cursor-pointer"
        >
          Skip
        </button>
      </div>

      <div className="bg-[#0b0714]/96 border-t-2 border-cyan-400/50 px-3.5 sm:px-6 py-3.5 sm:py-4 pointer-events-auto">
        <div className="max-w-4xl mx-auto flex flex-col sm:flex-row sm:items-center gap-3 sm:gap-5">
          <div className="flex items-start gap-3 flex-1 min-w-0">
            <div className="shrink-0 scale-75 sm:scale-100 origin-top-left -mr-4 sm:mr-0">
              <CharacterPortrait portrait={currentLine.portrait} />
            </div>

            <div className="flex-1 min-w-0">
              <div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-0.5">
                <span className="font-display text-lg sm:text-xl font-extrabold uppercase tracking-wide text-amber-300">
                  {currentLine.speaker}
                </span>
                <span className="text-[10px] sm:text-xs font-mono-num uppercase tracking-wider text-cyan-300/90">
                  {currentLine.role}
                </span>
              </div>
              <p className="mt-1 text-sm sm:text-base md:text-lg text-white leading-relaxed font-medium">
                “{currentLine.text}”
              </p>
            </div>
          </div>

          <div className="flex sm:flex-col items-center sm:items-end justify-between gap-2 shrink-0">
            <span className="text-[11px] font-mono-num text-slate-400">
              {lineIdx + 1} / {scene.lines.length}
            </span>
            <button
              type="button"
              data-testid="cutscene-next-btn"
              onClick={advance}
              className="px-5 py-2.5 rounded-md bg-gradient-to-r from-[#ff2a85] to-[#fb923c] hover:brightness-110 text-white font-display text-base sm:text-lg font-extrabold uppercase tracking-wider shadow-[0_4px_16px_rgba(255,42,133,0.4)] cursor-pointer whitespace-nowrap"
            >
              {isLastLine ? 'Play Scene →' : 'Continue →'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

interface StoryJournalModalProps {
  playMode: PlayMode;
  profileName: string;
  profiles: UserProfileSummary[];
  bestRaceTimeSec: number | null;
  racesWon: number;
  completedMissions: string[];
  unlockedDistricts: string[];
  activeMissionId: string | null;
  onStartMission: (missionId: string, requiredMode: PlayMode) => void;
  onSwitchMode: (mode: PlayMode) => void;
  onReplayScene: (sceneId: string) => void;
  onClose: () => void;
}

export const StoryJournalModal: React.FC<StoryJournalModalProps> = ({
  playMode,
  profileName,
  profiles,
  bestRaceTimeSec,
  racesWon,
  completedMissions,
  unlockedDistricts,
  activeMissionId,
  onStartMission,
  onSwitchMode,
  onReplayScene,
  onClose,
}) => {
  const [tab, setTab] = useState<PlayMode>(playMode);

  const replayableScenes = [
    { id: 'prologue', unlocked: true },
    { id: 'joseph_intro', unlocked: true },
    { id: 'l1_intro', unlocked: true },
    { id: 'l1_complete', unlocked: completedMissions.includes('l1_market_sweep') },
    { id: 'l2_intro', unlocked: unlockedDistricts.includes('downtown_harbor') },
    { id: 'l2_complete', unlocked: completedMissions.includes('l2_undercover_drop') },
    { id: 'l3_intro', unlocked: completedMissions.includes('l2_undercover_drop') },
    { id: 'l3_complete', unlocked: completedMissions.includes('l3_midnight_race') },
    { id: 'l4_intro', unlocked: unlockedDistricts.includes('mesa_strip') },
    { id: 'l4_complete', unlocked: completedMissions.includes('l4_sin_crown') },
  ];

  // Local profile competition rankings sorted by best race time then races won
  const raceLeaderboard = [...profiles]
    .filter((p) => p.racesWon > 0 || p.bestRaceTimeSec !== null)
    .sort((a, b) => {
      if (a.bestRaceTimeSec !== null && b.bestRaceTimeSec !== null) {
        return a.bestRaceTimeSec - b.bestRaceTimeSec;
      }
      if (a.bestRaceTimeSec !== null) return -1;
      if (b.bestRaceTimeSec !== null) return 1;
      return b.racesWon - a.racesWon;
    });

  return (
    <div
      data-testid="story-journal-modal"
      className="fixed inset-0 z-30 flex items-center justify-center bg-[#090612]/80 p-4"
    >
      <div className="w-full max-w-4xl max-h-[90vh] flex flex-col rounded-lg bg-[#150e23] border-2 border-amber-300/60 shadow-[0_18px_50px_rgba(0,0,0,0.85)] overflow-hidden">
        {/* Header */}
        <div className="px-6 py-4 bg-[#1d1330] border-b border-white/10 flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="text-xs font-mono-num uppercase tracking-[0.2em] text-cyan-300 font-bold">
              GTA SIN CITY · {profileName.toUpperCase()} · MISSION DISPATCH
            </div>
            <h2 className="font-display text-3xl font-extrabold uppercase tracking-wide text-amber-300">
              {tab === 'police_story'
                ? 'Case File 407 — Linked 4-Level Police Story'
                : 'Joseph Line — Street Competition & Free Ops'}
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded bg-white/10 hover:bg-white/20 text-xs font-bold uppercase tracking-wider text-white cursor-pointer"
          >
            Close [ESC]
          </button>
        </div>

        {/* Two Mode Tabs */}
        <div className="px-6 pt-4 pb-2 bg-[#171028] border-b border-white/10 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <button
              type="button"
              data-testid="tab-police-story"
              onClick={() => setTab('police_story')}
              className={`px-4 py-2 rounded font-display text-lg font-extrabold uppercase tracking-wider cursor-pointer transition-colors ${
                tab === 'police_story'
                  ? 'bg-[#2563eb] text-white'
                  : 'bg-[#24193b] text-slate-300 hover:bg-[#312250]'
              }`}
            >
              Police Story (4 Levels)
            </button>
            <button
              type="button"
              data-testid="tab-joseph-line"
              onClick={() => setTab('joseph_line')}
              className={`px-4 py-2 rounded font-display text-lg font-extrabold uppercase tracking-wider cursor-pointer transition-colors ${
                tab === 'joseph_line'
                  ? 'bg-[#f43f5e] text-white'
                  : 'bg-[#24193b] text-slate-300 hover:bg-[#312250]'
              }`}
            >
              Joseph Line (6 Free Missions)
            </button>
          </div>

          <button
            type="button"
            onClick={() => onSwitchMode(tab)}
            className="px-3.5 py-1.5 rounded bg-white/10 hover:bg-white/20 border border-white/20 text-xs font-bold uppercase tracking-wider text-cyan-200 cursor-pointer"
          >
            {playMode === tab
              ? `Playing as ${tab === 'police_story' ? 'Officer Mateo' : 'Joseph'}`
              : `Switch Character to ${tab === 'police_story' ? 'Officer Mateo' : 'Joseph'}`}
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="p-6 overflow-y-auto space-y-5">
          {tab === 'police_story' ? (
            <>
              {/* Storyline Motive & Strict Police Rules Banner */}
              <div className="rounded-md p-4 bg-[#101c3a] border border-blue-400/50">
                <div className="text-[11px] font-mono-num uppercase tracking-[0.18em] text-cyan-300 font-bold">
                  WHY OFFICER MATEO IS UNDERCOVER · STORYLINE PROTOCOL
                </div>
                <p className="mt-1 text-sm text-slate-100 leading-relaxed">{STORY_CASE_MOTIVE}</p>
              </div>

              <div className="grid gap-3">
                {STORY_CHAPTERS.map((ch, idx) => {
                  const isDone = completedMissions.includes(ch.missionId);
                  const prevDone =
                    idx === 0 || completedMissions.includes(STORY_CHAPTERS[idx - 1].missionId);
                  const isActive = activeMissionId === ch.missionId;
                  const status = isDone ? 'COMPLETE' : prevDone ? 'UNLOCKED' : 'LOCKED';

                  return (
                    <div
                      key={ch.levelNumber}
                      className={`rounded-md p-4 border ${
                        isActive
                          ? 'bg-[#19284c] border-cyan-400'
                          : status === 'COMPLETE'
                            ? 'bg-[#0e2620] border-emerald-400/50'
                            : status === 'UNLOCKED'
                              ? 'bg-[#23153a] border-amber-400/70'
                              : 'bg-[#120c1f] border-white/10 opacity-70'
                      }`}
                    >
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="text-[11px] font-mono-num uppercase tracking-wider text-cyan-300">
                              {ch.subtitle}
                            </span>
                            <span className="px-2 py-0.5 rounded bg-black/40 border border-white/15 text-[10px] font-mono-num text-amber-200">
                              {ch.travelBadge}
                            </span>
                          </div>
                          <h3 className="font-display text-2xl font-extrabold uppercase tracking-wide text-white mt-0.5">
                            {ch.title}
                          </h3>
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          <span
                            className={`px-2.5 py-1 rounded text-[11px] font-mono-num font-bold uppercase ${
                              isActive
                                ? 'bg-cyan-500/25 text-cyan-200 border border-cyan-300/60'
                                : status === 'COMPLETE'
                                  ? 'bg-emerald-500/25 text-emerald-300 border border-emerald-400/40'
                                  : status === 'UNLOCKED'
                                    ? 'bg-amber-400/25 text-amber-200 border border-amber-300/50'
                                    : 'bg-slate-800 text-slate-400 border border-white/10'
                            }`}
                          >
                            {isActive ? 'IN PROGRESS' : status}
                          </span>

                          {status !== 'LOCKED' && (
                            <button
                              type="button"
                              data-testid={`start-mission-${ch.missionId}`}
                              onClick={() => onStartMission(ch.missionId, 'police_story')}
                              className="px-3.5 py-1.5 rounded bg-[#2563eb] hover:bg-[#1d4ed8] text-white font-display text-base font-extrabold uppercase tracking-wider cursor-pointer"
                            >
                              {isDone ? 'Replay' : `Start Level ${ch.levelNumber}`}
                            </button>
                          )}
                        </div>
                      </div>

                      <p className="mt-2 text-sm text-slate-200 leading-relaxed">{ch.summary}</p>
                      <div className="mt-2.5 pt-2 border-t border-white/10 grid sm:grid-cols-2 gap-2 text-xs">
                        <div>
                          <span className="text-amber-300 font-bold uppercase">Motive: </span>
                          <span className="text-slate-200">{ch.storyReason}</span>
                        </div>
                        <div>
                          <span className="text-emerald-300 font-bold uppercase">Case Evidence: </span>
                          <span className="text-slate-200">{ch.evidenceUnlocked}</span>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Unlocked Cutscenes Replay Shelf */}
              <div className="pt-3 border-t border-white/10">
                <div className="text-xs font-mono-num uppercase tracking-wider text-slate-400 mb-2.5">
                  Story Cutscenes
                </div>
                <div className="flex flex-wrap gap-2">
                  {replayableScenes.map(({ id, unlocked }) => {
                    const sc = STORY_SCENES[id];
                    if (!sc) return null;
                    return (
                      <button
                        key={id}
                        type="button"
                        disabled={!unlocked}
                        onClick={() => onReplayScene(id)}
                        className={`px-3 py-1.5 rounded text-xs font-semibold border transition-colors ${
                          unlocked
                            ? 'bg-[#25173d] hover:bg-[#3a2260] border-cyan-400/40 text-white cursor-pointer'
                            : 'bg-[#120c1f] border-white/10 text-slate-500 cursor-not-allowed'
                        }`}
                      >
                        {unlocked ? `▶ ${sc.title}` : `🔒 ${sc.title}`}
                      </button>
                    );
                  })}
                </div>
              </div>
            </>
          ) : (
            <div className="space-y-4">
              {/* Street Racing Competition & Personal Best Banner */}
              <div className="rounded-md p-4 bg-[#2c1127] border border-rose-400/50 flex flex-wrap items-center justify-between gap-4">
                <div>
                  <div className="text-[11px] font-mono-num uppercase tracking-[0.18em] text-rose-300 font-bold">
                    FAST &amp; FURIOUS STREET COMPETITION · {profileName.toUpperCase()}
                  </div>
                  <p className="text-xs text-slate-200 mt-1">
                    Separate from Police Story—compete for fastest circuit lap times, rob First Sin Bank, push contraband, or visit Church &amp; Market!
                  </p>
                </div>
                <div className="flex items-center gap-3 shrink-0">
                  <div className="px-3 py-1.5 rounded bg-black/40 border border-white/10 text-center">
                    <div className="text-[10px] uppercase text-slate-400">Races Won</div>
                    <div className="font-mono-num text-lg font-bold text-amber-300">{racesWon}</div>
                  </div>
                  <div className="px-3 py-1.5 rounded bg-black/40 border border-white/10 text-center">
                    <div className="text-[10px] uppercase text-slate-400">Best Lap</div>
                    <div className="font-mono-num text-lg font-bold text-cyan-300">
                      {bestRaceTimeSec !== null ? `${bestRaceTimeSec.toFixed(1)}s` : '--'}
                    </div>
                  </div>
                </div>
              </div>

              {raceLeaderboard.length > 0 && (
                <div className="rounded-md px-4 py-2.5 bg-[#1b122c] border border-white/10 flex flex-wrap items-center gap-3 text-xs">
                  <span className="font-mono-num uppercase text-amber-300 font-bold">
                    Local Track Records:
                  </span>
                  {raceLeaderboard.slice(0, 4).map((entry, idx) => (
                    <span
                      key={entry.id}
                      className="px-2 py-0.5 rounded bg-black/35 border border-white/10 font-mono-num text-slate-200"
                    >
                      #{idx + 1} {entry.name}:{' '}
                      {entry.bestRaceTimeSec !== null
                        ? `${entry.bestRaceTimeSec.toFixed(1)}s`
                        : `${entry.racesWon}W`}
                    </span>
                  ))}
                </div>
              )}

              <div className="grid sm:grid-cols-2 gap-3.5">
                {JOSEPH_LINE_MISSIONS.map((m) => {
                  const badge = travelRuleBadge(m.travelRule);
                  const isActive = activeMissionId === m.id;
                  return (
                    <div
                      key={m.id}
                      className={`rounded-md p-4 border flex flex-col justify-between gap-3 ${
                        isActive
                          ? 'bg-[#36132b] border-rose-400'
                          : 'bg-[#211536] border-white/15 hover:border-rose-400/50'
                      }`}
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2">
                          <span className={`px-2 py-0.5 rounded text-[10px] font-mono-num font-bold ${badge.className}`}>
                            {badge.label}
                          </span>
                          <span className="font-mono-num text-sm font-bold text-[#4ade80]">
                            +${m.rewardCash.toLocaleString()}
                          </span>
                        </div>
                        <h3 className="font-display text-2xl font-extrabold uppercase tracking-wide text-white mt-1.5">
                          {m.title}
                        </h3>
                        <p className="mt-1 text-xs text-slate-200 leading-relaxed">{m.briefing}</p>
                      </div>

                      <button
                        type="button"
                        data-testid={`start-mission-${m.id}`}
                        onClick={() => onStartMission(m.id, 'joseph_line')}
                        className="w-full py-2.5 rounded bg-[#f43f5e] hover:bg-[#e11d48] text-white font-display text-lg font-extrabold uppercase tracking-wider cursor-pointer"
                      >
                        {isActive ? 'Restart Mission' : 'Start Mission'}
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
