import React, { useState } from 'react';
import {
  CAR_PAINT_OPTIONS,
  CAR_RIM_OPTIONS,
  CAR_SPOILER_OPTIONS,
  CAR_UNDERGLOW_OPTIONS,
  ENGINE_TIERS,
} from '../game/rules';
import type { CarCustomization } from '../game/types';

interface GarageModalProps {
  cash: number;
  customization: CarCustomization;
  onApplyPatch: (patch: Partial<CarCustomization>, price: number) => string;
  onClose: () => void;
}

export const GarageModal: React.FC<GarageModalProps> = ({
  cash,
  customization,
  onApplyPatch,
  onClose,
}) => {
  const [feedback, setFeedback] = useState<string | null>(null);

  const handleSelect = (patch: Partial<CarCustomization>, price: number) => {
    const msg = onApplyPatch(patch, price);
    setFeedback(msg);
  };

  return (
    <div className="fixed inset-0 z-30 pointer-events-none flex items-center justify-end p-4 md:p-8">
      <div
        role="dialog"
        aria-label="Sin Customs Car Garage"
        className="pointer-events-auto w-full max-w-md max-h-[88vh] overflow-y-auto rounded-lg bg-[#160f24]/95 border-2 border-[#ec4899]/70 shadow-[0_14px_40px_rgba(0,0,0,0.75)] p-5 text-white"
      >
        <div className="flex items-start justify-between gap-4 border-b border-white/10 pb-3">
          <div>
            <h2 className="font-display text-3xl font-extrabold uppercase tracking-wide text-[#f472b6]">
              Sin Customs Garage
            </h2>
            <p className="text-xs text-slate-300 mt-0.5">
              Changes apply live to your ride in 3D.
            </p>
          </div>
          <div className="text-right">
            <div className="text-[11px] uppercase text-slate-400">Cash</div>
            <div className="font-mono-num text-xl font-bold text-[#4ade80]">${cash.toLocaleString()}</div>
          </div>
        </div>

        {feedback && (
          <div className="mt-3 px-3 py-2 rounded bg-[#26183d] border border-cyan-400/40 text-xs font-medium text-cyan-200">
            {feedback}
          </div>
        )}

        {/* Paint Colors */}
        <section className="mt-4">
          <h3 className="text-xs font-bold uppercase tracking-wider text-amber-300 mb-2">Body Paint</h3>
          <div className="grid grid-cols-2 gap-2">
            {CAR_PAINT_OPTIONS.map((opt) => {
              const active = customization.bodyColor.toLowerCase() === opt.hex.toLowerCase();
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => handleSelect({ bodyColor: opt.hex }, active ? 0 : opt.price)}
                  className={`flex items-center justify-between gap-2 px-3 py-2 rounded border text-left text-xs transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#2e1c4a] border-[#22d3ee] text-white'
                      : 'bg-[#1f1533] border-white/10 text-slate-200 hover:border-white/30'
                  }`}
                >
                  <span className="flex items-center gap-2 truncate">
                    <span
                      className="w-4 h-4 rounded-sm border border-white/40 shrink-0"
                      style={{ backgroundColor: opt.hex }}
                    />
                    <span className="truncate font-medium">{opt.name}</span>
                  </span>
                  <span className="font-mono-num text-amber-300 shrink-0">
                    {active ? 'Equipped' : opt.price === 0 ? 'Free' : `$${opt.price}`}
                  </span>
                </button>
              );
            })}
          </div>
        </section>

        {/* Rims */}
        <section className="mt-4">
          <h3 className="text-xs font-bold uppercase tracking-wider text-amber-300 mb-2">Wheel Rims</h3>
          <div className="grid grid-cols-2 gap-2">
            {CAR_RIM_OPTIONS.map((opt) => {
              const active = customization.rimStyle === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => handleSelect({ rimStyle: opt.id }, active ? 0 : opt.price)}
                  className={`flex items-center justify-between gap-2 px-3 py-2 rounded border text-xs cursor-pointer ${
                    active
                      ? 'bg-[#2e1c4a] border-[#22d3ee] text-white'
                      : 'bg-[#1f1533] border-white/10 text-slate-200 hover:border-white/30'
                  }`}
                >
                  <span className="font-medium truncate">{opt.name}</span>
                  <span className="font-mono-num text-amber-300 shrink-0">
                    {active ? 'Equipped' : opt.price === 0 ? 'Free' : `$${opt.price}`}
                  </span>
                </button>
              );
            })}
          </div>
        </section>

        {/* Aero Spoiler */}
        <section className="mt-4">
          <h3 className="text-xs font-bold uppercase tracking-wider text-amber-300 mb-2">Rear Spoiler &amp; Aero</h3>
          <div className="grid grid-cols-2 gap-2">
            {CAR_SPOILER_OPTIONS.map((opt) => {
              const active = customization.spoiler === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => handleSelect({ spoiler: opt.id }, active ? 0 : opt.price)}
                  className={`flex items-center justify-between gap-2 px-3 py-2 rounded border text-xs cursor-pointer ${
                    active
                      ? 'bg-[#2e1c4a] border-[#22d3ee] text-white'
                      : 'bg-[#1f1533] border-white/10 text-slate-200 hover:border-white/30'
                  }`}
                >
                  <span className="font-medium truncate">{opt.name}</span>
                  <span className="font-mono-num text-amber-300 shrink-0">
                    {active ? 'Equipped' : opt.price === 0 ? 'Free' : `$${opt.price}`}
                  </span>
                </button>
              );
            })}
          </div>
        </section>

        {/* Underglow Neon */}
        <section className="mt-4">
          <h3 className="text-xs font-bold uppercase tracking-wider text-amber-300 mb-2">Underglow Neon</h3>
          <div className="grid grid-cols-2 gap-2">
            {CAR_UNDERGLOW_OPTIONS.map((opt) => {
              const active = customization.underglow === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => handleSelect({ underglow: opt.id }, active ? 0 : opt.price)}
                  className={`flex items-center justify-between gap-2 px-3 py-2 rounded border text-xs cursor-pointer ${
                    active
                      ? 'bg-[#2e1c4a] border-[#22d3ee] text-white'
                      : 'bg-[#1f1533] border-white/10 text-slate-200 hover:border-white/30'
                  }`}
                >
                  <span className="flex items-center gap-2 truncate">
                    {opt.id !== 'none' && (
                      <span
                        className="w-3.5 h-3.5 rounded-sm shrink-0"
                        style={{ backgroundColor: opt.id }}
                      />
                    )}
                    <span className="font-medium truncate">{opt.name}</span>
                  </span>
                  <span className="font-mono-num text-amber-300 shrink-0">
                    {active ? 'On' : opt.price === 0 ? 'Free' : `$${opt.price}`}
                  </span>
                </button>
              );
            })}
          </div>
        </section>

        {/* Engine Tune */}
        <section className="mt-4">
          <h3 className="text-xs font-bold uppercase tracking-wider text-amber-300 mb-2">Engine Tune</h3>
          <div className="space-y-2">
            {ENGINE_TIERS.map((eng) => {
              const active = customization.engineTier === eng.tier;
              return (
                <button
                  key={eng.tier}
                  type="button"
                  onClick={() => handleSelect({ engineTier: eng.tier }, active ? 0 : eng.price)}
                  className={`w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded border text-xs cursor-pointer ${
                    active
                      ? 'bg-[#2e1c4a] border-[#22d3ee] text-white'
                      : 'bg-[#1f1533] border-white/10 text-slate-200 hover:border-white/30'
                  }`}
                >
                  <div className="text-left">
                    <div className="font-bold">{eng.name}</div>
                    <div className="text-[11px] text-slate-400">
                      Top Speed ×{eng.speedMult.toFixed(2)} · Accel ×{eng.accelMult.toFixed(2)}
                    </div>
                  </div>
                  <span className="font-mono-num text-amber-300 font-bold">
                    {active ? 'Installed' : eng.price === 0 ? 'Free' : `$${eng.price}`}
                  </span>
                </button>
              );
            })}
          </div>
        </section>

        <div className="mt-5 pt-3 border-t border-white/10 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2.5 rounded bg-[#f43f5e] hover:bg-[#e11d48] text-white font-display text-lg font-bold uppercase tracking-wider cursor-pointer"
          >
            Back to Street
          </button>
        </div>
      </div>
    </div>
  );
};
