import React, { useState } from 'react';
import { MARKET_ITEMS } from '../game/rules';

interface ChurchModalProps {
  hp: number;
  wantedStars: number;
  onAttendService: () => string;
  onClose: () => void;
}

export const ChurchModal: React.FC<ChurchModalProps> = ({
  hp,
  wantedStars,
  onAttendService,
  onClose,
}) => {
  const [feedback, setFeedback] = useState<string>('');

  return (
    <div
      data-testid="church-modal"
      className="fixed inset-0 z-30 flex items-center justify-center p-4 bg-black/70"
    >
      <div
        role="dialog"
        aria-label="St. Jude Sin City Church"
        className="w-full max-w-lg rounded-lg bg-[#160f24] border-2 border-[#fde047] shadow-[0_16px_48px_rgba(0,0,0,0.85)] overflow-hidden text-white"
      >
        <div className="px-6 py-4 bg-[#261a39] border-b border-amber-300/30 flex items-center justify-between">
          <div>
            <div className="text-[11px] font-mono-num uppercase tracking-[0.2em] text-amber-300 font-bold">
              ST. JUDE SIN CITY CHURCH · ON FOOT SANCTUARY
            </div>
            <h2 className="font-display text-3xl font-extrabold uppercase tracking-wide text-white">
              Sunday Sanctuary &amp; Grace
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="px-3.5 py-2 rounded bg-white/10 hover:bg-white/20 text-xs font-bold uppercase tracking-wider cursor-pointer"
          >
            Leave [ESC]
          </button>
        </div>

        <div className="p-6 space-y-4">
          <p className="text-sm text-slate-200 leading-relaxed">
            Step away from the sirens and gunfire. Attending service at St. Jude Church clears your entire Wanted Level, restores your health to 100 HP, and grants a $100 community blessing.
          </p>

          <div className="grid grid-cols-2 gap-3 text-center">
            <div className="p-3 rounded bg-[#211635] border border-white/10">
              <div className="text-[11px] uppercase text-slate-400">Current Health</div>
              <div className="font-mono-num text-xl font-bold text-rose-300">{hp} / 100 HP</div>
            </div>
            <div className="p-3 rounded bg-[#211635] border border-white/10">
              <div className="text-[11px] uppercase text-slate-400">Wanted Heat</div>
              <div className="font-mono-num text-xl font-bold text-amber-300">
                {wantedStars} / 5 Stars
              </div>
            </div>
          </div>

          {feedback && (
            <div className="px-4 py-2.5 rounded bg-emerald-950/90 border border-emerald-400/50 text-sm text-emerald-200 font-medium">
              {feedback}
            </div>
          )}

          <button
            type="button"
            data-testid="attend-church-btn"
            onClick={() => setFeedback(onAttendService())}
            className="w-full py-3.5 rounded-md bg-[#eab308] hover:bg-[#ca8a04] text-[#150e23] font-display text-xl font-extrabold uppercase tracking-wider cursor-pointer"
          >
            Attend Church Service (Free · Clear Heat + Full Heal)
          </button>
        </div>
      </div>
    </div>
  );
};

interface MarketModalProps {
  cash: number;
  hp: number;
  armor: number;
  onBuyItem: (itemKey: keyof typeof MARKET_ITEMS) => string;
  onClose: () => void;
}

export const MarketModal: React.FC<MarketModalProps> = ({
  cash,
  hp,
  armor,
  onBuyItem,
  onClose,
}) => {
  const [feedback, setFeedback] = useState<string>('');

  const items = Object.entries(MARKET_ITEMS) as [
    keyof typeof MARKET_ITEMS,
    (typeof MARKET_ITEMS)[keyof typeof MARKET_ITEMS],
  ][];

  return (
    <div
      data-testid="market-modal"
      className="fixed inset-0 z-30 flex items-center justify-center p-4 bg-black/70"
    >
      <div
        role="dialog"
        aria-label="Sin City Public Market"
        className="w-full max-w-xl rounded-lg bg-[#160f24] border-2 border-[#10b981] shadow-[0_16px_48px_rgba(0,0,0,0.85)] overflow-hidden text-white"
      >
        <div className="px-6 py-4 bg-[#142a27] border-b border-emerald-400/30 flex items-center justify-between">
          <div>
            <div className="text-[11px] font-mono-num uppercase tracking-[0.2em] text-emerald-300 font-bold">
              SIN CITY PUBLIC MARKET · OPEN-AIR STALLS
            </div>
            <h2 className="font-display text-3xl font-extrabold uppercase tracking-wide text-white">
              Fresh Food, Ammo &amp; Street Gear
            </h2>
          </div>
          <div className="flex items-center gap-3">
            <span className="font-mono-num text-xl font-bold text-[#4ade80]">
              ${cash.toLocaleString()}
            </span>
            <button
              type="button"
              onClick={onClose}
              className="px-3.5 py-2 rounded bg-white/10 hover:bg-white/20 text-xs font-bold uppercase tracking-wider cursor-pointer"
            >
              Close [ESC]
            </button>
          </div>
        </div>

        <div className="p-6 space-y-3.5">
          <div className="flex items-center justify-between text-xs text-slate-300 bg-[#1e1432] px-4 py-2 rounded border border-white/10">
            <span>
              HP: <strong className="text-rose-300 font-mono-num">{hp}/100</strong>
            </span>
            <span>
              Armor: <strong className="text-cyan-300 font-mono-num">{armor}/100</strong>
            </span>
            <span className="text-emerald-300 font-semibold">Walk-in Vendor Deals</span>
          </div>

          {items.map(([key, item]) => {
            const affordable = cash >= item.cost;
            return (
              <div
                key={key}
                className="flex items-center justify-between gap-4 p-4 rounded-md bg-[#201634] border border-white/10"
              >
                <div>
                  <h3 className="font-display text-xl font-extrabold uppercase tracking-wide text-white">
                    {item.name}
                  </h3>
                  <p className="text-xs text-slate-300 mt-0.5">{item.description}</p>
                </div>
                <button
                  type="button"
                  disabled={!affordable}
                  onClick={() => setFeedback(onBuyItem(key))}
                  className={`px-4 py-2.5 rounded font-display text-lg font-extrabold uppercase tracking-wider shrink-0 transition-colors ${
                    affordable
                      ? 'bg-[#10b981] hover:bg-[#059669] text-[#091815] cursor-pointer'
                      : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                  }`}
                >
                  Buy ${item.cost}
                </button>
              </div>
            );
          })}

          {feedback && (
            <div className="px-4 py-2.5 rounded bg-emerald-950/90 border border-emerald-400/50 text-sm text-emerald-200 font-medium">
              {feedback}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
