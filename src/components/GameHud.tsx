import type { RefObject } from 'react';
import { CHAPTERS } from '../game/chapters';
import { getOdysseyDay } from '../game/days56';
import type { HudSnapshot } from '../game/types';

interface GameHudProps {
  hud: HudSnapshot;
  progressBarRef: RefObject<HTMLDivElement | null>;
  energyBarRef: RefObject<HTMLDivElement | null>;
  onPause: () => void;
  onRestart: () => void;
  onToggleMute: () => void;
  onToggleNarration: () => void;
  onOpenMap: () => void;
}

function VitalityCellSocket({ state }: { state: 'full' | 'low' | 'empty' }) {
  return (
    <svg viewBox="0 0 28 28" className="w-7 h-7 shrink-0" aria-hidden="true">
      {/* Dark outer silhouette */}
      <circle cx="14" cy="14" r="12" fill="#18080D" stroke="rgba(244,196,178,0.4)" strokeWidth="1.6" />
      {state === 'empty' ? (
        <circle cx="14" cy="14" r="6.5" fill="none" stroke="rgba(244,196,178,0.22)" strokeWidth="1.5" strokeDasharray="3 3" />
      ) : (
        <>
          <circle cx="14" cy="14" r="8.5" fill={state === 'low' ? '#F43F5E' : '#F59E6C'} />
          <circle cx="14" cy="14" r="4.2" fill={state === 'low' ? '#FDA4AF' : '#FFF4D6'} />
          <circle cx="11.5" cy="11" r="2" fill="rgba(255,255,255,0.75)" />
        </>
      )}
    </svg>
  );
}

export function GameHud({
  hud,
  progressBarRef,
  energyBarRef,
  onPause,
  onRestart,
  onToggleMute,
  onToggleNarration,
  onOpenMap,
}: GameHudProps) {
  const chapter = CHAPTERS[hud.chapterId];
  const activeDay = hud.activeDayNumber ? getOdysseyDay(hud.activeDayNumber) : null;

  return (
    <div className="fixed inset-0 z-10 pointer-events-none flex flex-col justify-between p-3 sm:p-5">
      {/* Top Perimeter Row: Left Vitality+Stage | Center Progress | Right Score+Utility */}
      <div className="flex items-start justify-between gap-3">
        {/* Top-Left Cluster: Vitality Cell Sockets & Chapter Identity */}
        <div className="hud-panel rounded-xl px-3.5 py-2.5 max-w-[260px] sm:max-w-xs">
          <div className="flex items-center justify-between gap-3 mb-1.5">
            <div
              className="flex items-center gap-1"
              role="status"
              aria-label={`Cellular integrity ${hud.integrity} of ${hud.maxIntegrity}`}
            >
              {Array.from({ length: hud.maxIntegrity }).map((_, idx) => {
                const filled = idx < hud.integrity;
                const state = !filled ? 'empty' : hud.integrity === 1 ? 'low' : 'full';
                return <VitalityCellSocket key={idx} state={state} />;
              })}
            </div>
            <span className="font-mono-tabular text-[11px] font-bold tracking-wider text-[#F3B474] whitespace-nowrap">
              {activeDay ? `DAY ${activeDay.day} / 56` : chapter.shortTag}
            </span>
          </div>
          <div className="text-sm font-semibold text-[#FFF4EE] leading-tight truncate">
            {hud.phaseLabel}
          </div>
          <div className="text-[11px] text-[#F4C4B2]/80 leading-snug mt-0.5 line-clamp-2">
            {hud.objectiveText}
          </div>
        </div>

        {/* Top-Center Compact Developmental Progress Bar (DOM-ref mutated at 60Hz) */}
        <div className="flex flex-col items-center w-36 sm:w-56 md:w-72 pt-1 shrink">
          <div className="flex items-center justify-between w-full text-[10px] sm:text-[11px] font-semibold tracking-wider text-[#F4C4B2]/90 uppercase mb-1 hud-text-shadow">
            <span className="truncate">{activeDay ? `Day ${activeDay.day}: ${activeDay.title}` : chapter.title}</span>
            <span className="font-mono-tabular shrink-0 ml-2">{hud.elapsedSeconds}s</span>
          </div>
          <div className="w-full h-2.5 rounded-full bg-[#1C0A10]/90 border border-[#F4C4B2]/30 overflow-hidden p-0.5">
            <div
              ref={progressBarRef}
              className="h-full w-full rounded-full origin-left"
              style={{
                transform: 'scaleX(0)',
                backgroundColor: chapter.accentHex,
              }}
            />
          </div>
          {hud.milestoneText && (
            <div className="hidden sm:block mt-2.5 px-3.5 py-1.5 rounded-lg hud-panel text-xs font-semibold text-[#FEF08A] text-center max-w-sm">
              {hud.milestoneText}
            </div>
          )}
        </div>

        {/* Top-Right Cluster: Score + Compact Square Utility Controls */}
        <div className="flex items-start gap-2 pointer-events-auto">
          <div className="hud-panel rounded-xl px-3.5 py-2 text-right">
            <div className="text-[10px] font-semibold tracking-widest uppercase text-[#F4C4B2]/75">
              Score
            </div>
            <div
              className="font-mono-tabular text-xl sm:text-2xl font-bold leading-none text-[#FFF6EF] mt-0.5"
              data-testid="hud-score"
            >
              {hud.score.toLocaleString()}
            </div>
            {hud.combo > 1 && (
              <div className="font-mono-tabular text-[11px] font-bold text-[#FCD34D] mt-0.5">
                {hud.combo}x Flow
              </div>
            )}
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              tabIndex={-1}
              data-testid="hud-map-btn"
              aria-label="Open anatomical journey map"
              title="Anatomical Map [Tab]"
              onClick={(e) => {
                e.currentTarget.blur();
                onOpenMap();
              }}
              className="w-10 h-10 rounded-lg hud-panel hover:border-[#FCD34D]/60 flex items-center justify-center text-[#FCD34D] cursor-pointer transition-colors"
            >
              <svg viewBox="0 0 24 24" className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <polygon points="1 6 1 22 8 18 16 22 23 18 23 2 16 6 8 2 1 6" />
                <line x1="8" y1="2" x2="8" y2="18" />
                <line x1="16" y1="6" x2="16" y2="22" />
              </svg>
            </button>

            <button
              type="button"
              tabIndex={-1}
              data-testid="hud-voice-btn"
              aria-label={hud.narrationEnabled ? 'Disable voice narration' : 'Enable voice narration'}
              title="Voice Narration [V]"
              onClick={(e) => {
                e.currentTarget.blur();
                onToggleNarration();
              }}
              className={`w-10 h-10 rounded-lg hud-panel hover:border-[#FCD34D]/60 flex items-center justify-center cursor-pointer transition-colors ${
                hud.narrationEnabled ? 'text-[#FDF4F0]' : 'text-[#F4C4B2]/40'
              }`}
            >
              <svg viewBox="0 0 24 24" className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z" />
                <path d="M19 10v2a7 7 0 0 1-14 0v-2" />
                <line x1="12" y1="19" x2="12" y2="23" />
                {!hud.narrationEnabled && <line x1="3" y1="3" x2="21" y2="21" />}
              </svg>
            </button>

            <button
              type="button"
              tabIndex={-1}
              aria-label={hud.muted ? 'Unmute audio' : 'Mute audio'}
              title="Mute [M]"
              onClick={(e) => {
                e.currentTarget.blur();
                onToggleMute();
              }}
              className="w-10 h-10 rounded-lg hud-panel hover:border-[#FCD34D]/60 flex items-center justify-center text-[#FDF4F0] cursor-pointer transition-colors"
            >
              <svg viewBox="0 0 24 24" className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />
                {hud.muted ? (
                  <>
                    <line x1="22" y1="9" x2="16" y2="15" />
                    <line x1="16" y1="9" x2="22" y2="15" />
                  </>
                ) : (
                  <path d="M15.54 8.46a5 5 0 0 1 0 7.07M19.07 4.93a10 10 0 0 1 0 14.14" />
                )}
              </svg>
            </button>

            <button
              type="button"
              tabIndex={-1}
              aria-label="Restart chapter"
              title="Restart [R]"
              onClick={(e) => {
                e.currentTarget.blur();
                onRestart();
              }}
              className="w-10 h-10 rounded-lg hud-panel hover:border-[#FCD34D]/60 flex items-center justify-center text-[#FDF4F0] cursor-pointer transition-colors"
            >
              <svg viewBox="0 0 24 24" className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M3 12a9 9 0 1 0 3-6.7L3 8" />
                <path d="M3 3v5h5" />
              </svg>
            </button>

            <button
              type="button"
              tabIndex={-1}
              aria-label="Pause game"
              title="Pause [P]"
              onClick={(e) => {
                e.currentTarget.blur();
                onPause();
              }}
              className="w-10 h-10 rounded-lg hud-panel hover:border-[#FCD34D]/60 flex items-center justify-center text-[#FDF4F0] cursor-pointer transition-colors"
            >
              <svg viewBox="0 0 24 24" className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
                <line x1="9" y1="6" x2="9" y2="18" />
                <line x1="15" y1="6" x2="15" y2="18" />
              </svg>
            </button>
          </div>
        </div>
      </div>

      {/* Bottom Perimeter Strip: Compact Ability/Energy Gauge & Quiet Controls */}
      <div className="flex items-end justify-between gap-4">
        <div className="hud-panel rounded-xl px-3.5 py-2 w-48 sm:w-56">
          <div className="flex items-center justify-between text-[11px] font-semibold text-[#F4C4B2]/90 mb-1">
            <span>{hud.energyLabel}</span>
            <span className="font-mono-tabular text-[10px] text-[#FCD34D]">SPACE / CLICK</span>
          </div>
          <div className="w-full h-2 rounded-full bg-[#15060B] overflow-hidden">
            <div
              ref={energyBarRef}
              className="h-full w-full rounded-full origin-left bg-[#FCD34D]"
              style={{ transform: 'scaleX(1)' }}
            />
          </div>
        </div>

        <div className="hidden sm:block text-xs text-[#F4C4B2]/75 hud-text-shadow">
          {chapter.controlHint}
        </div>
      </div>
    </div>
  );
}
