import { useCallback, useEffect, useRef, useState } from 'react';
import { AudioScriptModal } from './components/AudioScriptModal';
import { GameHud } from './components/GameHud';
import { JourneyMap } from './components/JourneyMap';
import { StatusModals } from './components/StatusModals';
import { TitleOverlay } from './components/TitleOverlay';
import { TransitionOverlay } from './components/TransitionOverlay';
import { CHAPTERS } from './game/chapters';
import { GameEngine } from './game/engine';
import { MAX_INTEGRITY } from './game/logic';
import type { ChapterId, HudSnapshot, RunSummary } from './game/types';

const INITIAL_HUD: HudSnapshot = {
  gameState: 'title',
  outcome: null,
  chapterId: 1,
  activeDayNumber: null,
  completedDays: [],
  highestUnlocked: 1,
  score: 0,
  bestScore: 0,
  combo: 0,
  integrity: MAX_INTEGRITY,
  maxIntegrity: MAX_INTEGRITY,
  phaseLabel: CHAPTERS[1].timelineLabel,
  objectiveText: CHAPTERS[1].objective,
  milestoneText: null,
  energyLabel: 'Flagellar Surge',
  muted: false,
  narrationEnabled: true,
  elapsedSeconds: 0,
};

export default function App() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const engineRef = useRef<GameEngine | null>(null);
  const progressBarRef = useRef<HTMLDivElement | null>(null);
  const energyBarRef = useRef<HTMLDivElement | null>(null);
  const wasPlayingBeforeMapRef = useRef(false);

  const [hud, setHud] = useState<HudSnapshot>(INITIAL_HUD);
  const [summary, setSummary] = useState<RunSummary | null>(null);
  const [mapOpen, setMapOpen] = useState(false);
  const [mapInitialTab, setMapInitialTab] = useState<'map' | 'days'>('map');
  const [scriptOpen, setScriptOpen] = useState(false);

  const toggleMap = useCallback(() => {
    setMapOpen((prev) => {
      const next = !prev;
      const engine = engineRef.current;
      if (engine) {
        if (next && engine.getState() === 'playing') {
          wasPlayingBeforeMapRef.current = true;
          engine.togglePause();
        } else if (!next && wasPlayingBeforeMapRef.current && engine.getState() === 'paused') {
          wasPlayingBeforeMapRef.current = false;
          engine.togglePause();
        }
      }
      return next;
    });
  }, []);

  const openMapWithTab = useCallback((tab: 'map' | 'days') => {
    setMapInitialTab(tab);
    setMapOpen((prev) => {
      if (prev) return true;
      const engine = engineRef.current;
      if (engine && engine.getState() === 'playing') {
        wasPlayingBeforeMapRef.current = true;
        engine.togglePause();
      }
      return true;
    });
  }, []);

  const openMap = useCallback(() => openMapWithTab('map'), [openMapWithTab]);
  const openDaysAtlas = useCallback(() => openMapWithTab('days'), [openMapWithTab]);

  const closeMap = useCallback(() => {
    setMapOpen(false);
    const engine = engineRef.current;
    if (engine && wasPlayingBeforeMapRef.current && engine.getState() === 'paused') {
      wasPlayingBeforeMapRef.current = false;
      engine.togglePause();
    }
  }, []);

  // Mount Canvas2D engine once so HUD state changes never tear down or reset simulation
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const engine = new GameEngine(canvas, {
      onHudChange: (snapshot) => {
        setHud(snapshot);
      },
      onRunEnd: (runSummary) => {
        setSummary(runSummary);
      },
      onProgressDomUpdate: (progressRatio, energyRatio) => {
        if (progressBarRef.current) {
          progressBarRef.current.style.transform = `scaleX(${Math.max(0, Math.min(1, progressRatio))})`;
        }
        if (energyBarRef.current) {
          energyBarRef.current.style.transform = `scaleX(${Math.max(0, Math.min(1, energyRatio))})`;
        }
      },
      onToggleMap: () => {
        toggleMap();
      },
    });
    engineRef.current = engine;

    // Support ?autostart=1&chapter=N, ?transition=1&chapter=N, and ?day=1..56
    const params = new URLSearchParams(window.location.search);
    const chParam = Number(params.get('chapter') ?? '1');
    const validCh = (chParam >= 1 && chParam <= 6 ? chParam : 1) as ChapterId;
    const dayRaw = params.get('day');
    const dayNum = dayRaw ? Number(dayRaw) : NaN;
    const hasValidDay = Number.isInteger(dayNum) && dayNum >= 1 && dayNum <= 56;

    if (params.get('transition') === '1') {
      if (hasValidDay) {
        engine.enterDayTransition(dayNum, false, false);
      } else {
        engine.enterTransition(validCh, false, false);
      }
    } else if (params.get('autostart') === '1') {
      if (hasValidDay) {
        engine.startDayGame(dayNum, false, false);
      } else {
        engine.startNewGame(validCh, false, false);
      }
    }

    if (params.get('script') === '1') {
      setScriptOpen(true);
    }

    return () => {
      engine.destroy();
      engineRef.current = null;
    };
  }, [toggleMap]);

  const handleStartBriefing = (chapterId: ChapterId) => {
    setSummary(null);
    wasPlayingBeforeMapRef.current = false;
    setMapOpen(false);
    engineRef.current?.enterTransition(chapterId, false, true);
  };

  const handleStartDayBriefing = (dayNumber: number) => {
    setSummary(null);
    wasPlayingBeforeMapRef.current = false;
    setMapOpen(false);
    engineRef.current?.enterDayTransition(dayNumber, false, true);
  };

  const handleConfirmTransition = () => {
    setSummary(null);
    engineRef.current?.confirmTransition();
  };

  const handleNextChapter = () => {
    setSummary(null);
    engineRef.current?.nextChapter();
  };

  const handleRestart = () => {
    setSummary(null);
    engineRef.current?.restartChapter();
  };

  const handleReturnTitle = () => {
    setSummary(null);
    wasPlayingBeforeMapRef.current = false;
    setMapOpen(false);
    engineRef.current?.returnToTitle();
  };

  const handlePauseToggle = () => {
    engineRef.current?.togglePause();
  };

  const handleMuteToggle = () => {
    engineRef.current?.toggleMute();
  };

  const handleNarrationToggle = () => {
    engineRef.current?.toggleNarration();
  };

  const handleSpeak = (text: string) => {
    engineRef.current?.speakText(text);
  };

  return (
    <main className="fixed inset-0 w-screen h-screen overflow-hidden bg-[#18090E]">
      {/* Isolated sibling canvas mount so React HUD updates never remount the 60Hz viewport */}
      <div className="fixed inset-0 w-full h-full">
        <canvas
          ref={canvasRef}
          tabIndex={0}
          data-testid="game-canvas"
          aria-label="Genesis 56-Day Odyssey interactive biological game canvas"
          className="block w-full h-full outline-none cursor-crosshair"
        />
      </div>

      {hud.gameState === 'title' && (
        <TitleOverlay
          highestUnlocked={hud.highestUnlocked}
          completedDaysCount={hud.completedDays.length}
          bestScore={hud.bestScore}
          onStart={handleStartBriefing}
          onOpenDaysAtlas={openDaysAtlas}
          onOpenScript={() => setScriptOpen(true)}
        />
      )}

      {hud.gameState === 'transition' && (
        <TransitionOverlay
          chapterId={hud.chapterId}
          activeDayNumber={hud.activeDayNumber}
          narrationEnabled={hud.narrationEnabled}
          onBegin={handleConfirmTransition}
          onReplayVoice={handleSpeak}
          onToggleNarration={handleNarrationToggle}
          onOpenMap={openDaysAtlas}
          onReturnTitle={handleReturnTitle}
        />
      )}

      {hud.gameState === 'playing' && (
        <GameHud
          hud={hud}
          progressBarRef={progressBarRef}
          energyBarRef={energyBarRef}
          onPause={handlePauseToggle}
          onRestart={handleRestart}
          onToggleMute={handleMuteToggle}
          onToggleNarration={handleNarrationToggle}
          onOpenMap={openMap}
        />
      )}

      {!mapOpen && (
        <StatusModals
          gameState={hud.gameState}
          chapterId={hud.chapterId}
          activeDayNumber={hud.activeDayNumber}
          summary={summary}
          onResume={handlePauseToggle}
          onRestart={handleRestart}
          onNextChapter={handleNextChapter}
          onPlayAgainFromStart={() => handleStartBriefing(1)}
          onReturnTitle={handleReturnTitle}
          onSpeak={handleSpeak}
        />
      )}

      <JourneyMap
        isOpen={mapOpen}
        initialTab={mapInitialTab}
        currentChapterId={hud.chapterId}
        activeDayNumber={hud.activeDayNumber}
        completedDays={hud.completedDays}
        highestUnlocked={hud.highestUnlocked}
        onClose={closeMap}
        onLaunchChapter={handleStartBriefing}
        onLaunchDay={handleStartDayBriefing}
        onSpeak={handleSpeak}
        onOpenScript={() => setScriptOpen(true)}
      />

      <AudioScriptModal isOpen={scriptOpen} onClose={() => setScriptOpen(false)} />
    </main>
  );
}
