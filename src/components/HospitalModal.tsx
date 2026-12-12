import React, { useState } from 'react';
import { HOSPITAL_PACKAGES } from '../game/rules';

interface HospitalModalProps {
  cash: number;
  hp: number;
  armor: number;
  onTreat: (pkg: keyof typeof HOSPITAL_PACKAGES) => string;
  onClose: () => void;
}

export const HospitalModal: React.FC<HospitalModalProps> = ({
  cash,
  hp,
  armor,
  onTreat,
  onClose,
}) => {
  const [feedback, setFeedback] = useState<string | null>(null);

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center p-4 bg-black/55">
      <div
        role="dialog"
        aria-label="Sin City General Hospital"
        className="w-full max-w-md rounded-lg bg-[#160f24] border-2 border-[#ef4444]/80 shadow-[0_14px_40px_rgba(0,0,0,0.75)] p-6 text-white"
      >
        <div className="flex items-start justify-between gap-4 border-b border-white/10 pb-3">
          <div>
            <h2 className="font-display text-3xl font-extrabold uppercase tracking-wide text-rose-400">
              Sin City General Hospital
            </h2>
            <p className="text-xs text-slate-300 mt-0.5">
              24/7 Emergency Medical Care &amp; Trauma Protection
            </p>
          </div>
          <div className="text-right font-mono-num">
            <div className="text-xs text-slate-400">HP {hp}/100 · Armor {armor}</div>
            <div className="text-lg font-bold text-[#4ade80]">${cash.toLocaleString()}</div>
          </div>
        </div>

        {feedback && (
          <div className="mt-3 px-3 py-2 rounded bg-[#064e3b] border border-emerald-400/50 text-xs text-emerald-100">
            {feedback}
          </div>
        )}

        <div className="mt-4 space-y-3">
          {(Object.keys(HOSPITAL_PACKAGES) as (keyof typeof HOSPITAL_PACKAGES)[]).map((key) => {
            const pkg = HOSPITAL_PACKAGES[key];
            const effectiveCost = key === 'quick_heal' && cash < pkg.cost ? 0 : pkg.cost;
            return (
              <div
                key={key}
                className="flex items-center justify-between gap-4 p-3.5 rounded-md bg-[#201634] border border-white/10"
              >
                <div>
                  <div className="font-bold text-sm text-white">{pkg.name}</div>
                  <div className="text-xs text-slate-300 mt-0.5">{pkg.description}</div>
                </div>
                <button
                  type="button"
                  onClick={() => setFeedback(onTreat(key))}
                  className="px-4 py-2 rounded bg-[#ef4444] hover:bg-[#dc2626] text-white text-xs font-bold uppercase tracking-wider shrink-0 cursor-pointer font-mono-num"
                >
                  {effectiveCost === 0 ? 'Free Care' : `Treat $${effectiveCost}`}
                </button>
              </div>
            );
          })}
        </div>

        <div className="mt-5 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2.5 rounded bg-[#291d42] hover:bg-[#382759] border border-white/15 text-sm font-semibold cursor-pointer"
          >
            Leave Hospital
          </button>
        </div>
      </div>
    </div>
  );
};
