import React, { useRef, useState } from 'react';
import type { NearbyPrompt } from '../game/types';

export interface VirtualInputPatch {
  moveX?: number;
  moveZ?: number;
  throttle?: number;
  steer?: number;
  firing?: boolean;
  handbrake?: boolean;
}

interface MobileControlsProps {
  mode: 'foot' | 'driving';
  insideBuilding: boolean;
  nearbyPrompt: NearbyPrompt | null;
  nearbyPerson: { id: string; name: string } | null;
  onVirtualInput: (patch: VirtualInputPatch) => void;
  onJump: () => void;
  onToggleVehicle: () => void;
  onInteract: () => void;
  onTalk: () => void;
  onExitBuilding: () => void;
}

const STICK_MAX_RADIUS = 38;

export const MobileControls: React.FC<MobileControlsProps> = ({
  mode,
  insideBuilding,
  nearbyPrompt,
  nearbyPerson,
  onVirtualInput,
  onJump,
  onToggleVehicle,
  onInteract,
  onTalk,
  onExitBuilding,
}) => {
  const padRef = useRef<HTMLDivElement | null>(null);
  const activePointerId = useRef<number | null>(null);
  const [knob, setKnob] = useState({ x: 0, y: 0 });

  const updateStick = (clientX: number, clientY: number) => {
    const pad = padRef.current;
    if (!pad) return;
    const rect = pad.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    let dx = clientX - cx;
    let dy = clientY - cy;
    const dist = Math.hypot(dx, dy);
    if (dist > STICK_MAX_RADIUS) {
      dx = (dx / dist) * STICK_MAX_RADIUS;
      dy = (dy / dist) * STICK_MAX_RADIUS;
    }
    setKnob({ x: dx, y: dy });
    onVirtualInput({
      moveX: dx / STICK_MAX_RADIUS,
      moveZ: dy / STICK_MAX_RADIUS,
    });
  };

  const releaseStick = () => {
    activePointerId.current = null;
    setKnob({ x: 0, y: 0 });
    onVirtualInput({ moveX: 0, moveZ: 0 });
  };

  const showUseButton =
    nearbyPrompt && nearbyPrompt.kind !== 'vehicle' && nearbyPrompt.kind !== 'talk_npc';

  return (
    <div
      data-testid="mobile-controls"
      className="fixed inset-x-0 bottom-[78px] sm:bottom-24 z-20 pointer-events-none flex items-end justify-between px-3 sm:px-6 select-none touch-none"
    >
      {/* Left Analog Virtual Thumbstick (Walk / Steer) */}
      <div
        ref={padRef}
        data-testid="virtual-joystick"
        onPointerDown={(e) => {
          e.stopPropagation();
          e.currentTarget.setPointerCapture(e.pointerId);
          activePointerId.current = e.pointerId;
          updateStick(e.clientX, e.clientY);
        }}
        onPointerMove={(e) => {
          if (activePointerId.current !== e.pointerId) return;
          e.stopPropagation();
          updateStick(e.clientX, e.clientY);
        }}
        onPointerUp={(e) => {
          if (activePointerId.current !== e.pointerId) return;
          e.stopPropagation();
          releaseStick();
        }}
        onPointerCancel={(e) => {
          if (activePointerId.current !== e.pointerId) return;
          releaseStick();
        }}
        className="pointer-events-auto relative w-24 h-24 sm:w-28 sm:h-28 rounded-full bg-[#150e23]/78 border-2 border-cyan-400/65 shadow-[0_6px_22px_rgba(0,0,0,0.65)] flex items-center justify-center touch-none"
        aria-label={mode === 'driving' ? 'Steer joystick' : 'Move joystick'}
      >
        <div className="absolute inset-2.5 rounded-full border border-white/15 pointer-events-none" />
        <div
          className="w-11 h-11 sm:w-12 sm:h-12 rounded-full bg-gradient-to-br from-cyan-400 to-blue-600 border-2 border-white shadow-[0_4px_14px_rgba(0,0,0,0.6)] pointer-events-none"
          style={{
            transform: `translate3d(${knob.x}px, ${knob.y}px, 0)`,
          }}
        />
        <span className="absolute -bottom-5 text-[10px] font-mono-num uppercase tracking-wider text-amber-200/90 font-bold">
          {mode === 'driving' ? 'STEER' : 'MOVE'}
        </span>
      </div>

      {/* Right Context-Aware Touch Action Cluster */}
      <div className="pointer-events-auto flex flex-col items-end gap-2 touch-none">
        {/* Top Row: Talk to Person + Use/Enter + Car/Exit */}
        <div className="flex items-center gap-1.5 sm:gap-2">
          {nearbyPerson && (
            <button
              type="button"
              data-testid="touch-talk-btn"
              onPointerDown={(e) => {
                e.stopPropagation();
                onTalk();
              }}
              className="h-11 px-3.5 rounded-full bg-[#06b6d4] active:scale-95 border-2 border-cyan-200 text-[#081520] font-display text-base font-extrabold uppercase tracking-wider shadow-[0_4px_14px_rgba(0,0,0,0.65)] cursor-pointer"
            >
              TALK [T]
            </button>
          )}
          {showUseButton && (
            <button
              type="button"
              data-testid="touch-use-btn"
              onPointerDown={(e) => {
                e.stopPropagation();
                onInteract();
              }}
              className="h-11 px-3.5 rounded-full bg-[#facc15] active:scale-95 text-[#150e23] font-display text-base font-extrabold uppercase tracking-wider shadow-[0_4px_14px_rgba(0,0,0,0.6)] cursor-pointer"
            >
              {nearbyPrompt.kind === 'interior_exit'
                ? 'EXIT'
                : nearbyPrompt.title.startsWith('Enter')
                  ? 'ENTER'
                  : 'USE'}
            </button>
          )}
          {insideBuilding ? (
            <button
              type="button"
              onPointerDown={(e) => {
                e.stopPropagation();
                onExitBuilding();
              }}
              className="h-11 px-3.5 rounded-full bg-emerald-600 active:scale-95 border border-emerald-300/70 text-white font-display text-base font-extrabold uppercase tracking-wider shadow-[0_4px_14px_rgba(0,0,0,0.6)] cursor-pointer"
            >
              LEAVE
            </button>
          ) : (
            <button
              type="button"
              onPointerDown={(e) => {
                e.stopPropagation();
                onToggleVehicle();
              }}
              className="h-11 px-3.5 rounded-full bg-[#2563eb]/90 active:scale-95 border border-cyan-300/60 text-white font-display text-base font-extrabold uppercase tracking-wider shadow-[0_4px_14px_rgba(0,0,0,0.6)] cursor-pointer"
            >
              {mode === 'driving' ? 'EXIT' : 'CAR'}
            </button>
          )}
        </div>

        {/* Main Row: Driving Pedals vs On-Foot Fire + Jump */}
        {mode === 'driving' ? (
          <div className="flex items-end gap-2">
            <button
              type="button"
              onPointerDown={(e) => {
                e.stopPropagation();
                onVirtualInput({ handbrake: true });
              }}
              onPointerUp={(e) => {
                e.stopPropagation();
                onVirtualInput({ handbrake: false });
              }}
              onPointerLeave={() => onVirtualInput({ handbrake: false })}
              onPointerCancel={() => onVirtualInput({ handbrake: false })}
              className="w-12 h-12 sm:w-14 sm:h-14 rounded-full bg-[#0e7490]/90 active:scale-95 border-2 border-cyan-300 text-white font-display text-xs sm:text-sm font-extrabold uppercase tracking-wider shadow-[0_4px_14px_rgba(0,0,0,0.65)]"
            >
              DRIFT
            </button>
            <button
              type="button"
              onPointerDown={(e) => {
                e.stopPropagation();
                onVirtualInput({ throttle: -1 });
              }}
              onPointerUp={(e) => {
                e.stopPropagation();
                onVirtualInput({ throttle: 0 });
              }}
              onPointerLeave={() => onVirtualInput({ throttle: 0 })}
              onPointerCancel={() => onVirtualInput({ throttle: 0 })}
              className="w-14 h-14 sm:w-16 sm:h-16 rounded-full bg-[#b45309]/92 active:scale-95 border-2 border-amber-300 text-white font-display text-sm sm:text-base font-extrabold uppercase tracking-wider shadow-[0_4px_14px_rgba(0,0,0,0.65)]"
            >
              BRAKE
            </button>
            <button
              type="button"
              data-testid="touch-gas-btn"
              onPointerDown={(e) => {
                e.stopPropagation();
                onVirtualInput({ throttle: 1 });
              }}
              onPointerUp={(e) => {
                e.stopPropagation();
                onVirtualInput({ throttle: 0 });
              }}
              onPointerLeave={() => onVirtualInput({ throttle: 0 })}
              onPointerCancel={() => onVirtualInput({ throttle: 0 })}
              className="w-16 h-16 sm:w-20 sm:h-20 rounded-full bg-[#10b981]/95 active:scale-95 border-2 border-emerald-200 text-[#071a14] font-display text-lg sm:text-xl font-extrabold uppercase tracking-wider shadow-[0_6px_18px_rgba(0,0,0,0.7)]"
            >
              GAS
            </button>
          </div>
        ) : (
          <div className="flex items-end gap-2">
            <button
              type="button"
              onPointerDown={(e) => {
                e.stopPropagation();
                onJump();
              }}
              className="w-14 h-14 sm:w-16 sm:h-16 rounded-full bg-[#312e81]/90 active:scale-95 border-2 border-cyan-300 text-white font-display text-sm sm:text-base font-extrabold uppercase tracking-wider shadow-[0_4px_14px_rgba(0,0,0,0.65)]"
            >
              JUMP
            </button>
            {!insideBuilding && (
              <button
                type="button"
                data-testid="touch-fire-btn"
                onPointerDown={(e) => {
                  e.stopPropagation();
                  onVirtualInput({ firing: true });
                }}
                onPointerUp={(e) => {
                  e.stopPropagation();
                  onVirtualInput({ firing: false });
                }}
                onPointerLeave={() => onVirtualInput({ firing: false })}
                onPointerCancel={() => onVirtualInput({ firing: false })}
                className="w-16 h-16 sm:w-20 sm:h-20 rounded-full bg-[#f43f5e]/95 active:scale-95 border-2 border-rose-200 text-white font-display text-lg sm:text-xl font-extrabold uppercase tracking-wider shadow-[0_6px_18px_rgba(0,0,0,0.7)]"
              >
                SHOOT
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
