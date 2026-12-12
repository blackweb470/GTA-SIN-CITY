import React, { useState } from 'react';
import type { PlayMode, UserProfileSummary } from '../game/types';

interface TitleScreenProps {
  profiles: UserProfileSummary[];
  activeProfileId: string;
  onSelectProfile: (profileId: string) => void;
  onCreateProfile: (name: string) => void;
  onDeleteProfile: (profileId: string) => void;
  onStart: (reset: boolean, mode: PlayMode) => void;
}

export const TitleScreen: React.FC<TitleScreenProps> = ({
  profiles,
  activeProfileId,
  onSelectProfile,
  onCreateProfile,
  onDeleteProfile,
  onStart,
}) => {
  const [addingUser, setAddingUser] = useState(false);
  const [newName, setNewName] = useState('');

  const activeProfile = profiles.find((p) => p.id === activeProfileId) ?? profiles[0];
  const hasProgress =
    Boolean(activeProfile) &&
    (activeProfile.storyLevelsCompleted > 0 ||
      activeProfile.racesWon > 0 ||
      activeProfile.cash !== 550);

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) return;
    onCreateProfile(newName.trim());
    setNewName('');
    setAddingUser(false);
  };

  return (
    <div
      className="fixed inset-0 z-20 flex flex-col justify-between p-6 md:p-12 pointer-events-none"
      style={{
        background:
          'linear-gradient(90deg, rgba(16, 10, 26, 0.9) 0%, rgba(16, 10, 26, 0.62) 48%, rgba(16, 10, 26, 0.1) 100%)',
      }}
    >
      <div className="flex-1 flex flex-col justify-center max-w-xl pointer-events-auto">
        {/* Bespoke Art Deco GTA Sin City SVG Emblem */}
        <div className="mb-5">
          <svg
            viewBox="0 0 460 180"
            className="w-full max-w-[410px] h-auto drop-shadow-[0_6px_18px_rgba(0,0,0,0.7)]"
            role="img"
            aria-label="GTA Sin City"
          >
            <defs>
              <clipPath id="sunClipGta">
                <circle cx="80" cy="78" r="56" />
              </clipPath>
            </defs>
            <g clipPath="url(#sunClipGta)">
              <rect x="20" y="20" width="130" height="24" fill="#fde047" />
              <rect x="20" y="47" width="130" height="19" fill="#fb923c" />
              <rect x="20" y="70" width="130" height="17" fill="#f43f5e" />
              <rect x="20" y="91" width="130" height="16" fill="#db2777" />
              <rect x="20" y="112" width="130" height="22" fill="#9333ea" />
            </g>
            <path d="M76 136 C78 107 82 84 88 62 L94 63 C89 86 86 108 85 136 Z" fill="#160d24" />
            <path d="M90 62 C74 54 58 56 46 66 C62 62 74 64 86 68 Z" fill="#160d24" />
            <path d="M91 60 C80 45 66 40 54 43 C68 48 78 53 87 63 Z" fill="#160d24" />
            <path d="M92 61 C108 49 122 49 133 57 C118 56 107 59 94 66 Z" fill="#160d24" />
            <path d="M93 64 C108 64 119 72 126 82 C113 75 103 72 91 69 Z" fill="#160d24" />

            <line x1="148" y1="34" x2="438" y2="34" stroke="#22d3ee" strokeWidth="3" />
            <line x1="148" y1="142" x2="438" y2="142" stroke="#f43f5e" strokeWidth="3" />

            <text
              x="148"
              y="88"
              fill="#ffffff"
              stroke="#160d24"
              strokeWidth="7"
              paintOrder="stroke fill"
              fontFamily="Barlow Condensed, sans-serif"
              fontWeight="800"
              fontStyle="italic"
              fontSize="64"
              letterSpacing="2"
            >
              GTA
            </text>
            <text
              x="258"
              y="88"
              fill="#22d3ee"
              stroke="#160d24"
              strokeWidth="7"
              paintOrder="stroke fill"
              fontFamily="Barlow Condensed, sans-serif"
              fontWeight="800"
              fontStyle="italic"
              fontSize="64"
              letterSpacing="2"
            >
              SIN
            </text>
            <text
              x="150"
              y="130"
              fill="#fde047"
              stroke="#160d24"
              strokeWidth="6"
              paintOrder="stroke fill"
              fontFamily="Barlow Condensed, sans-serif"
              fontWeight="800"
              fontSize="44"
              letterSpacing="14"
            >
              CITY
            </text>
          </svg>
        </div>

        {/* Local Storage Multi-User Profile Selector */}
        <div
          data-testid="profile-selector"
          className="mb-5 p-3.5 rounded-md bg-[#160e26]/92 border border-amber-300/35 shadow-[0_6px_22px_rgba(0,0,0,0.65)] max-w-lg"
        >
          <div className="flex items-center justify-between gap-2 mb-2">
            <span className="text-[11px] font-mono-num uppercase tracking-[0.18em] text-amber-300 font-bold">
              Player Save Profile (Local Storage)
            </span>
            <button
              type="button"
              data-testid="toggle-new-profile-btn"
              onClick={() => setAddingUser((v) => !v)}
              className="px-2.5 py-1 rounded bg-white/10 hover:bg-white/20 text-[11px] font-bold uppercase tracking-wider text-cyan-200 cursor-pointer"
            >
              {addingUser ? 'Cancel' : '+ New Player'}
            </button>
          </div>

          {addingUser ? (
            <form onSubmit={handleCreate} className="flex items-center gap-2">
              <input
                type="text"
                data-testid="new-profile-input"
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                maxLength={22}
                placeholder="Enter your player name (e.g. Joseph)..."
                className="flex-1 px-3 py-2 rounded bg-[#0e0819] border border-cyan-400/50 text-sm text-white placeholder-slate-400 focus:outline-none focus:border-amber-300"
                autoFocus
              />
              <button
                type="submit"
                data-testid="create-profile-submit"
                className="px-4 py-2 rounded bg-[#10b981] hover:bg-[#059669] text-[#081713] font-display text-base font-extrabold uppercase tracking-wider cursor-pointer"
              >
                Create
              </button>
            </form>
          ) : (
            <div className="flex flex-wrap items-center gap-2">
              {profiles.map((prof) => {
                const isSelected = prof.id === activeProfileId;
                return (
                  <div key={prof.id} className="flex items-center">
                    <button
                      type="button"
                      data-testid={`profile-chip-${prof.id}`}
                      onClick={() => onSelectProfile(prof.id)}
                      className={`px-3 py-1.5 rounded-l text-left transition-colors cursor-pointer border ${
                        isSelected
                          ? 'bg-[#2a1c47] border-[#22d3ee] text-white'
                          : 'bg-[#1a112c] border-white/15 text-slate-300 hover:border-white/35'
                      } ${profiles.length <= 1 ? 'rounded-r' : ''}`}
                    >
                      <div className="text-xs font-bold leading-tight">{prof.name}</div>
                      <div className="text-[10px] font-mono-num text-amber-200/90 leading-tight">
                        Lvl {prof.storyLevelsCompleted}/4 · ${prof.cash.toLocaleString()}
                        {prof.bestRaceTimeSec !== null ? ` · Best ${prof.bestRaceTimeSec.toFixed(1)}s` : ''}
                      </div>
                    </button>
                    {profiles.length > 1 && (
                      <button
                        type="button"
                        aria-label={`Delete profile ${prof.name}`}
                        onClick={() => onDeleteProfile(prof.id)}
                        className="px-2 py-2.5 rounded-r bg-[#24132b] hover:bg-[#7f1d1d] border-y border-r border-white/15 text-[10px] font-bold text-rose-300 cursor-pointer"
                      >
                        ✕
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Two Distinct Modes: Police Story (4 Levels) + Joseph Line (Free Ops) */}
        <div className="flex flex-col sm:flex-row flex-wrap items-stretch sm:items-center gap-3">
          <button
            type="button"
            data-start="true"
            data-testid="start-police-story-btn"
            onClick={(e) => {
              e.currentTarget.blur();
              onStart(false, 'police_story');
            }}
            className="px-7 py-4 bg-[#2563eb] hover:bg-[#1d4ed8] active:scale-[0.98] text-white font-display text-2xl font-extrabold tracking-wider uppercase rounded-md shadow-[0_6px_0_#1e3a8a] transition-all cursor-pointer whitespace-nowrap"
          >
            {hasProgress ? `Continue Police Story` : 'Police Story (4 Levels)'}
          </button>

          <button
            type="button"
            data-testid="start-joseph-line-btn"
            onClick={(e) => {
              e.currentTarget.blur();
              onStart(false, 'joseph_line');
            }}
            className="px-7 py-4 bg-[#f43f5e] hover:bg-[#e11d48] active:scale-[0.98] text-white font-display text-2xl font-extrabold tracking-wider uppercase rounded-md shadow-[0_6px_0_#881337] transition-all cursor-pointer whitespace-nowrap"
          >
            Joseph Line (Free Ops)
          </button>

          {hasProgress && (
            <button
              type="button"
              onClick={(e) => {
                e.currentTarget.blur();
                onStart(true, 'police_story');
              }}
              className="px-4 py-4 bg-[#1c132a] hover:bg-[#2a1d3d] text-slate-200 border border-white/20 font-display text-lg font-bold tracking-wider uppercase rounded-md transition-colors cursor-pointer whitespace-nowrap"
            >
              Reset Profile
            </button>
          )}
        </div>

        <p className="mt-4 text-xs md:text-sm text-slate-200/90 max-w-lg leading-relaxed hud-stroke">
          <strong className="text-cyan-300">Police Story:</strong> Officer Mateo Cruz solves Case File 407 across 4 linked undercover levels (strictly sticking to police duty).{' '}
          <strong className="text-amber-300">Joseph Line:</strong> Free-play street racing competition, bank heists, contraband runs, Church &amp; Market.
        </p>
      </div>

      {/* Single flat borderless bottom control hint */}
      <div className="text-xs md:text-sm text-amber-100/90 font-medium tracking-wide hud-stroke">
        WASD Move &amp; Drive · F Enter/Exit Car · Click/K Shoot · 1–5 Guns · E Interact · J Mission Dispatch · G Garage · P Pause &amp; Save
      </div>
    </div>
  );
};
