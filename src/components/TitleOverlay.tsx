import { useState } from 'react';
import { CHAPTER_LIST } from '../game/chapters';
import type { ChapterId } from '../game/types';

interface TitleOverlayProps {
  highestUnlocked: ChapterId;
  completedDaysCount: number;
  bestScore: number;
  onStart: (chapterId: ChapterId) => void;
  onOpenDaysAtlas: () => void;
  onOpenScript: () => void;
}

export function TitleOverlay({
  highestUnlocked,
  completedDaysCount,
  bestScore,
  onStart,
  onOpenDaysAtlas,
  onOpenScript,
}: TitleOverlayProps) {
  const [showChapters, setShowChapters] = useState(false);

  return (
    <div className="fixed inset-0 z-20 flex flex-col justify-between p-6 sm:p-10 md:p-14 pointer-events-none">
      {/* Top quiet brand line — no SaaS pills or fake status dots */}
      <div className="flex items-center justify-between gap-3 text-xs tracking-widest uppercase text-[#F4C4B2]/75 font-medium">
        <span>56-Day Biological Odyssey · 6 Chapters &amp; 56 Daily Games</span>
        <div className="flex items-center gap-3 pointer-events-auto">
          {bestScore > 0 && (
            <span className="font-mono-tabular text-[#FCD34D]">
              Best Score {bestScore.toLocaleString()}
            </span>
          )}
          <button
            type="button"
            data-testid="open-script-btn"
            onClick={(e) => {
              e.currentTarget.blur();
              onOpenScript();
            }}
            className="px-3 py-1.5 rounded-lg hud-panel hover:border-[#FCD34D]/60 text-[#FEF08A] normal-case tracking-normal font-semibold text-xs transition-colors cursor-pointer whitespace-nowrap"
          >
            Audio Script (.txt)
          </button>
        </div>
      </div>

      {/* Left-third negative space composition leaving right oocyte centerpiece unobstructed */}
      <div className="max-w-lg my-auto pointer-events-auto">
        {/* Bespoke inline SVG Title Lockup matched to microscopic embryology world */}
        <div className="mb-6">
          <svg
            viewBox="0 0 420 116"
            className="w-full max-w-[390px] h-auto overflow-visible"
            role="img"
            aria-label="Genesis: The 56-Day Odyssey"
          >
            <defs>
              <radialGradient id="ovumCrest" cx="40%" cy="35%" r="65%">
                <stop offset="0%" stopColor="#FFF6D6" />
                <stop offset="50%" stopColor="#F5B454" />
                <stop offset="100%" stopColor="#B84B39" />
              </radialGradient>
            </defs>
            {/* Cellular crest emblem integrated with lettering */}
            <circle cx="34" cy="48" r="24" fill="none" stroke="rgba(255,228,210,0.45)" strokeWidth="2.5" strokeDasharray="4 4" />
            <circle cx="34" cy="48" r="16" fill="url(#ovumCrest)" />
            <circle cx="29" cy="43" r="4.5" fill="rgba(255,255,255,0.68)" />

            <text
              x="72"
              y="66"
              fill="#FFF4EE"
              fontFamily="Fraunces, Georgia, serif"
              fontSize="60"
              fontWeight="700"
              letterSpacing="2"
              style={{ paintOrder: 'stroke fill' }}
              stroke="#1A070D"
              strokeWidth="6"
            >
              GENESIS
            </text>
            <text
              x="74"
              y="98"
              fill="#F5C4A8"
              fontFamily="Plus Jakarta Sans, sans-serif"
              fontSize="15"
              fontWeight="600"
              letterSpacing="3.5"
            >
              THE 56-DAY ODYSSEY
            </text>
          </svg>
        </div>

        <p className="text-[#F8DDD3]/90 text-base leading-relaxed mb-7 max-w-md hud-text-shadow">
          Guide human development from ovulation and molecular fertilization through cellular cleavage,
          neural tube closure, organogenesis, and fetal awakening across fifty-six days.
        </p>

        {/* <= 3 clean primary menu actions */}
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            data-start="true"
            onClick={(e) => {
              e.currentTarget.blur();
              onStart(1);
            }}
            className="px-7 py-3.5 rounded-lg bg-[#E59866] hover:bg-[#F0AB7B] active:scale-[0.98] text-[#1C090F] font-bold text-base tracking-wide transition-all cursor-pointer whitespace-nowrap shrink-0 shadow-[0_10px_28px_rgba(229,152,102,0.34)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FDE68A]"
          >
            Play Odyssey
          </button>

          <button
            type="button"
            data-testid="title-map-btn"
            onClick={(e) => {
              e.currentTarget.blur();
              onOpenDaysAtlas();
            }}
            className="px-5 py-3.5 rounded-lg hud-panel hover:border-[#FCD34D]/60 text-[#FEF08A] font-semibold text-sm transition-colors cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FDE68A]"
          >
            {completedDaysCount > 0 ? `56-Day Atlas (${completedDaysCount}/56)` : '56-Day Atlas'}
          </button>

          <button
            type="button"
            onClick={() => setShowChapters((v) => !v)}
            aria-expanded={showChapters}
            className="px-5 py-3.5 rounded-lg hud-panel hover:border-[#F4C4B2]/55 text-[#FDF4F0] font-semibold text-sm transition-colors cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FDE68A]"
          >
            {showChapters ? 'Hide Chapters' : 'Chapters'}
          </button>
        </div>

        {/* Progressive Stage Selector — unreached chapters cleanly locked */}
        {showChapters && (
          <div className="mt-5 hud-panel rounded-xl p-4 max-w-md">
            <div className="flex items-center justify-between mb-3 text-xs text-[#F4C4B2]/80">
              <span className="font-semibold">Developmental Chapters</span>
              <span className="font-mono-tabular">Unlocked {highestUnlocked}/6</span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {CHAPTER_LIST.map((ch) => {
                const locked = ch.id > highestUnlocked;
                return (
                  <button
                    key={ch.id}
                    type="button"
                    disabled={locked}
                    onClick={(e) => {
                      e.currentTarget.blur();
                      onStart(ch.id);
                    }}
                    className={`text-left px-3 py-2.5 rounded-lg border transition-colors ${
                      locked
                        ? 'border-[#F4C4B2]/10 bg-[#1B0A10]/60 text-[#F4C4B2]/35 cursor-not-allowed'
                        : 'border-[#F4C4B2]/25 bg-[#2A111A]/80 hover:border-[#FCD34D]/65 text-[#FDF4F0] cursor-pointer'
                    }`}
                  >
                    <div className="flex items-center justify-between text-[11px] font-mono-tabular text-[#F3B474]">
                      <span>{ch.shortTag}</span>
                      {locked && <span aria-label="Locked">Locked</span>}
                    </div>
                    <div className="text-xs font-semibold truncate mt-0.5">{ch.title}</div>
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* Single flat, borderless inline control hint in bottom safe margin */}
      <div className="text-xs sm:text-sm text-[#F4C4B2]/80 hud-text-shadow tracking-wide">
        WASD / Mouse Steer · Space / Click Action · Tab Map · V Voice · P Pause · M Mute · Enter Start
      </div>
    </div>
  );
}
