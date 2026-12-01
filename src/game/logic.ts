import { CHAPTERS, WORLD_H, WORLD_W } from './chapters';
import { getOdysseyDay } from './days56';
import type {
  ActiveMoleculePiece,
  Chapter1State,
  Chapter2State,
  Chapter3State,
  Chapter4State,
  Chapter5State,
  Chapter6State,
  ChapterId,
  InputSnapshot,
  LockedMoleculeNode,
  MoleculeCellOffset,
  MoleculePieceKind,
  OrganKind,
  ParticleSpawn,
  RunSummary,
  SimulationState,
  SoundEvent,
  WebCell,
} from './types';
import {
  createWeek1GameState,
  getWeek1Energy,
  getWeek1Objective,
  getWeek1PhaseLabel,
  getWeek1Progress,
  isWeek1BespokeMode,
  stepWeek1Game,
} from './week1Games';
import {
  createWeek2GameState,
  getWeek2Energy,
  getWeek2Objective,
  getWeek2PhaseLabel,
  getWeek2Progress,
  isWeek2BespokeMode,
  stepWeek2Game,
} from './week2Games';
import {
  createWeek3GameState,
  getWeek3Energy,
  getWeek3Objective,
  getWeek3PhaseLabel,
  getWeek3Progress,
  isWeek3BespokeMode,
  stepWeek3Game,
} from './week3Games';
import {
  createWeek4GameState,
  getWeek4Energy,
  getWeek4Objective,
  getWeek4PhaseLabel,
  getWeek4Progress,
  isWeek4BespokeMode,
  stepWeek4Game,
} from './week4Games';
import {
  createWeek5GameState,
  getWeek5Energy,
  getWeek5Objective,
  getWeek5PhaseLabel,
  getWeek5Progress,
  isWeek5BespokeMode,
  stepWeek5Game,
} from './week5Games';
import {
  createWeek6GameState,
  getWeek6Energy,
  getWeek6Objective,
  getWeek6PhaseLabel,
  getWeek6Progress,
  isWeek6BespokeMode,
  stepWeek6Game,
} from './week6Games';
import {
  createWeek7GameState,
  getWeek7Energy,
  getWeek7Objective,
  getWeek7PhaseLabel,
  getWeek7Progress,
  isWeek7BespokeMode,
  stepWeek7Game,
} from './week7Games';
import {
  createWeek8GameState,
  getWeek8Energy,
  getWeek8Objective,
  getWeek8PhaseLabel,
  getWeek8Progress,
  isWeek8BespokeMode,
  stepWeek8Game,
} from './week8Games';

export interface StepOutput {
  sounds: SoundEvent[];
  particles: ParticleSpawn[];
  hudDirty: boolean;
  summary: RunSummary | null;
  narration: string | null;
}

export const MAX_INTEGRITY = 3;
export const OPENING_GRACE_SECONDS = 1.1; // brisk start while surviving the opening second without input
export const CH2_SHIELD_HALF_ARC = 0.34; // compact precision Zona Shield half-angle (~39 deg total width)

// Chapter 3 Molecular Tetris board constants
export const CH3_COLS = 8;
export const CH3_ROWS = 12;
export const CH3_CELL_SIZE = 44;
export const CH3_BOARD_X = WORLD_W * 0.5 - (CH3_COLS * CH3_CELL_SIZE) * 0.5 - 60;
export const CH3_BOARD_Y = WORLD_H * 0.5 - (CH3_ROWS * CH3_CELL_SIZE) * 0.5 + 16;

export interface MoleculeTemplate {
  kind: MoleculePieceKind;
  name: string;
  color: string;
  accentColor: string;
  cells: MoleculeCellOffset[];
}

export const MOLECULE_TEMPLATES: Record<MoleculePieceKind, MoleculeTemplate> = {
  nucleotide_i: {
    kind: 'nucleotide_i',
    name: 'A–T Base Bridge',
    color: '#67E8F9',
    accentColor: '#CFFAFE',
    cells: [
      { dx: -1, dy: 0, atomTag: 'A' },
      { dx: 0, dy: 0, atomTag: 'H' },
      { dx: 1, dy: 0, atomTag: 'T' },
      { dx: 2, dy: 0, atomTag: 'P' },
    ],
  },
  phospho_l: {
    kind: 'phospho_l',
    name: 'C–G Phospho Chain',
    color: '#34D399',
    accentColor: '#D1FAE5',
    cells: [
      { dx: -1, dy: 0, atomTag: 'C' },
      { dx: 0, dy: 0, atomTag: 'G' },
      { dx: 1, dy: 0, atomTag: 'P' },
      { dx: 1, dy: -1, atomTag: 'O' },
    ],
  },
  peptide_j: {
    kind: 'peptide_j',
    name: 'Peptide Fold Chain',
    color: '#F472B6',
    accentColor: '#FCE7F3',
    cells: [
      { dx: -1, dy: -1, atomTag: 'N' },
      { dx: -1, dy: 0, atomTag: 'C' },
      { dx: 0, dy: 0, atomTag: 'R' },
      { dx: 1, dy: 0, atomTag: 'O' },
    ],
  },
  lipid_t: {
    kind: 'lipid_t',
    name: 'Lipid Bilayer Complex',
    color: '#FBBF24',
    accentColor: '#FEF3C7',
    cells: [
      { dx: -1, dy: 0, atomTag: 'L' },
      { dx: 0, dy: 0, atomTag: 'P' },
      { dx: 1, dy: 0, atomTag: 'L' },
      { dx: 0, dy: -1, atomTag: 'H' },
    ],
  },
  helix_s: {
    kind: 'helix_s',
    name: 'Alpha-Helix Link',
    color: '#A78BFA',
    accentColor: '#EDE9FE',
    cells: [
      { dx: 0, dy: 0, atomTag: 'S' },
      { dx: 1, dy: 0, atomTag: 'N' },
      { dx: -1, dy: 1, atomTag: 'C' },
      { dx: 0, dy: 1, atomTag: 'H' },
    ],
  },
  ribose_z: {
    kind: 'ribose_z',
    name: 'Ribose Sugar Linker',
    color: '#FB7185',
    accentColor: '#FFE4E6',
    cells: [
      { dx: -1, dy: 0, atomTag: 'R' },
      { dx: 0, dy: 0, atomTag: 'O' },
      { dx: 0, dy: 1, atomTag: 'C' },
      { dx: 1, dy: 1, atomTag: 'P' },
    ],
  },
  hexose_o: {
    kind: 'hexose_o',
    name: 'Hexose Ring Cluster',
    color: '#F59E0B',
    accentColor: '#FEF9C3',
    cells: [
      { dx: 0, dy: 0, atomTag: 'C' },
      { dx: 1, dy: 0, atomTag: 'O' },
      { dx: 0, dy: 1, atomTag: 'H' },
      { dx: 1, dy: 1, atomTag: 'C' },
    ],
  },
};

const PIECE_KINDS: MoleculePieceKind[] = [
  'nucleotide_i',
  'phospho_l',
  'peptide_j',
  'lipid_t',
  'helix_s',
  'ribose_z',
  'hexose_o',
];

export function createMoleculePiece(kind: MoleculePieceKind): ActiveMoleculePiece {
  const tpl = MOLECULE_TEMPLATES[kind];
  return {
    kind: tpl.kind,
    name: tpl.name,
    color: tpl.color,
    accentColor: tpl.accentColor,
    x: Math.floor(CH3_COLS / 2) - 1,
    y: 1,
    cells: tpl.cells.map((c) => ({ ...c })),
  };
}

function randomPieceKind(): MoleculePieceKind {
  return PIECE_KINDS[Math.floor(Math.random() * PIECE_KINDS.length)];
}

export function canPlaceMolecule(
  grid: Array<Array<LockedMoleculeNode | null>>,
  cells: MoleculeCellOffset[],
  originX: number,
  originY: number
): boolean {
  for (let i = 0; i < cells.length; i++) {
    const gx = originX + cells[i].dx;
    const gy = originY + cells[i].dy;
    if (gx < 0 || gx >= CH3_COLS || gy >= CH3_ROWS) return false;
    if (gy >= 0 && grid[gy][gx] !== null) return false;
  }
  return true;
}

export function getMoleculeGhostY(
  grid: Array<Array<LockedMoleculeNode | null>>,
  piece: ActiveMoleculePiece
): number {
  let y = piece.y;
  while (canPlaceMolecule(grid, piece.cells, piece.x, y + 1)) {
    y++;
  }
  return y;
}

export function rotateMoleculeCells(cells: MoleculeCellOffset[]): MoleculeCellOffset[] {
  return cells.map((c) => ({
    dx: -c.dy || 0,
    dy: c.dx || 0,
    atomTag: c.atomTag,
  }));
}

// Finger bone ray definitions for Chapter 6
export interface FingerRay {
  baseX: number;
  baseY: number;
  tipX: number;
  tipY: number;
  width: number;
}

export const CH6_HAND_CENTER_X = WORLD_W * 0.5;
export const CH6_HAND_CENTER_Y = WORLD_H * 0.58;

export const CH6_FINGER_RAYS: FingerRay[] = [
  { baseX: CH6_HAND_CENTER_X - 115, baseY: CH6_HAND_CENTER_Y + 35, tipX: CH6_HAND_CENTER_X - 215, tipY: CH6_HAND_CENTER_Y - 75, width: 28 },
  { baseX: CH6_HAND_CENTER_X - 65, baseY: CH6_HAND_CENTER_Y - 15, tipX: CH6_HAND_CENTER_X - 108, tipY: CH6_HAND_CENTER_Y - 215, width: 24 },
  { baseX: CH6_HAND_CENTER_X - 4, baseY: CH6_HAND_CENTER_Y - 28, tipX: CH6_HAND_CENTER_X - 2, tipY: CH6_HAND_CENTER_Y - 245, width: 24 },
  { baseX: CH6_HAND_CENTER_X + 56, baseY: CH6_HAND_CENTER_Y - 15, tipX: CH6_HAND_CENTER_X + 94, tipY: CH6_HAND_CENTER_Y - 218, width: 24 },
  { baseX: CH6_HAND_CENTER_X + 106, baseY: CH6_HAND_CENTER_Y + 18, tipX: CH6_HAND_CENTER_X + 186, tipY: CH6_HAND_CENTER_Y - 138, width: 22 },
];

export function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

export function normalizeAngle(angle: number): number {
  let a = angle % (Math.PI * 2);
  if (a < -Math.PI) a += Math.PI * 2;
  if (a > Math.PI) a -= Math.PI * 2;
  return a;
}

export function angleDiff(a: number, b: number): number {
  return Math.abs(normalizeAngle(a - b));
}

export function distToSegment(px: number, py: number, x1: number, y1: number, x2: number, y2: number): number {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const lenSq = dx * dx + dy * dy;
  if (lenSq === 0) return Math.hypot(px - x1, py - y1);
  const t = clamp(((px - x1) * dx + (py - y1) * dy) / lenSq, 0, 1);
  return Math.hypot(px - (x1 + t * dx), py - (y1 + t * dy));
}

function createCh1State(): Chapter1State {
  return {
    playerX: 210,
    playerY: WORLD_H * 0.5,
    vx: 0,
    vy: 0,
    tailPhase: 0,
    distance: 0,
    targetDistance: 23500, // 1m15s–1m40s voyage (strictly 1 min min, 2 min max)
    surgeEnergy: 100,
    surgeActiveTimer: 0,
    invulnTimer: 0,
    spawnTimer: 1.25,
    pickupTimer: 1.4,
    companions: 2,
    threats: [],
    pickups: [
      { id: 1, x: 590, y: WORLD_H * 0.43, vx: -195, radius: 16, kind: 'atp', collected: false },
      { id: 2, x: 860, y: WORLD_H * 0.58, vx: -195, radius: 16, kind: 'atp', collected: false },
    ],
    scrollOffset: 0,
  };
}

function createCh2State(): Chapter2State {
  const junoAngles = [0.15, 0.94, 1.72, 2.51, -2.99, -2.2, -1.42, -0.63]; // 8 rotating JUNO receptors for a longer Stage 1
  return {
    phase: 'docking',
    playerAngle: Math.PI,
    playerRadius: 235,
    junoAngles,
    junoLocked: junoAngles.map(() => false),
    locksCompleted: 0,
    oocyteRotation: 0,
    dockCooldown: 0,
    fusionTimer: 0,
    shieldProgress: 0,
    shieldWaveRadius: 0,
    pulseCooldown: 0,
    invulnTimer: 0,
    rivalSpawnTimer: 0.9,
    rivals: [],
  };
}

function createEmptyMoleculeGrid(): Array<Array<LockedMoleculeNode | null>> {
  const grid: Array<Array<LockedMoleculeNode | null>> = [];
  for (let r = 0; r < CH3_ROWS; r++) {
    grid.push(new Array<LockedMoleculeNode | null>(CH3_COLS).fill(null));
  }
  return grid;
}

function createCh3State(): Chapter3State {
  const grid = createEmptyMoleculeGrid();
  // Seed a partial bottom base-pair scaffold with two open gaps so players immediately feel locking pieces click in!
  const seedCols = [0, 1, 2, 5, 6, 7];
  for (let i = 0; i < seedCols.length; i++) {
    const col = seedCols[i];
    grid[CH3_ROWS - 1][col] = {
      kind: 'nucleotide_i',
      color: i % 2 === 0 ? '#34D399' : '#67E8F9',
      accentColor: '#E0F2FE',
      atomTag: i % 2 === 0 ? 'G' : 'C',
      flash: 0,
    };
  }
  return {
    phase: 'molecular_tetris',
    cols: CH3_COLS,
    rows: CH3_ROWS,
    grid,
    activePiece: createMoleculePiece('lipid_t'),
    nextKind: 'nucleotide_i',
    dropTimer: 0,
    dropInterval: 0.56,
    moveRepeatTimer: 0,
    linesCleared: 0,
    linesRequired: 5,
    cellCount: 2,
    strandFlashTimer: 0,
    blastocystX: 235,
    blastocystY: WORLD_H * 0.5,
    hcgLevel: 0,
    aimAngle: 0,
    fireCooldown: 0,
    invulnTimer: 0,
    spawnTimer: 0.85,
    hazards: [],
    molecules: [],
    luteumX: WORLD_W - 185,
    luteumY: WORLD_H * 0.5,
  };
}

function createCh4State(): Chapter4State {
  const count = 10;
  const startY = 124;
  const endY = WORLD_H - 118;
  const nodes = [];
  for (let i = 0; i < count; i++) {
    nodes.push({
      id: i + 1,
      y: startY + (i / (count - 1)) * (endY - startY),
      gap: 0.88,
      pulsePhase: i * 0.85,
      zipped: false,
      flash: 0,
    });
  }
  return {
    phase: 'neural_zip',
    cursorX: WORLD_W * 0.5,
    cursorY: nodes[4].y,
    nodes,
    misfoldSpores: [],
    sporeSpawnTimer: 1.4,
    zippedCount: 0,
    activeNodeIndex: 4,
    zipCooldown: 0,
    beatPrepTimer: 0,
    beatRingRadius: 232,
    targetRadius: 92,
    beatsSynced: 0,
    beatsRequired: 6,
    heartScale: 1,
    beatWindowOpen: false,
    beatCooldown: 0,
    invulnTimer: 0,
  };
}

export function getSomitePosition(index: number, total = 8): { x: number; y: number } {
  const frac = total > 1 ? clamp(index / (total - 1), 0, 1) : 0.5;
  const ang = -Math.PI * 0.62 - frac * Math.PI * 0.85;
  return {
    x: WORLD_W * 0.54 + Math.cos(ang) * 205,
    y: WORLD_H * 0.5 + Math.sin(ang) * 215,
  };
}

function createCh5State(): Chapter5State {
  const somiteCount = 8;
  return {
    phase: 'morphogens',
    guideX: WORLD_W * 0.44,
    guideY: WORLD_H * 0.52,
    vx: 0,
    vy: 0,
    pulseEnergy: 100,
    pulseWaveTimer: 0,
    organs: [
      { kind: 'brain', label: 'Brain Vesicles', x: WORLD_W * 0.52, y: 178, progress: 0, pulse: 0 },
      { kind: 'optic', label: 'Optic & Otic Buds', x: WORLD_W * 0.67, y: 268, progress: 0, pulse: 0 },
      { kind: 'heart', label: '4-Chamber Heart', x: WORLD_W * 0.56, y: 405, progress: 0, pulse: 0 },
      { kind: 'limb', label: 'Limb & Liver Buds', x: WORLD_W * 0.41, y: 525, progress: 0, pulse: 0 },
    ],
    orbs: [
      {
        id: 21,
        x: 230,
        y: 350,
        vx: 85,
        vy: -40,
        targetOrgan: 'brain',
        radius: 17,
        color: '#FCD34D',
        carried: false,
      },
      {
        id: 22,
        x: 260,
        y: 445,
        vx: 80,
        vy: 15,
        targetOrgan: 'heart',
        radius: 17,
        color: '#FB7185',
        carried: false,
      },
    ],
    radicals: [
      {
        id: 31,
        kind: 'drifter',
        x: WORLD_W - 140,
        y: 250,
        vx: -145,
        vy: 60,
        radius: 20,
        telegraph: 0,
        koTimer: 0,
      },
    ],
    orbSpawnTimer: 1.5,
    radicalSpawnTimer: 1.55,
    invulnTimer: 0,
    somiteGlow: 0,
    somitePrepTimer: 0,
    somiteLocked: new Array<boolean>(somiteCount).fill(false),
    somiteLockedCount: 0,
    somiteRequired: somiteCount,
    somiteTargetIndex: 0,
    somiteWavePos: 0,
    somiteWaveDir: 1,
    somiteWindowOpen: false,
    somiteCooldown: 0,
    somiteHeartPulse: 0,
  };
}

function createCh6State(): Chapter6State {
  const webCells: WebCell[] = [];
  let id = 100;
  for (let slot = 0; slot < 4; slot++) {
    const rA = CH6_FINGER_RAYS[slot];
    const rB = CH6_FINGER_RAYS[slot + 1];
    for (let depth = 0; depth < 3; depth++) {
      const f = 0.42 + depth * 0.22;
      const ax = rA.baseX + (rA.tipX - rA.baseX) * f;
      const ay = rA.baseY + (rA.tipY - rA.baseY) * f;
      const bx = rB.baseX + (rB.tipX - rB.baseX) * f;
      const by = rB.baseY + (rB.tipY - rB.baseY) * f;
      webCells.push({
        id: id++,
        x: (ax + bx) * 0.5,
        y: (ay + by) * 0.5,
        radius: 16.5 - depth * 1.4,
        slotIndex: slot,
        alive: true,
        dissolveTimer: 0,
        pulsePhase: slot * 1.1 + depth * 0.8,
      });
    }
  }
  return {
    phase: 'apoptosis',
    reticleX: CH6_HAND_CENTER_X,
    reticleY: CH6_HAND_CENTER_Y - 120,
    webCells,
    stressSpores: [],
    sporeSpawnTimer: 1.4,
    sculptedCount: 0,
    totalWebCells: webCells.length,
    sculptCooldown: 0,
    boneWarningFlash: 0,
    prepTimer: 0,
    awakeningRing: 232,
    awakeningBeats: 0,
    awakeningRequired: 6,
    fetalGlow: 0,
    tailRegression: 1,
    invulnTimer: 0,
  };
}

export function createInitialSimulation(
  bestScore = 0,
  highestUnlocked: ChapterId = 1,
  completedDays: number[] = []
): SimulationState {
  return {
    gameState: 'title',
    outcome: null,
    chapterId: 1,
    activeDayNumber: null,
    completedDays: [...completedDays],
    daySpeedScale: 1,
    highestUnlocked,
    score: 0,
    bestScore,
    combo: 0,
    integrity: MAX_INTEGRITY,
    maxIntegrity: MAX_INTEGRITY,
    elapsedSeconds: 0,
    chapterElapsed: 0,
    graceTimer: OPENING_GRACE_SECONDS,
    hitstopTimer: 0,
    trauma: 0,
    hurtFlash: 0,
    pendingDefeatTimer: 0,
    milestoneText: null,
    milestoneTimer: 0,
    milestonesReached: 0,
    pendingNarration: null,
    nextEntityId: 500,
    titleTime: 0,
    week1: null,
    week2: null,
    week3: null,
    week4: null,
    week5: null,
    week6: null,
    week7: null,
    week8: null,
    ch1: createCh1State(),
    ch2: createCh2State(),
    ch3: createCh3State(),
    ch4: createCh4State(),
    ch5: createCh5State(),
    ch6: createCh6State(),
  };
}

export function prepareChapterTransition(state: SimulationState, chapterId: ChapterId, preserveScore = false): void {
  state.gameState = 'transition';
  state.outcome = null;
  state.chapterId = chapterId;
  state.activeDayNumber = null;
  state.daySpeedScale = 1;
  state.week1 = null;
  state.week2 = null;
  state.week3 = null;
  state.week4 = null;
  state.week5 = null;
  state.week6 = null;
  state.week7 = null;
  state.week8 = null;
  if (!preserveScore) {
    state.score = 0;
    state.elapsedSeconds = 0;
    state.milestonesReached = 0;
  }
  state.combo = 0;
  state.integrity = MAX_INTEGRITY;
  state.chapterElapsed = 0;
  state.graceTimer = OPENING_GRACE_SECONDS;
  state.hitstopTimer = 0;
  state.trauma = 0;
  state.hurtFlash = 0;
  state.pendingDefeatTimer = 0;
  state.pendingNarration = CHAPTERS[chapterId].narrationScript;

  state.ch1 = createCh1State();
  state.ch2 = createCh2State();
  state.ch3 = createCh3State();
  state.ch4 = createCh4State();
  state.ch5 = createCh5State();
  state.ch6 = createCh6State();
}

export function prepareDayTransition(state: SimulationState, dayNumber: number, preserveScore = false): void {
  const day = getOdysseyDay(dayNumber);
  prepareChapterTransition(state, day.chapterId, preserveScore);
  state.activeDayNumber = day.day;
  state.daySpeedScale = day.mission.speedScale;
  applyDayMissionConfig(state, day.day);
}

function applyDayMissionConfig(state: SimulationState, dayNumber: number): void {
  const day = getOdysseyDay(dayNumber);
  const m = day.mission;
  if (isWeek1BespokeMode(m.mode)) {
    state.week1 = createWeek1GameState(m.mode, m.targetValue);
    state.week2 = null;
    state.week3 = null;
    state.week4 = null;
    state.week5 = null;
    state.week6 = null;
    state.week7 = null;
    state.week8 = null;
    return;
  }
  if (isWeek2BespokeMode(m.mode)) {
    state.week2 = createWeek2GameState(m.mode, m.targetValue);
    state.week1 = null;
    state.week3 = null;
    state.week4 = null;
    state.week5 = null;
    state.week6 = null;
    state.week7 = null;
    state.week8 = null;
    return;
  }
  if (isWeek3BespokeMode(m.mode)) {
    state.week3 = createWeek3GameState(m.mode, m.targetValue);
    state.week1 = null;
    state.week2 = null;
    state.week4 = null;
    state.week5 = null;
    state.week6 = null;
    state.week7 = null;
    state.week8 = null;
    return;
  }
  if (isWeek4BespokeMode(m.mode)) {
    state.week4 = createWeek4GameState(m.mode, m.targetValue);
    state.week1 = null;
    state.week2 = null;
    state.week3 = null;
    state.week5 = null;
    state.week6 = null;
    state.week7 = null;
    state.week8 = null;
    return;
  }
  if (isWeek5BespokeMode(m.mode)) {
    state.week5 = createWeek5GameState(m.mode, m.targetValue);
    state.week1 = null;
    state.week2 = null;
    state.week3 = null;
    state.week4 = null;
    state.week6 = null;
    state.week7 = null;
    state.week8 = null;
    return;
  }
  if (isWeek6BespokeMode(m.mode)) {
    state.week6 = createWeek6GameState(m.mode, m.targetValue);
    state.week1 = null;
    state.week2 = null;
    state.week3 = null;
    state.week4 = null;
    state.week5 = null;
    state.week7 = null;
    state.week8 = null;
    return;
  }
  if (isWeek7BespokeMode(m.mode)) {
    state.week7 = createWeek7GameState(m.mode, m.targetValue);
    state.week1 = null;
    state.week2 = null;
    state.week3 = null;
    state.week4 = null;
    state.week5 = null;
    state.week6 = null;
    state.week8 = null;
    return;
  }
  if (isWeek8BespokeMode(m.mode)) {
    state.week8 = createWeek8GameState(m.mode, m.targetValue);
    state.week1 = null;
    state.week2 = null;
    state.week3 = null;
    state.week4 = null;
    state.week5 = null;
    state.week6 = null;
    state.week7 = null;
    return;
  }
  state.week1 = null;
  state.week2 = null;
  state.week3 = null;
  state.week4 = null;
  state.week5 = null;
  state.week6 = null;
  state.week7 = null;
  state.week8 = null;
  switch (m.mode) {
    case 'ch1_voyage':
      state.ch1.targetDistance = m.targetValue;
      break;
    case 'ch2_docking':
      state.ch2.junoAngles = state.ch2.junoAngles.slice(0, clamp(m.targetValue, 2, 8));
      state.ch2.junoLocked = state.ch2.junoAngles.map(() => false);
      break;
    case 'ch2_zona':
      state.ch2.phase = 'zona_shield';
      state.ch2.locksCompleted = state.ch2.junoAngles.length;
      state.ch2.junoLocked = state.ch2.junoAngles.map(() => true);
      state.ch2.shieldProgress = 0;
      break;
    case 'ch3_tetris':
      state.ch3.phase = 'molecular_tetris';
      state.ch3.linesRequired = clamp(m.targetValue, 2, 5);
      state.ch3.dropInterval = clamp(0.56 / m.speedScale, 0.34, 0.6);
      break;
    case 'ch3_hcg':
      state.ch3.phase = 'hcg_signal';
      state.ch3.linesCleared = state.ch3.linesRequired;
      state.ch3.hcgLevel = Math.max(0, 100 - m.targetValue);
      break;
    case 'ch4_zipper': {
      const count = clamp(m.targetValue, 6, 10);
      const startY = 124;
      const endY = WORLD_H - 118;
      state.ch4.nodes = [];
      for (let i = 0; i < count; i++) {
        state.ch4.nodes.push({
          id: i + 1,
          y: startY + (i / (count - 1)) * (endY - startY),
          gap: 0.88,
          pulsePhase: i * 0.85,
          zipped: false,
          flash: 0,
        });
      }
      state.ch4.activeNodeIndex = Math.floor((count - 1) / 2);
      state.ch4.cursorY = state.ch4.nodes[state.ch4.activeNodeIndex].y;
      break;
    }
    case 'ch4_heart':
      state.ch4.phase = 'first_beat';
      state.ch4.zippedCount = state.ch4.nodes.length;
      state.ch4.beatsRequired = clamp(m.targetValue, 4, 7);
      state.ch4.beatPrepTimer = 3.2;
      state.ch4.beatRingRadius = 232;
      break;
    case 'ch5_organs': {
      state.ch5.phase = 'morphogens';
      const startBoost = clamp(100 - m.targetValue, 0, 40);
      for (const o of state.ch5.organs) {
        o.progress = startBoost;
      }
      break;
    }
    case 'ch5_somites': {
      const req = clamp(m.targetValue, 5, 8);
      state.ch5.phase = 'somite_lock';
      for (const o of state.ch5.organs) {
        o.progress = 100;
      }
      state.ch5.orbs = [];
      state.ch5.radicals = [];
      state.ch5.somiteRequired = req;
      state.ch5.somiteLocked = new Array<boolean>(req).fill(false);
      state.ch5.somiteLockedCount = 0;
      state.ch5.somiteTargetIndex = 0;
      state.ch5.somitePrepTimer = 2.8;
      state.ch5.somiteWavePos = 0;
      state.ch5.somiteWaveDir = 1;
      break;
    }
    case 'ch6_apoptosis': {
      const targetCells = clamp(m.targetValue, 6, 12);
      for (let i = targetCells; i < state.ch6.webCells.length; i++) {
        state.ch6.webCells[i].alive = false;
        state.ch6.sculptedCount += 1;
      }
      break;
    }
    case 'ch6_awakening':
      state.ch6.phase = 'awakening';
      state.ch6.sculptedCount = state.ch6.totalWebCells;
      state.ch6.awakeningRequired = clamp(m.targetValue, 4, 7);
      state.ch6.prepTimer = 3.2;
      state.ch6.awakeningRing = 232;
      break;
  }
}

export function startChapter(state: SimulationState, chapterId: ChapterId, preserveScore = false): void {
  prepareChapterTransition(state, chapterId, preserveScore);
  state.gameState = 'playing';
  const openingMilestones: Record<ChapterId, string> = {
    1: 'Ovulation Complete — Navigate the Fallopian Channel to the Ampulla!',
    2: 'Ampulla Reached — Pair IZUMO1 with All 8 Golden JUNO Receptors',
    3: 'Molecular Assembly — Lock Organic Building Shapes into 5 Strands',
    4: 'Week 4 Neurulation — Zip the Active Glowing Neural Crest & Dodge Misfold Spores',
    5: 'Weeks 5–6 Organogenesis — Part 1: Nourish All Four Organ Primordia',
    6: 'Week 8 Morphogenesis — Carve Interdigital Webbing Without Striking Bone',
  };
  state.milestoneText = openingMilestones[chapterId];
  state.milestoneTimer = 2.8;
  state.pendingNarration = null;
}

export function startDayMission(state: SimulationState, dayNumber: number, preserveScore = false): void {
  const day = getOdysseyDay(dayNumber);
  prepareDayTransition(state, day.day, preserveScore);
  state.gameState = 'playing';
  state.milestoneText = `Day ${day.day}: ${day.title} — ${day.mission.objectiveHint}`;
  state.milestoneTimer = 3.2;
  state.pendingNarration = null;
}

export function getChapterProgress(state: SimulationState): number {
  if (state.week1) return getWeek1Progress(state.week1);
  if (state.week2) return getWeek2Progress(state.week2);
  if (state.week3) return getWeek3Progress(state.week3);
  if (state.week4) return getWeek4Progress(state.week4);
  if (state.week5) return getWeek5Progress(state.week5);
  if (state.week6) return getWeek6Progress(state.week6);
  if (state.week7) return getWeek7Progress(state.week7);
  if (state.week8) return getWeek8Progress(state.week8);
  switch (state.chapterId) {
    case 1:
      return clamp((state.ch1.distance / state.ch1.targetDistance) * 100, 0, 100);
    case 2: {
      if (state.ch2.phase === 'docking') return (state.ch2.locksCompleted / state.ch2.junoAngles.length) * 50;
      if (state.ch2.phase === 'fusion') return 55;
      return clamp(55 + state.ch2.shieldProgress * 0.45, 0, 100);
    }
    case 3: {
      if (state.ch3.phase === 'molecular_tetris') {
        return clamp((state.ch3.linesCleared / state.ch3.linesRequired) * 55, 0, 55);
      }
      return clamp(55 + state.ch3.hcgLevel * 0.45, 0, 100);
    }
    case 4: {
      if (state.ch4.phase === 'neural_zip') {
        return clamp((state.ch4.zippedCount / state.ch4.nodes.length) * 58, 0, 58);
      }
      return clamp(58 + (state.ch4.beatsSynced / state.ch4.beatsRequired) * 42, 0, 100);
    }
    case 5: {
      if (state.ch5.phase === 'morphogens') {
        const sum = state.ch5.organs.reduce((acc, o) => acc + o.progress, 0);
        return clamp((sum / state.ch5.organs.length) * 0.55, 0, 55);
      }
      return clamp(55 + (state.ch5.somiteLockedCount / state.ch5.somiteRequired) * 45, 0, 100);
    }
    case 6: {
      if (state.ch6.phase === 'apoptosis') {
        return clamp((state.ch6.sculptedCount / state.ch6.totalWebCells) * 62, 0, 62);
      }
      return clamp(62 + (state.ch6.awakeningBeats / state.ch6.awakeningRequired) * 38, 0, 100);
    }
  }
}

export function getEnergyMeter(state: SimulationState): { ratio: number; label: string } {
  if (state.week1) return getWeek1Energy(state.week1);
  if (state.week2) return getWeek2Energy(state.week2);
  if (state.week3) return getWeek3Energy(state.week3);
  if (state.week4) return getWeek4Energy(state.week4);
  if (state.week5) return getWeek5Energy(state.week5);
  if (state.week6) return getWeek6Energy(state.week6);
  if (state.week7) return getWeek7Energy(state.week7);
  if (state.week8) return getWeek8Energy(state.week8);
  switch (state.chapterId) {
    case 1:
      return { ratio: clamp(state.ch1.surgeEnergy / 100, 0, 1), label: 'Flagellar Surge' };
    case 2:
      return state.ch2.phase === 'zona_shield'
        ? { ratio: clamp(1 - state.ch2.pulseCooldown / 0.42, 0, 1), label: 'Cortical Shield' }
        : { ratio: clamp(1 - state.ch2.dockCooldown / 0.36, 0, 1), label: 'IZUMO1 Latch' };
    case 3:
      return state.ch3.phase === 'hcg_signal'
        ? { ratio: clamp(state.ch3.hcgLevel / 100, 0, 1), label: 'Rising hCG' }
        : { ratio: clamp(state.ch3.linesCleared / state.ch3.linesRequired, 0, 1), label: 'Strands Locked' };
    case 4:
      return state.ch4.phase === 'neural_zip'
        ? { ratio: clamp(state.ch4.zippedCount / state.ch4.nodes.length, 0, 1), label: 'Neural Seal' }
        : { ratio: clamp(state.ch4.beatsSynced / state.ch4.beatsRequired, 0, 1), label: 'Heart Rhythm' };
    case 5:
      return state.ch5.phase === 'morphogens'
        ? { ratio: clamp(state.ch5.pulseEnergy / 100, 0, 1), label: 'Morphogen Pulse' }
        : { ratio: clamp(state.ch5.somiteLockedCount / state.ch5.somiteRequired, 0, 1), label: 'Somite Spine' };
    case 6:
      return state.ch6.phase === 'apoptosis'
        ? { ratio: clamp(state.ch6.sculptedCount / state.ch6.totalWebCells, 0, 1), label: 'Digital Sculpt' }
        : { ratio: clamp(state.ch6.awakeningBeats / state.ch6.awakeningRequired, 0, 1), label: 'Fetal Rhythm' };
  }
}

export function getPhaseLabel(state: SimulationState): string {
  if (state.week1 && state.activeDayNumber) {
    return getWeek1PhaseLabel(state.activeDayNumber, state.week1);
  }
  if (state.week2 && state.activeDayNumber) {
    return getWeek2PhaseLabel(state.activeDayNumber, state.week2);
  }
  if (state.week3 && state.activeDayNumber) {
    return getWeek3PhaseLabel(state.activeDayNumber, state.week3);
  }
  if (state.week4 && state.activeDayNumber) {
    return getWeek4PhaseLabel(state.activeDayNumber, state.week4);
  }
  if (state.week5 && state.activeDayNumber) {
    return getWeek5PhaseLabel(state.activeDayNumber, state.week5);
  }
  if (state.week6 && state.activeDayNumber) {
    return getWeek6PhaseLabel(state.activeDayNumber, state.week6);
  }
  if (state.week7 && state.activeDayNumber) {
    return getWeek7PhaseLabel(state.activeDayNumber, state.week7);
  }
  if (state.week8 && state.activeDayNumber) {
    return getWeek8PhaseLabel(state.activeDayNumber, state.week8);
  }
  const dayPrefix = state.activeDayNumber ? `Day ${state.activeDayNumber} · ` : '';
  switch (state.chapterId) {
    case 1:
      return (
        dayPrefix +
        (state.ch1.distance > state.ch1.targetDistance * 0.72
          ? 'Approaching Ampulla'
          : 'Fallopian Channel')
      );
    case 2:
      if (state.ch2.phase === 'docking') {
        return `${dayPrefix}IZUMO1–JUNO Pairing (${state.ch2.locksCompleted}/${state.ch2.junoAngles.length})`;
      }
      if (state.ch2.phase === 'fusion') return `${dayPrefix}Genetic Helix Fusion`;
      return `${dayPrefix}Zona Pellucida Seal`;
    case 3:
      return state.ch3.phase === 'molecular_tetris'
        ? `${dayPrefix}Molecular Assembly (${state.ch3.linesCleared}/${state.ch3.linesRequired} Strands)`
        : `${dayPrefix}hCG Biomarker Broadcast`;
    case 4:
      return state.ch4.phase === 'neural_zip'
        ? `${dayPrefix}Neural Tube Closure (${state.ch4.zippedCount}/${state.ch4.nodes.length})`
        : `${dayPrefix}Primitive Heartbeat (${state.ch4.beatsSynced}/${state.ch4.beatsRequired})`;
    case 5: {
      if (state.ch5.phase === 'somite_lock') {
        return `${dayPrefix}Somite Spine Alignment (${state.ch5.somiteLockedCount}/${state.ch5.somiteRequired})`;
      }
      const done = state.ch5.organs.filter((o) => o.progress >= 100).length;
      return `${dayPrefix}Organ Primordia (${done}/4 Complete)`;
    }
    case 6:
      return state.ch6.phase === 'apoptosis'
        ? `${dayPrefix}Apoptosis Sculpting (${state.ch6.sculptedCount}/${state.ch6.totalWebCells})`
        : `${dayPrefix}Fetal Awakening (${state.ch6.awakeningBeats}/${state.ch6.awakeningRequired})`;
  }
}

export function getLiveObjective(state: SimulationState): string {
  if (state.week1) return getWeek1Objective(state.week1);
  if (state.week2) return getWeek2Objective(state.week2);
  if (state.week3) return getWeek3Objective(state.week3);
  if (state.week4) return getWeek4Objective(state.week4);
  if (state.week5) return getWeek5Objective(state.week5);
  if (state.week6) return getWeek6Objective(state.week6);
  if (state.week7) return getWeek7Objective(state.week7);
  if (state.week8) return getWeek8Objective(state.week8);
  switch (state.chapterId) {
    case 1:
      return CHAPTERS[1].objective;
    case 2:
      if (state.ch2.phase === 'docking') {
        return 'Orbit onto a glowing golden JUNO arc & press Space/Click while avoiding rivals';
      }
      if (state.ch2.phase === 'fusion') {
        return 'DNA double helices uniting — prepare the cortical barrier';
      }
      return 'Pulse Space/Click as rival swimmers approach to seal the crystalline zona barrier';
    case 3:
      return state.ch3.phase === 'molecular_tetris'
        ? `A/D Move · W/Up Rotate · S Drop · Space Snap — Lock ${state.ch3.linesRequired} complete molecular strands!`
        : 'W/S Dodge · Mouse Aim & Space/Click — Track the moving Corpus Luteum & break violet barrier spores';
    case 4:
      return state.ch4.phase === 'neural_zip'
        ? 'Dodge purple spores · Target ONLY the glowing active node & press Space/Click right when folds converge gold'
        : state.ch4.beatPrepTimer > 0
          ? 'Listen & get ready — watch the golden ring shrink into the glowing green band!'
          : 'Tap Space or Click right when the shrinking golden ring enters the green band!';
    case 5:
      return state.ch5.phase === 'morphogens'
        ? 'Part 1: Route morphogen orbs into matching organ buds · Pulse Space/Click to repel radicals'
        : state.ch5.somitePrepTimer > 0
          ? 'Part 2: Watch the golden notochord signal wave sweep along the dorsal somite spine!'
          : 'Part 2: Press Space or Click right when the golden wave hits the glowing target somite!';
    case 6:
      return state.ch6.phase === 'apoptosis'
        ? 'Pulse amber webbing cells · Avoid white finger bones & drifting stress spores'
        : state.ch6.prepTimer > 0
          ? 'Listen & get ready — watch the golden pulse shrink into the green band!'
          : 'Tap Space or Click right when the shrinking golden ring enters the green band!';
  }
}

function awardScore(state: SimulationState, basePoints: number): void {
  state.combo += 1;
  const mult = Math.min(4, 1 + Math.floor(state.combo / 4) * 0.5);
  state.score += Math.round(basePoints * mult);
  if (state.score > state.bestScore) {
    state.bestScore = state.score;
  }
}

function triggerMilestone(
  state: SimulationState,
  text: string,
  out?: StepOutput,
  spokenText?: string | null
): void {
  state.milestoneText = text;
  state.milestoneTimer = 2.6;
  state.milestonesReached += 1;
  if (out && typeof spokenText === 'string' && spokenText.length > 0) {
    out.narration = spokenText;
  }
}

function spawnBurst(
  out: ParticleSpawn[],
  x: number,
  y: number,
  count: number,
  color: string,
  kind: ParticleSpawn['kind'],
  speed = 180,
  size = 6,
  life = 0.55
): void {
  for (let i = 0; i < count; i++) {
    const a = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.4;
    const s = speed * (0.45 + Math.random() * 0.75);
    out.push({
      x,
      y,
      vx: Math.cos(a) * s,
      vy: Math.sin(a) * s,
      size: size * (0.7 + Math.random() * 0.6),
      life: life * (0.75 + Math.random() * 0.4),
      color,
      kind,
    });
  }
}

export function applyDamage(
  state: SimulationState,
  x: number,
  y: number,
  out: StepOutput,
  reason?: string
): boolean {
  if (state.graceTimer > 0 || state.pendingDefeatTimer > 0) return false;
  state.integrity = Math.max(0, state.integrity - 1);
  state.combo = 0;
  state.hitstopTimer = 0.06;
  state.trauma = Math.min(1, state.trauma + 0.65);
  state.hurtFlash = 0.34;
  out.sounds.push({ type: 'hurt', intensity: 1 });
  spawnBurst(out.particles, x, y, 16, '#FB7185', 'spark', 240, 6, 0.5);
  out.particles.push({ x, y, vx: 0, vy: 0, size: 34, life: 0.35, color: '#FB7185', kind: 'ring' });
  if (reason) {
    state.milestoneText = reason;
    state.milestoneTimer = 1.8;
  }
  out.hudDirty = true;

  if (state.integrity <= 0) {
    state.pendingDefeatTimer = 0.52;
  }
  return true;
}

function finishChapter(state: SimulationState, out: StepOutput): void {
  const isDayMode = state.activeDayNumber !== null;
  const isFinal = isDayMode ? state.activeDayNumber === 56 : state.chapterId === 6;
  awardScore(state, isFinal ? 1500 : 600);
  if (isDayMode && state.activeDayNumber !== null) {
    if (!state.completedDays.includes(state.activeDayNumber)) {
      state.completedDays = [...state.completedDays, state.activeDayNumber].sort((a, b) => a - b);
    }
  }
  if (state.chapterId < 6 && state.highestUnlocked <= state.chapterId) {
    state.highestUnlocked = (state.chapterId + 1) as ChapterId;
  }
  state.gameState = 'gameover';
  state.outcome = isFinal ? 'victory' : 'chapter_clear';
  out.sounds.push({ type: isFinal ? 'victory' : 'chapter_clear' });
  out.narration = isFinal
    ? 'Fetal awakening complete! All major organ primordia are established as life enters the fetal period.'
    : `${CHAPTERS[state.chapterId].title} complete. Preparing anatomical transition to the next developmental location.`;
  out.hudDirty = true;
  out.summary = buildRunSummary(state);
}

export function buildRunSummary(state: SimulationState): RunSummary {
  const outcome = state.outcome ?? 'defeat';
  const dayMeta = state.activeDayNumber ? getOdysseyDay(state.activeDayNumber) : null;
  return {
    outcome,
    chapterId: state.chapterId,
    dayNumber: state.activeDayNumber,
    score: state.score,
    bestScore: state.bestScore,
    clearTimeSeconds: Math.round(state.chapterElapsed),
    integrityRemaining: state.integrity,
    maxIntegrity: state.maxIntegrity,
    progressPercent: Math.round(getChapterProgress(state)),
    milestonesReached: state.milestonesReached,
    scienceNote: dayMeta ? dayMeta.scienceFact : CHAPTERS[state.chapterId].scienceSummary,
  };
}

export function stepSimulation(state: SimulationState, rawDt: number, input: InputSnapshot): StepOutput {
  const dt = Math.min(Math.max(rawDt, 0), 0.05);
  const out: StepOutput = { sounds: [], particles: [], hudDirty: false, summary: null, narration: null };

  if (state.gameState === 'title') {
    state.titleTime += dt;
    return out;
  }

  if (state.gameState !== 'playing') {
    return out;
  }

  state.trauma = Math.max(0, state.trauma - dt * 1.9);
  state.hurtFlash = Math.max(0, state.hurtFlash - dt);
  if (state.milestoneTimer > 0) {
    state.milestoneTimer -= dt;
    if (state.milestoneTimer <= 0) {
      state.milestoneText = null;
      out.hudDirty = true;
    }
  }

  if (state.pendingDefeatTimer > 0) {
    state.pendingDefeatTimer -= dt;
    if (state.pendingDefeatTimer <= 0) {
      state.gameState = 'gameover';
      state.outcome = 'defeat';
      out.sounds.push({ type: 'defeat' });
      out.narration = 'Cellular integrity depleted. Press Try Again to resume this developmental stage.';
      out.hudDirty = true;
      out.summary = buildRunSummary(state);
    }
    return out;
  }

  if (state.hitstopTimer > 0) {
    state.hitstopTimer = Math.max(0, state.hitstopTimer - dt);
    return out;
  }

  state.elapsedSeconds += dt;
  state.chapterElapsed += dt;
  if (state.graceTimer > 0) {
    state.graceTimer = Math.max(0, state.graceTimer - dt);
  }

  if (state.week1) {
    stepWeek1Game(state, dt, input, out, {
      awardScore,
      applyDamage: (s, x, y, o, reason) => applyDamage(s, x, y, o as StepOutput, reason),
      triggerMilestone: (s, text, o, spoken) => triggerMilestone(s, text, o as StepOutput | undefined, spoken),
      spawnBurst,
      finishChapter: (s, o) => finishChapter(s, o as StepOutput),
    });
    return out;
  }

  if (state.week2) {
    stepWeek2Game(state, dt, input, out, {
      awardScore,
      applyDamage: (s, x, y, o, reason) => applyDamage(s, x, y, o as StepOutput, reason),
      triggerMilestone: (s, text, o, spoken) => triggerMilestone(s, text, o as StepOutput | undefined, spoken),
      spawnBurst,
      finishChapter: (s, o) => finishChapter(s, o as StepOutput),
    });
    return out;
  }

  if (state.week3) {
    stepWeek3Game(state, dt, input, out, {
      awardScore,
      applyDamage: (s, x, y, o, reason) => applyDamage(s, x, y, o as StepOutput, reason),
      triggerMilestone: (s, text, o, spoken) => triggerMilestone(s, text, o as StepOutput | undefined, spoken),
      spawnBurst,
      finishChapter: (s, o) => finishChapter(s, o as StepOutput),
    });
    return out;
  }

  if (state.week4) {
    stepWeek4Game(state, dt, input, out, {
      awardScore,
      applyDamage: (s, x, y, o, reason) => applyDamage(s, x, y, o as StepOutput, reason),
      triggerMilestone: (s, text, o, spoken) => triggerMilestone(s, text, o as StepOutput | undefined, spoken),
      spawnBurst,
      finishChapter: (s, o) => finishChapter(s, o as StepOutput),
    });
    return out;
  }

  if (state.week5) {
    stepWeek5Game(state, dt, input, out, {
      awardScore,
      applyDamage: (s, x, y, o, reason) => applyDamage(s, x, y, o as StepOutput, reason),
      triggerMilestone: (s, text, o, spoken) => triggerMilestone(s, text, o as StepOutput | undefined, spoken),
      spawnBurst,
      finishChapter: (s, o) => finishChapter(s, o as StepOutput),
    });
    return out;
  }

  if (state.week6) {
    stepWeek6Game(state, dt, input, out, {
      awardScore,
      applyDamage: (s, x, y, o, reason) => applyDamage(s, x, y, o as StepOutput, reason),
      triggerMilestone: (s, text, o, spoken) => triggerMilestone(s, text, o as StepOutput | undefined, spoken),
      spawnBurst,
      finishChapter: (s, o) => finishChapter(s, o as StepOutput),
    });
    return out;
  }

  if (state.week7) {
    stepWeek7Game(state, dt, input, out, {
      awardScore,
      applyDamage: (s, x, y, o, reason) => applyDamage(s, x, y, o as StepOutput, reason),
      triggerMilestone: (s, text, o, spoken) => triggerMilestone(s, text, o as StepOutput | undefined, spoken),
      spawnBurst,
      finishChapter: (s, o) => finishChapter(s, o as StepOutput),
    });
    return out;
  }

  if (state.week8) {
    stepWeek8Game(state, dt, input, out, {
      awardScore,
      applyDamage: (s, x, y, o, reason) => applyDamage(s, x, y, o as StepOutput, reason),
      triggerMilestone: (s, text, o, spoken) => triggerMilestone(s, text, o as StepOutput | undefined, spoken),
      spawnBurst,
      finishChapter: (s, o) => finishChapter(s, o as StepOutput),
    });
    return out;
  }

  switch (state.chapterId) {
    case 1:
      stepChapter1(state, dt, input, out);
      break;
    case 2:
      stepChapter2(state, dt, input, out);
      break;
    case 3:
      stepChapter3(state, dt, input, out);
      break;
    case 4:
      stepChapter4(state, dt, input, out);
      break;
    case 5:
      stepChapter5(state, dt, input, out);
      break;
    case 6:
      stepChapter6(state, dt, input, out);
      break;
  }

  return out;
}

// ============================================================================
// CHAPTER 1: THE GREAT VOYAGE (Higher speed, tighter immune patrols)
// ============================================================================
function stepChapter1(state: SimulationState, dt: number, input: InputSnapshot, out: StepOutput): void {
  const c = state.ch1;
  c.invulnTimer = Math.max(0, c.invulnTimer - dt);
  c.surgeActiveTimer = Math.max(0, c.surgeActiveTimer - dt);

  const progressRatio = clamp(c.distance / c.targetDistance, 0, 1);
  const ramp = clamp((state.chapterElapsed - 2.0) / 72, 0, 1);
  const baseScrollSpeed = 228 + ramp * 34 + (c.surgeActiveTimer > 0 ? 130 : 0);

  const wantAction = input.actionJustPressed || input.pointerJustPressed;
  if (wantAction && c.surgeEnergy >= 36 && c.surgeActiveTimer <= 0) {
    c.surgeEnergy = Math.max(0, c.surgeEnergy - 36);
    c.surgeActiveTimer = 0.42;
    state.trauma = Math.min(1, state.trauma + 0.12);
    out.sounds.push({ type: 'surge' });
    spawnBurst(out.particles, c.playerX - 18, c.playerY, 9, '#FCD34D', 'spark', 220, 5, 0.35);
    out.particles.push({
      x: c.playerX,
      y: c.playerY,
      vx: -95,
      vy: 0,
      size: 24,
      life: 0.28,
      color: '#FDE68A',
      kind: 'ring',
    });
  } else {
    c.surgeEnergy = Math.min(100, c.surgeEnergy + dt * 22);
  }

  let ax = (input.right ? 1 : 0) - (input.left ? 1 : 0);
  let ay = (input.down ? 1 : 0) - (input.up ? 1 : 0);
  if (ax === 0 && ay === 0 && input.pointerActive) {
    const dx = input.pointerX - c.playerX;
    const dy = input.pointerY - c.playerY;
    if (Math.hypot(dx, dy) > 14) {
      ax = clamp(dx / 110, -1, 1);
      ay = clamp(dy / 110, -1, 1);
    }
  } else if (ax !== 0 && ay !== 0) {
    ax *= Math.SQRT1_2;
    ay *= Math.SQRT1_2;
  }

  let slowFactor = 1;
  let eddyForceX = 0;
  let eddyForceY = 0;
  for (let i = 0; i < c.threats.length; i++) {
    const t = c.threats[i];
    if (t.koTimer > 0) continue;
    const d = Math.hypot(c.playerX - t.x, c.playerY - t.y);
    if (t.kind === 'mucus' && d < t.radius + 15) {
      if (c.surgeActiveTimer > 0) {
        t.koTimer = 0.32;
        t.hitFlash = 0.2;
        awardScore(state, 55);
        state.hitstopTimer = 0.03;
        out.sounds.push({ type: 'deflect' });
        spawnBurst(out.particles, t.x, t.y, 12, '#F5D0C5', 'mote', 200, 6, 0.45);
        out.hudDirty = true;
      } else {
        slowFactor = 0.52;
      }
    } else if (t.kind === 'eddy' && d < t.radius * 2.0) {
      const pull = (1 - d / (t.radius * 2.0)) * 340;
      const angle = Math.atan2(t.y - c.playerY, t.x - c.playerX) + 0.65;
      eddyForceX += Math.cos(angle) * pull;
      eddyForceY += Math.sin(angle) * pull;
    }
  }

  const moveSpeed = (c.surgeActiveTimer > 0 ? 485 : 355) * slowFactor;
  const accel = 1 - Math.exp(-12 * dt);
  c.vx += (ax * moveSpeed + eddyForceX * 0.45 - c.vx) * accel;
  c.vy += (ay * moveSpeed + eddyForceY * 0.45 - c.vy) * accel;

  c.playerX = clamp(c.playerX + c.vx * dt, 90, WORLD_W * 0.72);
  c.playerY = clamp(c.playerY + c.vy * dt, 108, WORLD_H - 108);
  c.tailPhase += dt * (12 + Math.hypot(c.vx, c.vy) * 0.032 + (c.surgeActiveTimer > 0 ? 12 : 0));

  c.distance += baseScrollSpeed * dt;
  c.scrollOffset += baseScrollSpeed * dt;

  if (progressRatio >= 0.35 && state.milestonesReached === 0) {
    triggerMilestone(
      state,
      'Cervical Mucus Cleared — Macrophage Patrols Ahead',
      out,
      'Cervical mucus cleared. Watch out, immune macrophages are lunging ahead.'
    );
    out.hudDirty = true;
  } else if (progressRatio >= 0.72 && state.milestonesReached <= 1) {
    triggerMilestone(
      state,
      'Fallopian Ampulla Ahead — Oocyte Chemical Signal Detected',
      out,
      'Approaching the fallopian ampulla. The glowing egg is just ahead.'
    );
    out.hudDirty = true;
  }

  c.spawnTimer -= dt;
  if (c.spawnTimer <= 0 && c.distance < c.targetDistance - 360) {
    const roll = Math.random();
    const macroChance = progressRatio < 0.35 ? 0.3 + ramp * 0.1 : progressRatio < 0.72 ? 0.42 : 0.5;
    const kind = roll < macroChance ? 'macrophage' : roll < 0.78 ? 'mucus' : 'eddy';
    const y = 130 + Math.random() * (WORLD_H - 260);
    c.threats.push({
      id: state.nextEntityId++,
      kind,
      x: WORLD_W + 65,
      y,
      vx: kind === 'macrophage' ? -(185 + ramp * 65) : -(195 + ramp * 60),
      vy: 0,
      radius: kind === 'macrophage' ? 28 : kind === 'mucus' ? 42 : 33,
      phase: Math.random() * Math.PI * 2,
      telegraph: 0,
      lungeTimer: 0,
      koTimer: 0,
      hitFlash: 0,
    });
    c.spawnTimer = clamp(1.38 - ramp * 0.42, 0.92, 1.38);
  }

  c.pickupTimer -= dt;
  if (c.pickupTimer <= 0 && c.distance < c.targetDistance - 280) {
    c.pickups.push({
      id: state.nextEntityId++,
      x: WORLD_W + 40,
      y: 145 + Math.random() * (WORLD_H - 290),
      vx: -(190 + ramp * 45),
      radius: 17,
      kind: Math.random() < 0.32 ? 'companion' : 'atp',
      collected: false,
    });
    c.pickupTimer = 2.05;
  }

  for (let i = c.threats.length - 1; i >= 0; i--) {
    const t = c.threats[i];
    t.phase += dt * 3.4;
    t.hitFlash = Math.max(0, t.hitFlash - dt);

    if (t.koTimer > 0) {
      t.koTimer -= dt;
      t.x += t.vx * 0.4 * dt;
      if (t.koTimer <= 0) c.threats.splice(i, 1);
      continue;
    }

    if (t.kind === 'macrophage') {
      const dx = c.playerX - t.x;
      const dy = c.playerY - t.y;
      const dist = Math.hypot(dx, dy);
      if (t.lungeTimer > 0) {
        t.lungeTimer -= dt;
        t.x += t.vx * dt;
        t.y += t.vy * dt;
      } else if (dist < 330 && t.x > c.playerX - 15 && t.telegraph < 1) {
        t.telegraph = Math.min(1, t.telegraph + dt * 1.6);
        t.x += t.vx * 0.45 * dt;
        t.y += clamp(dy, -85, 85) * dt * 1.35;
        if (t.telegraph >= 1) {
          const aim = Math.atan2(dy, dx);
          t.vx = Math.cos(aim) * (340 + ramp * 55);
          t.vy = Math.sin(aim) * (340 + ramp * 55);
          t.lungeTimer = 0.58;
        }
      } else {
        t.x += t.vx * dt;
        t.y += Math.sin(t.phase) * 70 * dt;
      }
    } else if (t.kind === 'eddy') {
      t.x += t.vx * dt;
      t.y += Math.cos(t.phase * 1.4) * 48 * dt;
    } else {
      t.x += t.vx * dt;
    }

    const hitDist = Math.hypot(c.playerX - t.x, c.playerY - t.y);
    if (t.kind === 'macrophage' && hitDist < t.radius + 8 && c.invulnTimer <= 0 && c.surgeActiveTimer <= 0) {
      if (applyDamage(state, c.playerX, c.playerY, out, 'Engulfed by Macrophage — Surge or Dodge the Ring!')) {
        c.invulnTimer = 1.35;
        t.koTimer = 0.32;
        t.vx = 180;
        t.vy = (t.y < c.playerY ? -1 : 1) * 140;
      }
    } else if (t.kind === 'eddy' && hitDist < t.radius * 0.52 && c.invulnTimer <= 0 && c.surgeActiveTimer <= 0) {
      if (applyDamage(state, c.playerX, c.playerY, out, 'Pulled into Mucosal Crypt — Surge Out!')) {
        c.invulnTimer = 1.35;
      }
    }

    if (t.x < -120 || t.y < -120 || t.y > WORLD_H + 120) {
      c.threats.splice(i, 1);
    }
  }

  for (let i = c.pickups.length - 1; i >= 0; i--) {
    const p = c.pickups[i];
    p.x += p.vx * dt;
    if (Math.hypot(c.playerX - p.x, c.playerY - p.y) < p.radius + 24) {
      if (p.kind === 'atp') {
        c.surgeEnergy = Math.min(100, c.surgeEnergy + 34);
        awardScore(state, 40);
      } else {
        c.companions = Math.min(5, c.companions + 1);
        if (state.integrity < state.maxIntegrity) {
          state.integrity = Math.min(state.maxIntegrity, state.integrity + 1);
          state.milestoneText = 'Companion Swimmer Joined — +1 Integrity Restored!';
          state.milestoneTimer = 1.8;
        }
        awardScore(state, 65);
      }
      out.sounds.push({ type: 'pickup' });
      spawnBurst(out.particles, p.x, p.y, 8, p.kind === 'atp' ? '#FCD34D' : '#E0F2FE', 'orb', 140, 5, 0.4);
      out.hudDirty = true;
      c.pickups.splice(i, 1);
      continue;
    }
    if (p.x < -50) c.pickups.splice(i, 1);
  }

  if (c.distance >= c.targetDistance) {
    finishChapter(state, out);
  }
}

// ============================================================================
// CHAPTER 2: MOLECULAR FUSION (8 rotating JUNO locks + compact precision Zona Shield)
// ============================================================================
function stepChapter2(state: SimulationState, dt: number, input: InputSnapshot, out: StepOutput): void {
  const c = state.ch2;
  const cx = WORLD_W * 0.5;
  const cy = WORLD_H * 0.5;
  const oocyteR = 132;

  // Reverse spin gently halfway through Stage 1 so all 8 receptor locks feel fresh and rhythmic
  const spinDir = c.phase === 'docking' && c.locksCompleted >= 4 ? -1 : 1;
  c.oocyteRotation += dt * spinDir * (c.phase === 'docking' ? 0.72 + c.locksCompleted * 0.065 : 0.42);
  c.dockCooldown = Math.max(0, c.dockCooldown - dt);
  c.pulseCooldown = Math.max(0, c.pulseCooldown - dt);
  c.invulnTimer = Math.max(0, c.invulnTimer - dt);
  if (c.shieldWaveRadius > 0) {
    c.shieldWaveRadius += dt * 460;
    if (c.shieldWaveRadius > 290) c.shieldWaveRadius = 0;
  }

  const orbitInput = (input.right || input.down ? 1 : 0) - (input.left || input.up ? 1 : 0);
  if (orbitInput !== 0) {
    c.playerAngle = normalizeAngle(c.playerAngle + orbitInput * 2.95 * dt);
  } else if (input.pointerActive) {
    const targetA = Math.atan2(input.pointerY - cy, input.pointerX - cx);
    const diff = normalizeAngle(targetA - c.playerAngle);
    c.playerAngle = normalizeAngle(c.playerAngle + clamp(diff, -5.2 * dt, 5.2 * dt));
  }

  const px = cx + Math.cos(c.playerAngle) * c.playerRadius;
  const py = cy + Math.sin(c.playerAngle) * c.playerRadius;
  const wantAction = input.actionJustPressed || input.pointerJustPressed;

  if (c.phase === 'docking') {
    c.rivalSpawnTimer -= dt;
    if (c.rivalSpawnTimer <= 0) {
      c.rivals.push({
        id: state.nextEntityId++,
        angle: Math.random() * Math.PI * 2,
        dist: 430,
        speed: 118 + c.locksCompleted * 14,
        state: 'inbound',
        vx: 0,
        vy: 0,
        tailPhase: Math.random() * 6,
      });
      c.rivalSpawnTimer = clamp(0.95 - c.locksCompleted * 0.04, 0.65, 0.95);
    }

    if (wantAction && c.dockCooldown <= 0) {
      c.dockCooldown = 0.3;
      let matchedIndex = -1;
      for (let i = 0; i < c.junoAngles.length; i++) {
        if (c.junoLocked[i]) continue;
        const worldJuno = normalizeAngle(c.junoAngles[i] + c.oocyteRotation);
        if (angleDiff(c.playerAngle, worldJuno) < 0.24) {
          matchedIndex = i;
          break;
        }
      }

      if (matchedIndex >= 0) {
        c.junoLocked[matchedIndex] = true;
        c.locksCompleted += 1;
        awardScore(state, 150);
        state.hitstopTimer = 0.05;
        state.trauma = Math.min(1, state.trauma + 0.25);
        out.sounds.push({ type: 'lock' });
        const lockA = normalizeAngle(c.junoAngles[matchedIndex] + c.oocyteRotation);
        const lx = cx + Math.cos(lockA) * oocyteR;
        const ly = cy + Math.sin(lockA) * oocyteR;
        spawnBurst(out.particles, lx, ly, 18, '#67E8F9', 'spark', 220, 6, 0.55);
        out.particles.push({ x: lx, y: ly, vx: 0, vy: 0, size: 30, life: 0.4, color: '#FCD34D', kind: 'ring' });
        triggerMilestone(
          state,
          `IZUMO1–JUNO Pair ${c.locksCompleted}/${c.junoAngles.length} Locked`,
          out,
          c.locksCompleted >= c.junoAngles.length
            ? 'All receptors paired. Genetic double helices are fusing. Prepare the zona shield!'
            : null
        );
        out.hudDirty = true;

        if (c.locksCompleted >= c.junoAngles.length) {
          if (state.activeDayNumber && getOdysseyDay(state.activeDayNumber).mission.mode === 'ch2_docking') {
            finishChapter(state, out);
            return;
          }
          c.phase = 'fusion';
          c.fusionTimer = 1.5;
        }
      } else if (c.invulnTimer <= 0) {
        // Missed receptor docking attempt costs stability if mistimed wildly
        if (applyDamage(state, px, py, out, 'Misaligned IZUMO1 Latch — Wait for Golden JUNO Arc!')) {
          c.invulnTimer = 0.85;
        }
      }
    }
  } else if (c.phase === 'fusion') {
    c.fusionTimer -= dt;
    if (c.fusionTimer <= 0) {
      c.phase = 'zona_shield';
      c.shieldWaveRadius = oocyteR;
      c.rivals = [];
      c.rivalSpawnTimer = 0.45;
      triggerMilestone(
        state,
        'Cortical Zona Reaction Active — Deflect Rival Sperm!',
        out,
        'Zona pellucida hardening. Deflect incoming rival swimmers to prevent polyspermy.'
      );
      out.hudDirty = true;
    }
  } else {
    c.shieldProgress = Math.min(100, c.shieldProgress + dt * 3.4);
    c.rivalSpawnTimer -= dt;
    if (c.rivalSpawnTimer <= 0) {
      c.rivals.push({
        id: state.nextEntityId++,
        angle: Math.random() * Math.PI * 2,
        dist: 410,
        speed: 145 + c.shieldProgress * 0.58,
        state: 'inbound',
        vx: 0,
        vy: 0,
        tailPhase: Math.random() * 6,
      });
      c.rivalSpawnTimer = clamp(0.82 - c.shieldProgress * 0.0035, 0.44, 0.82);
    }

    if (wantAction && c.pulseCooldown <= 0) {
      c.pulseCooldown = 0.32;
      c.shieldWaveRadius = oocyteR;
      let deflectedAny = false;
      for (let i = 0; i < c.rivals.length; i++) {
        const r = c.rivals[i];
        if (r.state !== 'inbound') continue;
        if (r.dist < 285 && angleDiff(r.angle, c.playerAngle) < CH2_SHIELD_HALF_ARC + 0.06) {
          r.state = 'deflected';
          r.vx = Math.cos(r.angle) * 360;
          r.vy = Math.sin(r.angle) * 360;
          c.shieldProgress = Math.min(100, c.shieldProgress + 11);
          awardScore(state, 100);
          deflectedAny = true;
          const rx = cx + Math.cos(r.angle) * r.dist;
          const ry = cy + Math.sin(r.angle) * r.dist;
          spawnBurst(out.particles, rx, ry, 12, '#A5F3FC', 'spark', 200, 5, 0.4);
        }
      }
      if (deflectedAny) {
        state.hitstopTimer = 0.04;
        state.trauma = Math.min(1, state.trauma + 0.22);
        out.sounds.push({ type: 'deflect' });
        out.hudDirty = true;
      } else {
        out.sounds.push({ type: 'surge' });
      }
    }

    if (c.shieldProgress >= 100) {
      finishChapter(state, out);
      return;
    }
  }

  for (let i = c.rivals.length - 1; i >= 0; i--) {
    const r = c.rivals[i];
    r.tailPhase += dt * 16;
    if (r.state === 'deflected') {
      r.dist += 360 * dt;
      if (r.dist > 520) c.rivals.splice(i, 1);
      continue;
    }

    r.dist -= r.speed * dt;
    const rx = cx + Math.cos(r.angle) * r.dist;
    const ry = cy + Math.sin(r.angle) * r.dist;

    if (c.phase === 'docking') {
      if (Math.hypot(rx - px, ry - py) < 30 && c.invulnTimer <= 0) {
        if (applyDamage(state, px, py, out, 'Collided with Competing Swimmer')) {
          c.invulnTimer = 0.95;
          r.state = 'deflected';
        }
      } else if (r.dist < oocyteR + 12) {
        r.state = 'deflected';
      }
    } else if (c.phase === 'zona_shield') {
      if (r.dist <= oocyteR + 16) {
        if (c.invulnTimer <= 0) {
          if (applyDamage(state, rx, ry, out, 'Polyspermy Breach — Rotate & Pulse Shield!')) {
            c.invulnTimer = 0.9;
          }
        }
        r.state = 'deflected';
      }
    }
  }
}

// ============================================================================
// CHAPTER 3: MOLECULAR BUILDING-MATERIALS TETRIS + hCG SIGNAL BROADCAST
// ============================================================================
export function lockActiveMolecule(state: SimulationState, out: StepOutput): void {
  const c = state.ch3;
  const piece = c.activePiece;
  let overflowed = false;

  for (let i = 0; i < piece.cells.length; i++) {
    const cell = piece.cells[i];
    const gx = piece.x + cell.dx;
    const gy = piece.y + cell.dy;
    if (gy < 0) {
      overflowed = true;
      continue;
    }
    if (gy < CH3_ROWS && gx >= 0 && gx < CH3_COLS) {
      c.grid[gy][gx] = {
        kind: piece.kind,
        color: piece.color,
        accentColor: piece.accentColor,
        atomTag: cell.atomTag,
        flash: 1,
      };
      const wx = CH3_BOARD_X + (gx + 0.5) * CH3_CELL_SIZE;
      const wy = CH3_BOARD_Y + (gy + 0.5) * CH3_CELL_SIZE;
      spawnBurst(out.particles, wx, wy, 4, piece.color, 'orb', 110, 4, 0.35);
    }
  }

  out.sounds.push({ type: 'lock' });
  awardScore(state, 35);

  // Check for completed horizontal molecular strands (Tetris line clears!)
  let clearedNow = 0;
  for (let r = CH3_ROWS - 1; r >= 0; r--) {
    if (c.grid[r].every((cell) => cell !== null)) {
      const wy = CH3_BOARD_Y + (r + 0.5) * CH3_CELL_SIZE;
      for (let col = 0; col < CH3_COLS; col++) {
        const wx = CH3_BOARD_X + (col + 0.5) * CH3_CELL_SIZE;
        spawnBurst(out.particles, wx, wy, 6, '#34D399', 'spark', 190, 5, 0.5);
      }
      c.grid.splice(r, 1);
      c.grid.unshift(new Array<LockedMoleculeNode | null>(CH3_COLS).fill(null));
      clearedNow++;
      r++; // re-check shifted row
    }
  }

  if (clearedNow > 0) {
    c.linesCleared += clearedNow;
    c.strandFlashTimer = 0.45;
    c.cellCount = Math.min(32, Math.pow(2, c.linesCleared + 1));
    c.dropInterval = clamp(0.56 - c.linesCleared * 0.065, 0.3, 0.56);
    state.hitstopTimer = 0.055;
    state.trauma = Math.min(1, state.trauma + 0.26);
    awardScore(state, clearedNow * 180);
    out.sounds.push({ type: 'strand_clear' });
    triggerMilestone(
      state,
      `Molecular Strand Locked! Embryo Cleaved to ${c.cellCount}-Cell Stage`,
      out,
      c.cellCount <= 16
        ? `Strand synthesized! Rapid mitotic cleavage reaches the ${c.cellCount}-cell stage.`
        : null
    );
    out.hudDirty = true;

    if (c.linesCleared >= c.linesRequired) {
      if (state.activeDayNumber && getOdysseyDay(state.activeDayNumber).mission.mode === 'ch3_tetris') {
        finishChapter(state, out);
        return;
      }
      c.phase = 'hcg_signal';
      c.hazards = [];
      c.molecules = [];
      c.spawnTimer = 0.85;
      triggerMilestone(
        state,
        'Blastocyst Implanted in Endometrium — Broadcast Emerald hCG!',
        out,
        'Blastocyst successfully implanted in the endometrium! Launch emerald hCG molecules to sustain the golden corpus luteum.'
      );
      out.hudDirty = true;
      return;
    }
  }

  // Spawn next organic molecular complex
  const next = createMoleculePiece(c.nextKind);
  c.nextKind = randomPieceKind();
  c.activePiece = next;
  c.dropTimer = 0;

  // Check stack overflow -> Misfold Stress damage!
  if (overflowed || !canPlaceMolecule(c.grid, next.cells, next.x, next.y)) {
    const centerBoardX = CH3_BOARD_X + (CH3_COLS * CH3_CELL_SIZE) * 0.5;
    if (applyDamage(state, centerBoardX, CH3_BOARD_Y + 80, out, 'Molecular Misfold Overflow — Keep Matrix Clear!')) {
      // Clear top 5 rows to let player recover if still alive
      for (let r = 0; r < 5; r++) {
        c.grid[r].fill(null);
      }
    }
  }
  out.hudDirty = true;
}

function stepChapter3(state: SimulationState, dt: number, input: InputSnapshot, out: StepOutput): void {
  const c = state.ch3;
  c.invulnTimer = Math.max(0, c.invulnTimer - dt);
  c.fireCooldown = Math.max(0, c.fireCooldown - dt);
  c.strandFlashTimer = Math.max(0, c.strandFlashTimer - dt);

  if (c.phase === 'molecular_tetris') {
    // Decay lock flashes
    for (let r = 0; r < CH3_ROWS; r++) {
      for (let col = 0; col < CH3_COLS; col++) {
        const node = c.grid[r][col];
        if (node && node.flash > 0) node.flash = Math.max(0, node.flash - dt * 3);
      }
    }

    // Horizontal shifting (edge-triggered + crisp repeat)
    c.moveRepeatTimer = Math.max(0, c.moveRepeatTimer - dt);
    let moveDir = 0;
    if (input.leftJustPressed) {
      moveDir = -1;
      c.moveRepeatTimer = 0.16;
    } else if (input.rightJustPressed) {
      moveDir = 1;
      c.moveRepeatTimer = 0.16;
    } else if (c.moveRepeatTimer <= 0) {
      if (input.left) {
        moveDir = -1;
        c.moveRepeatTimer = 0.1;
      } else if (input.right) {
        moveDir = 1;
        c.moveRepeatTimer = 0.1;
      }
    } else if (input.pointerActive && input.pointerX >= CH3_BOARD_X && input.pointerX <= CH3_BOARD_X + CH3_COLS * CH3_CELL_SIZE) {
      // Optional mouse horizontal positioning when pointer moves over the molecular chamber
      const targetCol = clamp(Math.floor((input.pointerX - CH3_BOARD_X) / CH3_CELL_SIZE), 0, CH3_COLS - 1);
      if (targetCol < c.activePiece.x && c.moveRepeatTimer <= 0) {
        moveDir = -1;
        c.moveRepeatTimer = 0.08;
      } else if (targetCol > c.activePiece.x && c.moveRepeatTimer <= 0) {
        moveDir = 1;
        c.moveRepeatTimer = 0.08;
      }
    }

    if (moveDir !== 0 && canPlaceMolecule(c.grid, c.activePiece.cells, c.activePiece.x + moveDir, c.activePiece.y)) {
      c.activePiece.x += moveDir;
    }

    // Rotate 90° with wall-kick offsets (W / ArrowUp)
    if (input.upJustPressed && c.activePiece.kind !== 'hexose_o') {
      const rotated = rotateMoleculeCells(c.activePiece.cells);
      const kicks = [0, -1, 1, -2, 2];
      for (let k = 0; k < kicks.length; k++) {
        if (canPlaceMolecule(c.grid, rotated, c.activePiece.x + kicks[k], c.activePiece.y)) {
          c.activePiece.cells = rotated;
          c.activePiece.x += kicks[k];
          out.sounds.push({ type: 'rotate' });
          break;
        }
      }
    }

    // Instant Covalent Hard-Drop & Lock (Space or Click)
    if (input.actionJustPressed || input.pointerJustPressed) {
      c.activePiece.y = getMoleculeGhostY(c.grid, c.activePiece);
      lockActiveMolecule(state, out);
      return;
    }

    // Gravity drop (accelerated by S / ArrowDown)
    const interval = input.down ? Math.min(0.08, c.dropInterval * 0.2) : c.dropInterval;
    c.dropTimer += dt;
    if (c.dropTimer >= interval) {
      c.dropTimer = 0;
      if (canPlaceMolecule(c.grid, c.activePiece.cells, c.activePiece.x, c.activePiece.y + 1)) {
        c.activePiece.y += 1;
      } else {
        lockActiveMolecule(state, out);
      }
    }
    return;
  }

  // Phase B: Tactical Implanted Blastocyst hCG Broadcast
  // Moving Corpus Luteum + vertical dodging + single precision hCG bolt + barrier spores + hormonal decay
  c.luteumY = WORLD_H * 0.5 + Math.sin(state.chapterElapsed * 1.45) * 195;

  const moveY = (input.down ? 1 : 0) - (input.up ? 1 : 0);
  if (moveY !== 0) {
    c.blastocystY = clamp(c.blastocystY + moveY * 320 * dt, 125, WORLD_H - 125);
  }

  const tiltAim = (input.right ? 1 : 0) - (input.left ? 1 : 0);
  if (input.pointerActive) {
    const a = Math.atan2(input.pointerY - c.blastocystY, Math.max(40, input.pointerX - c.blastocystX));
    c.aimAngle = clamp(a, -0.98, 0.98);
  } else if (tiltAim !== 0) {
    c.aimAngle = clamp(c.aimAngle + tiltAim * 2.15 * dt, -0.95, 0.95);
  }

  // Gentle hormonal baseline decay prevents passive spam wins
  if (c.hcgLevel > 4) {
    c.hcgLevel = Math.max(4, c.hcgLevel - dt * 1.55);
  }

  // Single precision emerald hCG bolt (no 3-way shotgun spam)
  if ((input.actionJustPressed || input.pointerJustPressed) && c.fireCooldown <= 0) {
    c.fireCooldown = 0.34;
    out.sounds.push({ type: 'hcg' });
    const a = c.aimAngle;
    c.molecules.push({
      id: state.nextEntityId++,
      x: c.blastocystX + Math.cos(a) * 48,
      y: c.blastocystY + Math.sin(a) * 48,
      vx: Math.cos(a) * 510,
      vy: Math.sin(a) * 510,
      radius: 10,
      kind: 'hcg',
      life: 2.6,
    });
    spawnBurst(out.particles, c.blastocystX + Math.cos(a) * 42, c.blastocystY + Math.sin(a) * 42, 6, '#34D399', 'orb', 140, 5, 0.32);
  }

  c.spawnTimer -= dt;
  if (c.spawnTimer <= 0) {
    const barrierCount = c.hazards.filter((h) => h.kind === 'barrier' && h.koTimer <= 0).length;
    const spawnBarrier = barrierCount < 3 && Math.random() < 0.42;
    if (spawnBarrier) {
      const fromTop = Math.random() < 0.5;
      c.hazards.push({
        id: state.nextEntityId++,
        x: WORLD_W * (0.48 + Math.random() * 0.2),
        y: fromTop ? 130 : WORLD_H - 130,
        vx: 0,
        vy: (fromTop ? 1 : -1) * (135 + Math.random() * 65),
        radius: 28,
        kind: 'barrier',
        hp: 2,
        telegraph: 0,
        koTimer: 0,
      });
    } else {
      const y = 130 + Math.random() * (WORLD_H - 260);
      const a = Math.atan2(c.blastocystY - y, c.blastocystX - (WORLD_W - 220));
      const spd = 215 + c.hcgLevel * 1.05;
      c.hazards.push({
        id: state.nextEntityId++,
        x: WORLD_W - 220,
        y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd,
        radius: 22,
        kind: 'spore',
        hp: 1,
        telegraph: 0,
        koTimer: 0,
      });
    }
    c.spawnTimer = clamp(0.95 - c.hcgLevel * 0.0035, 0.56, 0.95);
  }

  for (let i = c.molecules.length - 1; i >= 0; i--) {
    const m = c.molecules[i];
    m.x += m.vx * dt;
    m.y += m.vy * dt;
    m.life -= dt;

    if (Math.hypot(m.x - c.luteumX, m.y - c.luteumY) < 74) {
      c.hcgLevel = Math.min(100, c.hcgLevel + 5.5);
      awardScore(state, 45);
      spawnBurst(out.particles, m.x, m.y, 7, '#34D399', 'orb', 130, 5, 0.35);
      out.hudDirty = true;
      c.molecules.splice(i, 1);
      continue;
    }

    let hitSpore = false;
    for (let j = c.hazards.length - 1; j >= 0; j--) {
      const h = c.hazards[j];
      if (h.koTimer > 0) continue;
      if (Math.hypot(m.x - h.x, m.y - h.y) < h.radius + m.radius + 5) {
        const remaining = (h.hp ?? 1) - 1;
        h.hp = remaining;
        if (remaining <= 0) {
          h.koTimer = 0.25;
          awardScore(state, h.kind === 'barrier' ? 95 : 70);
          spawnBurst(out.particles, h.x, h.y, 12, h.kind === 'barrier' ? '#C084FC' : '#6EE7B7', 'spark', 180, 5, 0.38);
        } else {
          h.telegraph = 0.25;
          spawnBurst(out.particles, m.x, m.y, 6, '#E9D5FF', 'spark', 130, 4, 0.28);
        }
        out.sounds.push({ type: 'deflect' });
        out.hudDirty = true;
        hitSpore = true;
        break;
      }
    }
    if (hitSpore || m.life <= 0 || m.x > WORLD_W + 40 || m.y < -30 || m.y > WORLD_H + 30) {
      c.molecules.splice(i, 1);
    }
  }

  for (let i = c.hazards.length - 1; i >= 0; i--) {
    const h = c.hazards[i];
    h.telegraph = Math.max(0, h.telegraph - dt);
    if (h.koTimer > 0) {
      h.koTimer -= dt;
      if (h.koTimer <= 0) c.hazards.splice(i, 1);
      continue;
    }
    h.x += h.vx * dt;
    h.y += h.vy * dt;
    if (h.kind === 'barrier') {
      if (h.y < 120 || h.y > WORLD_H - 120) {
        h.vy *= -1;
        h.y = clamp(h.y, 120, WORLD_H - 120);
      }
    } else {
      if (Math.hypot(h.x - c.blastocystX, h.y - c.blastocystY) < 56 && c.invulnTimer <= 0) {
        if (applyDamage(state, c.blastocystX, c.blastocystY, out, 'Progesterone Drop — Dodge or Intercept Crimson Spores!')) {
          c.invulnTimer = 0.95;
          c.hazards.splice(i, 1);
          continue;
        }
      }
      if (h.x < 40) c.hazards.splice(i, 1);
    }
  }

  if (c.hcgLevel >= 100) {
    triggerMilestone(state, 'Rising hCG Confirmed — Early Gestation Sustained!', out, 'Rising hCG Confirmed — Early Gestation Sustained!');
    finishChapter(state, out);
  }
}

// ============================================================================
// CHAPTER 4: NEURAL ZIPPER (10 active nodes + misfold spores) & GUIDED HEARTBEAT
// ============================================================================
function stepChapter4(state: SimulationState, dt: number, input: InputSnapshot, out: StepOutput): void {
  const c = state.ch4;
  c.zipCooldown = Math.max(0, c.zipCooldown - dt);
  c.beatCooldown = Math.max(0, c.beatCooldown - dt);
  c.invulnTimer = Math.max(0, c.invulnTimer - dt);
  c.heartScale += (1 - c.heartScale) * Math.min(1, dt * 8);

  const wantAction = input.actionJustPressed || input.pointerJustPressed;

  if (c.phase === 'neural_zip') {
    const dyIn = (input.down ? 1 : 0) - (input.up ? 1 : 0);
    const dxIn = (input.right ? 1 : 0) - (input.left ? 1 : 0);
    if (dyIn !== 0 || dxIn !== 0) {
      c.cursorX = clamp(c.cursorX + dxIn * 390 * dt, WORLD_W * 0.34, WORLD_W * 0.66);
      c.cursorY = clamp(c.cursorY + dyIn * 390 * dt, 108, WORLD_H - 108);
    } else if (input.pointerActive) {
      c.cursorX = clamp(input.pointerX, WORLD_W * 0.34, WORLD_W * 0.66);
      c.cursorY = clamp(input.pointerY, 108, WORLD_H - 108);
    }

    // Drifting purple Misfold Interference Spores crossing the neural groove
    c.sporeSpawnTimer -= dt;
    if (c.sporeSpawnTimer <= 0 && c.misfoldSpores.length < 4) {
      const fromLeft = Math.random() < 0.5;
      c.misfoldSpores.push({
        id: state.nextEntityId++,
        x: fromLeft ? WORLD_W * 0.28 : WORLD_W * 0.72,
        y: 130 + Math.random() * (WORLD_H - 260),
        vx: (fromLeft ? 1 : -1) * (120 + c.zippedCount * 10 + Math.random() * 45),
        vy: (Math.random() - 0.5) * 65,
        radius: 17,
      });
      c.sporeSpawnTimer = clamp(1.55 - c.zippedCount * 0.06, 0.92, 1.55);
    }

    for (let i = c.misfoldSpores.length - 1; i >= 0; i--) {
      const sp = c.misfoldSpores[i];
      sp.x += sp.vx * dt;
      sp.y += sp.vy * dt;
      if (Math.hypot(c.cursorX - sp.x, c.cursorY - sp.y) < sp.radius + 15 && c.invulnTimer <= 0) {
        if (applyDamage(state, c.cursorX, c.cursorY, out, 'Misfold Spore Hit — Dodge Crossing Purple Spores!')) {
          c.invulnTimer = 0.9;
          c.misfoldSpores.splice(i, 1);
          continue;
        }
      }
      if (sp.x < WORLD_W * 0.22 || sp.x > WORLD_W * 0.78 || sp.y < 60 || sp.y > WORLD_H - 60) {
        c.misfoldSpores.splice(i, 1);
      }
    }

    for (let i = 0; i < c.nodes.length; i++) {
      const n = c.nodes[i];
      n.flash = Math.max(0, n.flash - dt * 2.5);
      if (n.zipped) {
        n.gap += (0 - n.gap) * Math.min(1, dt * 10);
      } else {
        n.pulsePhase += dt * (i === c.activeNodeIndex ? 4.0 + c.zippedCount * 0.2 : 2.3);
        n.gap = 0.18 + 0.74 * (0.5 + 0.5 * Math.sin(n.pulsePhase));
      }
    }

    if (wantAction && c.zipCooldown <= 0) {
      c.zipCooldown = 0.24;
      const activeNode = c.activeNodeIndex >= 0 ? c.nodes[c.activeNodeIndex] : null;
      const distToActive = activeNode ? Math.hypot(c.cursorX - WORLD_W * 0.5, c.cursorY - activeNode.y) : 999;

      if (activeNode && !activeNode.zipped && distToActive < 56) {
        // Strict convergence window (gap < 0.44) on the active center-outward node
        if (activeNode.gap < 0.44) {
          activeNode.zipped = true;
          activeNode.flash = 1;
          c.zippedCount += 1;
          awardScore(state, 135);
          state.hitstopTimer = 0.035;
          out.sounds.push({ type: 'zip' });
          spawnBurst(out.particles, WORLD_W * 0.5, activeNode.y, 14, '#67E8F9', 'spark', 200, 5, 0.45);
          out.particles.push({
            x: WORLD_W * 0.5,
            y: activeNode.y,
            vx: 0,
            vy: 0,
            size: 28,
            life: 0.36,
            color: '#FDE68A',
            kind: 'ring',
          });
          let nextIdx = -1;
          let minCenterDist = 999;
          for (let j = 0; j < c.nodes.length; j++) {
            if (!c.nodes[j].zipped) {
              const cd = Math.abs(j - 4.5);
              if (cd < minCenterDist) {
                minCenterDist = cd;
                nextIdx = j;
              }
            }
          }
          c.activeNodeIndex = nextIdx;
          out.hudDirty = true;

          if (c.zippedCount >= c.nodes.length) {
            if (state.activeDayNumber && getOdysseyDay(state.activeDayNumber).mission.mode === 'ch4_zipper') {
              finishChapter(state, out);
              return;
            }
            c.phase = 'first_beat';
            c.misfoldSpores = [];
            c.beatPrepTimer = 6.2; // Allow full 6-second narrator instructions to finish before beats count!
            c.beatRingRadius = 232;
            triggerMilestone(
              state,
              'Neural Tube Sealed — Listen & Watch the Golden Pacemaker Ring!',
              out,
              'Neural tube fully sealed. Match the shrinking golden pacemaker rings to ignite the first heartbeat.'
            );
            out.sounds.push({ type: 'lock' });
            out.hudDirty = true;
          }
        } else if (c.invulnTimer <= 0) {
          if (applyDamage(state, WORLD_W * 0.5, activeNode.y, out, 'Crest Folds Too Wide — Wait Until Active Node Turns Gold!')) {
            c.invulnTimer = 0.85;
          }
        }
      } else {
        state.milestoneText = 'Move Cursor to the Glowing Active Target Node!';
        state.milestoneTimer = 1.4;
        out.sounds.push({ type: 'surge' });
        out.hudDirty = true;
      }
    }
  } else {
    // Phase B: Guided First Heartbeat (Full narration prep countdown + readable 76..111 px/s ring!)
    const speed = 76 + c.beatsSynced * 7;

    if (c.beatPrepTimer > 0) {
      c.beatPrepTimer = Math.max(0, c.beatPrepTimer - dt);
      // Safe live preview ring while narrator explains how to play (zero damage!)
      c.beatRingRadius -= speed * dt;
      if (c.beatRingRadius < 56) {
        c.beatRingRadius = 232;
      }
      c.beatWindowOpen = Math.abs(c.beatRingRadius - c.targetRadius) <= 30;
      if (c.beatPrepTimer <= 0) {
        c.beatRingRadius = 232;
        c.beatWindowOpen = false;
        out.hudDirty = true;
      }
      return;
    }

    c.beatRingRadius -= speed * dt;
    c.beatWindowOpen = Math.abs(c.beatRingRadius - c.targetRadius) <= 30;

    if (wantAction && c.beatCooldown <= 0) {
      c.beatCooldown = 0.26;
      if (c.beatWindowOpen) {
        c.beatsSynced += 1;
        c.heartScale = 1.34;
        c.beatRingRadius = 232;
        awardScore(state, 155);
        state.hitstopTimer = 0.04;
        state.trauma = Math.min(1, state.trauma + 0.18);
        out.sounds.push({ type: 'heartbeat' });
        spawnBurst(out.particles, WORLD_W * 0.5, WORLD_H * 0.5, 16, '#FB7185', 'orb', 210, 6, 0.5);
        out.particles.push({
          x: WORLD_W * 0.5,
          y: WORLD_H * 0.5,
          vx: 0,
          vy: 0,
          size: c.targetRadius,
          life: 0.4,
          color: '#FCD34D',
          kind: 'ring',
        });
        out.hudDirty = true;

        if (c.beatsSynced >= c.beatsRequired) {
          triggerMilestone(state, 'First Embryonic Heartbeat Established!', out, 'First Embryonic Heartbeat Established!');
          finishChapter(state, out);
          return;
        }
      } else if (c.invulnTimer <= 0) {
        if (applyDamage(state, WORLD_W * 0.5, WORLD_H * 0.5, out, 'Too Early or Late — Tap When Gold Ring Enters Green Band!')) {
          c.invulnTimer = 0.9;
          c.beatRingRadius = 232;
        }
      }
    }

    if (c.beatRingRadius < 46) {
      c.beatRingRadius = 232;
      if (c.invulnTimer <= 0) {
        if (applyDamage(state, WORLD_W * 0.5, WORLD_H * 0.5, out, 'Missed Beat — Tap Space or Click Inside the Green Band!')) {
          c.invulnTimer = 0.9;
        }
      }
    }
  }
}

// ============================================================================
// CHAPTER 5: LIVING ARCHITECTURE (Faster & denser radical enemies)
// ============================================================================
const ORGAN_COLORS: Record<OrganKind, string> = {
  brain: '#FCD34D',
  optic: '#67E8F9',
  heart: '#FB7185',
  limb: '#34D399',
};

function stepChapter5(state: SimulationState, dt: number, input: InputSnapshot, out: StepOutput): void {
  const c = state.ch5;
  c.invulnTimer = Math.max(0, c.invulnTimer - dt);
  c.pulseWaveTimer = Math.max(0, c.pulseWaveTimer - dt);
  c.somiteCooldown = Math.max(0, c.somiteCooldown - dt);
  c.somiteHeartPulse = Math.max(0, c.somiteHeartPulse - dt * 2.5);
  c.somiteGlow += dt * 3.8;

  const wantAction = input.actionJustPressed || input.pointerJustPressed;

  // PART 2: DORSAL SOMITE SPINE ALIGNMENT & 4-CHAMBER CARDIAC IMPULSE
  if (c.phase === 'somite_lock') {
    const maxIdx = Math.max(1, c.somiteRequired - 1);
    const waveSpeed = (2.35 + c.somiteLockedCount * 0.22) * state.daySpeedScale;
    c.somiteWavePos += c.somiteWaveDir * waveSpeed * dt;
    if (c.somiteWavePos >= maxIdx) {
      c.somiteWavePos = maxIdx;
      c.somiteWaveDir = -1;
    } else if (c.somiteWavePos <= 0) {
      c.somiteWavePos = 0;
      c.somiteWaveDir = 1;
    }

    c.somiteWindowOpen = Math.abs(c.somiteWavePos - c.somiteTargetIndex) <= 0.62;

    if (c.somitePrepTimer > 0) {
      c.somitePrepTimer = Math.max(0, c.somitePrepTimer - dt);
      if (c.somitePrepTimer <= 0) {
        out.hudDirty = true;
      }
      return;
    }

    if (wantAction && c.somiteCooldown <= 0) {
      c.somiteCooldown = 0.24;
      const pos = getSomitePosition(c.somiteTargetIndex, c.somiteRequired);
      if (c.somiteWindowOpen) {
        c.somiteLocked[c.somiteTargetIndex] = true;
        c.somiteLockedCount += 1;
        c.somiteHeartPulse = 1;
        awardScore(state, 160);
        state.hitstopTimer = 0.04;
        state.trauma = Math.min(1, state.trauma + 0.16);
        out.sounds.push({ type: 'lock' });
        spawnBurst(out.particles, pos.x, pos.y, 16, '#34D399', 'spark', 200, 5, 0.48);
        out.particles.push({
          x: pos.x,
          y: pos.y,
          vx: 0,
          vy: 0,
          size: 32,
          life: 0.4,
          color: '#FDE68A',
          kind: 'ring',
        });
        // Pulse the 4-chamber heart inside the embryo on each spinal somite lock!
        const heartSite = c.organs.find((o) => o.kind === 'heart');
        if (heartSite) {
          heartSite.pulse = 1;
          spawnBurst(out.particles, heartSite.x, heartSite.y, 10, '#FB7185', 'orb', 140, 5, 0.42);
        }

        // Advance cranio-caudally to next unlocked somite pair
        let nextTarget = -1;
        for (let i = 0; i < c.somiteRequired; i++) {
          if (!c.somiteLocked[i]) {
            nextTarget = i;
            break;
          }
        }
        c.somiteTargetIndex = nextTarget >= 0 ? nextTarget : c.somiteRequired - 1;
        out.hudDirty = true;

        if (c.somiteLockedCount >= c.somiteRequired) {
          triggerMilestone(state, 'Dorsal Somite Spine & 4-Chamber Heart Aligned!', out, null);
          finishChapter(state, out);
          return;
        }
      } else if (c.invulnTimer <= 0) {
        if (applyDamage(state, pos.x, pos.y, out, 'Off-Wave Pulse — Tap When the Gold Wave Hits the Target Somite!')) {
          c.invulnTimer = 0.9;
        }
      }
    }
    return;
  }

  // PART 1: MORPHOGEN ORGAN PRIMORDIA ROUTING
  c.pulseEnergy = Math.min(100, c.pulseEnergy + dt * 22);

  let ax = (input.right ? 1 : 0) - (input.left ? 1 : 0);
  let ay = (input.down ? 1 : 0) - (input.up ? 1 : 0);
  if (ax === 0 && ay === 0 && input.pointerActive) {
    const dx = input.pointerX - c.guideX;
    const dy = input.pointerY - c.guideY;
    if (Math.hypot(dx, dy) > 12) {
      ax = clamp(dx / 110, -1, 1);
      ay = clamp(dy / 110, -1, 1);
    }
  } else if (ax !== 0 && ay !== 0) {
    ax *= Math.SQRT1_2;
    ay *= Math.SQRT1_2;
  }

  const accel = 1 - Math.exp(-11 * dt);
  c.vx += (ax * 380 - c.vx) * accel;
  c.vy += (ay * 380 - c.vy) * accel;
  c.guideX = clamp(c.guideX + c.vx * dt, 90, WORLD_W - 90);
  c.guideY = clamp(c.guideY + c.vy * dt, 95, WORLD_H - 95);

  if (wantAction && c.pulseEnergy >= 40) {
    c.pulseEnergy -= 40;
    c.pulseWaveTimer = 0.35;
    out.sounds.push({ type: 'deflect' });
    out.particles.push({
      x: c.guideX,
      y: c.guideY,
      vx: 0,
      vy: 0,
      size: 112,
      life: 0.35,
      color: '#67E8F9',
      kind: 'ring',
    });
    let cleared = 0;
    for (let i = 0; i < c.radicals.length; i++) {
      const r = c.radicals[i];
      if (r.koTimer > 0) continue;
      if (Math.hypot(r.x - c.guideX, r.y - c.guideY) < 150) {
        r.koTimer = 0.28;
        cleared++;
        awardScore(state, 65);
        spawnBurst(out.particles, r.x, r.y, 10, '#F472B6', 'spark', 190, 5, 0.38);
      }
    }
    if (cleared > 0) {
      state.hitstopTimer = 0.035;
      out.hudDirty = true;
    }
  }

  c.orbSpawnTimer -= dt;
  const incompleteOrgans = c.organs.filter((o) => o.progress < 100);
  if (c.orbSpawnTimer <= 0 && c.orbs.length < 5 && incompleteOrgans.length > 0) {
    const pick = incompleteOrgans[Math.floor(Math.random() * incompleteOrgans.length)];
    c.orbs.push({
      id: state.nextEntityId++,
      x: 125,
      y: 250 + Math.random() * 230,
      vx: 115 + Math.random() * 45,
      vy: (Math.random() - 0.5) * 95,
      targetOrgan: pick.kind,
      radius: 17,
      color: ORGAN_COLORS[pick.kind],
      carried: false,
    });
    c.orbSpawnTimer = 1.45;
  }

  c.radicalSpawnTimer -= dt;
  if (c.radicalSpawnTimer <= 0 && c.radicals.length < 7) {
    const roll = Math.random();
    const kind = roll < 0.34 ? 'drifter' : roll < 0.7 ? 'seeker' : 'blocker';
    const fromRight = Math.random() < 0.65;
    c.radicals.push({
      id: state.nextEntityId++,
      kind,
      x: fromRight ? WORLD_W - 60 : WORLD_W * 0.5 + (Math.random() - 0.5) * 420,
      y: fromRight ? 130 + Math.random() * (WORLD_H - 260) : 75,
      vx: fromRight ? -155 : (Math.random() - 0.5) * 110,
      vy: fromRight ? (Math.random() - 0.5) * 110 : 145,
      radius: kind === 'blocker' ? 25 : 20,
      telegraph: 0,
      koTimer: 0,
    });
    c.radicalSpawnTimer = 1.65;
  }

  for (let i = c.orbs.length - 1; i >= 0; i--) {
    const orb = c.orbs[i];
    if (Math.hypot(c.guideX - orb.x, c.guideY - orb.y) < 62) {
      orb.carried = true;
    }
    if (orb.carried) {
      orb.x += (c.guideX - orb.x) * Math.min(1, dt * 11);
      orb.y += (c.guideY - orb.y) * Math.min(1, dt * 11);
    } else {
      orb.x += orb.vx * dt;
      orb.y += orb.vy * dt;
      if (orb.x < 100 || orb.x > WORLD_W - 100) orb.vx *= -1;
      if (orb.y < 100 || orb.y > WORLD_H - 100) orb.vy *= -1;
    }

    const organ = c.organs.find((o) => o.kind === orb.targetOrgan);
    if (organ && Math.hypot(orb.x - organ.x, orb.y - organ.y) < 56) {
      const wasDone = organ.progress >= 100;
      organ.progress = Math.min(100, organ.progress + 34);
      organ.pulse = 1;
      awardScore(state, 110);
      out.sounds.push({ type: 'pickup' });
      spawnBurst(out.particles, organ.x, organ.y, 14, orb.color, 'orb', 175, 6, 0.45);
      if (!wasDone && organ.progress >= 100) {
        triggerMilestone(state, `${organ.label} Formed!`, out, `${organ.label} fully established!`);
        out.sounds.push({ type: 'lock' });
      }
      out.hudDirty = true;
      c.orbs.splice(i, 1);
    }
  }

  for (let i = 0; i < c.organs.length; i++) {
    c.organs[i].pulse = Math.max(0, c.organs[i].pulse - dt * 2.5);
  }

  for (let i = c.radicals.length - 1; i >= 0; i--) {
    const r = c.radicals[i];
    if (r.koTimer > 0) {
      r.koTimer -= dt;
      if (r.koTimer <= 0) c.radicals.splice(i, 1);
      continue;
    }

    if (r.kind === 'seeker') {
      const dx = c.guideX - r.x;
      const dy = c.guideY - r.y;
      const d = Math.hypot(dx, dy);
      if (d < 275) {
        r.telegraph = Math.min(1, r.telegraph + dt * 2.6);
      }
      if (d > 1) {
        const sp = r.telegraph > 0.75 ? 235 : 125;
        r.vx += ((dx / d) * sp - r.vx) * Math.min(1, dt * 3.5);
        r.vy += ((dy / d) * sp - r.vy) * Math.min(1, dt * 3.5);
      }
    } else if (r.kind === 'blocker' && incompleteOrgans.length > 0) {
      const target = incompleteOrgans[r.id % incompleteOrgans.length];
      const angle = Math.atan2(r.y - target.y, r.x - target.x) + dt * 2.2;
      r.vx = (target.x + Math.cos(angle) * 74 - r.x) * 3.5;
      r.vy = (target.y + Math.sin(angle) * 74 - r.y) * 3.5;
    }

    r.x += r.vx * dt;
    r.y += r.vy * dt;
    if (r.x < 70 || r.x > WORLD_W - 70) r.vx *= -1;
    if (r.y < 80 || r.y > WORLD_H - 80) r.vy *= -1;

    if (Math.hypot(c.guideX - r.x, c.guideY - r.y) < r.radius + 17 && c.invulnTimer <= 0) {
      if (applyDamage(state, c.guideX, c.guideY, out, 'Metabolic Radical Impact — Pulse Space/Click to Clear!')) {
        c.invulnTimer = 0.9;
        r.koTimer = 0.25;
      }
    }
  }

  if (c.organs.every((o) => o.progress >= 100)) {
    if (state.activeDayNumber && getOdysseyDay(state.activeDayNumber).mission.mode === 'ch5_organs') {
      finishChapter(state, out);
      return;
    }
    // Transition into Chapter 5 Part 2: Dorsal Somite Alignment!
    c.phase = 'somite_lock';
    c.orbs = [];
    c.radicals = [];
    c.somitePrepTimer = 3.2;
    c.somiteWavePos = 0;
    c.somiteWaveDir = 1;
    c.somiteTargetIndex = 0;
    c.somiteLockedCount = 0;
    c.somiteLocked = new Array<boolean>(c.somiteRequired).fill(false);
    triggerMilestone(
      state,
      'Part 2 Unlocked — Align the Golden Notochord Wave on All 8 Dorsal Somites!',
      out,
      null
    );
    out.sounds.push({ type: 'lock' });
    out.hudDirty = true;
  }
}

// ============================================================================
// CHAPTER 6: APOPTOSIS SCULPTING (With drifting stress spores) & FETAL AWAKENING
// ============================================================================
function stepChapter6(state: SimulationState, dt: number, input: InputSnapshot, out: StepOutput): void {
  const c = state.ch6;
  c.sculptCooldown = Math.max(0, c.sculptCooldown - dt);
  c.boneWarningFlash = Math.max(0, c.boneWarningFlash - dt * 2.4);
  c.invulnTimer = Math.max(0, c.invulnTimer - dt);

  const wantAction = input.actionJustPressed || input.pointerJustPressed;

  if (c.phase === 'apoptosis') {
    const ax = (input.right ? 1 : 0) - (input.left ? 1 : 0);
    const ay = (input.down ? 1 : 0) - (input.up ? 1 : 0);
    if (ax !== 0 || ay !== 0) {
      c.reticleX = clamp(c.reticleX + ax * 365 * dt, CH6_HAND_CENTER_X - 260, CH6_HAND_CENTER_X + 260);
      c.reticleY = clamp(c.reticleY + ay * 365 * dt, CH6_HAND_CENTER_Y - 280, CH6_HAND_CENTER_Y + 90);
    } else if (input.pointerActive) {
      c.reticleX = clamp(input.pointerX, CH6_HAND_CENTER_X - 260, CH6_HAND_CENTER_X + 260);
      c.reticleY = clamp(input.pointerY, CH6_HAND_CENTER_Y - 280, CH6_HAND_CENTER_Y + 90);
    }

    // Spawn drifting inflammatory stress spores across the hand plate
    c.sporeSpawnTimer -= dt;
    if (c.sporeSpawnTimer <= 0 && c.stressSpores.length < 4) {
      const fromLeft = Math.random() < 0.5;
      c.stressSpores.push({
        id: state.nextEntityId++,
        x: fromLeft ? CH6_HAND_CENTER_X - 320 : CH6_HAND_CENTER_X + 320,
        y: CH6_HAND_CENTER_Y - 220 + Math.random() * 240,
        vx: (fromLeft ? 1 : -1) * (135 + Math.random() * 55),
        vy: (Math.random() - 0.5) * 75,
        radius: 19,
      });
      c.sporeSpawnTimer = 1.65;
    }

    for (let i = c.stressSpores.length - 1; i >= 0; i--) {
      const sp = c.stressSpores[i];
      sp.x += sp.vx * dt;
      sp.y += sp.vy * dt;
      if (Math.hypot(c.reticleX - sp.x, c.reticleY - sp.y) < sp.radius + 14 && c.invulnTimer <= 0) {
        if (applyDamage(state, c.reticleX, c.reticleY, out, 'Inflammatory Spore Hit — Dodge Purple Spores!')) {
          c.invulnTimer = 0.9;
          c.stressSpores.splice(i, 1);
          continue;
        }
      }
      if (Math.abs(sp.x - CH6_HAND_CENTER_X) > 390) {
        c.stressSpores.splice(i, 1);
      }
    }

    for (let i = 0; i < c.webCells.length; i++) {
      const w = c.webCells[i];
      w.pulsePhase += dt * 3.8;
      if (!w.alive && w.dissolveTimer > 0) {
        w.dissolveTimer = Math.max(0, w.dissolveTimer - dt);
      }
    }

    if (wantAction && c.sculptCooldown <= 0) {
      c.sculptCooldown = 0.2;
      let sculpted = false;
      for (let i = 0; i < c.webCells.length; i++) {
        const w = c.webCells[i];
        if (!w.alive) continue;
        if (Math.hypot(c.reticleX - w.x, c.reticleY - w.y) <= w.radius + 13) {
          w.alive = false;
          w.dissolveTimer = 0.45;
          c.sculptedCount += 1;
          sculpted = true;
          awardScore(state, 105);
          state.hitstopTimer = 0.03;
          out.sounds.push({ type: 'sculpt' });
          spawnBurst(out.particles, w.x, w.y, 12, '#FCD34D', 'cell', 155, 5, 0.45);
          out.particles.push({ x: w.x, y: w.y, vx: 0, vy: 0, size: 22, life: 0.3, color: '#FDE68A', kind: 'ring' });
          out.hudDirty = true;
          break;
        }
      }

      if (!sculpted) {
        let struckBone = false;
        for (let i = 0; i < CH6_FINGER_RAYS.length; i++) {
          const ray = CH6_FINGER_RAYS[i];
          if (distToSegment(c.reticleX, c.reticleY, ray.baseX, ray.baseY, ray.tipX, ray.tipY) < ray.width * 0.72) {
            struckBone = true;
            break;
          }
        }
        if (struckBone && c.invulnTimer <= 0) {
          c.boneWarningFlash = 1;
          if (applyDamage(state, c.reticleX, c.reticleY, out, 'Protect Developing Finger Bones — Target Amber Webbing!')) {
            c.invulnTimer = 0.9;
          }
        } else {
          out.sounds.push({ type: 'surge' });
        }
      }

      if (c.sculptedCount >= c.totalWebCells) {
        if (state.activeDayNumber && getOdysseyDay(state.activeDayNumber).mission.mode === 'ch6_apoptosis') {
          finishChapter(state, out);
          return;
        }
        c.phase = 'awakening';
        c.stressSpores = [];
        c.prepTimer = 6.2; // Allow narrator instructions to complete before beats count
        c.awakeningRing = 232;
        triggerMilestone(
          state,
          'All Five Digits Sculpted — Listen & Watch the Golden Fetal Pulse!',
          out,
          'Fingers separated by programmed apoptosis. Synchronize six steady beats to awaken the fetal period.'
        );
        out.sounds.push({ type: 'lock' });
        spawnBurst(out.particles, CH6_HAND_CENTER_X, CH6_HAND_CENTER_Y - 100, 24, '#FCD34D', 'orb', 220, 7, 0.65);
        out.hudDirty = true;
      }
    }
  } else {
    c.tailRegression = Math.max(0, c.tailRegression - dt * 0.35);
    c.fetalGlow = Math.min(1, c.fetalGlow + dt * 0.4);
    const speed = 82 + c.awakeningBeats * 7;

    if (c.prepTimer > 0) {
      c.prepTimer = Math.max(0, c.prepTimer - dt);
      c.awakeningRing -= speed * dt;
      if (c.awakeningRing < 56) {
        c.awakeningRing = 232;
      }
      if (c.prepTimer <= 0) {
        c.awakeningRing = 232;
        out.hudDirty = true;
      }
      return;
    }

    c.awakeningRing -= speed * dt;
    const windowOpen = Math.abs(c.awakeningRing - 92) <= 30;

    if (wantAction && c.sculptCooldown <= 0) {
      c.sculptCooldown = 0.25;
      if (windowOpen) {
        c.awakeningBeats += 1;
        c.awakeningRing = 232;
        awardScore(state, 175);
        state.hitstopTimer = 0.04;
        out.sounds.push({ type: 'heartbeat' });
        spawnBurst(out.particles, WORLD_W * 0.5, WORLD_H * 0.5, 18, '#FCD34D', 'orb', 210, 7, 0.55);
        out.particles.push({
          x: WORLD_W * 0.5,
          y: WORLD_H * 0.5,
          vx: 0,
          vy: 0,
          size: 92,
          life: 0.45,
          color: '#FDE68A',
          kind: 'ring',
        });
        out.hudDirty = true;

        if (c.awakeningBeats >= c.awakeningRequired) {
          triggerMilestone(state, 'Fetal Awakening Complete — Entering Week 9+!', out, null);
          finishChapter(state, out);
          return;
        }
      } else if (c.invulnTimer <= 0) {
        if (applyDamage(state, WORLD_W * 0.5, WORLD_H * 0.5, out, 'Tap When the Golden Ring Enters the Green Band!')) {
          c.invulnTimer = 0.9;
          c.awakeningRing = 232;
        }
      }
    }

    if (c.awakeningRing < 46) {
      c.awakeningRing = 232;
      if (c.invulnTimer <= 0) {
        if (applyDamage(state, WORLD_W * 0.5, WORLD_H * 0.5, out, 'Missed Fetal Beat — Tap Inside the Green Band!')) {
          c.invulnTimer = 0.9;
        }
      }
    }
  }
}
