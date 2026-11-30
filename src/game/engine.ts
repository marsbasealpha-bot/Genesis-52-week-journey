import { BioAudioEngine } from './audio';
import { CHAPTERS, WORLD_H, WORLD_W } from './chapters';
import {
  createInitialSimulation,
  getChapterProgress,
  getEnergyMeter,
  getLiveObjective,
  getPhaseLabel,
  prepareChapterTransition,
  prepareDayTransition,
  startChapter,
  startDayMission,
  stepSimulation,
} from './logic';
import { ParticlePool } from './particles';
import { renderSimulation } from './renderer';
import type { ChapterId, GameState, HudSnapshot, InputSnapshot, RunSummary, SimulationState } from './types';

const STORAGE_BEST_KEY = 'genesis_odyssey_best_v2';
const STORAGE_UNLOCK_KEY = 'genesis_odyssey_unlocked_v2';
const STORAGE_DAYS_KEY = 'genesis_odyssey_days_v1';

export interface EngineCallbacks {
  onHudChange: (snapshot: HudSnapshot) => void;
  onRunEnd: (summary: RunSummary) => void;
  onProgressDomUpdate: (progressRatio: number, energyRatio: number) => void;
  onToggleMap: () => void;
}

export class GameEngine {
  private readonly canvas: HTMLCanvasElement;
  private readonly ctx: CanvasRenderingContext2D;
  private readonly callbacks: EngineCallbacks;
  private readonly particles = new ParticlePool();
  private readonly audio = new BioAudioEngine();
  private readonly state: SimulationState;

  private rafId: number | null = null;
  private lastTimestamp = 0;
  private resizeObserver: ResizeObserver | null = null;
  private rect: DOMRect = new DOMRect(0, 0, WORLD_W, WORLD_H);

  // Unified input hub: held + single-frame edge triggers + 0.12s action buffer
  private readonly keysHeld = new Set<string>();
  private actionBufferTimer = 0;
  private upJustPressed = false;
  private leftJustPressed = false;
  private rightJustPressed = false;
  private pointerWorldX = WORLD_W * 0.5;
  private pointerWorldY = WORLD_H * 0.5;
  private pointerActive = false;
  private pointerJustPressed = false;
  private lastHudSecond = -1;
  private needsStaticRedraw = true;
  private preserveScoreOnTransition = false;

  constructor(canvas: HTMLCanvasElement, callbacks: EngineCallbacks) {
    this.canvas = canvas;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('Could not initialize 2D canvas context');
    }
    this.ctx = ctx;
    this.callbacks = callbacks;

    const savedBest = this.readNumber(STORAGE_BEST_KEY, 0);
    const savedUnlocked = Math.min(6, Math.max(1, this.readNumber(STORAGE_UNLOCK_KEY, 1))) as ChapterId;
    const savedDays = this.readNumberArray(STORAGE_DAYS_KEY);
    this.state = createInitialSimulation(savedBest, savedUnlocked, savedDays);

    this.attachEvents();
    this.handleResize();
    this.syncBodyState();
    this.emitHud();
    this.startLoop();
  }

  private readNumber(key: string, fallback: number): number {
    try {
      const raw = window.localStorage.getItem(key);
      if (!raw) return fallback;
      const parsed = Number(raw);
      return Number.isFinite(parsed) ? parsed : fallback;
    } catch {
      return fallback;
    }
  }

  private readNumberArray(key: string): number[] {
    try {
      const raw = window.localStorage.getItem(key);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      if (!Array.isArray(parsed)) return [];
      return parsed.filter((n): n is number => typeof n === 'number' && Number.isInteger(n) && n >= 1 && n <= 56);
    } catch {
      return [];
    }
  }

  private persistProgress(): void {
    try {
      window.localStorage.setItem(STORAGE_BEST_KEY, String(this.state.bestScore));
      window.localStorage.setItem(STORAGE_UNLOCK_KEY, String(this.state.highestUnlocked));
      window.localStorage.setItem(STORAGE_DAYS_KEY, JSON.stringify(this.state.completedDays));
    } catch {
      // ignore storage errors
    }
  }

  private syncBodyState(): void {
    if (typeof document !== 'undefined') {
      document.body.dataset.state = this.state.gameState;
    }
  }

  // Enter rich video + zooming map + narrated audio description transition before playing!
  public enterTransition(chapterId: ChapterId = 1, preserveScore = false, fromUserGesture = true): void {
    if (fromUserGesture) {
      this.audio.unlock();
    }
    this.clearInputs();
    this.particles.clear();
    this.preserveScoreOnTransition = preserveScore;
    prepareChapterTransition(this.state, chapterId, preserveScore);
    this.audio.setAmbientPlaying(fromUserGesture);
    this.needsStaticRedraw = true;
    this.syncBodyState();
    this.emitHud();
    if (fromUserGesture) {
      this.audio.speak(CHAPTERS[chapterId].narrationScript, true);
    }
  }

  public enterDayTransition(dayNumber: number, preserveScore = false, fromUserGesture = true): void {
    if (fromUserGesture) {
      this.audio.unlock();
    }
    this.clearInputs();
    this.particles.clear();
    this.preserveScoreOnTransition = preserveScore;
    prepareDayTransition(this.state, dayNumber, preserveScore);
    this.audio.setAmbientPlaying(fromUserGesture);
    this.needsStaticRedraw = true;
    this.syncBodyState();
    this.emitHud();
    if (fromUserGesture) {
      this.audio.speak(CHAPTERS[this.state.chapterId].narrationScript, true);
    }
  }

  public confirmTransition(): void {
    this.audio.unlock();
    this.audio.stopNarration();
    if (this.state.activeDayNumber !== null) {
      this.startDayGame(this.state.activeDayNumber, this.preserveScoreOnTransition, true);
    } else {
      this.startNewGame(this.state.chapterId, this.preserveScoreOnTransition, true);
    }
  }

  public startNewGame(chapterId: ChapterId = 1, preserveScore = false, fromUserGesture = true): void {
    if (fromUserGesture) {
      this.audio.unlock();
    }
    this.clearInputs();
    this.particles.clear();
    startChapter(this.state, chapterId, preserveScore);
    this.audio.setAmbientPlaying(fromUserGesture);
    this.needsStaticRedraw = true;
    this.syncBodyState();
    this.blurActiveElement();
    this.canvas.focus();
    this.emitHud();
  }

  public startDayGame(dayNumber: number, preserveScore = false, fromUserGesture = true): void {
    if (fromUserGesture) {
      this.audio.unlock();
    }
    this.clearInputs();
    this.particles.clear();
    startDayMission(this.state, dayNumber, preserveScore);
    this.audio.setAmbientPlaying(fromUserGesture);
    this.needsStaticRedraw = true;
    this.syncBodyState();
    this.blurActiveElement();
    this.canvas.focus();
    this.emitHud();
  }

  public nextChapter(): void {
    if (this.state.activeDayNumber !== null) {
      const nextDay = Math.min(56, this.state.activeDayNumber + 1);
      this.enterDayTransition(nextDay, true, true);
      return;
    }
    const next = Math.min(6, this.state.chapterId + 1) as ChapterId;
    this.enterTransition(next, true, true);
  }

  public restartChapter(): void {
    if (this.state.activeDayNumber !== null) {
      this.startDayGame(this.state.activeDayNumber, false, true);
      return;
    }
    this.startNewGame(this.state.chapterId, false, true);
  }

  public returnToTitle(): void {
    this.clearInputs();
    this.particles.clear();
    this.audio.stopNarration();
    this.audio.setAmbientPlaying(false);
    this.state.gameState = 'title';
    this.state.outcome = null;
    this.needsStaticRedraw = true;
    this.syncBodyState();
    this.emitHud();
  }

  public togglePause(): void {
    if (this.state.gameState === 'playing') {
      this.clearInputs();
      this.state.gameState = 'paused';
      this.audio.setAmbientPlaying(false);
      this.audio.stopNarration();
      this.needsStaticRedraw = true;
      this.syncBodyState();
      this.emitHud();
    } else if (this.state.gameState === 'paused') {
      this.clearInputs();
      this.state.gameState = 'playing';
      this.audio.setAmbientPlaying(true);
      this.needsStaticRedraw = true;
      this.syncBodyState();
      this.blurActiveElement();
      this.canvas.focus();
      this.emitHud();
    }
  }

  public toggleMute(): void {
    const nextMuted = !this.audio.isMuted();
    this.audio.setMuted(nextMuted);
    this.emitHud();
  }

  public toggleNarration(): void {
    const next = !this.audio.isNarrationEnabled();
    this.audio.setNarrationEnabled(next);
    if (next && this.state.gameState === 'transition') {
      this.audio.speak(CHAPTERS[this.state.chapterId].narrationScript, true);
    }
    this.emitHud();
  }

  public speakText(text: string): void {
    this.audio.unlock();
    this.audio.speak(text, true);
  }

  public getState(): GameState {
    return this.state.gameState;
  }

  private blurActiveElement(): void {
    if (document.activeElement instanceof HTMLElement && document.activeElement !== this.canvas) {
      document.activeElement.blur();
    }
  }

  private clearInputs(): void {
    this.keysHeld.clear();
    this.actionBufferTimer = 0;
    this.upJustPressed = false;
    this.leftJustPressed = false;
    this.rightJustPressed = false;
    this.pointerJustPressed = false;
  }

  private screenToWorld(clientX: number, clientY: number): { x: number; y: number } {
    const r = this.rect;
    if (r.width <= 0 || r.height <= 0) {
      return { x: WORLD_W * 0.5, y: WORLD_H * 0.5 };
    }
    const scale = Math.min(r.width / WORLD_W, r.height / WORLD_H);
    const drawW = WORLD_W * scale;
    const drawH = WORLD_H * scale;
    const offX = (r.width - drawW) * 0.5;
    const offY = (r.height - drawH) * 0.5;
    const x = ((clientX - r.left - offX) / drawW) * WORLD_W;
    const y = ((clientY - r.top - offY) / drawH) * WORLD_H;
    return {
      x: Math.max(0, Math.min(WORLD_W, x)),
      y: Math.max(0, Math.min(WORLD_H, y)),
    };
  }

  private readonly onKeyDown = (e: KeyboardEvent): void => {
    const code = e.code;

    if (code === 'KeyM') {
      this.toggleMute();
      return;
    }

    if (code === 'KeyV') {
      this.toggleNarration();
      return;
    }

    if (code === 'Tab') {
      e.preventDefault();
      this.callbacks.onToggleMap();
      return;
    }

    if (this.state.gameState === 'title') {
      if (code === 'Enter' || code === 'Space') {
        e.preventDefault();
        this.enterTransition(1, false, true);
      }
      return;
    }

    if (this.state.gameState === 'transition') {
      if (code === 'Enter' || code === 'Space') {
        e.preventDefault();
        this.confirmTransition();
      }
      return;
    }

    if (code === 'Escape' || code === 'KeyP') {
      if (this.state.gameState === 'playing' || this.state.gameState === 'paused') {
        e.preventDefault();
        this.togglePause();
      }
      return;
    }

    if (code === 'KeyR' && (this.state.gameState === 'playing' || this.state.gameState === 'paused')) {
      e.preventDefault();
      this.restartChapter();
      return;
    }

    if (this.state.gameState !== 'playing') return;

    if (
      code === 'ArrowUp' ||
      code === 'ArrowDown' ||
      code === 'ArrowLeft' ||
      code === 'ArrowRight' ||
      code === 'Space'
    ) {
      e.preventDefault();
    }

    const wasHeld = this.keysHeld.has(code);
    this.keysHeld.add(code);
    if (
      code === 'KeyW' ||
      code === 'KeyA' ||
      code === 'KeyS' ||
      code === 'KeyD' ||
      code === 'ArrowUp' ||
      code === 'ArrowDown' ||
      code === 'ArrowLeft' ||
      code === 'ArrowRight'
    ) {
      this.pointerActive = false;
    }

    if (!wasHeld) {
      if (code === 'KeyW' || code === 'ArrowUp') this.upJustPressed = true;
      if (code === 'KeyA' || code === 'ArrowLeft') this.leftJustPressed = true;
      if (code === 'KeyD' || code === 'ArrowRight') this.rightJustPressed = true;
      if (code === 'Space' || code === 'Enter' || code === 'KeyE') {
        this.actionBufferTimer = 0.12;
        this.audio.unlock();
      }
    }
  };

  private readonly onKeyUp = (e: KeyboardEvent): void => {
    this.keysHeld.delete(e.code);
  };

  private readonly onPointerMove = (e: PointerEvent): void => {
    const pt = this.screenToWorld(e.clientX, e.clientY);
    this.pointerWorldX = pt.x;
    this.pointerWorldY = pt.y;
    if (this.state.gameState === 'playing') {
      this.pointerActive = true;
    }
  };

  private readonly onPointerDown = (e: PointerEvent): void => {
    if (e.button !== 0) return;
    const pt = this.screenToWorld(e.clientX, e.clientY);
    this.pointerWorldX = pt.x;
    this.pointerWorldY = pt.y;
    if (this.state.gameState === 'playing') {
      this.pointerActive = true;
      this.pointerJustPressed = true;
      this.actionBufferTimer = 0.12;
      this.audio.unlock();
    }
  };

  private readonly onBlur = (): void => {
    this.clearInputs();
  };

  private readonly onVisibilityChange = (): void => {
    if (document.hidden) {
      this.clearInputs();
    }
  };

  private handleResize(): void {
    const parent = this.canvas.parentElement;
    if (!parent) return;
    const r = parent.getBoundingClientRect();
    this.rect = r;
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    const w = Math.max(1, Math.floor(r.width * dpr));
    const h = Math.max(1, Math.floor(r.height * dpr));
    if (this.canvas.width !== w || this.canvas.height !== h) {
      this.canvas.width = w;
      this.canvas.height = h;
      this.needsStaticRedraw = true;
    }
  }

  private attachEvents(): void {
    window.addEventListener('keydown', this.onKeyDown, { passive: false });
    window.addEventListener('keyup', this.onKeyUp);
    window.addEventListener('blur', this.onBlur);
    document.addEventListener('visibilitychange', this.onVisibilityChange);
    this.canvas.addEventListener('pointermove', this.onPointerMove);
    this.canvas.addEventListener('pointerdown', this.onPointerDown);

    if (typeof ResizeObserver !== 'undefined' && this.canvas.parentElement) {
      this.resizeObserver = new ResizeObserver(() => this.handleResize());
      this.resizeObserver.observe(this.canvas.parentElement);
    } else {
      window.addEventListener('resize', () => this.handleResize());
    }
  }

  private emitHud(): void {
    const energy = getEnergyMeter(this.state);
    this.callbacks.onHudChange({
      gameState: this.state.gameState,
      outcome: this.state.outcome,
      chapterId: this.state.chapterId,
      activeDayNumber: this.state.activeDayNumber,
      completedDays: [...this.state.completedDays],
      highestUnlocked: this.state.highestUnlocked,
      score: this.state.score,
      bestScore: this.state.bestScore,
      combo: this.state.combo,
      integrity: this.state.integrity,
      maxIntegrity: this.state.maxIntegrity,
      phaseLabel: getPhaseLabel(this.state),
      objectiveText: getLiveObjective(this.state),
      milestoneText: this.state.milestoneText,
      energyLabel: energy.label,
      muted: this.audio.isMuted(),
      narrationEnabled: this.audio.isNarrationEnabled(),
      elapsedSeconds: Math.floor(this.state.chapterElapsed),
    });
  }

  private startLoop(): void {
    const tick = (now: number) => {
      if (this.lastTimestamp === 0) {
        this.lastTimestamp = now;
      }
      const rawDt = (now - this.lastTimestamp) / 1000;
      this.lastTimestamp = now;
      const dt = Math.min(Math.max(rawDt, 0), 0.05);

      const input: InputSnapshot = {
        up: this.keysHeld.has('KeyW') || this.keysHeld.has('ArrowUp'),
        down: this.keysHeld.has('KeyS') || this.keysHeld.has('ArrowDown'),
        left: this.keysHeld.has('KeyA') || this.keysHeld.has('ArrowLeft'),
        right: this.keysHeld.has('KeyD') || this.keysHeld.has('ArrowRight'),
        upJustPressed: this.upJustPressed,
        leftJustPressed: this.leftJustPressed,
        rightJustPressed: this.rightJustPressed,
        actionHeld: this.keysHeld.has('Space') || this.keysHeld.has('KeyE'),
        actionJustPressed: this.actionBufferTimer > 0,
        pointerX: this.pointerWorldX,
        pointerY: this.pointerWorldY,
        pointerActive: this.pointerActive,
        pointerJustPressed: this.pointerJustPressed,
      };

      this.actionBufferTimer = Math.max(0, this.actionBufferTimer - dt);
      if (input.actionJustPressed) {
        this.actionBufferTimer = 0;
      }
      this.upJustPressed = false;
      this.leftJustPressed = false;
      this.rightJustPressed = false;
      this.pointerJustPressed = false;

      const stepRes = stepSimulation(this.state, dt, input);
      if (stepRes.particles.length > 0) {
        this.particles.spawnBatch(stepRes.particles);
      }
      if (stepRes.sounds.length > 0) {
        this.audio.playBatch(stepRes.sounds);
      }
      if (stepRes.narration) {
        this.audio.speak(stepRes.narration, false);
      }
      if (this.state.gameState === 'playing') {
        this.particles.update(dt);
      }

      if (this.state.gameState === 'playing') {
        const prog = getChapterProgress(this.state) / 100;
        const energy = getEnergyMeter(this.state);
        this.callbacks.onProgressDomUpdate(prog, energy.ratio);
      }

      const sec = Math.floor(this.state.chapterElapsed);
      if (stepRes.hudDirty || (this.state.gameState === 'playing' && sec !== this.lastHudSecond)) {
        this.lastHudSecond = sec;
        this.syncBodyState();
        this.persistProgress();
        this.emitHud();
      }

      if (stepRes.summary) {
        this.audio.setAmbientPlaying(false);
        this.needsStaticRedraw = true;
        this.syncBodyState();
        this.persistProgress();
        this.callbacks.onRunEnd(stepRes.summary);
      }

      const isAnimated = this.state.gameState === 'playing' || this.state.gameState === 'title';
      if (isAnimated || this.needsStaticRedraw) {
        this.drawFrame();
        this.needsStaticRedraw = false;
      }
      this.rafId = window.requestAnimationFrame(tick);
    };
    this.rafId = window.requestAnimationFrame(tick);
  }

  private drawFrame(): void {
    const ctx = this.ctx;
    const cw = this.canvas.width;
    const ch = this.canvas.height;

    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = '#200A12';
    ctx.fillRect(0, 0, cw, ch);

    const scale = Math.min(cw / WORLD_W, ch / WORLD_H);
    const drawW = WORLD_W * scale;
    const drawH = WORLD_H * scale;
    const offX = (cw - drawW) * 0.5;
    const offY = (ch - drawH) * 0.5;

    ctx.translate(offX, offY);
    ctx.scale(scale, scale);

    renderSimulation(ctx, this.state, this.particles, this.pointerWorldX, this.pointerWorldY);
    ctx.restore();
  }

  public destroy(): void {
    if (this.rafId !== null) {
      window.cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    this.audio.destroy();
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    window.removeEventListener('blur', this.onBlur);
    document.removeEventListener('visibilitychange', this.onVisibilityChange);
    this.canvas.removeEventListener('pointermove', this.onPointerMove);
    this.canvas.removeEventListener('pointerdown', this.onPointerDown);
    this.resizeObserver?.disconnect();
  }
}
