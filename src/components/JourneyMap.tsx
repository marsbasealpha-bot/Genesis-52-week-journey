import { useEffect, useMemo, useRef, useState } from 'react';
import { CHAPTERS, CHAPTER_LIST, VIDEO_ASSET_URL } from '../game/chapters';
import { getOdysseyDay, ODYSSEY_DAYS, WEEK_LABELS } from '../game/days56';
import type { ChapterId } from '../game/types';

interface JourneyMapProps {
  isOpen: boolean;
  initialTab?: 'map' | 'days';
  currentChapterId: ChapterId;
  activeDayNumber: number | null;
  completedDays: number[];
  highestUnlocked: ChapterId;
  onClose: () => void;
  onLaunchChapter: (chapterId: ChapterId) => void;
  onLaunchDay: (dayNumber: number) => void;
  onSpeak: (text: string) => void;
  onOpenScript: () => void;
}

const ZOOM_STEPS = [1, 1.55, 2.25];

export function JourneyMap({
  isOpen,
  initialTab = 'map',
  currentChapterId,
  activeDayNumber,
  completedDays,
  highestUnlocked,
  onClose,
  onLaunchChapter,
  onLaunchDay,
  onSpeak,
  onOpenScript,
}: JourneyMapProps) {
  const [activeTab, setActiveTab] = useState<'map' | 'days'>(initialTab);
  const [selectedId, setSelectedId] = useState<ChapterId>(currentChapterId);
  const [zoomIndex, setZoomIndex] = useState<number>(0);

  const initialDay = activeDayNumber ?? Math.min(56, Math.max(1, (currentChapterId - 1) * 9 + 1));
  const [selectedDayNum, setSelectedDayNum] = useState<number>(initialDay);
  const [selectedWeek, setSelectedWeek] = useState<number>(getOdysseyDay(initialDay).week);
  const dayVideoRef = useRef<HTMLVideoElement | null>(null);

  useEffect(() => {
    if (isOpen) {
      setActiveTab(initialTab);
      setSelectedId(currentChapterId);
      const targetDay = activeDayNumber ?? selectedDayNum;
      setSelectedDayNum(targetDay);
      setSelectedWeek(getOdysseyDay(targetDay).week);
    }
  }, [isOpen, initialTab, currentChapterId, activeDayNumber]);

  const selectedDay = useMemo(() => getOdysseyDay(selectedDayNum), [selectedDayNum]);
  const weekDays = useMemo(
    () => ODYSSEY_DAYS.filter((d) => d.week === selectedWeek),
    [selectedWeek]
  );
  const completedSet = useMemo(() => new Set(completedDays), [completedDays]);

  // Keep Day preview informational video looping cleanly in [videoStart, videoEnd]
  useEffect(() => {
    if (!isOpen || activeTab !== 'days') return;
    const vid = dayVideoRef.current;
    if (!vid) return;
    const seek = () => {
      try {
        vid.currentTime = selectedDay.videoStart;
        const p = vid.play();
        if (p && typeof p.catch === 'function') p.catch(() => {});
      } catch {
        // ignore seek errors before metadata loads
      }
    };
    if (vid.readyState >= 1) {
      seek();
    }
  }, [isOpen, activeTab, selectedDay.videoStart, selectedDay.videoEnd, selectedDay.day]);

  if (!isOpen) return null;

  const selected = CHAPTERS[selectedId];
  const zoomScale = ZOOM_STEPS[zoomIndex];
  const isLocked = selectedId > highestUnlocked;

  const panX = zoomIndex === 0 ? 0 : 50 - selected.mapX;
  const panY = zoomIndex === 0 ? 0 : 50 - selected.mapY;

  const handleSelectStation = (id: ChapterId) => {
    setSelectedId(id);
    if (zoomIndex === 0) {
      setZoomIndex(1);
    }
  };

  const handleStep = (delta: -1 | 1) => {
    const next = Math.max(1, Math.min(6, selectedId + delta)) as ChapterId;
    setSelectedId(next);
    if (zoomIndex === 0) {
      setZoomIndex(1);
    }
  };

  const handleSelectWeek = (week: number) => {
    setSelectedWeek(week);
    const firstDayInWeek = (week - 1) * 7 + 1;
    setSelectedDayNum(firstDayInWeek);
  };

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center p-3 sm:p-6 bg-[#0E0307]/90"
      data-testid="journey-map-modal"
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="journey-map-title"
        className="modal-card rounded-2xl w-full max-w-6xl max-h-[92vh] overflow-hidden flex flex-col"
      >
        {/* Top Bar with 2-Tab Atlas Switcher */}
        <div className="px-5 py-4 border-b border-[#F4C4B2]/18 flex flex-wrap items-center justify-between gap-3 bg-[#1A080F]">
          <div className="flex flex-wrap items-center gap-4">
            <div>
              <div className="text-[11px] font-mono-tabular uppercase tracking-widest text-[#F3B474]">
                Developmental Atlas · 6 Chapters &amp; 56 Daily Games
              </div>
              <h2 id="journey-map-title" className="font-display text-2xl font-bold text-[#FFF5F0]">
                {activeTab === 'days' ? '56-Day Odyssey Atlas' : 'Anatomical Journey Map'}
              </h2>
            </div>

            {/* Clean 2-Tab Switcher */}
            <div className="flex items-center rounded-lg bg-[#12050A] border border-[#F4C4B2]/25 p-1">
              <button
                type="button"
                data-testid="tab-anatomical-map"
                onClick={() => setActiveTab('map')}
                className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                  activeTab === 'map'
                    ? 'bg-[#E59866] text-[#1C090F]'
                    : 'text-[#F4C4B2]/80 hover:text-[#FFF4EE]'
                }`}
              >
                Anatomical Map
              </button>
              <button
                type="button"
                data-testid="tab-56-days"
                onClick={() => setActiveTab('days')}
                className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                  activeTab === 'days'
                    ? 'bg-[#E59866] text-[#1C090F]'
                    : 'text-[#F4C4B2]/80 hover:text-[#FFF4EE]'
                }`}
              >
                56-Day Odyssey ({completedDays.length}/56)
              </button>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {activeTab === 'map' && (
              <div className="flex items-center rounded-lg bg-[#14060B] border border-[#F4C4B2]/25 overflow-hidden">
                <button
                  type="button"
                  aria-label="Zoom out map"
                  data-testid="map-zoom-out"
                  disabled={zoomIndex === 0}
                  onClick={() => setZoomIndex((z) => Math.max(0, z - 1))}
                  className="px-3 py-1.5 text-sm font-bold text-[#FFF4EE] hover:bg-[#2E111B] disabled:opacity-35 cursor-pointer disabled:cursor-not-allowed"
                >
                  −
                </button>
                <button
                  type="button"
                  onClick={() => setZoomIndex(0)}
                  className="px-2.5 py-1.5 text-xs font-mono-tabular text-[#FCD34D] border-x border-[#F4C4B2]/18 hover:bg-[#2E111B] cursor-pointer whitespace-nowrap"
                >
                  {zoomScale.toFixed(2)}x
                </button>
                <button
                  type="button"
                  aria-label="Zoom in map"
                  data-testid="map-zoom-in"
                  disabled={zoomIndex === ZOOM_STEPS.length - 1}
                  onClick={() => setZoomIndex((z) => Math.min(ZOOM_STEPS.length - 1, z + 1))}
                  className="px-3 py-1.5 text-sm font-bold text-[#FFF4EE] hover:bg-[#2E111B] disabled:opacity-35 cursor-pointer disabled:cursor-not-allowed"
                >
                  +
                </button>
              </div>
            )}

            <button
              type="button"
              data-testid="map-open-script-btn"
              onClick={onOpenScript}
              className="px-3.5 py-2 rounded-lg hud-panel hover:border-[#FCD34D]/60 text-xs font-semibold text-[#FEF08A] cursor-pointer whitespace-nowrap"
            >
              Audio Script
            </button>

            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-lg hud-panel hover:border-[#FCD34D]/60 text-xs font-semibold text-[#FFF4EE] cursor-pointer whitespace-nowrap"
            >
              Close [Tab]
            </button>
          </div>
        </div>

        {/* TAB 1: ANATOMICAL MAP */}
        {activeTab === 'map' ? (
          <div className="grid grid-cols-1 lg:grid-cols-12 flex-1 overflow-y-auto">
            {/* Interactive Zoomable Map Canvas */}
            <div className="lg:col-span-7 relative min-h-[340px] sm:min-h-[420px] bg-[#13050A] overflow-hidden border-b lg:border-b-0 lg:border-r border-[#F4C4B2]/15">
              <div
                className="w-full h-full relative transition-transform duration-700 ease-out"
                style={{
                  transform: `scale(${zoomScale}) translate(${panX}%, ${panY}%)`,
                  transformOrigin: '50% 50%',
                }}
              >
                <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="w-full h-full block">
                  <defs>
                    <radialGradient id="ovaryGlow" cx="50%" cy="50%" r="50%">
                      <stop offset="0%" stopColor="rgba(243,180,116,0.34)" />
                      <stop offset="100%" stopColor="rgba(168,54,84,0)" />
                    </radialGradient>
                    <radialGradient id="uterusGlow" cx="50%" cy="50%" r="55%">
                      <stop offset="0%" stopColor="rgba(196,64,98,0.38)" />
                      <stop offset="100%" stopColor="rgba(72,18,34,0)" />
                    </radialGradient>
                    <radialGradient id="amnioticGlow" cx="50%" cy="50%" r="50%">
                      <stop offset="0%" stopColor="rgba(252,211,77,0.30)" />
                      <stop offset="100%" stopColor="rgba(120,38,60,0)" />
                    </radialGradient>
                  </defs>

                  <g stroke="rgba(244,196,178,0.06)" strokeWidth="0.3">
                    {[20, 40, 60, 80].map((v) => (
                      <g key={v}>
                        <line x1={v} y1="0" x2={v} y2="100" />
                        <line x1="0" y1={v} x2="100" y2={v} />
                      </g>
                    ))}
                  </g>

                  <circle cx="16" cy="36" r="15" fill="url(#ovaryGlow)" />
                  <ellipse
                    cx="16"
                    cy="36"
                    rx="9.5"
                    ry="12"
                    fill="rgba(130,36,60,0.45)"
                    stroke="rgba(243,180,116,0.45)"
                    strokeWidth="0.6"
                  />

                  <path
                    d="M 18 30 C 23 14, 34 12, 42 25 C 48 34, 51 39, 55 44"
                    fill="none"
                    stroke="rgba(156,48,78,0.42)"
                    strokeWidth="9.5"
                    strokeLinecap="round"
                  />
                  <path
                    d="M 18 30 C 23 14, 34 12, 42 25 C 48 34, 51 39, 55 44"
                    fill="none"
                    stroke="rgba(244,196,178,0.28)"
                    strokeWidth="0.7"
                    strokeDasharray="1.8 1.8"
                  />

                  <ellipse cx="64" cy="54" rx="22" ry="24" fill="url(#uterusGlow)" />
                  <path
                    d="M 48 36 C 58 26, 78 28, 86 44 C 92 58, 86 80, 70 84 C 54 88, 46 72, 46 56 C 46 46, 45 40, 48 36 Z"
                    fill="rgba(116,30,52,0.46)"
                    stroke="rgba(244,196,178,0.34)"
                    strokeWidth="0.7"
                  />

                  <circle cx="84" cy="70" r="15" fill="url(#amnioticGlow)" />

                  <polyline
                    points={CHAPTER_LIST.map((c) => `${c.mapX},${c.mapY}`).join(' ')}
                    fill="none"
                    stroke="rgba(244,196,178,0.34)"
                    strokeWidth="0.9"
                    strokeDasharray="2 1.6"
                  />
                  <polyline
                    points={CHAPTER_LIST.filter((c) => c.id <= Math.max(highestUnlocked, selectedId))
                      .map((c) => `${c.mapX},${c.mapY}`)
                      .join(' ')}
                    fill="none"
                    stroke="#FCD34D"
                    strokeWidth="1.15"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>

                {CHAPTER_LIST.map((ch) => {
                  const isSelected = ch.id === selectedId;
                  const isCurrent = ch.id === currentChapterId;
                  const unlocked = ch.id <= highestUnlocked;
                  return (
                    <button
                      key={ch.id}
                      type="button"
                      data-testid={`map-node-${ch.id}`}
                      onClick={() => handleSelectStation(ch.id)}
                      style={{
                        left: `${ch.mapX}%`,
                        top: `${ch.mapY}%`,
                      }}
                      className="absolute -translate-x-1/2 -translate-y-1/2 group cursor-pointer focus-visible:outline-2 focus-visible:outline-[#FCD34D]"
                      aria-label={`Inspect Chapter ${ch.id}: ${ch.locationName}`}
                    >
                      <div
                        className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-mono-tabular font-bold border-2 transition-transform ${
                          isSelected
                            ? 'scale-115 bg-[#FCD34D] text-[#1C090F] border-[#FFFBEB] shadow-[0_0_20px_rgba(252,211,77,0.75)]'
                            : unlocked
                              ? 'bg-[#2B1019] text-[#FFF4EE] border-[#F3B474] hover:scale-110'
                              : 'bg-[#1B0A10] text-[#F4C4B2]/55 border-[#F4C4B2]/35 hover:scale-105'
                        }`}
                      >
                        {ch.id}
                      </div>
                      <div
                        className={`mt-1 px-2 py-0.5 rounded bg-[#15060B]/92 border text-[10px] font-semibold whitespace-nowrap ${
                          isSelected
                            ? 'border-[#FCD34D]/80 text-[#FEF08A]'
                            : 'border-[#F4C4B2]/20 text-[#F4C4B2]/85'
                        }`}
                      >
                        {ch.locationName.split('&')[0].trim()}
                        {isCurrent ? ' · Here' : ''}
                      </div>
                    </button>
                  );
                })}
              </div>

              <div className="absolute bottom-3 inset-x-4 flex items-center justify-between text-[11px] text-[#F4C4B2]/80 pointer-events-none">
                <span className="hud-text-shadow">Click any anatomical site to travel &amp; zoom</span>
                <span className="font-mono-tabular text-[#FCD34D] hud-text-shadow">
                  Site {selectedId} / 6
                </span>
              </div>
            </div>

            {/* Right Panel: Selected Location Inspector & Controls */}
            <div className="lg:col-span-5 p-5 sm:p-6 flex flex-col justify-between gap-4 bg-[#19080E]">
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-mono-tabular uppercase tracking-wider text-[#F3B474]">
                    {selected.shortTag}
                  </span>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      disabled={selectedId <= 1}
                      onClick={() => handleStep(-1)}
                      className="px-2.5 py-1 rounded bg-[#291019] hover:bg-[#3A1723] disabled:opacity-35 text-xs font-semibold text-[#FFF4EE] cursor-pointer disabled:cursor-not-allowed"
                    >
                      Prev
                    </button>
                    <button
                      type="button"
                      disabled={selectedId >= 6}
                      onClick={() => handleStep(1)}
                      className="px-2.5 py-1 rounded bg-[#291019] hover:bg-[#3A1723] disabled:opacity-35 text-xs font-semibold text-[#FFF4EE] cursor-pointer disabled:cursor-not-allowed"
                    >
                      Next
                    </button>
                  </div>
                </div>

                <h3 className="font-display text-2xl font-bold text-[#FFF5F0] mt-1">
                  {selected.locationName}
                </h3>
                <div className="text-xs font-semibold text-[#F4C4B2]/80 mt-0.5">
                  {selected.title} · {selected.timelineLabel}
                </div>

                <p className="text-sm text-[#F8DDD3]/90 leading-relaxed mt-3">
                  {selected.scienceSummary}
                </p>

                <ul className="mt-4 space-y-2 border-t border-[#F4C4B2]/15 pt-3">
                  {selected.scienceFacts.map((fact, idx) => (
                    <li key={idx} className="flex items-start gap-2 text-xs text-[#F4C4B2]/85 leading-snug">
                      <span
                        className="mt-1.5 w-1.5 h-1.5 rounded-full shrink-0"
                        style={{ backgroundColor: selected.accentHex }}
                        aria-hidden="true"
                      />
                      <span>{fact}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="flex flex-col gap-2 pt-3 border-t border-[#F4C4B2]/15">
                <button
                  type="button"
                  onClick={() =>
                    onSpeak(`${selected.locationName}. ${selected.narrationScript}`)
                  }
                  className="w-full py-2.5 px-4 rounded-lg hud-panel hover:border-[#FCD34D]/60 text-xs font-semibold text-[#FEF08A] cursor-pointer flex items-center justify-center gap-2"
                >
                  <svg
                    viewBox="0 0 24 24"
                    className="w-4 h-4"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />
                    <path d="M15.54 8.46a5 5 0 0 1 0 7.07" />
                  </svg>
                  <span>Narrate This Location</span>
                </button>

                <button
                  type="button"
                  disabled={isLocked}
                  onClick={() => {
                    onClose();
                    onLaunchChapter(selected.id);
                  }}
                  className={`w-full py-3 px-4 rounded-lg font-bold text-sm transition-colors whitespace-nowrap ${
                    isLocked
                      ? 'bg-[#261018] text-[#F4C4B2]/45 border border-[#F4C4B2]/15 cursor-not-allowed'
                      : 'bg-[#E59866] hover:bg-[#F0AB7B] text-[#1C090F] cursor-pointer'
                  }`}
                >
                  {isLocked
                    ? `Complete Chapter ${selected.id - 1} to Unlock`
                    : `Travel to Chapter ${selected.id} Briefing`}
                </button>
              </div>
            </div>
          </div>
        ) : (
          /* TAB 2: 56-DAY ODYSSEY (56 PLAYABLE DAILY GAMES + INFORMATIONAL VIDEOS) */
          <div className="grid grid-cols-1 lg:grid-cols-12 flex-1 overflow-y-auto" data-testid="days56-panel">
            {/* Left Panel: Week 1–8 Selector + 7 Daily Mission Cards */}
            <div className="lg:col-span-7 p-4 sm:p-5 bg-[#13050A] border-b lg:border-b-0 lg:border-r border-[#F4C4B2]/15 flex flex-col gap-4">
              {/* Week 1–8 Navigation */}
              <div>
                <div className="flex items-center justify-between text-[11px] font-mono-tabular uppercase tracking-wider text-[#F4C4B2]/75 mb-2">
                  <span>Select Embryonic Week (Weeks 1–8)</span>
                  <span className="text-[#34D399]">{completedDays.length} / 56 Cleared</span>
                </div>
                <div className="grid grid-cols-4 sm:grid-cols-8 gap-1.5">
                  {[1, 2, 3, 4, 5, 6, 7, 8].map((w) => {
                    const isActive = w === selectedWeek;
                    const weekDone = ODYSSEY_DAYS.filter((d) => d.week === w && completedSet.has(d.day)).length;
                    return (
                      <button
                        key={w}
                        type="button"
                        data-testid={`week-btn-${w}`}
                        onClick={() => handleSelectWeek(w)}
                        className={`py-2 px-1.5 rounded-lg border text-center transition-colors cursor-pointer ${
                          isActive
                            ? 'bg-[#E59866] text-[#1C090F] border-[#FDE68A] font-bold'
                            : 'bg-[#210B13] text-[#F4C4B2]/90 border-[#F4C4B2]/20 hover:border-[#FCD34D]/55'
                        }`}
                      >
                        <div className="text-xs font-mono-tabular">W{w}</div>
                        <div className={`text-[10px] font-mono-tabular ${isActive ? 'text-[#1C090F]/80' : 'text-[#34D399]'}`}>
                          {weekDone}/7
                        </div>
                      </button>
                    );
                  })}
                </div>
                <div className="text-xs font-semibold text-[#FCD34D] mt-2">
                  {WEEK_LABELS[selectedWeek].title} ({WEEK_LABELS[selectedWeek].daysRange}) ·{' '}
                  <span className="text-[#F4C4B2]/80 font-normal">{WEEK_LABELS[selectedWeek].focus}</span>
                </div>
              </div>

              {/* 7 Daily Mission Cards for Selected Week */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 flex-1 content-start">
                {weekDays.map((day) => {
                  const isSelected = day.day === selectedDayNum;
                  const isCleared = completedSet.has(day.day);
                  return (
                    <button
                      key={day.day}
                      type="button"
                      data-testid={`day-card-${day.day}`}
                      onClick={() => setSelectedDayNum(day.day)}
                      className={`text-left p-3 rounded-xl border transition-all cursor-pointer ${
                        isSelected
                          ? 'bg-[#2B101A] border-[#FCD34D] shadow-[0_0_16px_rgba(252,211,77,0.18)]'
                          : 'bg-[#1B0810] border-[#F4C4B2]/18 hover:border-[#F4C4B2]/45'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 text-[11px] font-mono-tabular">
                        <span className={isSelected ? 'text-[#FEF08A] font-bold' : 'text-[#F3B474]'}>
                          DAY {day.day}
                        </span>
                        <span className="flex items-center gap-1.5 text-[#F4C4B2]/75">
                          <span>{day.sizeLabel}</span>
                          {isCleared && (
                            <span className="text-[#34D399] font-bold" aria-label="Completed">
                              ✓
                            </span>
                          )}
                        </span>
                      </div>
                      <div className="text-sm font-bold text-[#FFF5F0] mt-0.5 truncate">
                        {day.title}
                      </div>
                      <div className="text-[11px] text-[#F4C4B2]/75 truncate mt-0.5">
                        {day.stageLabel}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Right Panel: Live Informational Video Clip + Day Briefing & Play CTA */}
            <div className="lg:col-span-5 p-5 flex flex-col justify-between gap-4 bg-[#19080E]">
              <div>
                {/* Cropped Informational Documentary Video Preview (Zero Chinese Visible) */}
                <div className="relative w-full aspect-[16/10] rounded-xl overflow-hidden bg-[#14060B] border border-[#F4C4B2]/22 mb-4">
                  <video
                    ref={dayVideoRef}
                    src={VIDEO_ASSET_URL}
                    muted
                    playsInline
                    autoPlay
                    preload="auto"
                    onLoadedMetadata={() => {
                      const v = dayVideoRef.current;
                      if (!v) return;
                      v.currentTime = selectedDay.videoStart;
                      v.play().catch(() => {});
                    }}
                    onTimeUpdate={() => {
                      const v = dayVideoRef.current;
                      if (!v) return;
                      if (v.currentTime >= selectedDay.videoEnd || v.currentTime < selectedDay.videoStart - 0.5) {
                        v.currentTime = selectedDay.videoStart;
                      }
                    }}
                    data-testid="day-preview-video"
                    className="w-full h-full object-cover object-[50%_42%] scale-[1.06] pointer-events-none select-none"
                  />
                  <div className="absolute inset-x-0 top-0 h-10 bg-gradient-to-b from-[#14060B]/90 to-transparent pointer-events-none" />
                  <div className="absolute inset-x-0 bottom-0 h-14 bg-gradient-to-t from-[#14060B]/95 to-transparent pointer-events-none" />
                  <div className="absolute top-2.5 inset-x-3 flex items-center justify-between text-[10px] font-mono-tabular uppercase tracking-wider text-[#F4C4B2]/90">
                    <span>DAY {selectedDay.day} · {selectedDay.stageLabel}</span>
                    <span className="text-[#FCD34D]">{selectedDay.sizeLabel}</span>
                  </div>
                  <div className="absolute bottom-2 inset-x-3 text-[11px] font-semibold text-[#FFF4EE] truncate">
                    {selectedDay.locationName}
                  </div>
                </div>

                <div className="flex items-center justify-between text-xs font-mono-tabular uppercase tracking-wider text-[#F3B474]">
                  <span>
                    DAY {selectedDay.day} OF 56 · WEEK {selectedDay.week}
                  </span>
                  <span className="text-[#67E8F9]">{selectedDay.sizeLabel}</span>
                </div>

                <h3 className="font-display text-2xl font-bold text-[#FFF5F0] mt-1">
                  {selectedDay.title}
                </h3>
                <div className="text-xs font-semibold text-[#F4C4B2]/80 mt-0.5">
                  {selectedDay.stageLabel} · {selectedDay.locationName}
                </div>

                <p className="text-sm text-[#F8DDD3]/92 leading-relaxed mt-3">
                  {selectedDay.scienceFact}
                </p>

                <div className="mt-3 p-3 rounded-xl bg-[#13060B] border border-[#F4C4B2]/18">
                  <div className="text-[10px] font-mono-tabular uppercase tracking-widest text-[#FCD34D]">
                    Daily Game Objective
                  </div>
                  <div className="text-xs text-[#FFF4EE]/92 mt-1 leading-snug">
                    {selectedDay.mission.objectiveHint}
                  </div>
                </div>
              </div>

              <div className="flex flex-col gap-2 pt-3 border-t border-[#F4C4B2]/15">
                <button
                  type="button"
                  data-testid="play-day-btn"
                  onClick={() => {
                    onClose();
                    onLaunchDay(selectedDay.day);
                  }}
                  className="w-full py-3 px-4 rounded-lg bg-[#E59866] hover:bg-[#F0AB7B] text-[#1C090F] font-bold text-sm transition-colors cursor-pointer whitespace-nowrap"
                >
                  Play Day {selectedDay.day} Briefing
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
