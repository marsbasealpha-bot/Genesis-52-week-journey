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

// --- Week 1 Bespoke Daily Mini-Games (Days 1, 2, 3, 6, 7) ---
export interface Day1WaveGate {
  id: number;
  x: number;
  y: number;
  radius: number;
  passed: boolean;
  missed: boolean;
  phase: number;
}

export interface Day1AtpPearl {
  id: number;
  x: number;
  y: number;
  collected: boolean;
}

export interface Day1CiliaryState {
  mode: 'day1_ciliary';
  playerX: number;
  playerY: number;
  vy: number;
  tailPhase: number;
  scrollX: number;
  waveBoost: number;
  surgeEnergy: number;
  surgeTimer: number;
  gatesCleared: number;
  gatesRequired: number;
  gatesSpawned: number;
  spawnTimer: number;
  invulnTimer: number;
  gates: Day1WaveGate[];
  pearls: Day1AtpPearl[];
}

export interface Day2MucusCurtain {
  id: number;
  x: number;
  seamY: number;
  seamHalfH: number;
  sheared: boolean;
  shearAnim: number;
  passed: boolean;
  speed: number;
  phase: number;
}

export interface Day2MucusState {
  mode: 'day2_mucus';
  playerX: number;
  playerY: number;
  vy: number;
  tailPhase: number;
  scrollX: number;
  dragSlowTimer: number;
  dashEnergy: number;
  dashTimer: number;
  curtainsSheared: number;
  curtainsRequired: number;
  spawnTimer: number;
  invulnTimer: number;
  curtains: Day2MucusCurtain[];
}

export interface Day3ShadowPocket {
  x: number;
  y: number;
  radius: number;
}

export interface Day3PatrolMacrophage {
  id: number;
  baseX: number;
  baseY: number;
  x: number;
  y: number;
  orbitRadius: number;
  orbitSpeed: number;
  orbitPhase: number;
  coneAngle: number;
  coneTurnSpeed: number;
  coneLength: number;
  coneHalfAngle: number;
  alertTimer: number;
}

export interface Day3StealthState {
  mode: 'day3_stealth';
  playerX: number;
  playerY: number;
  vx: number;
  vy: number;
  facingAngle: number;
  tailPhase: number;
  inShadow: boolean;
  cloakDashEnergy: number;
  cloakDashTimer: number;
  sectorsCleared: number;
  sectorsRequired: number;
  exitX: number;
  exitY: number;
  exitRadius: number;
  invulnTimer: number;
  shadows: Day3ShadowPocket[];
  patrols: Day3PatrolMacrophage[];
}

export interface Day6ChromatidPair {
  id: number;
  offsetAlongEquator: number;
  driftPhase: number;
  driftAmp: number;
  driftSpeed: number;
  color: string;
}

export interface Day6SpindleState {
  mode: 'day6_spindle';
  divisionIndex: number; // 0..3 (1->2, 2->4, 4->8, 8->16)
  divisionsRequired: number;
  equatorAngle: number;
  bladeAngle: number;
  alignmentTimer: number;
  alignmentError: number;
  inMetaphaseWindow: boolean;
  cleaveFlashTimer: number;
  cleaveCooldown: number;
  cellCount: number;
  invulnTimer: number;
  chromatids: Day6ChromatidPair[];
}

export interface Day7ZonaSegment {
  id: number;
  startAngle: number;
  endAngle: number;
  isFissure: boolean;
  hp: number;
  maxHp: number;
  hitFlash: number;
}

export interface Day7EnzymeSpark {
  id: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  turboTimer: number;
}

export interface Day7HatchState {
  mode: 'day7_hatch';
  paddleAngle: number;
  paddleHalfArc: number;
  shellRadius: number;
  paddleRadius: number;
  pulseCooldown: number;
  pulseFlash: number;
  fissuresBroken: number;
  fissuresRequired: number;
  invulnTimer: number;
  segments: Day7ZonaSegment[];
  sparks: Day7EnzymeSpark[];
}

export type Week1CustomGameState =
  | Day1CiliaryState
  | Day2MucusState
  | Day3StealthState
  | Day6SpindleState
  | Day7HatchState;

// --- Week 2 Bespoke Daily Mini-Games (Days 8, 9, 10, 11, 13, 14) ---
export interface Day8CapillaryTarget {
  id: number;
  x: number;
  y: number;
  radius: number;
  connected: boolean;
  pulsePhase: number;
}

export interface Day8Leukocyte {
  id: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  stunTimer: number;
  phase: number;
}

export interface Day8BurrowState {
  mode: 'day8_burrow';
  tipX: number;
  tipY: number;
  vx: number;
  vy: number;
  angle: number;
  drillEnergy: number;
  drillTimer: number;
  invulnTimer: number;
  capillariesConnected: number;
  capillariesRequired: number;
  trail: Array<{ x: number; y: number }>;
  capillaries: Day8CapillaryTarget[];
  leukocytes: Day8Leukocyte[];
}

export interface Day9NutrientPocket {
  id: number;
  x: number;
  y: number;
  radius: number;
  captured: boolean;
  pulsePhase: number;
}

export interface Day9EnzymePatrol {
  id: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  phase: number;
}

export interface Day9TerritoryState {
  mode: 'day9_territory';
  playerX: number;
  playerY: number;
  vx: number;
  vy: number;
  homeRadius: number;
  sealEnergy: number;
  sealTimer: number;
  invulnTimer: number;
  trail: Array<{ x: number; y: number }>;
  pocketsCaptured: number;
  pocketsRequired: number;
  pockets: Day9NutrientPocket[];
  enzymes: Day9EnzymePatrol[];
}

export interface Day10OsmoticDrop {
  id: number;
  x: number;
  y: number;
  vy: number;
  deltaPressure: number;
  kind: 'plasma' | 'surge';
}

export interface Day10AmnioticState {
  mode: 'day10_amniotic';
  pressure: number; // 0..100, safe equilibrium band 44..72
  targetMin: number;
  targetMax: number;
  stability: number; // 0..100 win progress
  stabilityRequired: number;
  driftPhase: number;
  ventCooldown: number;
  pumpFlash: number;
  ventFlash: number;
  invulnTimer: number;
  spawnTimer: number;
  drops: Day10OsmoticDrop[];
}

export type CapillaryTileKind = 'straight' | 'curve' | 'tee' | 'cross';

export interface Day11PipeTile {
  row: number;
  col: number;
  kind: CapillaryTileKind;
  rotation: number; // 0, 1, 2, 3 (x90 deg clockwise)
  powered: boolean;
  pulse: number;
}

export interface Day11CapillaryState {
  mode: 'day11_capillary';
  rows: number;
  cols: number;
  sourceRow: number;
  sinkRow: number;
  cursorRow: number;
  cursorCol: number;
  boardIndex: number;
  boardsRequired: number;
  boardClearTimer: number;
  rotateCooldown: number;
  flowRatio: number;
  tiles: Day11PipeTile[];
}

export interface Day13VillusFrond {
  index: number;
  baseX: number;
  baseY: number;
  height: number; // 40..270
  targetHeight: number;
  swayPhase: number;
  pulseTimer: number;
  branchLevel: number; // 1..3
}

export interface Day13DriftOrb {
  id: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  kind: 'oxygen' | 'nutrient' | 'toxin';
  phase: number;
}

export interface Day13VilliState {
  mode: 'day13_villi';
  selectedIndex: number;
  pulseCooldown: number;
  invulnTimer: number;
  orbsAbsorbed: number;
  orbsRequired: number;
  spawnTimer: number;
  fronds: Day13VillusFrond[];
  orbs: Day13DriftOrb[];
}

export interface Day14Dipole {
  id: number;
  x: number;
  y: number;
  angle: number; // target is -Math.PI/2 (cranial north)
  driftSpeed: number;
  locked: boolean;
  lockFlash: number;
}

export interface Day14CompassState {
  mode: 'day14_compass';
  cursorX: number;
  cursorY: number;
  pulseCooldown: number;
  pulseWaveTimer: number;
  pulseWaveX: number;
  pulseWaveY: number;
  dipolesLocked: number;
  dipolesRequired: number;
  axisGlow: number;
  dipoles: Day14Dipole[];
}

export type Week2CustomGameState =
  | Day8BurrowState
  | Day9TerritoryState
  | Day10AmnioticState
  | Day11CapillaryState
  | Day13VilliState
  | Day14CompassState;

// --- Week 3 Bespoke Daily Mini-Games (Days 15, 16, 17, 19, 21) ---
export interface Day15EpiblastCell {
  id: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  herded: boolean;
  phase: number;
}

export interface Day15HerdingState {
  mode: 'day15_herding';
  cursorX: number;
  cursorY: number;
  pulseCooldown: number;
  pulseWaveTimer: number;
  pulseWaveX: number;
  pulseWaveY: number;
  cellsHerded: number;
  cellsRequired: number;
  spawnTimer: number;
  cells: Day15EpiblastCell[];
}

export type GermLayerKind = 'ectoderm' | 'mesoderm' | 'endoderm';

export interface Day16StemPacket {
  id: number;
  x: number;
  y: number;
  vx: number;
  kind: GermLayerKind;
  routedLane: number | null; // 0=ecto, 1=meso, 2=endo once past splitter
  resolved: boolean;
}

export interface Day16SorterState {
  mode: 'day16_sorter';
  selectedLane: number; // 0=ectoderm (top), 1=mesoderm (mid), 2=endoderm (bot)
  sortedCount: number;
  sortedRequired: number;
  spawnTimer: number;
  invulnTimer: number;
  gateFlash: number;
  packets: Day16StemPacket[];
}

export interface Day17Mirror {
  id: number;
  x: number;
  y: number;
  angleStep: number; // 0..3 -> 0, 45, 90, 135 deg mirror normal
  hit: boolean;
}

export interface Day17Receptor {
  id: number;
  x: number;
  y: number;
  radius: number;
  lit: boolean;
}

export interface Day17BeamState {
  mode: 'day17_shh_beam';
  boardIndex: number;
  boardsRequired: number;
  selectedMirrorIndex: number;
  rotateCooldown: number;
  boardClearTimer: number;
  emitterX: number;
  emitterY: number;
  emitterDirX: number;
  emitterDirY: number;
  mirrors: Day17Mirror[];
  receptors: Day17Receptor[];
  beamPoints: Array<{ x: number; y: number }>;
  receptorsLit: number;
}

export interface Day19OrigamiState {
  mode: 'day19_origami';
  foldStage: number; // 0..foldsRequired
  foldsRequired: number;
  currentAngle: number; // 0 (flat plate) .. 1 (closed neural arch)
  targetAngle: number;
  wavePhase: number;
  waveError: number;
  inFoldWindow: boolean;
  foldCooldown: number;
  foldFlash: number;
  invulnTimer: number;
}

export interface Day21BloodIsland {
  id: number;
  x: number;
  y: number;
  radius: number;
  linked: boolean;
  pulsePhase: number;
}

export interface Day21DeadZone {
  x: number;
  y: number;
  radius: number;
}

export interface Day21ConstellationState {
  mode: 'day21_constellation';
  tipX: number;
  tipY: number;
  vx: number;
  vy: number;
  burstEnergy: number;
  burstTimer: number;
  invulnTimer: number;
  linkedOrder: number[]; // indices of linked islands
  islands: Day21BloodIsland[];
  deadZones: Day21DeadZone[];
  loopClosed: boolean;
}

export type Week3CustomGameState =
  | Day15HerdingState
  | Day16SorterState
  | Day17BeamState
  | Day19OrigamiState
  | Day21ConstellationState;

// --- Week 4 Bespoke Daily Mini-Games (Days 24, 25, 26, 28) ---
export interface Day24CranialIrisState {
  mode: 'day24_cranial_iris';
  sealStage: number; // 0..sealsRequired
  sealsRequired: number;
  apertureRadius: number; // shrinks as cranial iris closes
  targetAperture: number;
  irisPhase: number;
  irisError: number;
  inSealWindow: boolean;
  sealCooldown: number;
  sealFlash: number;
  invulnTimer: number;
}

export interface Day25SplineNode {
  id: number;
  label: string;
  x: number;
  y: number;
  targetX: number;
  targetY: number;
  locked: boolean;
}

export interface Day25CardiacLoopState {
  mode: 'day25_cardiac_loop';
  cursorX: number;
  cursorY: number;
  activeNodeIndex: number;
  nodesLocked: number;
  beatPhase: number;
  pulseCooldown: number;
  nodes: Day25SplineNode[];
}

export interface Day26CascadeNote {
  id: number;
  lane: number; // 0=left, 1=mid, 2=right
  y: number;
  vy: number;
  hit: boolean;
  missed: boolean;
}

export interface Day26SpinalCascadeState {
  mode: 'day26_spinal_cascade';
  selectedLane: number; // 0, 1, 2
  sealedCount: number;
  sealedRequired: number;
  spawnTimer: number;
  laneFlash: [number, number, number];
  invulnTimer: number;
  notes: Day26CascadeNote[];
}

export interface Day28VesiclePair {
  id: number;
  label: string;
  leftX: number; // mirrored right is WORLD_W - leftX
  y: number;
  radius: number;
  kind: 'optic' | 'otic';
  locked: boolean;
  pulsePhase: number;
}

export interface Day28TwinCupsState {
  mode: 'day28_twin_cups';
  cursorX: number; // always on left half (120 .. 620), mirrored right is WORLD_W - cursorX
  cursorY: number;
  pulseCooldown: number;
  pulseFlash: number;
  pairsLocked: number;
  pairsRequired: number;
  pairs: Day28VesiclePair[];
}

export type Week4CustomGameState =
  | Day24CranialIrisState
  | Day25CardiacLoopState
  | Day26SpinalCascadeState
  | Day28TwinCupsState;

// --- Week 5 Bespoke Daily Mini-Games (Days 29–35) ---
export interface Day29TwinLobeState {
  mode: 'day29_twin_lobe';
  leftInflation: number; // 0..100
  rightInflation: number; // 0..100
  expectedSide: 'left' | 'right';
  pumpsCompleted: number;
  pumpsRequired: number;
  rhythmPhase: number;
  pumpCooldown: number;
  leftFlash: number;
  rightFlash: number;
  invulnTimer: number;
}

export interface Day30FgfPacket {
  id: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  active: boolean;
}

export interface Day30LimbPocket {
  id: number;
  side: 'left' | 'right';
  x: number;
  y: number;
  baseY: number;
  radius: number;
  bobPhase: number;
  hitFlash: number;
}

export interface Day30FgfSlingshotState {
  mode: 'day30_fgf_slingshot';
  aimAngle: number; // radians, pointing upward (-PI to 0)
  aimPower: number; // 0.45..1.0
  launchCooldown: number;
  hits: number;
  hitsRequired: number;
  packets: Day30FgfPacket[];
  pockets: Day30LimbPocket[];
  cloudPhase: number;
}

export interface Day31LensRing {
  index: number;
  label: string;
  radius: number;
  angle: number;
  targetAngle: number;
  locked: boolean;
}

export interface Day31LensFocusState {
  mode: 'day31_lens_focus';
  stage: number; // 1 = Left Eye, 2 = Right Eye
  totalStages: number;
  selectedRing: number; // 0, 1, 2
  rings: Day31LensRing[];
  focusSharpness: number; // 0..1
  lockCooldown: number;
  stageFlash: number;
}

export interface Day32LungBranch {
  id: number;
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  side: 'left' | 'right';
  depth: number;
  isTip: boolean;
  angle: number;
}

export interface Day32LungTreeState {
  mode: 'day32_lung_tree';
  branches: Day32LungBranch[];
  selectedTipId: number;
  splitsDone: number;
  splitsRequired: number;
  leftSplits: number;
  rightSplits: number;
  pulsePhase: number;
  inGrowthWindow: boolean;
  splitCooldown: number;
  invulnTimer: number;
}

export interface Day33Droplet {
  id: number;
  kind: 'iron' | 'heme' | 'waste';
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
}

export interface Day33Erythrocyte {
  id: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
}

export interface Day33LiverForgeState {
  mode: 'day33_liver_forge';
  siphonX: number;
  siphonY: number;
  carryIron: number;
  carryHeme: number;
  forgedCount: number;
  forgedRequired: number;
  pulseCooldown: number;
  pulseFlash: number;
  spawnTimer: number;
  invulnTimer: number;
  droplets: Day33Droplet[];
  erythrocytes: Day33Erythrocyte[];
}

export interface Day34PaddleZone {
  index: number;
  label: string;
  x: number;
  thickness: number; // starts ~0.75..0.95, ideal 0.42..0.58
  locked: boolean;
}

export interface Day34PaddlePressState {
  mode: 'day34_paddle_press';
  stage: number; // 1 = Left Hand Plate, 2 = Right Hand Plate
  totalStages: number;
  rollerX: number;
  pressing: boolean;
  pressDepth: number;
  zonesLockedTotal: number;
  zonesRequiredTotal: number;
  zones: Day34PaddleZone[];
  invulnTimer: number;
  stageFlash: number;
}

export interface Day35TrailPoint {
  x: number;
  y: number;
}

export interface Day35SpineChainState {
  mode: 'day35_spine_chain';
  headX: number;
  headY: number;
  angle: number;
  speed: number;
  pairsCollected: number; // each orb adds +2 somite pairs up to 30
  pairsRequired: number;
  orbX: number;
  orbY: number;
  orbPhase: number;
  phaseEnergy: number; // 0..100
  phaseTimer: number; // >0 = ghost glide active
  invulnTimer: number;
  trail: Day35TrailPoint[];
}

export type Week5CustomGameState =
  | Day29TwinLobeState
  | Day30FgfSlingshotState
  | Day31LensFocusState
  | Day32LungTreeState
  | Day33LiverForgeState
  | Day34PaddlePressState
  | Day35SpineChainState;

// --- Week 6 Bespoke Daily Mini-Games (Days 36–42) ---
export interface Day36BloodPulse {
  id: number;
  valveIndex: number; // 0=Tricuspid, 1=Pulmonary, 2=Mitral, 3=Aortic
  progress: number; // 0..1.25 (emerald gate window at 0.78..1.04)
  speed: number;
  oxygenated: boolean;
  routed: boolean;
  missed: boolean;
}

export interface Day36FourValvesState {
  mode: 'day36_four_valves';
  selectedValve: number; // 0..3
  routedCount: number;
  routedRequired: number;
  spawnTimer: number;
  valveFlash: [number, number, number, number];
  invulnTimer: number;
  pulses: Day36BloodPulse[];
}

export interface Day37PigmentCell {
  id: number;
  col: number;
  row: number;
  x: number;
  y: number;
  shaded: boolean;
  shadeAnim: number;
}

export interface Day37MelaninMosaicState {
  mode: 'day37_melanin_mosaic';
  cursorX: number;
  cursorY: number;
  shadedCount: number;
  totalCells: number;
  pulseCooldown: number;
  pulseFlash: number;
  glareTimer: number;
  cells: Day37PigmentCell[];
}

export interface Day38HillockPiece {
  id: number;
  label: string;
  x: number;
  y: number;
  targetX: number;
  targetY: number;
  angle: number;
  targetAngle: number;
  radius: number;
  locked: boolean;
}

export interface Day38EarHillocksState {
  mode: 'day38_ear_hillocks';
  cursorX: number;
  cursorY: number;
  activeIndex: number;
  lockedCount: number;
  pulseCooldown: number;
  pieces: Day38HillockPiece[];
}

export interface Day39FacialMergeState {
  mode: 'day39_facial_merge';
  layer: number; // 0..layersRequired
  layersRequired: number;
  phase: number;
  gap: number; // 0..1 normalized distance from midline
  inMergeWindow: boolean;
  mergeCooldown: number;
  mergeFlash: number;
  invulnTimer: number;
}

export interface Day40NeuronNode {
  id: number;
  label: string;
  x: number;
  y: number;
  angle: number; // current axon aim angle
  targetAngle: number; // angle pointing cleanly to next neuron
  aligned: boolean;
  fired: boolean;
  fireFlash: number;
}

export interface Day40SynapseChainState {
  mode: 'day40_synapse_chain';
  stage: number; // 1..totalStages
  totalStages: number;
  selectedIndex: number;
  nodes: Day40NeuronNode[];
  cascadeActive: boolean;
  cascadeIndex: number;
  cascadeTimer: number;
  actionCooldown: number;
}

export interface Day41RayNode {
  x: number;
  y: number;
  condensed: boolean;
}

export interface Day41DigitalRay {
  index: number;
  label: string;
  nodes: Day41RayNode[];
  completed: boolean;
}

export interface Day41RayTracerState {
  mode: 'day41_ray_tracer';
  cursorX: number;
  cursorY: number;
  activeRayIndex: number;
  raysCompleted: number;
  totalRays: number;
  beamPulse: number;
  rays: Day41DigitalRay[];
}

export interface Day42JointPendulumState {
  mode: 'day42_joint_pendulum';
  swingPhase: number;
  leftAngle: number;
  rightAngle: number;
  inTargetArc: boolean;
  flexionsDone: number;
  flexionsRequired: number;
  flexCooldown: number;
  flexFlash: number;
  invulnTimer: number;
}

export type Week6CustomGameState =
  | Day36FourValvesState
  | Day37MelaninMosaicState
  | Day38EarHillocksState
  | Day39FacialMergeState
  | Day40SynapseChainState
  | Day41RayTracerState
  | Day42JointPendulumState;

// --- Week 7 Bespoke Daily Mini-Games (Days 44–49) ---
export interface Day44MineralCell {
  row: number;
  col: number;
  kind: 0 | 1 | 2; // 0=Ca2+ (cyan), 1=PO4 (gold), 2=Collagen (rose)
  flash: number;
}

export interface Day44CalciumMatchState {
  mode: 'day44_calcium_match';
  rows: number;
  cols: number;
  cursorRow: number;
  cursorCol: number;
  crystalsFused: number;
  crystalsRequired: number;
  actionCooldown: number;
  grid: Day44MineralCell[];
}

export interface Day45PostureBalanceState {
  mode: 'day45_posture_balance';
  tilt: number; // -1..1 (emerald safe upright band: -0.34..0.34)
  tiltVel: number;
  currentForce: number;
  currentPhase: number;
  uprightProgress: number; // 0..100
  braceCooldown: number;
  braceFlash: number;
  invulnTimer: number;
}

export interface Day46DebrisParticle {
  id: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  blocked: boolean;
  hit: boolean;
}

export interface Day46CorneaGuardState {
  mode: 'day46_cornea_guard';
  eyelidClosure: number; // 0 = open, 1 = fully closed
  corneaOxygen: number; // 0..100
  blockedCount: number;
  blockedRequired: number;
  spawnTimer: number;
  invulnTimer: number;
  debris: Day46DebrisParticle[];
}

export interface Day47CoronaryBeacon {
  id: number;
  x: number;
  y: number;
  collected: boolean;
  pulsePhase: number;
}

export interface Day47FibroticPocket {
  id: number;
  x: number;
  y: number;
  radius: number;
}

export interface Day47CoronaryMazeState {
  mode: 'day47_coronary_maze';
  tipX: number;
  tipY: number;
  vx: number;
  vy: number;
  surgeEnergy: number;
  surgeTimer: number;
  invulnTimer: number;
  collectedCount: number;
  collectedRequired: number;
  trail: Array<{ x: number; y: number }>;
  beacons: Day47CoronaryBeacon[];
  pockets: Day47FibroticPocket[];
}

export interface Day48ToeBubble {
  id: number;
  x: number;
  y: number;
  radius: number;
  gapIndex: number;
  popped: boolean;
  pulsePhase: number;
}

export interface Day48Spore {
  id: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
}

export interface Day48ToePopperState {
  mode: 'day48_toe_popper';
  reticleX: number;
  reticleY: number;
  poppedCount: number;
  totalBubbles: number;
  popCooldown: number;
  popFlash: number;
  sporeTimer: number;
  invulnTimer: number;
  bubbles: Day48ToeBubble[];
  spores: Day48Spore[];
}

export interface Day49CaudalCell {
  id: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  absorbed: boolean;
}

export interface Day49CaudalVortexState {
  mode: 'day49_caudal_vortex';
  cursorX: number;
  cursorY: number;
  vortexAngle: number;
  swirlActive: boolean;
  absorbedCount: number;
  totalCells: number;
  pulseCooldown: number;
  cells: Day49CaudalCell[];
}

export type Week7CustomGameState =
  | Day44CalciumMatchState
  | Day45PostureBalanceState
  | Day46CorneaGuardState
  | Day47CoronaryMazeState
  | Day48ToePopperState
  | Day49CaudalVortexState;

// --- Week 8 Bespoke Daily Mini-Games (Days 50–55; Day 56 = ch6_awakening Finale) ---
export interface Day50FingerPad {
  index: number; // 0..9 (L Pinky..L Thumb, R Thumb..R Pinky)
  label: string;
  x: number;
  flexAnim: number;
  played: boolean;
}

export interface Day50FingerPianoState {
  mode: 'day50_finger_piano';
  selectedPad: number; // 0..9
  sequence: number[]; // order of target pads
  stepIndex: number; // 0..sequence.length
  pressCooldown: number;
  invulnTimer: number;
  pads: Day50FingerPad[];
}

export interface Day51GlialObstacle {
  id: number;
  lane: number; // 0, 1, 2
  y: number;
  vy: number;
}

export interface Day51GlialClimberState {
  mode: 'day51_glial_climber';
  lane: number; // 0, 1, 2
  playerX: number;
  playerY: number;
  altitude: number; // 0..1000
  targetAltitude: number;
  hopCooldown: number;
  hopFlash: number;
  spawnTimer: number;
  invulnTimer: number;
  obstacles: Day51GlialObstacle[];
}

export interface Day52ShuntCell {
  id: number;
  oxygenated: boolean; // true -> UPPER (Systemic Brain/Aorta), false -> LOWER (Return Circuit)
  x: number;
  y: number;
  speed: number;
  decided: boolean;
  routedUpper: boolean;
}

export interface Day52ForamenShuntState {
  mode: 'day52_foramen_shunt';
  flapUpper: boolean; // true = shunt open to Upper Systemic track, false = Lower track
  flapAngle: number;
  routedCount: number;
  routedRequired: number;
  spawnTimer: number;
  flipCooldown: number;
  invulnTimer: number;
  cells: Day52ShuntCell[];
}

export interface Day53CupulaSensor {
  id: number;
  canal: 'Horizontal' | 'Anterior' | 'Posterior';
  x: number;
  y: number;
  calibrated: boolean;
  pulsePhase: number;
}

export interface Day53GyroLabyrinthState {
  mode: 'day53_gyro_labyrinth';
  marbleX: number;
  marbleY: number;
  vx: number;
  vy: number;
  tiltX: number;
  tiltY: number;
  calibratedCount: number;
  pulseCooldown: number;
  sensors: Day53CupulaSensor[];
}

export interface Day54StretchPose {
  id: number;
  limb: 'Left Hand' | 'Right Hand' | 'Left Foot' | 'Right Foot';
  targetX: number;
  targetY: number;
  completed: boolean;
}

export interface Day54AmnioticStretchState {
  mode: 'day54_amniotic_stretch';
  cursorX: number;
  cursorY: number;
  poseIndex: number;
  posesDone: number;
  posesRequired: number;
  holdProgress: number; // 0..1
  limbX: number;
  limbY: number;
  poses: Day54StretchPose[];
}

export interface Day55SystemsBlitzState {
  mode: 'day55_systems_blitz';
  systemIndex: number; // 0=Brain, 1=Heart, 2=Lungs, 3=Liver, 4=Hands
  subHits: number; // 0..2 per system (10 total checks)
  totalChecksDone: number;
  totalChecksRequired: number;
  cursorX: number;
  cursorY: number;
  targetX: number;
  targetY: number;
  ringPhase: number;
  actionCooldown: number;
  systemFlash: number;
}

export type Week8CustomGameState =
  | Day50FingerPianoState
  | Day51GlialClimberState
  | Day52ForamenShuntState
  | Day53GyroLabyrinthState
  | Day54AmnioticStretchState
  | Day55SystemsBlitzState;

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
  week1: Week1CustomGameState | null;
  week2: Week2CustomGameState | null;
  week3: Week3CustomGameState | null;
  week4: Week4CustomGameState | null;
  week5: Week5CustomGameState | null;
  week6: Week6CustomGameState | null;
  week7: Week7CustomGameState | null;
  week8: Week8CustomGameState | null;
  ch1: Chapter1State;
  ch2: Chapter2State;
  ch3: Chapter3State;
  ch4: Chapter4State;
  ch5: Chapter5State;
  ch6: Chapter6State;
}
