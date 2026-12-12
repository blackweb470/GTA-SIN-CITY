import React, { useEffect, useState } from 'react';
import type { DialogueOption, NpcConversation } from '../game/npcDialogue';

interface NpcDialogueModalProps {
  conversation: NpcConversation;
  onChooseAction: (option: DialogueOption) => void;
  onClose: () => void;
}

export const NpcDialogueModal: React.FC<NpcDialogueModalProps> = ({
  conversation,
  onChooseAction,
  onClose,
}) => {
  const [activeReply, setActiveReply] = useState<string>(conversation.greeting);
  const [selectedOptionId, setSelectedOptionId] = useState<string | null>(null);

  useEffect(() => {
    setActiveReply(conversation.greeting);
    setSelectedOptionId(null);
  }, [conversation.npcId, conversation.greeting]);

  const handleSelect = (opt: DialogueOption) => {
    setSelectedOptionId(opt.id);
    setActiveReply(opt.reply);
    if (opt.action === 'close') {
      onClose();
      return;
    }
    if (opt.action) {
      onChooseAction(opt);
    }
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.code === 'Escape') {
        e.preventDefault();
        onClose();
      } else if (e.code === 'Digit1' && conversation.options[0]) {
        e.preventDefault();
        handleSelect(conversation.options[0]);
      } else if (e.code === 'Digit2' && conversation.options[1]) {
        e.preventDefault();
        handleSelect(conversation.options[1]);
      } else if (e.code === 'Digit3' && conversation.options[2]) {
        e.preventDefault();
        handleSelect(conversation.options[2]);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  return (
    <div
      data-testid="npc-dialogue-modal"
      className="fixed inset-0 z-30 flex items-end sm:items-center justify-center bg-[#090612]/72 p-2.5 sm:p-4 select-none"
    >
      <div
        className="w-full max-w-xl max-h-[86dvh] flex flex-col rounded-xl bg-[#150e23] border-2 shadow-[0_18px_48px_rgba(0,0,0,0.85)] overflow-hidden"
        style={{ borderColor: conversation.accentHex }}
      >
        {/* Header: Who you are speaking with + where you are */}
        <div className="px-4 py-3 sm:px-5 sm:py-3.5 bg-[#1e1433] border-b border-white/10 flex items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-1.5">
              <span
                className="px-2 py-0.5 rounded text-[10px] font-mono-num font-bold uppercase text-[#120b1f]"
                style={{ backgroundColor: conversation.accentHex }}
              >
                {conversation.locationName}
              </span>
              <span className="text-[11px] font-mono-num uppercase tracking-wider text-cyan-300 truncate">
                {conversation.speakerRole}
              </span>
            </div>
            <h2 className="font-display text-2xl sm:text-3xl font-extrabold uppercase tracking-wide text-white leading-tight mt-0.5 truncate">
              {conversation.speakerName}
            </h2>
          </div>

          <button
            type="button"
            data-testid="dialogue-close-btn"
            onClick={onClose}
            className={`shrink-0 min-h-[38px] px-3 py-1.5 rounded-md border text-xs font-bold uppercase tracking-wider text-white cursor-pointer ${
              conversation.autoAdvanceLabel
                ? 'bg-emerald-600 hover:bg-emerald-500 border-emerald-300/70'
                : 'bg-white/10 hover:bg-white/20 border-white/20'
            }`}
          >
            {conversation.autoAdvanceLabel ?? 'Leave'}
          </button>
        </div>

        {/* Scrollable Dialogue Body */}
        <div className="p-4 sm:p-5 overflow-y-auto space-y-3.5">
          {/* Plain-Language "Why You're Meeting Here" Context Box */}
          <div
            data-testid="dialogue-place-context"
            className="rounded-lg p-3 bg-[#101c34] border border-cyan-400/40"
          >
            <div className="text-[10px] font-mono-num uppercase tracking-[0.16em] text-cyan-300 font-bold">
              WHY YOU’RE HERE · PLACE &amp; MISSION GUIDE
            </div>
            <p className="mt-1 text-xs sm:text-sm text-slate-100 leading-snug">
              {conversation.placeContext}
            </p>
          </div>

          {/* Live Speech Bubble */}
          <div className="rounded-lg p-3.5 sm:p-4 bg-[#221638] border border-white/15">
            <p
              data-testid="dialogue-reply-text"
              className="text-sm sm:text-base text-white leading-relaxed font-medium"
            >
              “{activeReply}”
            </p>
          </div>

          {/* Interactive Tap / Keyboard Reply Choices */}
          <div className="space-y-2">
            <div className="text-[10px] font-mono-num uppercase tracking-wider text-amber-300/90 font-bold">
              TAP OR PRESS [1–{conversation.options.length}] TO RESPOND
            </div>
            {conversation.options.map((opt, idx) => {
              const isAction = Boolean(opt.action && opt.action !== 'close');
              const isSelected = selectedOptionId === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  data-testid={`dialogue-opt-${opt.id}`}
                  onClick={() => handleSelect(opt)}
                  className={`w-full min-h-[46px] px-3.5 py-2.5 rounded-lg text-left flex items-center gap-3 border transition-colors cursor-pointer ${
                    isAction
                      ? 'bg-gradient-to-r from-[#0284c7] to-[#2563eb] hover:brightness-110 border-cyan-300/70 text-white'
                      : isSelected
                        ? 'bg-[#2c1d4a] border-amber-300 text-amber-100'
                        : 'bg-[#1c132d] hover:bg-[#2a1d44] border-white/15 text-slate-100'
                  }`}
                >
                  <span className="w-6 h-6 rounded bg-black/35 border border-white/20 flex items-center justify-center font-mono-num text-xs font-extrabold text-amber-300 shrink-0">
                    {idx + 1}
                  </span>
                  <span className="text-xs sm:text-sm font-bold leading-snug flex-1">
                    {opt.label}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
