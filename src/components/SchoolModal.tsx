import React, { useState } from 'react';
import { SCHOOL_COURSES } from '../game/rules';
import type { SchoolUpgrades } from '../game/types';

interface SchoolModalProps {
  cash: number;
  school: SchoolUpgrades;
  onEnroll: (course: keyof typeof SCHOOL_COURSES) => string;
  onClose: () => void;
}

export const SchoolModal: React.FC<SchoolModalProps> = ({
  cash,
  school,
  onEnroll,
  onClose,
}) => {
  const [feedback, setFeedback] = useState<string | null>(null);

  const getLevel = (key: keyof typeof SCHOOL_COURSES) =>
    key === 'driving'
      ? school.drivingLevel
      : key === 'marksman'
        ? school.marksmanLevel
        : school.hustleLevel;

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center p-4 bg-black/55">
      <div
        role="dialog"
        aria-label="Sin City Academy School"
        className="w-full max-w-lg rounded-lg bg-[#160f24] border-2 border-[#38bdf8]/80 shadow-[0_14px_40px_rgba(0,0,0,0.75)] p-6 text-white"
      >
        <div className="flex items-start justify-between gap-4 border-b border-white/10 pb-3">
          <div>
            <h2 className="font-display text-3xl font-extrabold uppercase tracking-wide text-sky-400">
              Sin City Academy
            </h2>
            <p className="text-xs text-slate-300 mt-0.5">
              Attend classes to permanently upgrade driving, marksmanship &amp; earnings.
            </p>
          </div>
          <div className="text-right font-mono-num">
            <div className="text-[11px] uppercase text-slate-400">Cash</div>
            <div className="text-lg font-bold text-[#4ade80]">${cash.toLocaleString()}</div>
          </div>
        </div>

        {feedback && (
          <div className="mt-3 px-3 py-2 rounded bg-[#0c4a6e] border border-sky-400/50 text-xs text-sky-100">
            {feedback}
          </div>
        )}

        <div className="mt-4 space-y-3">
          {(Object.keys(SCHOOL_COURSES) as (keyof typeof SCHOOL_COURSES)[]).map((key) => {
            const course = SCHOOL_COURSES[key];
            const level = getLevel(key);
            const maxed = level >= course.maxLevel;
            const cost = course.baseCost * (level + 1);
            return (
              <div
                key={key}
                className="flex items-center justify-between gap-4 p-3.5 rounded-md bg-[#201634] border border-white/10"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-sm text-white">{course.name}</span>
                    <span className="text-xs font-mono-num text-amber-300">
                      Lv.{level}/{course.maxLevel}
                    </span>
                  </div>
                  <div className="text-xs text-slate-300 mt-0.5">{course.description}</div>
                </div>
                <button
                  type="button"
                  disabled={maxed}
                  onClick={() => setFeedback(onEnroll(key))}
                  className={`px-4 py-2 rounded text-xs font-bold uppercase tracking-wider shrink-0 font-mono-num ${
                    maxed
                      ? 'bg-slate-700 text-slate-400 cursor-not-allowed'
                      : 'bg-[#0284c7] hover:bg-[#0369a1] text-white cursor-pointer'
                  }`}
                >
                  {maxed ? 'Graduated' : `Attend $${cost}`}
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
            Back to Campus
          </button>
        </div>
      </div>
    </div>
  );
};
