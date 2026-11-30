import { useEffect, useMemo, useRef, useState } from 'react';
import { CHAPTERS, CHAPTER_LIST, VIDEO_ASSET_URL } from '../game/chapters';
import { getOdysseyDay } from '../game/days56';
import type { ChapterId, ChapterVideoClip } from '../game/types';

interface TransitionOverlayProps {
  chapterId: ChapterId;
  activeDayNumber: number | null;
  narrationEnabled: boolean;
  onBegin: () => void;
  onReplayVoice: (text: string) => void;
  onToggleNarration: () => void;
  onOpenMap: () => void;
  onReturnTitle: () => void;
}

export function TransitionOverlay({
  chapterId,
  activeDayNumber,
  narrationEnabled,
  onBegin,
  onReplayVoice,
  onToggleNarration,
  onOpenMap,
  onReturnTitle,
}: TransitionOverlayProps) {
  const chapter = CHAPTERS[chapterId];
  const activeDay = activeDayNumber !== null ? getOdysseyDay(activeDayNumber) : null;
  const prevChapter = chapterId > 1 ? CHAPTERS[(chapterId - 1) as ChapterId] : null;
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [mapZoomed, setMapZoomed] = useState(false);

  const clipReel: ChapterVideoClip[] = useMemo(() => {
    if (!activeDay) return chapter.videoClips;
    const dayClip: ChapterVideoClip = {
      label: `Day ${activeDay.day} Footage`,
      caption: activeDay.scienceFact,
      start: activeDay.videoStart,
      end: activeDay.videoEnd,
    };
    return [dayClip, ...chapter.videoClips];
  }, [activeDay, chapter.videoClips]);

  const [activeClipIndex, setActiveClipIndex] = useState(0);

  // Reset selected clip when chapter or day changes
  useEffect(() => {
    setActiveClipIndex(0);
  }, [chapterId, activeDayNumber]);

  const currentClip = clipReel[activeClipIndex] ?? clipReel[0];

  // Trigger smooth overview -> zoomed anatomical transition after mount/chapter change
  useEffect(() => {
    setMapZoomed(false);
    const timer = window.setTimeout(() => {
      setMapZoomed(true);
    }, 280);
    return () => window.clearTimeout(timer);
  }, [chapterId, activeDayNumber]);

  // Keep embedded video clip strictly within selected clip's clean [start, end] segment
  useEffect(() => {
    const vid = videoRef.current;
    if (!vid || !currentClip) return;
    const seekToStart = () => {
      try {
        vid.currentTime = currentClip.start;
        const playPromise = vid.play();
        if (playPromise && typeof playPromise.catch === 'function') {
          playPromise.catch(() => {
            // Autoplay blocked in headless or restricted contexts; safe to ignore
          });
        }
      } catch {
        // Ignore seek errors before metadata is loaded
      }
    };

    if (vid.readyState >= 1) {
      seekToStart();
    }
  }, [currentClip.start, currentClip.end, currentClip.label]);

  const handleLoadedMetadata = () => {
    const vid = videoRef.current;
    if (!vid || !currentClip) return;
    try {
      vid.currentTime = currentClip.start;
      const playPromise = vid.play();
      if (playPromise && typeof playPromise.catch === 'function') {
        playPromise.catch(() => {});
      }
    } catch {
      // ignore
    }
  };

  const handleTimeUpdate = () => {
    const vid = videoRef.current;
    if (!vid || !currentClip) return;
    if (vid.currentTime >= currentClip.end || vid.currentTime < currentClip.start - 0.5) {
      vid.currentTime = currentClip.start;
    }
  };

  // Compute CSS zoom transform focusing on current anatomical station
  const zoomScale = mapZoomed ? 2.1 : 1;
  const shiftX = mapZoomed ? 50 - chapter.mapX : 0;
  const shiftY = mapZoomed ? 50 - chapter.mapY : 0;

  return (
    <div
      className="fixed inset-0 z-30 flex items-center justify-center p-3 sm:p-6 bg-[#100408]/90 overflow-y-auto"
      data-testid="transition-overlay"
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="transition-chapter-title"
        className="modal-card rounded-2xl w-full max-w-5xl overflow-hidden grid grid-cols-1 lg:grid-cols-12"
      >
        {/* Left Column: Cropped Film Clip Reel (Zero Chinese Visible) + Zooming Anatomical Mini-Map */}
        <div className="lg:col-span-6 bg-[#14060B] flex flex-col border-b lg:border-b-0 lg:border-r border-[#F4C4B2]/18">
          {/* Cropped Microscope Video Viewport: 9:16 source cropped strictly to middle clean 42% (y: 24%..66%) */}
          <div className="relative w-full aspect-[4/3] overflow-hidden bg-[#18070C]">
            <video
              ref={videoRef}
              src={VIDEO_ASSET_URL}
              muted
              playsInline
              autoPlay
              preload="auto"
              onLoadedMetadata={handleLoadedMetadata}
              onTimeUpdate={handleTimeUpdate}
              data-testid="transition-video"
              className="w-full h-full object-cover object-[50%_42%] scale-[1.06] pointer-events-none select-none"
            />
            {/* Top & Bottom Anatomical Vignette Scrims */}
            <div className="absolute inset-x-0 top-0 h-14 bg-gradient-to-b from-[#14060B] via-[#14060B]/60 to-transparent pointer-events-none" />
            <div className="absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-[#14060B] via-[#14060B]/80 to-transparent pointer-events-none" />

            {/* Clean English Microscope Overlay Header */}
            <div className="absolute top-3 inset-x-4 flex items-center justify-between text-[11px] font-mono-tabular tracking-wider uppercase text-[#F4C4B2]/90">
              <span>{activeDay ? `DAY ${activeDay.day} / 56 · ${activeDay.sizeLabel}` : chapter.shortTag}</span>
              <span className="text-[#FCD34D]">
                Clip {Math.round(currentClip.start)}s–{Math.round(currentClip.end)}s
              </span>
            </div>

            {/* Clean English Clip Title & Caption at Bottom */}
            <div className="absolute bottom-3 inset-x-4">
              <div className="text-[10px] font-semibold uppercase tracking-widest text-[#F3B474]">
                Informational Footage · {currentClip.label}
              </div>
              <div className="text-xs sm:text-sm font-medium text-[#FFF5F0] leading-snug line-clamp-2 mt-0.5">
                {currentClip.caption}
              </div>
            </div>
          </div>

          {/* Interactive Informational Video Clip Reel Selector */}
          <div className="px-4 py-3 bg-[#17060D] border-b border-[#F4C4B2]/15">
            <div className="flex items-center justify-between text-[10px] font-mono-tabular uppercase tracking-widest text-[#F4C4B2]/70 mb-2">
              <span>Informational Video Clips ({clipReel.length})</span>
              <span>Select to Inspect</span>
            </div>
            <div className="flex flex-wrap gap-1.5" data-testid="video-clip-reel">
              {clipReel.map((clip, idx) => {
                const isSelected = idx === activeClipIndex;
                return (
                  <button
                    key={`${clip.label}-${idx}`}
                    type="button"
                    data-testid={`clip-btn-${idx}`}
                    onClick={() => setActiveClipIndex(idx)}
                    className={`px-2.5 py-1.5 rounded-lg text-[11px] font-semibold transition-colors cursor-pointer whitespace-nowrap border ${
                      isSelected
                        ? 'bg-[#E59866] text-[#1C090F] border-[#FDE68A]'
                        : 'bg-[#260E16] text-[#F4C4B2]/90 border-[#F4C4B2]/20 hover:border-[#FCD34D]/55'
                    }`}
                  >
                    {idx + 1}. {clip.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Animated Zoom-In Location Route Strip */}
          <div className="p-4 flex flex-col gap-2.5 flex-1 justify-between bg-[#1A080F]">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-[#F8DDD3] truncate">
                {activeDay
                  ? `Site: ${activeDay.locationName}`
                  : prevChapter
                    ? `Moving: ${prevChapter.locationName.split('&')[0].trim()} → ${chapter.locationName}`
                    : `Destination: ${chapter.locationName}`}
              </span>
              <button
                type="button"
                onClick={onOpenMap}
                className="text-[11px] font-semibold text-[#FCD34D] hover:text-[#FEF08A] underline underline-offset-4 cursor-pointer whitespace-nowrap shrink-0 ml-2"
              >
                56-Day Atlas [Tab]
              </button>
            </div>

            <div className="relative h-24 w-full rounded-xl overflow-hidden bg-[#12050A] border border-[#F4C4B2]/20">
              <div
                className="w-full h-full transition-transform duration-1000 ease-out"
                style={{
                  transform: `scale(${zoomScale}) translate(${shiftX}%, ${shiftY}%)`,
                  transformOrigin: '50% 50%',
                }}
              >
                <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="w-full h-full">
                  <ellipse cx="16" cy="36" rx="12" ry="16" fill="rgba(168,54,84,0.22)" />
                  <path
                    d="M 16 36 Q 26 16, 34 22 T 54 44 Q 62 62, 68 66 T 80 42 Q 86 58, 88 74"
                    fill="none"
                    stroke="rgba(244,196,178,0.28)"
                    strokeWidth="6"
                    strokeLinecap="round"
                  />
                  <path
                    d="M 16 36 Q 26 16, 34 22 T 54 44 Q 62 62, 68 66 T 80 42 Q 86 58, 88 74"
                    fill="none"
                    stroke="#F3B474"
                    strokeWidth="1.2"
                    strokeDasharray="2 2"
                  />
                  {CHAPTER_LIST.map((node) => {
                    const isCurrent = node.id === chapterId;
                    const isPast = node.id < chapterId;
                    return (
                      <g key={node.id}>
                        {isCurrent && (
                          <circle
                            cx={node.mapX}
                            cy={node.mapY}
                            r="6.2"
                            fill="rgba(252,211,77,0.22)"
                            stroke="#FCD34D"
                            strokeWidth="0.9"
                          />
                        )}
                        <circle
                          cx={node.mapX}
                          cy={node.mapY}
                          r={isCurrent ? '2.8' : '2'}
                          fill={isCurrent ? '#FCD34D' : isPast ? '#34D399' : '#8A4F62'}
                        />
                      </g>
                    );
                  })}
                </svg>
              </div>
              <div className="absolute bottom-1.5 right-2.5 text-[10px] font-mono-tabular text-[#F4C4B2]/80">
                {mapZoomed ? '2.1x Focused' : '1.0x Overview'}
              </div>
            </div>
          </div>
        </div>

        {/* Right Column: English Audio Description & Scientific Facts */}
        <div className="lg:col-span-6 p-5 sm:p-7 flex flex-col justify-between gap-5">
          <div>
            <div className="text-xs font-mono-tabular tracking-widest uppercase text-[#F3B474]">
              {activeDay
                ? `DAY ${activeDay.day} OF 56 · WEEK ${activeDay.week} · ${activeDay.sizeLabel}`
                : `${chapter.shortTag} · ${chapter.timelineLabel}`}
            </div>
            <h2
              id="transition-chapter-title"
              className="font-display text-3xl sm:text-4xl font-bold text-[#FFF5F0] mt-1 leading-tight"
            >
              {activeDay ? activeDay.title : chapter.title}
            </h2>
            <p className="text-sm text-[#F4C4B2]/85 mt-1.5">
              {activeDay ? `${activeDay.stageLabel} · ${activeDay.locationName}` : chapter.subtitle}
            </p>

            {/* English Audio Description Transcript + Controls */}
            <div className="mt-4 rounded-xl bg-[#18080D] border border-[#F4C4B2]/22 p-4">
              <div className="flex items-center justify-between gap-2 mb-2">
                <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#FCD34D]">
                  <svg
                    viewBox="0 0 24 24"
                    className="w-4 h-4 shrink-0"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />
                    <path d="M15.54 8.46a5 5 0 0 1 0 7.07" />
                    <path d="M19.07 4.93a10 10 0 0 1 0 14.14" />
                  </svg>
                  <span>Audio Description</span>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => onReplayVoice(chapter.narrationScript)}
                    className="px-2.5 py-1 rounded-md bg-[#2D111B] hover:bg-[#3F1926] border border-[#F4C4B2]/25 text-[11px] font-semibold text-[#FFF4EE] cursor-pointer whitespace-nowrap"
                  >
                    Replay Voice
                  </button>
                  <button
                    type="button"
                    onClick={onToggleNarration}
                    className="px-2.5 py-1 rounded-md bg-[#2D111B] hover:bg-[#3F1926] border border-[#F4C4B2]/25 text-[11px] font-semibold text-[#F4C4B2] cursor-pointer whitespace-nowrap"
                  >
                    {narrationEnabled ? 'Voice: On' : 'Voice: Off'}
                  </button>
                </div>
              </div>
              <p className="text-sm text-[#FBE9E2]/92 leading-relaxed">
                {activeDay ? activeDay.scienceFact : chapter.narrationScript}
              </p>
            </div>

            {/* Scientific Information */}
            <div className="mt-4">
              <div className="text-[11px] font-semibold uppercase tracking-widest text-[#F4C4B2]/75 mb-2.5">
                {activeDay ? `Day ${activeDay.day} Mission & Biology Notes` : 'Scientific Information'}
              </div>
              <ul className="space-y-2">
                {activeDay && (
                  <li className="flex items-start gap-2.5 text-xs sm:text-sm text-[#FEF08A] leading-snug">
                    <span
                      className="mt-1.5 w-1.5 h-1.5 rounded-full shrink-0 bg-[#FCD34D]"
                      aria-hidden="true"
                    />
                    <span>Mission Objective: {activeDay.mission.objectiveHint}</span>
                  </li>
                )}
                {chapter.scienceFacts.map((fact, index) => (
                  <li key={index} className="flex items-start gap-2.5 text-xs sm:text-sm text-[#F4C4B2]/90 leading-snug">
                    <span
                      className="mt-1.5 w-1.5 h-1.5 rounded-full shrink-0"
                      style={{ backgroundColor: chapter.accentHex }}
                      aria-hidden="true"
                    />
                    <span>{fact}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          {/* Primary Action Footer */}
          <div className="pt-3 border-t border-[#F4C4B2]/15 flex flex-wrap items-center justify-between gap-3">
            <button
              type="button"
              onClick={onReturnTitle}
              className="px-4 py-3 rounded-lg hud-panel hover:border-[#F4C4B2]/55 text-[#F4C4B2] font-semibold text-sm cursor-pointer whitespace-nowrap"
            >
              Title
            </button>

            <button
              type="button"
              data-start="true"
              data-testid="begin-chapter-btn"
              onClick={(e) => {
                e.currentTarget.blur();
                onBegin();
              }}
              className="flex-1 sm:flex-none px-8 py-3 rounded-lg bg-[#E59866] hover:bg-[#F0AB7B] active:scale-[0.98] text-[#1C090F] font-bold text-base tracking-wide transition-all cursor-pointer whitespace-nowrap shadow-[0_8px_24px_rgba(229,152,102,0.3)]"
            >
              {activeDay ? `Begin Day ${activeDay.day}` : `Begin Chapter ${chapter.id}`}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
