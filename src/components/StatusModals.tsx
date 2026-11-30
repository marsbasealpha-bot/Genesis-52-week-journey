import { useRef } from 'react';
import { CHAPTERS, VIDEO_ASSET_URL } from '../game/chapters';
import { getOdysseyDay } from '../game/days56';
import type { ChapterId, GameState, RunSummary } from '../game/types';

interface StatusModalsProps {
  gameState: GameState;
  chapterId: ChapterId;
  activeDayNumber: number | null;
  summary: RunSummary | null;
  onResume: () => void;
  onRestart: () => void;
  onNextChapter: () => void;
  onPlayAgainFromStart: () => void;
  onReturnTitle: () => void;
  onSpeak?: (text: string) => void;
}

const VICTORY_CLIP_START = 185.0;
const VICTORY_CLIP_END = 202.0;

export function StatusModals({
  gameState,
  chapterId,
  activeDayNumber,
  summary,
  onResume,
  onRestart,
  onNextChapter,
  onPlayAgainFromStart,
  onReturnTitle,
  onSpeak,
}: StatusModalsProps) {
  const victoryVideoRef = useRef<HTMLVideoElement | null>(null);

  if (gameState !== 'paused' && gameState !== 'gameover') {
    return null;
  }

  const chapter = CHAPTERS[chapterId];
  const activeDay = activeDayNumber !== null ? getOdysseyDay(activeDayNumber) : null;

  if (gameState === 'paused') {
    return (
      <div className="fixed inset-0 z-30 flex items-center justify-center p-4 bg-[#120509]/72">
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="pause-title"
          className="modal-card rounded-2xl p-7 w-full max-w-md text-center"
        >
          <div className="text-xs font-mono-tabular tracking-widest uppercase text-[#F3B474] mb-1">
            {activeDay ? `DAY ${activeDay.day} / 56 · ${activeDay.title}` : `${chapter.shortTag} · ${chapter.title}`}
          </div>
          <h2 id="pause-title" className="font-display text-3xl font-bold text-[#FFF5F0] mb-2">
            Simulation Paused
          </h2>
          <p className="text-sm text-[#F4C4B2]/80 mb-6">{activeDay ? activeDay.stageLabel : chapter.subtitle}</p>

          <div className="flex flex-col gap-2.5">
            <button
              type="button"
              onClick={onResume}
              className="w-full py-3 px-5 rounded-lg bg-[#E59866] hover:bg-[#F0AB7B] text-[#1C090F] font-bold text-sm transition-colors cursor-pointer"
            >
              Resume
            </button>
            <button
              type="button"
              onClick={onRestart}
              className="w-full py-3 px-5 rounded-lg hud-panel hover:border-[#F4C4B2]/55 text-[#FFF5F0] font-semibold text-sm transition-colors cursor-pointer"
            >
              Restart Chapter
            </button>
            <button
              type="button"
              onClick={onReturnTitle}
              className="w-full py-2.5 px-5 rounded-lg text-[#F4C4B2]/80 hover:text-[#FFF5F0] font-medium text-sm transition-colors cursor-pointer"
            >
              Title Screen
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Game Over / Chapter Clear / Odyssey Victory
  const outcome = summary?.outcome ?? 'defeat';
  const isVictory = outcome === 'victory';
  const isClear = outcome === 'chapter_clear';
  const summaryDayNum = summary?.dayNumber ?? activeDayNumber;
  const summaryDay = summaryDayNum !== null ? getOdysseyDay(summaryDayNum) : null;
  const nextDay = summaryDayNum !== null && summaryDayNum < 56 ? getOdysseyDay(summaryDayNum + 1) : null;
  const nextCh = chapterId < 6 ? CHAPTERS[(chapterId + 1) as ChapterId] : null;
  const scienceCopy = summary?.scienceNote ?? (summaryDay ? summaryDay.scienceFact : chapter.scienceSummary);

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center p-4 bg-[#120509]/76 overflow-y-auto">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="outcome-title"
        className="modal-card rounded-2xl p-6 sm:p-7 w-full max-w-lg"
      >
        <div className="flex items-center justify-between gap-2 mb-1">
          <div className="text-xs font-mono-tabular tracking-widest uppercase text-[#F3B474]">
            {isVictory
              ? 'Day 56+ · Entering the Fetal Period'
              : isClear
                ? summaryDay
                  ? `Day ${summaryDay.day} of 56 Complete`
                  : `${chapter.shortTag} Complete`
                : summaryDay
                  ? `Day ${summaryDay.day} Interrupted`
                  : `${chapter.shortTag} Interrupted`}
          </div>
          {onSpeak && (
            <button
              type="button"
              onClick={() => onSpeak(scienceCopy)}
              className="text-[11px] font-semibold text-[#FCD34D] hover:text-[#FEF08A] cursor-pointer whitespace-nowrap"
            >
              Replay Voice
            </button>
          )}
        </div>

        <h2 id="outcome-title" className="font-display text-3xl font-bold text-[#FFF5F0] mb-2">
          {isVictory
            ? 'Fetal Awakening Complete'
            : isClear
              ? summaryDay
                ? `Day ${summaryDay.day}: ${summaryDay.title}`
                : `${chapter.title} Cleared`
              : 'Cellular Integrity Depleted'}
        </h2>

        {/* Cropped Victory Finale Clip (Zero Chinese Visible) */}
        {isVictory && (
          <div className="relative w-full aspect-[16/9] rounded-xl overflow-hidden bg-[#14060B] border border-[#F4C4B2]/20 mb-4">
            <video
              ref={victoryVideoRef}
              src={VIDEO_ASSET_URL}
              muted
              playsInline
              autoPlay
              preload="auto"
              onLoadedMetadata={() => {
                const v = victoryVideoRef.current;
                if (!v) return;
                v.currentTime = VICTORY_CLIP_START;
                v.play().catch(() => {});
              }}
              onTimeUpdate={() => {
                const v = victoryVideoRef.current;
                if (!v) return;
                if (v.currentTime >= VICTORY_CLIP_END || v.currentTime < VICTORY_CLIP_START - 0.5) {
                  v.currentTime = VICTORY_CLIP_START;
                }
              }}
              className="w-full h-full object-cover object-[50%_42%] scale-[1.08] pointer-events-none"
            />
            <div className="absolute inset-x-0 top-0 h-10 bg-gradient-to-b from-[#14060B] to-transparent pointer-events-none" />
            <div className="absolute inset-x-0 bottom-0 h-12 bg-gradient-to-t from-[#14060B] to-transparent pointer-events-none" />
            <div className="absolute bottom-2 left-3 text-[11px] font-semibold text-[#FEF08A]">
              Week 9+ · Amniotic Sanctuary
            </div>
          </div>
        )}

        <p className="text-sm text-[#F8DDD3]/85 leading-relaxed mb-5">{scienceCopy}</p>

        {/* 3 Tabular Mastery / Progress Stat Tiles */}
        <div className="grid grid-cols-3 gap-2.5 mb-6">
          <div className="rounded-xl bg-[#18090E]/90 border border-[#F4C4B2]/18 p-3 text-center">
            <div className="text-[10px] uppercase tracking-wider text-[#F4C4B2]/70">Score</div>
            <div className="font-mono-tabular text-lg font-bold text-[#FFF5F0] mt-0.5">
              {(summary?.score ?? 0).toLocaleString()}
            </div>
            <div className="font-mono-tabular text-[10px] text-[#FCD34D]">
              Best {(summary?.bestScore ?? 0).toLocaleString()}
            </div>
          </div>

          <div className="rounded-xl bg-[#18090E]/90 border border-[#F4C4B2]/18 p-3 text-center">
            <div className="text-[10px] uppercase tracking-wider text-[#F4C4B2]/70">
              {isClear || isVictory ? 'Clear Time' : 'Progress'}
            </div>
            <div className="font-mono-tabular text-lg font-bold text-[#FFF5F0] mt-0.5">
              {isClear || isVictory
                ? `${summary?.clearTimeSeconds ?? 0}s`
                : `${summary?.progressPercent ?? 0}%`}
            </div>
            <div className="font-mono-tabular text-[10px] text-[#F4C4B2]/65">
              {isClear || isVictory ? 'Chapter Time' : 'Stage Reached'}
            </div>
          </div>

          <div className="rounded-xl bg-[#18090E]/90 border border-[#F4C4B2]/18 p-3 text-center">
            <div className="text-[10px] uppercase tracking-wider text-[#F4C4B2]/70">Integrity</div>
            <div className="font-mono-tabular text-lg font-bold text-[#FFF5F0] mt-0.5">
              {summary?.integrityRemaining ?? 0}/{summary?.maxIntegrity ?? 3}
            </div>
            <div className="font-mono-tabular text-[10px] text-[#34D399]">
              {isVictory ? '6/6 Chapters' : isClear ? 'Ready Next' : 'Try Again'}
            </div>
          </div>
        </div>

        {/* Next Day or Next Chapter Preview Strip on Clear */}
        {isClear && (nextDay || nextCh) && (
          <div className="mb-5 px-4 py-3 rounded-xl bg-[#250E16] border border-[#F4C4B2]/20 text-left">
            <div className="text-[11px] font-mono-tabular text-[#F3B474]">
              {nextDay
                ? `Up Next · Day ${nextDay.day} of 56 · ${nextDay.sizeLabel} · Video Briefing`
                : `Up Next · ${nextCh!.shortTag} · Video Briefing`}
            </div>
            <div className="text-sm font-semibold text-[#FFF5F0]">
              {nextDay ? nextDay.title : nextCh!.title}
            </div>
            <div className="text-xs text-[#F4C4B2]/80 mt-0.5">
              {nextDay ? `${nextDay.stageLabel} · ${nextDay.locationName}` : nextCh!.subtitle}
            </div>
          </div>
        )}

        <div className="flex flex-wrap items-center gap-2.5">
          {isClear ? (
            <button
              type="button"
              data-start="true"
              onClick={onNextChapter}
              className="flex-1 py-3 px-5 rounded-lg bg-[#E59866] hover:bg-[#F0AB7B] text-[#1C090F] font-bold text-sm transition-colors cursor-pointer whitespace-nowrap"
            >
              {nextDay ? `Next: Day ${nextDay.day} Briefing` : 'Next Chapter Briefing'}
            </button>
          ) : isVictory ? (
            <button
              type="button"
              data-start="true"
              onClick={onPlayAgainFromStart}
              className="flex-1 py-3 px-5 rounded-lg bg-[#E59866] hover:bg-[#F0AB7B] text-[#1C090F] font-bold text-sm transition-colors cursor-pointer whitespace-nowrap"
            >
              Play Again
            </button>
          ) : (
            <button
              type="button"
              data-start="true"
              onClick={onRestart}
              className="flex-1 py-3 px-5 rounded-lg bg-[#E59866] hover:bg-[#F0AB7B] text-[#1C090F] font-bold text-sm transition-colors cursor-pointer whitespace-nowrap"
            >
              Try Again
            </button>
          )}

          {isClear && (
            <button
              type="button"
              onClick={onRestart}
              className="py-3 px-4 rounded-lg hud-panel hover:border-[#F4C4B2]/55 text-[#FFF5F0] font-semibold text-sm transition-colors cursor-pointer whitespace-nowrap"
            >
              Replay
            </button>
          )}

          <button
            type="button"
            onClick={onReturnTitle}
            className="py-3 px-4 rounded-lg hud-panel hover:border-[#F4C4B2]/55 text-[#F4C4B2] font-semibold text-sm transition-colors cursor-pointer whitespace-nowrap"
          >
            Title
          </button>
        </div>
      </div>
    </div>
  );
}
