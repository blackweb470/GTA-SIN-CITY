import React, { useState } from 'react';
import type { EndRunSnapshot, PlayMode } from '../game/types';

interface PauseModalProps {
  profileName: string;
  playMode: PlayMode;
  onResume: () => void;
  onSaveNow: () => void;
  onOpenDispatch: () => void;
  onSwitchMode: (mode: PlayMode) => void;
  onOpenGarage: () => void;
  onResetSave: () => void;
  onReturnTitle: () => void;
}

export const PauseModal: React.FC<PauseModalProps> = ({
  profileName,
  playMode,
  onResume,
  onSaveNow,
  onOpenDispatch,
  onSwitchMode,
  onOpenGarage,
  onResetSave,
  onReturnTitle,
}) => {
  const [savedToast, setSavedToast] = useState(false);
  const otherMode: PlayMode = playMode === 'police_story' ? 'joseph_line' : 'police_story';

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center p-4 bg-black/68">
      <div
        role="dialog"
        aria-label="Game Paused"
        className="w-full max-w-sm rounded-lg bg-[#160f24] border-2 border-amber-400/70 shadow-[0_14px_40px_rgba(0,0,0,0.8)] p-6 text-white"
      >
        <h2 className="font-display text-4xl font-extrabold uppercase tracking-wider text-amber-300 text-center">
          Paused
        </h2>
        <p className="text-xs text-slate-300 text-center mt-1">
          GTA Sin City · Profile: <strong className="text-cyan-300">{profileName}</strong>
        </p>

        <div className="mt-5 flex flex-col gap-2.5">
          <button
            type="button"
            onClick={onResume}
            className="w-full py-3 rounded bg-[#f43f5e] hover:bg-[#e11d48] text-white font-display text-xl font-extrabold uppercase tracking-wider cursor-pointer"
          >
            Resume Game
          </button>
          <button
            type="button"
            data-testid="save-now-btn"
            onClick={() => {
              onSaveNow();
              setSavedToast(true);
            }}
            className="w-full py-2.5 rounded bg-[#059669] hover:bg-[#047857] text-white text-sm font-bold uppercase tracking-wider cursor-pointer"
          >
            {savedToast ? 'Saved to Local Storage ✓' : 'Save Progress Now'}
          </button>
          <button
            type="button"
            onClick={() => {
              onResume();
              onOpenDispatch();
            }}
            className="w-full py-2.5 rounded bg-[#2563eb] hover:bg-[#1d4ed8] text-white text-sm font-bold uppercase tracking-wider cursor-pointer"
          >
            Mission Dispatch [J]
          </button>
          <button
            type="button"
            onClick={() => {
              onSwitchMode(otherMode);
              onResume();
            }}
            className="w-full py-2.5 rounded bg-[#26193e] hover:bg-[#342354] border border-cyan-400/40 text-sm font-semibold text-cyan-200 cursor-pointer"
          >
            Switch to {otherMode === 'joseph_line' ? 'Joseph Line (Free Ops)' : 'Police Story (4 Levels)'}
          </button>
          <button
            type="button"
            onClick={() => {
              onResume();
              onOpenGarage();
            }}
            className="w-full py-2.5 rounded bg-[#26193e] hover:bg-[#342354] border border-pink-400/40 text-sm font-semibold cursor-pointer"
          >
            Open Sin Customs Garage
          </button>
          <button
            type="button"
            onClick={onResetSave}
            className="w-full py-2.5 rounded bg-[#201533] hover:bg-[#321a3c] border border-white/15 text-sm font-semibold text-rose-300 cursor-pointer"
          >
            Reset {profileName} Progress
          </button>
          <button
            type="button"
            onClick={onReturnTitle}
            className="w-full py-2.5 rounded bg-[#1b122b] hover:bg-[#2a1d42] border border-white/10 text-sm font-medium text-slate-300 cursor-pointer"
          >
            Switch Player / Title
          </button>
        </div>
      </div>
    </div>
  );
};

interface GameOverModalProps {
  snapshot: EndRunSnapshot;
  onRespawnHospital: () => void;
  onRetryMission: () => void;
  onContinueFreeRoam: () => void;
  onSwitchToJoseph: () => void;
  onReturnTitle: () => void;
}

export const GameOverModal: React.FC<GameOverModalProps> = ({
  snapshot,
  onRespawnHospital,
  onRetryMission,
  onContinueFreeRoam,
  onSwitchToJoseph,
  onReturnTitle,
}) => {
  const isVictory = snapshot.outcome === 'case_closed';
  const isMissionFailed = snapshot.outcome === 'mission_failed';

  const heading = isVictory
    ? 'Case Closed'
    : isMissionFailed
      ? 'Mission Failed'
      : 'Wasted';

  const borderClass = isVictory
    ? 'border-[#facc15]'
    : isMissionFailed
      ? 'border-[#fb923c]'
      : 'border-[#ef4444]';

  const titleClass = isVictory
    ? 'text-[#facc15]'
    : isMissionFailed
      ? 'text-[#fb923c]'
      : 'text-[#f43f5e]';

  return (
    <div
      data-testid="gameover-modal"
      className="fixed inset-0 z-30 flex items-center justify-center p-4 bg-black/76"
    >
      <div
        role="dialog"
        aria-label={heading}
        className={`w-full max-w-md rounded-lg bg-[#160f24] border-2 shadow-[0_16px_48px_rgba(0,0,0,0.88)] p-6 text-white ${borderClass}`}
      >
        <div className="text-[11px] font-mono-num uppercase tracking-[0.22em] text-center text-cyan-300 font-bold">
          GTA SIN CITY · {snapshot.playMode === 'police_story' ? 'POLICE STORY' : 'JOSEPH LINE'}
        </div>
        <h2
          className={`font-display text-5xl font-extrabold uppercase tracking-wider text-center mt-0.5 ${titleClass}`}
        >
          {heading}
        </h2>
        <p className="text-sm text-slate-200 text-center mt-2 leading-relaxed">
          {snapshot.reason}
        </p>

        <div className="mt-5 grid grid-cols-2 gap-2.5 text-center">
          <div className="p-3 rounded bg-[#211635] border border-white/10">
            <div className="text-[11px] uppercase text-slate-400">Cash</div>
            <div className="font-mono-num text-lg font-bold text-[#4ade80]">
              ${snapshot.cash.toLocaleString()}
            </div>
          </div>
          <div className="p-3 rounded bg-[#211635] border border-white/10">
            <div className="text-[11px] uppercase text-slate-400">Police Levels</div>
            <div className="font-mono-num text-lg font-bold text-amber-300">
              {snapshot.storyLevelsCompleted}/{snapshot.totalStoryLevels}
            </div>
          </div>
          <div className="p-3 rounded bg-[#211635] border border-white/10">
            <div className="text-[11px] uppercase text-slate-400">Races Won</div>
            <div className="font-mono-num text-lg font-bold text-cyan-300">
              {snapshot.racesWon}
            </div>
          </div>
          <div className="p-3 rounded bg-[#211635] border border-white/10">
            <div className="text-[11px] uppercase text-slate-400">Heists &amp; Drops</div>
            <div className="font-mono-num text-lg font-bold text-rose-300">
              {snapshot.banksRobbed + snapshot.deliveriesCompleted}
            </div>
          </div>
        </div>

        <div className="mt-6 flex flex-col gap-2.5">
          {isVictory ? (
            <>
              <button
                type="button"
                data-start="true"
                onClick={onContinueFreeRoam}
                className="w-full py-3 rounded bg-[#facc15] hover:bg-[#eab308] text-[#150e23] font-display text-xl font-extrabold uppercase tracking-wider cursor-pointer"
              >
                Keep Free Roaming
              </button>
              <button
                type="button"
                onClick={onSwitchToJoseph}
                className="w-full py-2.5 rounded bg-[#f43f5e] hover:bg-[#e11d48] text-white font-display text-lg font-extrabold uppercase tracking-wider cursor-pointer"
              >
                Play Joseph Line Free Ops
              </button>
            </>
          ) : isMissionFailed ? (
            <>
              <button
                type="button"
                data-start="true"
                data-testid="retry-mission-btn"
                onClick={onRetryMission}
                className="w-full py-3 rounded bg-[#fb923c] hover:bg-[#ea580c] text-[#150e23] font-display text-xl font-extrabold uppercase tracking-wider cursor-pointer"
              >
                Retry Mission Now
              </button>
              <button
                type="button"
                onClick={onContinueFreeRoam}
                className="w-full py-2.5 rounded bg-[#26193e] hover:bg-[#342354] border border-white/15 text-sm font-semibold text-white cursor-pointer"
              >
                Back to Free Roam
              </button>
            </>
          ) : (
            <>
              <button
                type="button"
                data-start="true"
                onClick={onRespawnHospital}
                className="w-full py-3 rounded bg-[#ef4444] hover:bg-[#dc2626] text-white font-display text-xl font-extrabold uppercase tracking-wider cursor-pointer"
              >
                Respawn at Hospital
              </button>
              {snapshot.failedMissionId && (
                <button
                  type="button"
                  onClick={onRetryMission}
                  className="w-full py-2.5 rounded bg-[#2563eb] hover:bg-[#1d4ed8] text-white font-display text-lg font-extrabold uppercase tracking-wider cursor-pointer"
                >
                  Retry Active Mission
                </button>
              )}
            </>
          )}

          <button
            type="button"
            onClick={onReturnTitle}
            className="w-full py-2.5 rounded bg-[#201533] hover:bg-[#2d1e47] border border-white/15 text-sm font-semibold text-slate-200 cursor-pointer"
          >
            Return to Title
          </button>
        </div>
      </div>
    </div>
  );
};
