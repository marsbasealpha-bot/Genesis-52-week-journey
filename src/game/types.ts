export type GameState = 'title' | 'transition' | 'playing' | 'paused' | 'gameover';

export type OutcomeKind = 'chapter_clear' | 'victory' | 'defeat' | null;

export type ChapterId = 1 | 2 | 3 | 4 | 5 | 6;

export interface ChapterVideoClip {
  label: string;
  start: number;
  end: number;
  caption: string;
}

export interface ChapterMeta {
  id: ChapterId;
  shortTag: string;
  timelineLabel: string;
  title: string;
  subtitle: string;
  objective: string;
  controlHint: string;
  scienceSummary: string;
  narrationScript: string;
  scienceFacts: string[];
  clipStart: number;
  clipEnd: number;
  videoClips: ChapterVideoClip[];
  locationName: string;
  mapX: number; // 0..100 SVG map coordinates
  mapY: number;
  accentHex: string;
}

export interface InputSnapshot {
  up: boolean;
  down: boolean;
  left: boolean;
  right: boolean;
  upJustPressed: boolean;
  leftJustPressed: boolean;
  rightJustPressed: boolean;
  actionHeld: boolean;
  actionJustPressed: boolean;
  pointerX: number;
  pointerY: number;
  pointerActive: boolean;
  pointerJustPressed: boolean;
}

export interface HudSnapshot {
  gameState: GameState;
  outcome: OutcomeKind;
  chapterId: ChapterId;
  activeDayNumber: number | null;
  completedDays: number[];
  highestUnlocked: ChapterId;
  score: number;
  bestScore: number;
  combo: number;
  integrity: number;
  maxIntegrity: number;
  phaseLabel: string;
  objectiveText: string;
  milestoneText: string | null;
  energyLabel: string;
  muted: boolean;
  narrationEnabled: boolean;
  elapsedSeconds: number;
}

export interface RunSummary {
  outcome: Exclude<OutcomeKind, null>;
  chapterId: ChapterId;
  dayNumber: number | null;
  score: number;
  bestScore: number;
  clearTimeSeconds: number;
  integrityRemaining: number;
  maxIntegrity: number;
  progressPercent: number;
  milestonesReached: number;
  scienceNote: string;
}

export interface SoundEvent {
  type:
    | 'surge'
    | 'pickup'
    | 'lock'
    | 'deflect'
    | 'divide'
    | 'hcg'
    | 'zip'
    | 'heartbeat'
    | 'sculpt'
    | 'rotate'
    | 'strand_clear'
    | 'hurt'
    | 'chapter_clear'
    | 'victory'
    | 'defeat';
  intensity?: number;
}

export interface ParticleSpawn {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  life: number;
  color: string;
  kind: 'mote' | 'ring' | 'spark' | 'orb' | 'cell';
}

// --- Chapter 1: Fallopian Voyage ---
export type Ch1ThreatKind = 'macrophage' | 'mucus' | 'eddy';

export interface Ch1Threat {
  id: number;
  kind: Ch1ThreatKind;
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  phase: number;
  telegraph: number;
  lungeTimer: number;
  koTimer: number;
  hitFlash: number;
}

export interface Ch1Pickup {
  id: number;
  x: number;
  y: number;
  vx: number;
  radius: number;
  kind: 'atp' | 'companion';
  collected: boolean;
}

export interface Chapter1State {
  playerX: number;
  playerY: number;
  vx: number;
  vy: number;
  tailPhase: number;
  distance: number;
  targetDistance: number;
  surgeEnergy: number;
  surgeActiveTimer: number;
  invulnTimer: number;
  spawnTimer: number;
  pickupTimer: number;
  companions: number;
  threats: Ch1Threat[];
  pickups: Ch1Pickup[];
  scrollOffset: number;
}

// --- Chapter 2: Molecular Fusion ---
export interface Ch2Rival {
  id: number;
  angle: number;
  dist: number;
  speed: number;
  state: 'inbound' | 'deflected';
  vx: number;
  vy: number;
  tailPhase: number;
}

export interface Chapter2State {
  phase: 'docking' | 'fusion' | 'zona_shield';
  playerAngle: number;
  playerRadius: number;
  junoAngles: number[];
  junoLocked: boolean[];
  locksCompleted: number;
  oocyteRotation: number;
  dockCooldown: number;
  fusionTimer: number;
  shieldProgress: number;
  shieldWaveRadius: number;
  pulseCooldown: number;
  invulnTimer: number;
  rivalSpawnTimer: number;
  rivals: Ch2Rival[];
}

// --- Chapter 3: Molecular Building-Blocks Tetris & hCG Signal ---
export type MoleculePieceKind =
  | 'nucleotide_i'
  | 'phospho_l'
  | 'peptide_j'
  | 'lipid_t'
  | 'helix_s'
  | 'ribose_z'
  | 'hexose_o';

export interface MoleculeCellOffset {
  dx: number;
  dy: number;
  atomTag: string;
}

export interface ActiveMoleculePiece {
  kind: MoleculePieceKind;
  name: string;
  color: string;
  accentColor: string;
  x: number; // grid column
  y: number; // grid row
  cells: MoleculeCellOffset[];
}

export interface LockedMoleculeNode {
  kind: MoleculePieceKind;
  color: string;
  accentColor: string;
  atomTag: string;
  flash: number;
}

export interface Ch3Hazard {
  id: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  kind: 'acid' | 'spore' | 'barrier';
  hp?: number;
  telegraph: number;
  koTimer: number;
}

export interface Ch3Molecule {
  id: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  kind: 'nutrient' | 'hcg';
  life: number;
}

export interface Chapter3State {
  phase: 'molecular_tetris' | 'hcg_signal';
  // Phase A: Molecular Polyomino Assembly (Tetris with locking organic molecules)
  cols: number;
  rows: number;
  grid: Array<Array<LockedMoleculeNode | null>>;
  activePiece: ActiveMoleculePiece;
  nextKind: MoleculePieceKind;
  dropTimer: number;
  dropInterval: number;
  moveRepeatTimer: number;
  linesCleared: number;
  linesRequired: number;
  cellCount: number;
  strandFlashTimer: number;
  // Phase B: Implanted Blastocyst hCG Broadcast
  blastocystX: number;
  blastocystY: number;
  hcgLevel: number;
  aimAngle: number;
  fireCooldown: number;
  invulnTimer: number;
  spawnTimer: number;
  hazards: Ch3Hazard[];
  molecules: Ch3Molecule[];
  luteumX: number;
  luteumY: number;
}

// --- Chapter 4: Neural Zipper & First Beat ---
export interface NeuralNode {
  id: number;
  y: number;
  gap: number;
  pulsePhase: number;
  zipped: boolean;
  flash: number;
}

export interface MisfoldSpore {
  id: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
}

export interface Chapter4State {
  phase: 'neural_zip' | 'first_beat';
  cursorX: number;
  cursorY: number;
  nodes: NeuralNode[];
  misfoldSpores: MisfoldSpore[];
  sporeSpawnTimer: number;
  zippedCount: number;
  activeNodeIndex: number;
  zipCooldown: number;
  beatPrepTimer: number;
  beatRingRadius: number;
  targetRadius: number;
  beatsSynced: number;
  beatsRequired: number;
  heartScale: number;
  beatWindowOpen: boolean;
  beatCooldown: number;
  invulnTimer: number;
}

// --- Chapter 5: Organogenesis Architect ---
export type OrganKind = 'brain' | 'heart' | 'optic' | 'limb';

export interface OrganSite {
  kind: OrganKind;
  label: string;
  x: number;
  y: number;
  progress: number;
  pulse: number;
}

export interface MorphogenOrb {
  id: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  targetOrgan: OrganKind;
  radius: number;
  color: string;
  carried: boolean;
}

export interface RadicalEnemy {
  id: number;
  kind: 'drifter' | 'seeker' | 'blocker';
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  telegraph: number;
  koTimer: number;
}

export interface Chapter5State {
  phase: 'morphogens' | 'somite_lock';
  guideX: number;
  guideY: number;
  vx: number;
  vy: number;
  pulseEnergy: number;
  pulseWaveTimer: number;
  organs: OrganSite[];
  orbs: MorphogenOrb[];
  radicals: RadicalEnemy[];
  orbSpawnTimer: number;
  radicalSpawnTimer: number;
  invulnTimer: number;
  somiteGlow: number;
  // Part 2: Dorsal Somite Alignment & 4-Chamber Cardiac Impulse
  somitePrepTimer: number;
  somiteLocked: boolean[];
  somiteLockedCount: number;
  somiteRequired: number;
  somiteTargetIndex: number;
  somiteWavePos: number;
  somiteWaveDir: 1 | -1;
  somiteWindowOpen: boolean;
  somiteCooldown: number;
  somiteHeartPulse: number;
}

// --- Chapter 6: Sculpting Form & Fetal Awakening ---
export interface WebCell {
  id: number;
  x: number;
  y: number;
  radius: number;
  slotIndex: number;
  alive: boolean;
  dissolveTimer: number;
  pulsePhase: number;
}

export interface StressSpore {
  id: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
}

export interface Chapter6State {
  phase: 'apoptosis' | 'awakening';
  reticleX: number;
  reticleY: number;
  webCells: WebCell[];
  stressSpores: StressSpore[];
  sporeSpawnTimer: number;
  sculptedCount: number;
  totalWebCells: number;
  sculptCooldown: number;
  boneWarningFlash: number;
  prepTimer: number;
  awakeningRing: number;
  awakeningBeats: number;
  awakeningRequired: number;
  fetalGlow: number;
  tailRegression: number;
  invulnTimer: number;
}

export interface SimulationState {
  gameState: GameState;
  outcome: OutcomeKind;
  chapterId: ChapterId;
  activeDayNumber: number | null;
  completedDays: number[];
  daySpeedScale: number;
  highestUnlocked: ChapterId;
  score: number;
  bestScore: number;
  combo: number;
  integrity: number;
  maxIntegrity: number;
  elapsedSeconds: number;
  chapterElapsed: number;
  graceTimer: number;
  hitstopTimer: number;
  trauma: number;
  hurtFlash: number;
  pendingDefeatTimer: number;
  milestoneText: string | null;
  milestoneTimer: number;
  milestonesReached: number;
  pendingNarration: string | null;
  nextEntityId: number;
  titleTime: number;
  ch1: Chapter1State;
  ch2: Chapter2State;
  ch3: Chapter3State;
  ch4: Chapter4State;
  ch5: Chapter5State;
  ch6: Chapter6State;
}
