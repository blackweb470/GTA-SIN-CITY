import React, { useEffect, useRef, useState } from 'react';
import {
  CITY_LANDMARKS,
  ROAD_X_LINES,
  ROAD_Z_LINES,
  WORLD_HALF_SIZE,
} from '../game/cityData';
import { WEAPON_ORDER, WEAPONS } from '../game/rules';
import type { HudSnapshot, TravelRequirement, WeaponId } from '../game/types';

interface GameHudProps {
  hud: HudSnapshot;
  touchControlsEnabled: boolean;
  onToggleTouchControls: () => void;
  onSelectWeapon: (w: WeaponId) => void;
  onInteract: () => void;
  onTalk: () => void;
  onToggleVehicle: () => void;
  onExitBuilding: () => void;
  onOpenGarage: () => void;
  onOpenStory: () => void;
  onToggleMute: () => void;
  onPause: () => void;
}

function formatOrdinal(n: number): string {
  if (n === 1) return '1ST';
  if (n === 2) return '2ND';
  if (n === 3) return '3RD';
  return `${n}TH`;
}

function travelTag(rule: TravelRequirement): { label: string; colorClass: string } {
  if (rule === 'car_required') {
    return {
      label: 'CAR REQUIRED',
      colorClass: 'bg-cyan-500/25 text-cyan-200 border border-cyan-300/60',
    };
  }
  if (rule === 'foot_required') {
    return {
      label: 'ON FOOT ONLY',
      colorClass: 'bg-amber-500/25 text-amber-200 border border-amber-300/60',
    };
  }
  return {
    label: 'WALK OR DRIVE',
    colorClass: 'bg-emerald-500/20 text-emerald-200 border border-emerald-400/50',
  };
}

const MinimapCanvas: React.FC<{ hud: HudSnapshot }> = ({ hud }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const size = canvas.width;
    const scale = size / (WORLD_HALF_SIZE * 2);
    const toMap = (v: number) => (v + WORLD_HALF_SIZE) * scale;

    // Background ocean + warm city deck
    ctx.fillStyle = '#0e4f68';
    ctx.fillRect(0, 0, size, size);
    ctx.fillStyle = '#271e38';
    ctx.fillRect(4, 4, size - 8, size - 8);

    // Road grid (all 3 districts 100% open to roam!)
    ctx.strokeStyle = '#5b526e';
    ctx.lineWidth = 6;
    for (const rx of ROAD_X_LINES) {
      const mx = toMap(rx);
      ctx.beginPath();
      ctx.moveTo(mx, 4);
      ctx.lineTo(mx, size - 4);
      ctx.stroke();
    }
    for (const rz of ROAD_Z_LINES) {
      const my = toMap(rz);
      ctx.beginPath();
      ctx.moveTo(4, my);
      ctx.lineTo(size - 4, my);
      ctx.stroke();
    }

    // Road-following GPS Route Path line on Minimap
    if (hud.waypoint && hud.waypoint.routePoints && hud.waypoint.routePoints.length >= 2) {
      ctx.save();
      ctx.strokeStyle =
        hud.waypoint.travelRule === 'car_required'
          ? '#22d3ee'
          : hud.waypoint.travelRule === 'foot_required'
            ? '#34d399'
            : '#facc15';
      ctx.lineWidth = 3;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();
      hud.waypoint.routePoints.forEach((pt, idx) => {
        const mx = toMap(pt.x);
        const my = toMap(pt.z);
        if (idx === 0) ctx.moveTo(mx, my);
        else ctx.lineTo(mx, my);
      });
      ctx.stroke();
      ctx.restore();
    }

    // Active waypoint target ring on minimap
    if (hud.waypoint) {
      const wx = toMap(hud.waypoint.x);
      const wy = toMap(hud.waypoint.z);
      ctx.strokeStyle = '#fde047';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(wx, wy, 9.5, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Blips (vehicles, enemies, checkpoints, AI racers)
    for (const b of hud.blips) {
      const bx = toMap(b.x);
      const by = toMap(b.z);
      ctx.fillStyle = b.color;
      ctx.beginPath();
      const radius =
        b.kind === 'checkpoint'
          ? 5.5
          : b.kind === 'racer'
            ? 4.2
            : b.kind === 'vehicle'
              ? 2.4
              : 3.4;
      ctx.arc(bx, by, radius, 0, Math.PI * 2);
      ctx.fill();
    }

    // Landmarks (H=Hospital, $=Bank, S=School, G=Garage, M=Market, C=Church, P=PD, 1-4=Story)
    ctx.font = '700 9px "JetBrains Mono", monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (const lm of CITY_LANDMARKS) {
      const lx = toMap(lm.x);
      const ly = toMap(lm.z);
      ctx.fillStyle = lm.color;
      ctx.beginPath();
      ctx.arc(lx, ly, 6.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#0f0a18';
      ctx.fillText(lm.mapCode, lx, ly + 0.5);
    }

    // Player arrow
    const px = toMap(hud.playerX);
    const py = toMap(hud.playerZ);
    ctx.save();
    ctx.translate(px, py);
    ctx.rotate(-hud.playerYaw + Math.PI);
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = '#0f0a18';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(0, -6.5);
    ctx.lineTo(4.5, 5);
    ctx.lineTo(0, 2.5);
    ctx.lineTo(-4.5, 5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }, [hud]);

  return (
    <div className="rounded-lg overflow-hidden border-2 border-[#fbbf24]/70 shadow-[0_6px_20px_rgba(0,0,0,0.65)] bg-[#140d21]">
      <canvas ref={canvasRef} width={160} height={160} className="block w-[148px] h-[148px] md:w-[160px] md:h-[160px]" />
      <div className="px-2 py-1 bg-[#140d21] text-[9px] text-amber-200/90 font-mono-num flex justify-between gap-1.5 border-t border-white/10">
        <span>H Hosp · $ Bank</span>
        <span>M Mkt · C Ch</span>
      </div>
    </div>
  );
};

export const GameHud: React.FC<GameHudProps> = ({
  hud,
  touchControlsEnabled,
  onToggleTouchControls,
  onSelectWeapon,
  onInteract,
  onTalk,
  onToggleVehicle,
  onExitBuilding,
  onOpenGarage,
  onOpenStory,
  onToggleMute,
  onPause,
}) => {
  const [ghostHp, setGhostHp] = useState(hud.hp);

  useEffect(() => {
    if (hud.hp < ghostHp) {
      const id = window.setTimeout(() => setGhostHp(hud.hp), 320);
      return () => clearTimeout(id);
    }
    setGhostHp(hud.hp);
  }, [hud.hp, ghostHp]);

  const isLowHp = hud.hp > 0 && hud.hp <= 28;
  const wp = hud.waypoint;
  const wpDeg = wp ? ((hud.playerYaw - wp.bearingRad) * 180) / Math.PI : 0;
  const wpRule = wp ? travelTag(wp.travelRule) : null;

  return (
    <div className="fixed inset-0 z-10 pointer-events-none select-none">
      {/* Low HP peripheral vignette */}
      {isLowHp && (
        <div
          className="fixed inset-0 pointer-events-none"
          style={{
            boxShadow: 'inset 0 0 110px rgba(225, 29, 72, 0.55)',
          }}
        />
      )}

      {/* Center subtle aim reticle when armed on foot */}
      {hud.mode === 'foot' && (
        <div
          className="fixed left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 pointer-events-none opacity-65"
          aria-hidden="true"
        >
          <svg width="24" height="24" viewBox="0 0 24 24">
            <circle cx="12" cy="12" r="4.5" fill="none" stroke="#ffffff" strokeWidth="1.5" />
            <line x1="12" y1="2" x2="12" y2="6" stroke="#22d3ee" strokeWidth="1.5" />
            <line x1="12" y1="18" x2="12" y2="22" stroke="#22d3ee" strokeWidth="1.5" />
            <line x1="2" y1="12" x2="6" y2="12" stroke="#22d3ee" strokeWidth="1.5" />
            <line x1="18" y1="12" x2="22" y2="12" stroke="#22d3ee" strokeWidth="1.5" />
          </svg>
        </div>
      )}

      {/* TOP-LEFT: Profile, Character, District & Active Objective */}
      <div className="fixed top-2.5 left-2.5 sm:top-4 sm:left-4 flex flex-col gap-1.5 sm:gap-2 max-w-[144px] sm:max-w-[330px]">
        <div className="bg-[#150e23]/90 border border-amber-300/35 rounded-md px-2 py-1.5 sm:px-3.5 sm:py-2.5 shadow-[0_4px_16px_rgba(0,0,0,0.55)]">
          <div className="flex items-center justify-between gap-1.5 mb-0.5 sm:mb-1">
            <span
              className={`px-1.5 sm:px-2 py-0.5 rounded text-[9px] sm:text-[10px] font-mono-num font-bold uppercase truncate max-w-[136px] sm:max-w-[215px] ${
                hud.playMode === 'police_story'
                  ? 'bg-blue-600/35 text-blue-200 border border-blue-400/50'
                  : 'bg-rose-600/35 text-rose-200 border border-rose-400/50'
              }`}
            >
              {hud.profileName}
              <span className="hidden sm:inline"> · {hud.characterName}</span>
            </span>
            <span className="hidden sm:inline text-[11px] font-mono-num text-cyan-300 shrink-0">
              {hud.unlockedDistricts.length}/3 Areas
            </span>
          </div>

          <div className="flex items-baseline justify-between gap-2">
            <span className="font-display text-base sm:text-xl font-extrabold tracking-wide uppercase text-amber-300 leading-tight truncate">
              {hud.insideBuilding ? hud.insideBuilding.name : hud.districtLabel}
            </span>
          </div>
          {hud.insideBuilding && (
            <div
              data-testid="interior-badge"
              className="mt-1 inline-flex items-center gap-1.5 px-2 py-0.5 rounded bg-emerald-500/25 border border-emerald-400/50 text-[10px] font-mono-num font-bold text-emerald-200 uppercase"
            >
              INSIDE · {hud.insideBuilding.npcCount} LIVE NPCS
            </div>
          )}

          {hud.activeMission ? (
            <div className="mt-1 pt-1 sm:mt-1.5 sm:pt-1.5 border-t border-white/10">
              <div className="flex items-center justify-between text-[11px] sm:text-xs font-semibold text-white gap-1">
                <span className="truncate">{hud.activeMission.title}</span>
                <span className="font-mono-num text-amber-300 shrink-0">
                  {hud.activeMission.progress}/{hud.activeMission.target}
                </span>
              </div>
              <p className="text-[10px] sm:text-xs text-slate-200 mt-0.5 leading-snug line-clamp-2">
                {hud.activeMission.objectiveText}
              </p>
            </div>
          ) : (
            <div className="mt-1 pt-1 sm:mt-1.5 sm:pt-1.5 border-t border-white/10">
              <div className="text-[10px] sm:text-[11px] font-mono-num uppercase tracking-wider text-amber-300 font-bold truncate">
                {hud.storyChapterTitle}
              </div>
              <p className="text-[10px] sm:text-xs text-slate-200 mt-0.5 leading-snug line-clamp-2">
                {hud.storyChapterHint}
              </p>
            </div>
          )}
        </div>

        {/* Live Bank Heist Countdown */}
        {hud.bankHeist.active && (
          <div className="bg-[#4c0519]/92 border-2 border-[#fb7185] rounded-md px-3.5 py-2 shadow-[0_4px_16px_rgba(0,0,0,0.6)]">
            <div className="flex items-center justify-between text-xs font-bold uppercase tracking-wider text-rose-200">
              <span>Vault Cracking</span>
              <span className="font-mono-num text-amber-300 text-sm">
                {hud.bankHeist.timeRemaining.toFixed(1)}s
              </span>
            </div>
            <div className="mt-1.5 h-2 bg-black/50 rounded overflow-hidden">
              <div
                className="h-full bg-[#facc15] transition-all duration-100"
                style={{
                  width: `${Math.min(
                    100,
                    ((hud.bankHeist.totalTime - hud.bankHeist.timeRemaining) / hud.bankHeist.totalTime) * 100
                  )}%`,
                }}
              />
            </div>
          </div>
        )}
      </div>

      {/* TOP-CENTER: Live GPS Direction Arrow, Travel Mode Rule & Fast & Furious Race Telemetry */}
      <div
        className={`fixed left-1/2 -translate-x-1/2 z-20 flex flex-col items-center gap-1.5 sm:gap-2 max-w-[94vw] sm:max-w-[420px] ${
          hud.insideBuilding ? 'top-[174px] sm:top-16' : 'top-[174px] sm:top-4'
        }`}
      >
        {/* Fast & Furious Street Race Live Position Bar */}
        {hud.race.active && (
          <div
            data-testid="race-hud"
            className="flex items-center gap-4 px-5 py-2 rounded-md bg-[#120b24]/95 border-2 border-cyan-400 shadow-[0_6px_22px_rgba(0,0,0,0.75)]"
          >
            <div className="text-center">
              <div className="text-[10px] font-mono-num uppercase text-cyan-300">POS</div>
              <div className="font-display text-3xl font-extrabold text-amber-300 leading-none">
                {formatOrdinal(hud.race.position)}
                <span className="text-sm text-slate-300"> / {hud.race.totalRacers}</span>
              </div>
            </div>
            <div className="h-8 w-px bg-white/15" />
            <div className="text-center">
              <div className="text-[10px] font-mono-num uppercase text-slate-400">CHECKPOINT</div>
              <div className="font-mono-num text-lg font-bold text-white leading-tight">
                {hud.race.checkpoint} / {hud.race.totalCheckpoints}
              </div>
            </div>
            <div className="h-8 w-px bg-white/15" />
            <div className="text-center">
              <div className="text-[10px] font-mono-num uppercase text-slate-400">
                {hud.bestRaceTimeSec !== null ? `BEST ${hud.bestRaceTimeSec.toFixed(1)}s` : 'TIME'}
              </div>
              <div className="font-mono-num text-lg font-bold text-emerald-300 leading-tight">
                {hud.race.elapsedSec.toFixed(1)}s
              </div>
            </div>
          </div>
        )}

        {/* Live GPS Direction Indicator */}
        {wp && wpRule && (
          <div
            data-testid="gps-banner"
            className="flex items-center gap-3 px-4 py-2 rounded-md bg-[#150e23]/92 border border-amber-300/50 shadow-[0_4px_18px_rgba(0,0,0,0.65)]"
          >
            <div
              className="w-8 h-8 rounded-full bg-[#24173c] border border-cyan-400/60 flex items-center justify-center shrink-0"
              aria-hidden="true"
            >
              <svg
                width="18"
                height="18"
                viewBox="0 0 24 24"
                style={{ transform: `rotate(${Math.round(wpDeg)}deg)` }}
              >
                <path d="M12 2L20 20L12 15.5L4 20L12 2Z" fill="#fde047" stroke="#0f172a" strokeWidth="1.5" />
              </svg>
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold text-white truncate max-w-[210px]">{wp.label}</span>
                <span className="font-mono-num text-xs font-extrabold text-amber-300 shrink-0">
                  {wp.distanceMeters}m
                </span>
              </div>
              <div className="mt-0.5 flex items-center gap-2">
                <span className={`px-1.5 py-0.5 rounded text-[9px] font-mono-num font-bold uppercase ${wpRule.colorClass}`}>
                  {wpRule.label}
                </span>
              </div>
            </div>
          </div>
        )}

        {/* Transient Event Notification Banner */}
        {hud.notification && (
          <div
            className="px-4 py-2 rounded-md text-center text-xs md:text-sm font-semibold shadow-[0_6px_20px_rgba(0,0,0,0.65)] border"
            style={{
              backgroundColor:
                hud.notification.tone === 'crimson'
                  ? 'rgba(76, 5, 25, 0.95)'
                  : hud.notification.tone === 'emerald'
                    ? 'rgba(6, 78, 59, 0.95)'
                    : hud.notification.tone === 'cyan'
                      ? 'rgba(14, 58, 78, 0.95)'
                      : 'rgba(38, 22, 12, 0.95)',
              borderColor:
                hud.notification.tone === 'crimson'
                  ? '#fb7185'
                  : hud.notification.tone === 'emerald'
                    ? '#34d399'
                    : hud.notification.tone === 'cyan'
                      ? '#22d3ee'
                      : '#facc15',
            }}
          >
            {hud.notification.text}
          </div>
        )}
      </div>

      {/* TOP-RIGHT: Cash, Wanted Stars, Health/Armor, Utility Buttons */}
      <div className="fixed top-2.5 right-2.5 sm:top-4 sm:right-4 flex flex-col items-end gap-1.5 sm:gap-2">
        <div className="flex items-center gap-1.5 sm:gap-2 pointer-events-auto">
          <button
            type="button"
            tabIndex={-1}
            data-testid="toggle-touch-btn"
            aria-label={touchControlsEnabled ? 'Hide mobile touch controls' : 'Show mobile touch controls'}
            onClick={(e) => {
              e.currentTarget.blur();
              onToggleTouchControls();
            }}
            className={`h-8 sm:h-9 px-2 sm:px-2.5 rounded-md border text-[10px] sm:text-xs font-bold uppercase tracking-wider transition-colors cursor-pointer whitespace-nowrap ${
              touchControlsEnabled
                ? 'bg-[#0891b2] border-cyan-300 text-white'
                : 'bg-[#1a102b]/90 hover:bg-[#2a1c42] border-white/20 text-cyan-200'
            }`}
          >
            Touch
          </button>
          {hud.insideBuilding && (
            <button
              type="button"
              tabIndex={-1}
              data-testid="exit-building-btn"
              aria-label="Exit building back to street"
              onClick={(e) => {
                e.currentTarget.blur();
                onExitBuilding();
              }}
              className="h-8 sm:h-9 px-2.5 sm:px-3 rounded-md bg-emerald-600 hover:bg-emerald-500 border border-emerald-300/70 text-[10px] sm:text-xs font-bold uppercase tracking-wider text-white transition-colors cursor-pointer whitespace-nowrap"
            >
              Exit Building
            </button>
          )}
          <button
            type="button"
            tabIndex={-1}
            data-testid="open-dispatch-btn"
            aria-label="Open Mission Dispatch & Story Board"
            onClick={(e) => {
              e.currentTarget.blur();
              onOpenStory();
            }}
            className="h-8 sm:h-9 px-2.5 sm:px-3 rounded-md bg-[#1a102b]/90 hover:bg-[#d97706] border border-amber-400/50 text-[10px] sm:text-xs font-bold uppercase tracking-wider text-amber-200 hover:text-white transition-colors cursor-pointer whitespace-nowrap"
          >
            Missions
          </button>
          <button
            type="button"
            tabIndex={-1}
            aria-label="Open Sin Customs Car Garage"
            onClick={(e) => {
              e.currentTarget.blur();
              onOpenGarage();
            }}
            className="hidden sm:inline-flex items-center h-9 px-3 rounded-md bg-[#1a102b]/90 hover:bg-[#ec4899] border border-pink-400/50 text-xs font-bold uppercase tracking-wider text-white transition-colors cursor-pointer whitespace-nowrap"
          >
            Garage [G]
          </button>
          <button
            type="button"
            tabIndex={-1}
            aria-label={hud.muted ? 'Unmute audio' : 'Mute audio'}
            onClick={(e) => {
              e.currentTarget.blur();
              onToggleMute();
            }}
            className="w-9 h-9 rounded-md bg-[#1a102b]/90 hover:bg-[#2a1c42] border border-white/20 flex items-center justify-center text-white cursor-pointer"
          >
            {hud.muted ? (
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M11 5L6 9H2v6h4l5 4V5z" />
                <line x1="23" y1="9" x2="17" y2="15" />
                <line x1="17" y1="9" x2="23" y2="15" />
              </svg>
            ) : (
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M11 5L6 9H2v6h4l5 4V5z" />
                <path d="M15.54 8.46a5 5 0 0 1 0 7.07" />
                <path d="M19.07 4.93a10 10 0 0 1 0 14.14" />
              </svg>
            )}
          </button>
          <button
            type="button"
            tabIndex={-1}
            aria-label="Pause game"
            onClick={(e) => {
              e.currentTarget.blur();
              onPause();
            }}
            className="w-9 h-9 rounded-md bg-[#1a102b]/90 hover:bg-[#2a1c42] border border-white/20 flex items-center justify-center text-white cursor-pointer"
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
              <rect x="6" y="4" width="4" height="16" rx="1" />
              <rect x="14" y="4" width="4" height="16" rx="1" />
            </svg>
          </button>
        </div>

        {/* Cash & Wanted Stars */}
        <div className="bg-[#150e23]/88 border border-white/15 rounded-md px-2.5 py-1.5 sm:px-4 sm:py-2.5 shadow-[0_4px_16px_rgba(0,0,0,0.5)] min-w-[144px] sm:min-w-[216px]">
          <div className="flex items-baseline justify-between gap-2 sm:gap-3">
            <span className="text-[10px] sm:text-[11px] uppercase tracking-wider text-slate-400 font-semibold">Cash</span>
            <span
              data-testid="hud-cash"
              className="font-display text-2xl sm:text-3xl font-extrabold text-[#4ade80] font-mono-num leading-none hud-stroke"
            >
              ${hud.cash.toLocaleString()}
            </span>
          </div>

          {/* 5 Wanted Stars */}
          <div className="mt-1 sm:mt-2 flex items-center justify-between">
            <span className="text-[10px] sm:text-[11px] uppercase tracking-wider text-slate-400 font-semibold">Wanted</span>
            <div className="flex items-center gap-0.5 sm:gap-1" aria-label={`Wanted level ${hud.wantedStars} of 5`}>
              {[1, 2, 3, 4, 5].map((star) => (
                <svg key={star} width="14" height="14" viewBox="0 0 24 24" className="sm:w-4 sm:h-4">
                  <path
                    d="M12 2l2.9 6.26L22 9.27l-5 4.87L18.18 22 12 18.56 5.82 22 7 14.14l-5-4.87 7.1-1.01L12 2z"
                    fill={star <= hud.wantedStars ? '#facc15' : 'rgba(255,255,255,0.12)'}
                    stroke={star <= hud.wantedStars ? '#b45309' : 'rgba(255,255,255,0.22)'}
                    strokeWidth="1.5"
                  />
                </svg>
              ))}
            </div>
          </div>

          {/* Health Bar with trailing ghost damage bar */}
          <div className="mt-1.5 sm:mt-2.5 space-y-1 sm:space-y-1.5">
            <div>
              <div className="flex justify-between text-[10px] sm:text-[11px] font-mono-num">
                <span className="text-rose-300 font-semibold">HP</span>
                <span data-testid="hud-hp" className="text-white">{hud.hp}</span>
              </div>
              <div className="relative h-2 sm:h-2.5 bg-black/60 rounded overflow-hidden mt-0.5">
                <div
                  className="absolute inset-y-0 left-0 bg-amber-300/75 transition-all duration-300"
                  style={{ width: `${(ghostHp / hud.maxHp) * 100}%` }}
                />
                <div
                  className="absolute inset-y-0 left-0 bg-[#f43f5e]"
                  style={{ width: `${(hud.hp / hud.maxHp) * 100}%` }}
                />
              </div>
            </div>

            <div>
              <div className="flex justify-between text-[10px] sm:text-[11px] font-mono-num">
                <span className="text-cyan-300 font-semibold">ARMOR</span>
                <span className="text-white">{hud.armor}</span>
              </div>
              <div className="h-1.5 sm:h-2 bg-black/60 rounded overflow-hidden mt-0.5">
                <div
                  className="h-full bg-[#22d3ee]"
                  style={{ width: `${(hud.armor / hud.maxArmor) * 100}%` }}
                />
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* BOTTOM-LEFT: Live 2D Minimap (hidden while inside a building interior) */}
      {!hud.insideBuilding && (
        <div className="fixed bottom-4 left-4 hidden sm:block">
          <MinimapCanvas hud={hud} />
        </div>
      )}

      {/* CONTEXTUAL INTERACT & SPEAK PROMPTS (lifted cleanly above mobile touch controls) */}
      {(hud.nearbyPrompt || hud.nearbyPerson) && (
        <div
          className={`fixed left-1/2 -translate-x-1/2 z-20 flex flex-wrap items-center justify-center gap-2 max-w-[94vw] ${
            touchControlsEnabled ? 'bottom-[212px] sm:bottom-[98px]' : 'bottom-[86px] sm:bottom-[94px]'
          }`}
        >
          {hud.nearbyPrompt && (
            <button
              type="button"
              tabIndex={-1}
              data-testid="hud-interact-prompt"
              onClick={(e) => {
                e.currentTarget.blur();
                if (hud.nearbyPrompt?.kind === 'vehicle') onToggleVehicle();
                else if (hud.nearbyPrompt?.kind === 'talk_npc') onTalk();
                else onInteract();
              }}
              className="pointer-events-auto flex items-center gap-2.5 sm:gap-3 px-3.5 sm:px-4 py-2 rounded-md bg-[#1a102b]/95 hover:bg-[#2a1945] border-2 border-[#facc15] shadow-[0_6px_20px_rgba(0,0,0,0.65)] transition-colors cursor-pointer"
            >
              <span className="px-2 py-0.5 bg-[#facc15] text-[#150e23] font-mono-num text-xs font-extrabold rounded">
                {hud.nearbyPrompt.keyLabel}
              </span>
              <div className="text-left">
                <div className="text-xs sm:text-sm font-bold text-white leading-tight">
                  {hud.nearbyPrompt.title}
                </div>
                <div className="text-[10px] sm:text-[11px] text-amber-200/90 leading-tight">
                  {hud.nearbyPrompt.subtitle}
                </div>
              </div>
            </button>
          )}

          {hud.nearbyPerson && hud.nearbyPrompt?.kind !== 'talk_npc' && (
            <button
              type="button"
              tabIndex={-1}
              data-testid="hud-talk-prompt"
              onClick={(e) => {
                e.currentTarget.blur();
                onTalk();
              }}
              className="pointer-events-auto flex items-center gap-2 px-3.5 py-2 rounded-md bg-[#0f2438]/95 hover:bg-[#163654] border-2 border-cyan-400 shadow-[0_6px_20px_rgba(0,0,0,0.65)] transition-colors cursor-pointer"
            >
              <span className="px-2 py-0.5 bg-cyan-400 text-[#081520] font-mono-num text-xs font-extrabold rounded">
                T
              </span>
              <div className="text-left">
                <div className="text-xs sm:text-sm font-bold text-white leading-tight">
                  Speak with {hud.nearbyPerson.name}
                </div>
                <div className="text-[10px] text-cyan-200/90 leading-tight">
                  Ask why you’re here
                </div>
              </div>
            </button>
          )}
        </div>
      )}

      {/* BOTTOM-CENTER: Weapon Selector OR Driving Speedometer */}
      <div className="fixed bottom-2 sm:bottom-4 left-1/2 -translate-x-1/2 flex flex-col items-center gap-2 max-w-[96vw]">

        {hud.mode === 'driving' ? (
          <div className="pointer-events-auto flex items-center gap-3 sm:gap-4 px-3.5 sm:px-5 py-2 sm:py-2.5 rounded-md bg-[#150e23]/92 border border-cyan-400/40 shadow-[0_6px_20px_rgba(0,0,0,0.6)]">
            <div>
              <div className="text-[10px] sm:text-[11px] uppercase tracking-wider text-cyan-300 font-semibold truncate max-w-[120px] sm:max-w-none">
                {hud.vehicleName}
              </div>
              <div className="flex items-baseline gap-1.5">
                <span data-testid="hud-speed" className="font-display text-3xl sm:text-4xl font-extrabold font-mono-num text-white leading-none">
                  {hud.speedMph}
                </span>
                <span className="text-[11px] sm:text-xs font-bold text-amber-300 uppercase">MPH</span>
              </div>
            </div>
            <div className="h-8 sm:h-9 w-px bg-white/15" />
            <div className="flex items-center gap-2">
              <button
                type="button"
                tabIndex={-1}
                onClick={(e) => {
                  e.currentTarget.blur();
                  onOpenGarage();
                }}
                className="px-2.5 sm:px-3 py-1.5 sm:py-2 rounded bg-[#ec4899] hover:bg-[#db2777] text-white text-[11px] sm:text-xs font-bold uppercase tracking-wider cursor-pointer whitespace-nowrap"
              >
                Customize
              </button>
              {!touchControlsEnabled && (
                <button
                  type="button"
                  tabIndex={-1}
                  onClick={(e) => {
                    e.currentTarget.blur();
                    onToggleVehicle();
                  }}
                  className="px-3 py-2 rounded bg-[#271b3c] hover:bg-[#382755] border border-white/20 text-white text-xs font-bold uppercase tracking-wider cursor-pointer whitespace-nowrap"
                >
                  Exit Car [F]
                </button>
              )}
            </div>
          </div>
        ) : (
          <div className="pointer-events-auto flex items-center gap-1 sm:gap-1.5 p-1 sm:p-1.5 rounded-md bg-[#150e23]/92 border border-white/15 shadow-[0_6px_20px_rgba(0,0,0,0.55)] overflow-x-auto max-w-full">
            {WEAPON_ORDER.map((wid) => {
              const def = WEAPONS[wid];
              const unlocked = hud.unlockedWeapons.includes(wid);
              const active = hud.activeWeapon === wid;
              return (
                <button
                  key={wid}
                  type="button"
                  tabIndex={-1}
                  aria-label={`Weapon slot ${def.slot}: ${def.name}`}
                  onClick={(e) => {
                    e.currentTarget.blur();
                    onSelectWeapon(wid);
                  }}
                  className={`px-2 py-1 sm:px-2.5 sm:py-1.5 rounded text-left transition-colors cursor-pointer w-[94px] sm:w-[132px] shrink-0 border ${
                    active
                      ? 'bg-[#2c1a47] border-[#22d3ee] text-white'
                      : unlocked
                        ? 'bg-[#1c132d] border-white/10 text-slate-200 hover:border-white/30'
                        : 'bg-[#120c1d] border-white/5 text-slate-400 hover:border-amber-400/50'
                  }`}
                >
                  <div className="flex items-center justify-between gap-1.5 text-[10px] sm:text-[11px] font-mono-num">
                    <span className="font-bold text-amber-300">[{def.slot}]</span>
                    <span>
                      {unlocked ? (def.isMelee ? '∞' : hud.ammo[wid]) : `$${def.cost}`}
                    </span>
                  </div>
                  <div className="text-[11px] sm:text-xs font-bold truncate mt-0.5">{def.name}</div>
                  <div className="hidden sm:block text-[10px] text-slate-400 truncate">{def.role}</div>
                </button>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
