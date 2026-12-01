import { WORLD_H, WORLD_W } from './chapters';
import type {
  Day44CalciumMatchState,
  Day44MineralCell,
  Day45PostureBalanceState,
  Day46CorneaGuardState,
  Day47CoronaryMazeState,
  Day48ToeBubble,
  Day48ToePopperState,
  Day49CaudalCell,
  Day49CaudalVortexState,
  InputSnapshot,
  SimulationState,
  Week7CustomGameState,
} from './types';
import type { Week1StepCallbacks, Week1StepOutput } from './week1Games';

export type Week7BespokeMode =
  | 'day44_calcium_match'
  | 'day45_posture_balance'
  | 'day46_cornea_guard'
  | 'day47_coronary_maze'
  | 'day48_toe_popper'
  | 'day49_caudal_vortex';

export function isWeek7BespokeMode(mode: string): mode is Week7BespokeMode {
  return (
    mode === 'day44_calcium_match' ||
    mode === 'day45_posture_balance' ||
    mode === 'day46_cornea_guard' ||
    mode === 'day47_coronary_maze' ||
    mode === 'day48_toe_popper' ||
    mode === 'day49_caudal_vortex'
  );
}

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

// Exported geometry for Week 7 renderer
export const DAY44_GRID_ORIGIN_X = 365;
export const DAY44_GRID_ORIGIN_Y = 205;
export const DAY44_CELL_STEP = 98;

export const DAY49_VORTEX_X = 340;
export const DAY49_VORTEX_Y = 365;

function buildDay44Grid(rows: number, cols: number): Day44MineralCell[] {
  // Deterministic cluster-rich crystal board (guaranteed adjacent pairs)
  const pattern: Array<0 | 1 | 2> = [
    0, 0, 1, 1, 2, 2,
    0, 1, 1, 2, 2, 0,
    1, 2, 2, 0, 0, 1,
    1, 2, 0, 0, 1, 1,
  ];
  const grid: Day44MineralCell[] = [];
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      grid.push({
        row: r,
        col: c,
        kind: pattern[(r * cols + c) % pattern.length],
        flash: 0,
      });
    }
  }
  return grid;
}

function getDay44Cluster(grid: Day44MineralCell[], rows: number, cols: number, startR: number, startC: number): number[] {
  const startIdx = startR * cols + startC;
  const startCell = grid[startIdx];
  if (!startCell) return [];
  const targetKind = startCell.kind;
  const visited = new Set<number>([startIdx]);
  const queue = [startIdx];
  const result: number[] = [];

  while (queue.length > 0) {
    const idx = queue.shift()!;
    result.push(idx);
    const r = Math.floor(idx / cols);
    const c = idx % cols;
    const neighbors = [
      [r - 1, c],
      [r + 1, c],
      [r, c - 1],
      [r, c + 1],
    ];
    for (const [nr, nc] of neighbors) {
      if (nr < 0 || nr >= rows || nc < 0 || nc >= cols) continue;
      const nIdx = nr * cols + nc;
      if (!visited.has(nIdx) && grid[nIdx].kind === targetKind) {
        visited.add(nIdx);
        queue.push(nIdx);
      }
    }
  }
  return result;
}

function buildDay48Bubbles(): Day48ToeBubble[] {
  const bubbles: Day48ToeBubble[] = [];
  const gapXs = [455, 578, 702, 825];
  let id = 1;
  for (let g = 0; g < gapXs.length; g++) {
    for (let k = 0; k < 4; k++) {
      bubbles.push({
        id: id++,
        x: gapXs[g] + (k % 2 === 0 ? -8 : 8),
        y: 235 + k * 64,
        radius: 22,
        gapIndex: g,
        popped: false,
        pulsePhase: g * 0.9 + k * 0.7,
      });
    }
  }
  return bubbles;
}

function buildDay49CaudalCells(count: number): Day49CaudalCell[] {
  const cells: Day49CaudalCell[] = [];
  for (let i = 0; i < count; i++) {
    const frac = i / Math.max(1, count - 1);
    const baseX = 560 + frac * 490;
    const curveY = 365 + Math.sin(frac * Math.PI * 1.4) * 115 + ((i % 3) - 1) * 32;
    cells.push({
      id: i + 1,
      x: baseX,
      y: clamp(curveY, 170, 560),
      vx: 0,
      vy: 0,
      radius: 17,
      absorbed: false,
    });
  }
  return cells;
}

// ============================================================================
// INITIAL STATE FACTORIES FOR WEEK 7 (DAYS 44–49)
// ============================================================================
export function createWeek7GameState(mode: Week7BespokeMode, targetValue: number): Week7CustomGameState {
  switch (mode) {
    case 'day44_calcium_match': {
      const rows = 4;
      const cols = 6;
      const required = clamp(Math.round(targetValue || 24), 16, 36);
      return {
        mode: 'day44_calcium_match',
        rows,
        cols,
        cursorRow: 0,
        cursorCol: 0,
        crystalsFused: 0,
        crystalsRequired: required,
        actionCooldown: 0,
        grid: buildDay44Grid(rows, cols),
      };
    }

    case 'day45_posture_balance': {
      return {
        mode: 'day45_posture_balance',
        tilt: 0.05,
        tiltVel: 0,
        currentForce: 0,
        currentPhase: 0,
        uprightProgress: 0,
        braceCooldown: 0,
        braceFlash: 0,
        invulnTimer: 0,
      };
    }

    case 'day46_cornea_guard': {
      const required = clamp(Math.round(targetValue || 12), 8, 16);
      return {
        mode: 'day46_cornea_guard',
        eyelidClosure: 0,
        corneaOxygen: 100,
        blockedCount: 0,
        blockedRequired: required,
        spawnTimer: 0.55,
        invulnTimer: 0,
        debris: [],
      };
    }

    case 'day47_coronary_maze': {
      const beaconCoords = [
        [300, 215],
        [490, 195],
        [785, 200],
        [980, 225],
        [1025, 380],
        [940, 535],
        [720, 555],
        [525, 540],
        [295, 510],
        [260, 360],
      ];
      const required = clamp(Math.round(targetValue || 10), 6, beaconCoords.length);
      return {
        mode: 'day47_coronary_maze',
        tipX: WORLD_W * 0.5,
        tipY: 365,
        vx: 0,
        vy: 0,
        surgeEnergy: 100,
        surgeTimer: 0,
        invulnTimer: 0,
        collectedCount: 0,
        collectedRequired: required,
        trail: [{ x: WORLD_W * 0.5, y: 365 }],
        beacons: beaconCoords.slice(0, required).map(([x, y], i) => ({
          id: i + 1,
          x,
          y,
          collected: false,
          pulsePhase: i * 0.65,
        })),
        pockets: [
          { id: 1, x: 420, y: 310, radius: 46 },
          { id: 2, x: 840, y: 315, radius: 46 },
          { id: 3, x: 635, y: 455, radius: 48 },
        ],
      };
    }

    case 'day48_toe_popper': {
      const bubbles = buildDay48Bubbles();
      return {
        mode: 'day48_toe_popper',
        reticleX: WORLD_W * 0.5,
        reticleY: 350,
        poppedCount: 0,
        totalBubbles: bubbles.length,
        popCooldown: 0,
        popFlash: 0,
        sporeTimer: 1.4,
        invulnTimer: 0,
        bubbles,
        spores: [],
      };
    }

    case 'day49_caudal_vortex': {
      const total = clamp(Math.round(targetValue || 16), 12, 20);
      return {
        mode: 'day49_caudal_vortex',
        cursorX: 640,
        cursorY: 365,
        vortexAngle: 0,
        swirlActive: false,
        absorbedCount: 0,
        totalCells: total,
        pulseCooldown: 0,
        cells: buildDay49CaudalCells(total),
      };
    }
  }
}

// ============================================================================
// HUD HELPER GETTERS FOR WEEK 7
// ============================================================================
export function getWeek7Progress(w: Week7CustomGameState): number {
  switch (w.mode) {
    case 'day44_calcium_match':
      return clamp((w.crystalsFused / w.crystalsRequired) * 100, 0, 100);
    case 'day45_posture_balance':
      return clamp(w.uprightProgress, 0, 100);
    case 'day46_cornea_guard':
      return clamp((w.blockedCount / w.blockedRequired) * 100, 0, 100);
    case 'day47_coronary_maze':
      return clamp((w.collectedCount / w.collectedRequired) * 100, 0, 100);
    case 'day48_toe_popper':
      return clamp((w.poppedCount / w.totalBubbles) * 100, 0, 100);
    case 'day49_caudal_vortex':
      return clamp((w.absorbedCount / w.totalCells) * 100, 0, 100);
  }
}

export function getWeek7Energy(w: Week7CustomGameState): { ratio: number; label: string } {
  switch (w.mode) {
    case 'day44_calcium_match':
      return {
        ratio: clamp(w.crystalsFused / w.crystalsRequired, 0, 1),
        label: `Bone Mineral (${w.crystalsFused}/${w.crystalsRequired})`,
      };
    case 'day45_posture_balance':
      return {
        ratio: clamp(1 - Math.abs(w.tilt), 0, 1),
        label: Math.abs(w.tilt) <= 0.36 ? 'Spine Aligned Upright!' : 'Counter-Steer Current!',
      };
    case 'day46_cornea_guard':
      return {
        ratio: clamp(w.corneaOxygen / 100, 0, 1),
        label: w.eyelidClosure > 0.55 ? 'Eyelid Shield Closed' : 'Corneal Oxygen',
      };
    case 'day47_coronary_maze':
      return {
        ratio: clamp(w.surgeEnergy / 100, 0, 1),
        label: w.surgeTimer > 0 ? 'Angiogenic Surge!' : 'Coronary Flow',
      };
    case 'day48_toe_popper':
      return {
        ratio: clamp(1 - w.popCooldown / 0.2, 0, 1),
        label: `Toe Webbing (${w.poppedCount}/${w.totalBubbles})`,
      };
    case 'day49_caudal_vortex':
      return {
        ratio: clamp(w.absorbedCount / w.totalCells, 0, 1),
        label: `Tail Reabsorbed (${w.absorbedCount}/${w.totalCells})`,
      };
  }
}

export function getWeek7PhaseLabel(dayNumber: number, w: Week7CustomGameState): string {
  switch (w.mode) {
    case 'day44_calcium_match':
      return `Day ${dayNumber} · Calcium Crystal Match (${w.crystalsFused}/${w.crystalsRequired})`;
    case 'day45_posture_balance':
      return `Day ${dayNumber} · Posture Gravity Balancer (${Math.round(w.uprightProgress)}%)`;
    case 'day46_cornea_guard':
      return `Day ${dayNumber} · Cornea Curtain Guard (${w.blockedCount}/${w.blockedRequired} Blocked)`;
    case 'day47_coronary_maze':
      return `Day ${dayNumber} · Myocardial Maze Runner (${w.collectedCount}/${w.collectedRequired})`;
    case 'day48_toe_popper':
      return `Day ${dayNumber} · Five-Gap Toe Popper (${w.poppedCount}/${w.totalBubbles})`;
    case 'day49_caudal_vortex':
      return `Day ${dayNumber} · Caudal Reabsorption Vortex (${w.absorbedCount}/${w.totalCells})`;
  }
}

export function getWeek7Objective(w: Week7CustomGameState): string {
  switch (w.mode) {
    case 'day44_calcium_match':
      return 'Click matching adjacent mineral clusters (or WASD + Space) to ossify 24 Calcium & Phosphate crystals into bone';
    case 'day45_posture_balance':
      return 'Counter-steer A/D or Mouse (Space/Click to brace) to hold the uncurling spine inside the emerald upright zone';
    case 'day46_cornea_guard':
      return 'Hold Space or Click to close eyelid curtains whenever cellular debris approaches the cornea; release to breathe oxygen';
    case 'day47_coronary_maze':
      return 'Steer the coronary arterial tip (WASD or Mouse) to nourish all 10 myocardial beacons while weaving around fibrotic pockets';
    case 'day48_toe_popper':
      return 'Sweep the apoptosis reticle across all 4 toe gaps and tap Space/Click to pop 16 webbing bubbles & zap stress spores';
    case 'day49_caudal_vortex':
      return 'Sweep your vortex cursor over retreating tail cells & hold/tap Space/Click to spiral all 16 back into the sacral base';
  }
}

// ============================================================================
// MAIN STEP DISPATCHER FOR WEEK 7
// ============================================================================
export function stepWeek7Game(
  state: SimulationState,
  dt: number,
  input: InputSnapshot,
  out: Week1StepOutput,
  cb: Week1StepCallbacks
): void {
  const w = state.week7;
  if (!w) return;
  switch (w.mode) {
    case 'day44_calcium_match':
      stepDay44CalciumMatch(state, w, dt, input, out, cb);
      break;
    case 'day45_posture_balance':
      stepDay45PostureBalance(state, w, dt, input, out, cb);
      break;
    case 'day46_cornea_guard':
      stepDay46CorneaGuard(state, w, dt, input, out, cb);
      break;
    case 'day47_coronary_maze':
      stepDay47CoronaryMaze(state, w, dt, input, out, cb);
      break;
    case 'day48_toe_popper':
      stepDay48ToePopper(state, w, dt, input, out, cb);
      break;
    case 'day49_caudal_vortex':
      stepDay49CaudalVortex(state, w, dt, input, out, cb);
      break;
  }
}

// ----------------------------------------------------------------------------
// DAY 44: CALCIUM CRYSTAL MATCH-3 (FIRST BONE OSSIFICATION)
// ----------------------------------------------------------------------------
function stepDay44CalciumMatch(
  state: SimulationState,
  w: Day44CalciumMatchState,
  dt: number,
  input: InputSnapshot,
  out: Week1StepOutput,
  cb: Week1StepCallbacks
): void {
  w.actionCooldown = Math.max(0, w.actionCooldown - dt);
  for (const cell of w.grid) {
    cell.flash = Math.max(0, cell.flash - dt * 3);
  }

  // Keyboard grid cursor
  if (input.leftJustPressed) w.cursorCol = (w.cursorCol + w.cols - 1) % w.cols;
  if (input.rightJustPressed) w.cursorCol = (w.cursorCol + 1) % w.cols;
  if (input.upJustPressed) w.cursorRow = (w.cursorRow + w.rows - 1) % w.rows;

  // Mouse hover grid cursor
  if (input.pointerActive) {
    const col = Math.round((input.pointerX - DAY44_GRID_ORIGIN_X) / DAY44_CELL_STEP);
    const row = Math.round((input.pointerY - DAY44_GRID_ORIGIN_Y) / DAY44_CELL_STEP);
    if (col >= 0 && col < w.cols && row >= 0 && row < w.rows) {
      w.cursorCol = col;
      w.cursorRow = row;
    }
  }

  if ((input.actionJustPressed || input.pointerJustPressed) && w.actionCooldown <= 0) {
    w.actionCooldown = 0.2;
    let cluster = getDay44Cluster(w.grid, w.rows, w.cols, w.cursorRow, w.cursorCol);
    // If single isolated tile clicked, also allow Space to jump-pop the nearest valid cluster for smooth accessibility
    if (cluster.length < 2) {
      for (let r = 0; r < w.rows && cluster.length < 2; r++) {
        for (let c = 0; c < w.cols && cluster.length < 2; c++) {
          const test = getDay44Cluster(w.grid, w.rows, w.cols, r, c);
          if (test.length >= 2) {
            cluster = test;
            w.cursorRow = r;
            w.cursorCol = c;
          }
        }
      }
    }

    if (cluster.length >= 2) {
      const gained = cluster.length;
      w.crystalsFused = Math.min(w.crystalsRequired, w.crystalsFused + gained);
      for (const idx of cluster) {
        const cell = w.grid[idx];
        const px = DAY44_GRID_ORIGIN_X + cell.col * DAY44_CELL_STEP;
        const py = DAY44_GRID_ORIGIN_Y + cell.row * DAY44_CELL_STEP;
        const color = cell.kind === 0 ? '#67E8F9' : cell.kind === 1 ? '#FDE047' : '#FDA4AF';
        cb.spawnBurst(out.particles, px, py, 10, color, 'spark', 170, 4, 0.36);
        // Refill with fresh ion kind ensuring clusters remain plentiful
        cell.kind = ((state.nextEntityId++ + cell.row + Math.floor(cell.col / 2)) % 3) as 0 | 1 | 2;
        cell.flash = 1;
      }

      cb.awardScore(state, gained * 95);
      out.sounds.push({ type: 'lock' });
      out.hudDirty = true;

      if (w.crystalsFused >= w.crystalsRequired) {
        cb.finishChapter(state, out);
        return;
      }
      if (w.crystalsFused >= 12 && w.crystalsFused - gained < 12) {
        cb.triggerMilestone(state, 'Clavicle Mineralized — Hardening Mandible Scaffold!', out);
      }
    } else {
      out.sounds.push({ type: 'rotate' });
    }
  }
}

// ----------------------------------------------------------------------------
// DAY 45: POSTURE GRAVITY BALANCER (TRUNK STRAIGHTENS)
// ----------------------------------------------------------------------------
function stepDay45PostureBalance(
  state: SimulationState,
  w: Day45PostureBalanceState,
  dt: number,
  input: InputSnapshot,
  out: Week1StepOutput,
  cb: Week1StepCallbacks
): void {
  w.invulnTimer = Math.max(0, w.invulnTimer - dt);
  w.braceCooldown = Math.max(0, w.braceCooldown - dt);
  w.braceFlash = Math.max(0, w.braceFlash - dt * 2.5);
  w.currentPhase += dt * 1.35 * state.daySpeedScale;

  // Shifting amniotic current gently nudges the uncurling spine
  w.currentForce = Math.sin(w.currentPhase) * 0.65 + Math.cos(w.currentPhase * 1.9) * 0.32;
  let steer = (input.right ? 1 : 0) - (input.left ? 1 : 0);
  if (steer === 0 && input.pointerActive) {
    const dx = (input.pointerX - WORLD_W * 0.5) / 280;
    steer = clamp(dx, -1, 1);
  }

  // Stabilizing core brace pulse
  if ((input.actionJustPressed || input.pointerJustPressed) && w.braceCooldown <= 0) {
    w.braceCooldown = 0.55;
    w.braceFlash = 1;
    w.tilt *= 0.45;
    w.tiltVel *= 0.3;
    out.sounds.push({ type: 'deflect' });
    cb.spawnBurst(out.particles, WORLD_W * 0.5, 360, 14, '#34D399', 'spark', 170, 4, 0.36);
  }

  w.tiltVel += (w.currentForce * 0.85 + steer * 1.85) * dt;
  w.tiltVel *= Math.max(0, 1 - dt * 2.8);
  w.tilt = clamp(w.tilt + w.tiltVel * dt, -1, 1);

  if (Math.abs(w.tilt) <= 0.38) {
    w.uprightProgress = Math.min(100, w.uprightProgress + 11.5 * dt * state.daySpeedScale);
    if (w.uprightProgress >= 100) {
      cb.awardScore(state, 500);
      out.hudDirty = true;
      cb.finishChapter(state, out);
      return;
    }
  } else if (Math.abs(w.tilt) > 0.88 && w.invulnTimer <= 0 && state.graceTimer <= 0) {
    if (cb.applyDamage(state, WORLD_W * 0.5, 290, out, 'Current Tipped Spine — Counter-Steer Into Emerald Zone!')) {
      w.invulnTimer = 1.1;
      w.tilt *= 0.4;
      w.tiltVel = 0;
    }
  }
}

// ----------------------------------------------------------------------------
// DAY 46: CORNEA CURTAIN GUARD (EYELID FOLDS ARCH OVER EYES)
// ----------------------------------------------------------------------------
function stepDay46CorneaGuard(
  state: SimulationState,
  w: Day46CorneaGuardState,
  dt: number,
  input: InputSnapshot,
  out: Week1StepOutput,
  cb: Week1StepCallbacks
): void {
  const cx = WORLD_W * 0.5;
  const cy = 370;
  w.invulnTimer = Math.max(0, w.invulnTimer - dt);

  const closingRequested = input.actionHeld || input.actionJustPressed || input.pointerJustPressed || input.down;
  if (closingRequested && w.corneaOxygen > 4) {
    w.eyelidClosure = Math.min(1, w.eyelidClosure + dt * 6.5);
    w.corneaOxygen = Math.max(0, w.corneaOxygen - 24 * dt);
  } else {
    w.eyelidClosure = Math.max(0, w.eyelidClosure - dt * 5.2);
    w.corneaOxygen = Math.min(100, w.corneaOxygen + 34 * dt);
  }

  // Spawn drifting amniotic cellular debris from left & right rims toward cornea
  w.spawnTimer -= dt;
  if (w.spawnTimer <= 0 && w.debris.length < 4) {
    w.spawnTimer = 1.05 / state.daySpeedScale;
    const fromLeft = state.nextEntityId % 2 === 0;
    const sx = fromLeft ? 120 : WORLD_W - 120;
    const sy = 250 + ((state.nextEntityId * 71) % 240);
    const angle = Math.atan2(cy - sy, cx - sx);
    const speed = 250 * state.daySpeedScale;
    w.debris.push({
      id: state.nextEntityId++,
      x: sx,
      y: sy,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      radius: 17,
      blocked: false,
      hit: false,
    });
  }

  for (let i = w.debris.length - 1; i >= 0; i--) {
    const d = w.debris[i];
    d.x += d.vx * dt;
    d.y += d.vy * dt;

    const dist = Math.hypot(d.x - cx, d.y - cy);
    if (dist < 118 && !d.blocked && !d.hit) {
      if (w.eyelidClosure >= 0.45) {
        d.blocked = true;
        w.blockedCount += 1;
        cb.awardScore(state, 180);
        out.sounds.push({ type: 'deflect' });
        cb.spawnBurst(out.particles, d.x, d.y, 16, '#34D399', 'spark', 200, 4.5, 0.42);
        out.hudDirty = true;
        w.debris.splice(i, 1);

        if (w.blockedCount >= w.blockedRequired) {
          cb.finishChapter(state, out);
          return;
        }
        if (w.blockedCount % 4 === 0) {
          cb.triggerMilestone(state, `Cornea Shielded (${w.blockedCount}/${w.blockedRequired})`, out);
        }
        continue;
      } else if (dist < 70) {
        d.hit = true;
        w.debris.splice(i, 1);
        if (w.invulnTimer <= 0 && state.graceTimer <= 0) {
          if (cb.applyDamage(state, cx, cy, out, 'Debris Grazed Cornea — Hold Space/Click to Shut Eyelids!')) {
            w.invulnTimer = 1.0;
          }
        }
        continue;
      }
    }

    if (d.x < 40 || d.x > WORLD_W - 40 || d.y < 40 || d.y > WORLD_H - 40) {
      w.debris.splice(i, 1);
    }
  }
}

// ----------------------------------------------------------------------------
// DAY 47: MYOCARDIAL MAZE RUNNER (CORONARY VESSELS VASCULARIZE)
// ----------------------------------------------------------------------------
function stepDay47CoronaryMaze(
  state: SimulationState,
  w: Day47CoronaryMazeState,
  dt: number,
  input: InputSnapshot,
  out: Week1StepOutput,
  cb: Week1StepCallbacks
): void {
  w.invulnTimer = Math.max(0, w.invulnTimer - dt);
  if (w.surgeTimer > 0) {
    w.surgeTimer = Math.max(0, w.surgeTimer - dt);
  } else {
    w.surgeEnergy = Math.min(100, w.surgeEnergy + 24 * dt);
  }

  if ((input.actionJustPressed || input.pointerJustPressed) && w.surgeEnergy >= 35 && w.surgeTimer <= 0) {
    w.surgeEnergy -= 35;
    w.surgeTimer = 0.8;
    out.sounds.push({ type: 'surge' });
    cb.spawnBurst(out.particles, w.tipX, w.tipY, 14, '#FB7185', 'spark', 190, 4, 0.35);
    out.hudDirty = true;
  }

  const speed = (w.surgeTimer > 0 ? 450 : 320) * state.daySpeedScale;
  const moveX = (input.right ? 1 : 0) - (input.left ? 1 : 0);
  const moveY = (input.down ? 1 : 0) - (input.up ? 1 : 0);
  if (moveX !== 0 || moveY !== 0) {
    const mag = Math.hypot(moveX, moveY) || 1;
    w.vx = (moveX / mag) * speed;
    w.vy = (moveY / mag) * speed;
  } else if (input.pointerActive) {
    const dx = input.pointerX - w.tipX;
    const dy = input.pointerY - w.tipY;
    const dist = Math.hypot(dx, dy);
    if (dist > 14) {
      const s = Math.min(speed, dist * 7);
      w.vx = (dx / dist) * s;
      w.vy = (dy / dist) * s;
    } else {
      w.vx *= 0.7;
      w.vy *= 0.7;
    }
  } else {
    w.vx *= 0.85;
    w.vy *= 0.85;
  }

  w.tipX = clamp(w.tipX + w.vx * dt, 130, WORLD_W - 130);
  w.tipY = clamp(w.tipY + w.vy * dt, 125, WORLD_H - 95);

  const last = w.trail[w.trail.length - 1];
  if (!last || Math.hypot(w.tipX - last.x, w.tipY - last.y) > 12) {
    w.trail.push({ x: w.tipX, y: w.tipY });
    if (w.trail.length > 90) w.trail.shift();
  }

  // Fibrotic blocked myocardial pockets
  for (const p of w.pockets) {
    const dist = Math.hypot(w.tipX - p.x, w.tipY - p.y);
    if (dist < p.radius + 14) {
      const nx = (w.tipX - p.x) / Math.max(dist, 1);
      const ny = (w.tipY - p.y) / Math.max(dist, 1);
      w.tipX = p.x + nx * (p.radius + 16);
      w.tipY = p.y + ny * (p.radius + 16);
      if (w.surgeTimer <= 0 && w.invulnTimer <= 0 && state.graceTimer <= 0) {
        if (cb.applyDamage(state, w.tipX, w.tipY, out, 'Blocked Myocardial Pocket — Weave Around or Surge!')) {
          w.invulnTimer = 1.0;
        }
      }
    }
  }

  // Collect hypoxic myocardial beacons
  for (const b of w.beacons) {
    b.pulsePhase += dt * 3.5;
    if (!b.collected && Math.hypot(w.tipX - b.x, w.tipY - b.y) < 36) {
      b.collected = true;
      w.collectedCount += 1;
      cb.awardScore(state, 190);
      out.sounds.push({ type: 'pickup' });
      cb.spawnBurst(out.particles, b.x, b.y, 18, '#34D399', 'spark', 200, 4.5, 0.45);
      out.hudDirty = true;

      if (w.collectedCount >= w.collectedRequired) {
        cb.finishChapter(state, out);
        return;
      }
      if (w.collectedCount % 3 === 0) {
        cb.triggerMilestone(state, `Coronary Branches Nourished (${w.collectedCount}/${w.collectedRequired})`, out);
      }
    }
  }
}

// ----------------------------------------------------------------------------
// DAY 48: FIVE-GAP WEB POPPER (FOOT PLATE TOE RAYS SEPARATE)
// ----------------------------------------------------------------------------
function stepDay48ToePopper(
  state: SimulationState,
  w: Day48ToePopperState,
  dt: number,
  input: InputSnapshot,
  out: Week1StepOutput,
  cb: Week1StepCallbacks
): void {
  w.popCooldown = Math.max(0, w.popCooldown - dt);
  w.popFlash = Math.max(0, w.popFlash - dt * 3.2);
  w.invulnTimer = Math.max(0, w.invulnTimer - dt);

  const speed = 420 * state.daySpeedScale;
  const moveX = (input.right ? 1 : 0) - (input.left ? 1 : 0);
  const moveY = (input.down ? 1 : 0) - (input.up ? 1 : 0);
  if (moveX !== 0 || moveY !== 0) {
    const mag = Math.hypot(moveX, moveY) || 1;
    w.reticleX = clamp(w.reticleX + (moveX / mag) * speed * dt, 180, WORLD_W - 180);
    w.reticleY = clamp(w.reticleY + (moveY / mag) * speed * dt, 140, WORLD_H - 110);
  } else if (input.pointerActive) {
    w.reticleX += (clamp(input.pointerX, 180, WORLD_W - 180) - w.reticleX) * Math.min(1, dt * 18);
    w.reticleY += (clamp(input.pointerY, 140, WORLD_H - 110) - w.reticleY) * Math.min(1, dt * 18);
  }

  for (const b of w.bubbles) {
    b.pulsePhase += dt * 3.6;
  }

  // Spawn slow drifting stress spores after grace period
  w.sporeTimer -= dt;
  if (w.sporeTimer <= 0 && w.spores.length < 3 && state.chapterElapsed > 1.3) {
    w.sporeTimer = 2.1 / state.daySpeedScale;
    const fromLeft = state.nextEntityId % 2 === 0;
    w.spores.push({
      id: state.nextEntityId++,
      x: fromLeft ? 150 : WORLD_W - 150,
      y: 220 + ((state.nextEntityId * 89) % 260),
      vx: (fromLeft ? 1 : -1) * 115 * state.daySpeedScale,
      vy: (((state.nextEntityId * 37) % 80) - 40),
      radius: 20,
    });
  }

  for (let i = w.spores.length - 1; i >= 0; i--) {
    const s = w.spores[i];
    s.x += s.vx * dt;
    s.y += s.vy * dt;
    if (s.x < 100 || s.x > WORLD_W - 100 || s.y < 100 || s.y > WORLD_H - 80) {
      w.spores.splice(i, 1);
    }
  }

  // Pop hovered interdigital webbing bubble & clear nearby spores
  if ((input.actionJustPressed || input.pointerJustPressed) && w.popCooldown <= 0) {
    w.popCooldown = 0.2;
    w.popFlash = 1;

    // Zap any nearby spore first
    for (let i = w.spores.length - 1; i >= 0; i--) {
      const s = w.spores[i];
      if (Math.hypot(s.x - w.reticleX, s.y - w.reticleY) < 95) {
        cb.spawnBurst(out.particles, s.x, s.y, 12, '#A78BFA', 'spark', 160, 4, 0.32);
        w.spores.splice(i, 1);
      }
    }

    let poppedAny = false;
    for (const b of w.bubbles) {
      if (!b.popped && Math.hypot(b.x - w.reticleX, b.y - w.reticleY) < b.radius + 36) {
        b.popped = true;
        w.poppedCount += 1;
        poppedAny = true;
        cb.awardScore(state, 130);
        out.sounds.push({ type: 'sculpt' });
        cb.spawnBurst(out.particles, b.x, b.y, 14, '#F59E0B', 'spark', 180, 4, 0.38);
        out.hudDirty = true;

        if (w.poppedCount >= w.totalBubbles) {
          cb.finishChapter(state, out);
          return;
        }
        break;
      }
    }
    if (!poppedAny) {
      out.sounds.push({ type: 'rotate' });
    }
  }
}

// ----------------------------------------------------------------------------
// DAY 49: CAUDAL REABSORPTION VORTEX (EMBRYONIC TAIL REGRESSES)
// ----------------------------------------------------------------------------
function stepDay49CaudalVortex(
  state: SimulationState,
  w: Day49CaudalVortexState,
  dt: number,
  input: InputSnapshot,
  out: Week1StepOutput,
  cb: Week1StepCallbacks
): void {
  w.vortexAngle += dt * (w.swirlActive ? 6.5 : 2.6);
  w.pulseCooldown = Math.max(0, w.pulseCooldown - dt);

  const speed = 410 * state.daySpeedScale;
  const moveX = (input.right ? 1 : 0) - (input.left ? 1 : 0);
  const moveY = (input.down ? 1 : 0) - (input.up ? 1 : 0);
  if (moveX !== 0 || moveY !== 0) {
    const mag = Math.hypot(moveX, moveY) || 1;
    w.cursorX = clamp(w.cursorX + (moveX / mag) * speed * dt, 160, WORLD_W - 140);
    w.cursorY = clamp(w.cursorY + (moveY / mag) * speed * dt, 135, WORLD_H - 105);
  } else if (input.pointerActive) {
    w.cursorX += (clamp(input.pointerX, 160, WORLD_W - 140) - w.cursorX) * Math.min(1, dt * 16);
    w.cursorY += (clamp(input.pointerY, 135, WORLD_H - 105) - w.cursorY) * Math.min(1, dt * 16);
  }

  w.swirlActive = input.actionHeld || input.actionJustPressed || input.pointerJustPressed;
  if ((input.actionJustPressed || input.pointerJustPressed) && w.pulseCooldown <= 0) {
    w.pulseCooldown = 0.25;
    out.sounds.push({ type: 'deflect' });
    cb.spawnBurst(out.particles, w.cursorX, w.cursorY, 12, '#FCD34D', 'spark', 160, 4, 0.34);
  }

  for (const c of w.cells) {
    if (c.absorbed) continue;

    // Gentle swirl pull when cursor passes near caudal tail cells (extra strong when Space/Click held)
    const distCursor = Math.hypot(c.x - w.cursorX, c.y - w.cursorY);
    const sweepRadius = w.swirlActive ? 225 : 135;
    if (distCursor < sweepRadius) {
      const dxV = DAY49_VORTEX_X - c.x;
      const dyV = DAY49_VORTEX_Y - c.y;
      const distV = Math.hypot(dxV, dyV) || 1;
      const pull = w.swirlActive ? 680 : 340;
      // Add subtle tangential swirl component for graceful spiral motion
      const tx = -dyV / distV;
      const ty = dxV / distV;
      c.vx += ((dxV / distV) * pull + tx * 110) * dt;
      c.vy += ((dyV / distV) * pull + ty * 110) * dt;
    }

    c.vx *= Math.max(0, 1 - dt * 2.4);
    c.vy *= Math.max(0, 1 - dt * 2.4);
    c.x = clamp(c.x + c.vx * dt, 140, WORLD_W - 120);
    c.y = clamp(c.y + c.vy * dt, 130, WORLD_H - 100);

    // Check reabsorption into sacral base vortex
    if (Math.hypot(c.x - DAY49_VORTEX_X, c.y - DAY49_VORTEX_Y) < 76) {
      c.absorbed = true;
      w.absorbedCount += 1;
      cb.awardScore(state, 145);
      out.sounds.push({ type: 'pickup' });
      cb.spawnBurst(out.particles, DAY49_VORTEX_X, DAY49_VORTEX_Y, 14, '#34D399', 'spark', 190, 4, 0.4);
      out.hudDirty = true;

      if (w.absorbedCount >= w.totalCells) {
        cb.finishChapter(state, out);
        return;
      }
      if (w.absorbedCount % 4 === 0) {
        cb.triggerMilestone(state, `Caudal Cells Reabsorbed (${w.absorbedCount}/${w.totalCells})`, out);
      }
    }
  }
}
