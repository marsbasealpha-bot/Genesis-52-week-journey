import { WORLD_H, WORLD_W } from './chapters';
import type {
  CapillaryTileKind,
  Day8BurrowState,
  Day9TerritoryState,
  Day10AmnioticState,
  Day11CapillaryState,
  Day11PipeTile,
  Day13VilliState,
  Day14CompassState,
  InputSnapshot,
  SimulationState,
  Week2CustomGameState,
} from './types';
import type { Week1StepCallbacks, Week1StepOutput } from './week1Games';

export type Week2BespokeMode =
  | 'day8_burrow'
  | 'day9_territory'
  | 'day10_amniotic'
  | 'day11_capillary'
  | 'day13_villi'
  | 'day14_compass';

export function isWeek2BespokeMode(mode: string): mode is Week2BespokeMode {
  return (
    mode === 'day8_burrow' ||
    mode === 'day9_territory' ||
    mode === 'day10_amniotic' ||
    mode === 'day11_capillary' ||
    mode === 'day13_villi' ||
    mode === 'day14_compass'
  );
}

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function normalizeAngle(a: number): number {
  let r = a;
  while (r > Math.PI) r -= Math.PI * 2;
  while (r < -Math.PI) r += Math.PI * 2;
  return r;
}

function angleDiff(a: number, b: number): number {
  return Math.abs(normalizeAngle(a - b));
}

// ============================================================================
// DAY 11 CAPILLARY PIPE NETWORK HELPERS (EXPORTED FOR RENDERER & TESTS)
// Bitmask directions: 1 = North (Up), 2 = East (Right), 4 = South (Down), 8 = West (Left)
// ============================================================================
export const DAY11_TILE_SIZE = 100;
export const DAY11_COLS = 5;
export const DAY11_ROWS = 4;
export const DAY11_ORIGIN_X = WORLD_W * 0.5 - (DAY11_COLS * DAY11_TILE_SIZE) * 0.5;
export const DAY11_ORIGIN_Y = WORLD_H * 0.5 - (DAY11_ROWS * DAY11_TILE_SIZE) * 0.5 + 18;

const BASE_PIPE_MASKS: Record<CapillaryTileKind, number> = {
  straight: 2 | 8, // East-West at rotation 0
  curve: 1 | 2, // North-East at rotation 0
  tee: 1 | 2 | 8, // North-East-West at rotation 0
  cross: 1 | 2 | 4 | 8,
};

export function getPipeMask(kind: CapillaryTileKind, rotation: number): number {
  const base = BASE_PIPE_MASKS[kind];
  const r = ((rotation % 4) + 4) % 4;
  let mask = 0;
  for (let bit = 0; bit < 4; bit++) {
    if (base & (1 << bit)) {
      mask |= 1 << ((bit + r) % 4);
    }
  }
  return mask;
}

function buildDay11Board(boardIndex: number): {
  sourceRow: number;
  sinkRow: number;
  tiles: Day11PipeTile[];
} {
  const rows = DAY11_ROWS;
  const cols = DAY11_COLS;
  // Deterministic handcrafted organic paths per board (guaranteed solvable)
  const paths: Array<Array<[number, number]>> = [
    // Board 0: gentle S-bend from row 1 to row 2
    [
      [1, 0],
      [1, 1],
      [2, 1],
      [2, 2],
      [1, 2],
      [1, 3],
      [2, 3],
      [2, 4],
    ],
    // Board 1: upper-lower capillary loop from row 0 to row 3
    [
      [0, 0],
      [0, 1],
      [1, 1],
      [2, 1],
      [2, 2],
      [3, 2],
      [3, 3],
      [2, 3],
      [2, 4],
      [3, 4],
    ],
    // Board 2: sweeping vascular arch from row 3 to row 0
    [
      [3, 0],
      [2, 0],
      [2, 1],
      [1, 1],
      [0, 1],
      [0, 2],
      [1, 2],
      [1, 3],
      [0, 3],
      [0, 4],
    ],
  ];

  const path = paths[boardIndex % paths.length];
  const sourceRow = path[0][0];
  const sinkRow = path[path.length - 1][0];

  // Compute required open directions for each path cell
  const reqMask = new Map<string, number>();
  for (let i = 0; i < path.length; i++) {
    const [r, c] = path[i];
    let m = 0;
    if (i === 0) m |= 8; // enters from West artery
    if (i === path.length - 1) m |= 2; // exits to East lacuna
    if (i > 0) {
      const [pr, pc] = path[i - 1];
      if (pr < r) m |= 1;
      if (pr > r) m |= 4;
      if (pc < c) m |= 8;
      if (pc > c) m |= 2;
    }
    if (i < path.length - 1) {
      const [nr, nc] = path[i + 1];
      if (nr < r) m |= 1;
      if (nr > r) m |= 4;
      if (nc < c) m |= 8;
      if (nc > c) m |= 2;
    }
    reqMask.set(`${r},${c}`, m);
  }

  const tiles: Day11PipeTile[] = [];
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const key = `${r},${c}`;
      const needed = reqMask.get(key);
      let kind: CapillaryTileKind = 'curve';
      let solvedRot = 0;

      if (needed !== undefined) {
        if (needed === (2 | 8) || needed === (1 | 4)) {
          kind = 'straight';
          solvedRot = needed === (2 | 8) ? 0 : 1;
        } else {
          kind = 'curve';
          for (let rot = 0; rot < 4; rot++) {
            if (getPipeMask('curve', rot) === needed) {
              solvedRot = rot;
              break;
            }
          }
        }
        // Scramble rotation deterministically so player rotates 4–6 tiles to solve
        const scrambleOffset = (r * 3 + c * 5 + boardIndex + 1) % 3 === 0 ? 0 : ((r + c + boardIndex) % 3) + 1;
        // Guarantee at least the middle path tile is scrambled
        const finalOffset = r === path[Math.floor(path.length / 2)][0] && c === path[Math.floor(path.length / 2)][1]
          ? 1
          : scrambleOffset;
        tiles.push({
          row: r,
          col: c,
          kind,
          rotation: (solvedRot + finalOffset) % 4,
          powered: false,
          pulse: 0,
        });
      } else {
        // Decorative non-path capillary tiles (straight, curve, tee)
        const pool: CapillaryTileKind[] = ['curve', 'straight', 'tee', 'curve'];
        kind = pool[(r * 5 + c + boardIndex) % pool.length];
        tiles.push({
          row: r,
          col: c,
          kind,
          rotation: (r + c * 2 + boardIndex) % 4,
          powered: false,
          pulse: 0,
        });
      }
    }
  }

  return { sourceRow, sinkRow, tiles };
}

export function recomputeDay11Flow(w: Day11CapillaryState): boolean {
  for (let i = 0; i < w.tiles.length; i++) {
    w.tiles[i].powered = false;
  }

  const getTile = (r: number, c: number): Day11PipeTile | undefined => {
    if (r < 0 || r >= w.rows || c < 0 || c >= w.cols) return undefined;
    return w.tiles[r * w.cols + c];
  };

  const start = getTile(w.sourceRow, 0);
  let poweredCount = 0;
  let reachedSink = false;

  if (start && (getPipeMask(start.kind, start.rotation) & 8) !== 0) {
    const queue: Day11PipeTile[] = [start];
    start.powered = true;
    poweredCount = 1;

    while (queue.length > 0) {
      const cur = queue.shift()!;
      const mask = getPipeMask(cur.kind, cur.rotation);
      if (cur.row === w.sinkRow && cur.col === w.cols - 1 && (mask & 2) !== 0) {
        reachedSink = true;
      }

      const neighbors: Array<[number, number, number, number]> = [
        [cur.row - 1, cur.col, 1, 4], // North connects to South
        [cur.row, cur.col + 1, 2, 8], // East connects to West
        [cur.row + 1, cur.col, 4, 1], // South connects to North
        [cur.row, cur.col - 1, 8, 2], // West connects to East
      ];

      for (const [nr, nc, outBit, inBit] of neighbors) {
        if ((mask & outBit) === 0) continue;
        const next = getTile(nr, nc);
        if (!next || next.powered) continue;
        if ((getPipeMask(next.kind, next.rotation) & inBit) !== 0) {
          next.powered = true;
          poweredCount += 1;
          queue.push(next);
        }
      }
    }
  }

  w.flowRatio = clamp(poweredCount / 8, 0, 1);
  return reachedSink;
}

// ============================================================================
// INITIAL STATE FACTORIES FOR WEEK 2 (DAYS 8, 9, 10, 11, 13, 14)
// ============================================================================
export function createWeek2GameState(mode: Week2BespokeMode, targetValue: number): Week2CustomGameState {
  switch (mode) {
    case 'day8_burrow': {
      const required = clamp(Math.round(targetValue || 5), 3, 6);
      const allCaps = [
        { id: 1, x: 250, y: 325, radius: 34, connected: false, pulsePhase: 0 },
        { id: 2, x: 1030, y: 310, radius: 34, connected: false, pulsePhase: 1.2 },
        { id: 3, x: 390, y: 525, radius: 36, connected: false, pulsePhase: 2.4 },
        { id: 4, x: 890, y: 530, radius: 36, connected: false, pulsePhase: 3.6 },
        { id: 5, x: 640, y: 600, radius: 38, connected: false, pulsePhase: 4.8 },
        { id: 6, x: 640, y: 390, radius: 34, connected: false, pulsePhase: 5.5 },
      ].slice(0, required);

      return {
        mode: 'day8_burrow',
        tipX: WORLD_W * 0.5,
        tipY: 145,
        vx: 0,
        vy: 0,
        angle: Math.PI * 0.5,
        drillEnergy: 100,
        drillTimer: 0,
        invulnTimer: 0,
        capillariesConnected: 0,
        capillariesRequired: required,
        trail: [{ x: WORLD_W * 0.5, y: 118 }, { x: WORLD_W * 0.5, y: 145 }],
        capillaries: allCaps,
        leukocytes: [
          { id: 101, x: 320, y: 270, vx: 92, vy: 16, radius: 22, stunTimer: 0, phase: 0 },
          { id: 102, x: 960, y: 425, vx: -102, vy: -18, radius: 22, stunTimer: 0, phase: 2.1 },
          { id: 103, x: 520, y: 550, vx: 108, vy: 12, radius: 22, stunTimer: 0, phase: 4.2 },
        ],
      };
    }

    case 'day9_territory': {
      const required = clamp(Math.round(targetValue || 6), 4, 8);
      const cx = WORLD_W * 0.5;
      const cy = WORLD_H * 0.5;
      const pockets = Array.from({ length: required }, (_, i) => {
        const ang = (i / required) * Math.PI * 2 - Math.PI * 0.5 + 0.25;
        const dist = i % 2 === 0 ? 208 : 252;
        return {
          id: i + 1,
          x: cx + Math.cos(ang) * dist * 1.25,
          y: cy + Math.sin(ang) * dist * 0.88,
          radius: 26,
          captured: false,
          pulsePhase: i * 1.1,
        };
      });
      return {
        mode: 'day9_territory',
        playerX: cx,
        playerY: cy,
        vx: 0,
        vy: 0,
        homeRadius: 88,
        sealEnergy: 100,
        sealTimer: 0,
        invulnTimer: 0,
        trail: [],
        pocketsCaptured: 0,
        pocketsRequired: required,
        pockets,
        enzymes: [
          { id: 201, x: cx - 320, y: cy - 170, vx: 112, vy: 76, radius: 22, phase: 0 },
          { id: 202, x: cx + 320, y: cy + 170, vx: -106, vy: -84, radius: 22, phase: 3.1 },
        ],
      };
    }

    case 'day10_amniotic': {
      return {
        mode: 'day10_amniotic',
        pressure: 58,
        targetMin: 44,
        targetMax: 72,
        stability: 0,
        stabilityRequired: clamp(targetValue || 100, 60, 120),
        driftPhase: 0,
        ventCooldown: 0,
        pumpFlash: 0,
        ventFlash: 0,
        invulnTimer: 0,
        spawnTimer: 1.4,
        drops: [],
      };
    }

    case 'day11_capillary': {
      const boardsRequired = clamp(Math.round(targetValue || 3), 2, 4);
      const b0 = buildDay11Board(0);
      const state: Day11CapillaryState = {
        mode: 'day11_capillary',
        rows: DAY11_ROWS,
        cols: DAY11_COLS,
        sourceRow: b0.sourceRow,
        sinkRow: b0.sinkRow,
        cursorRow: b0.sourceRow,
        cursorCol: 1,
        boardIndex: 0,
        boardsRequired,
        boardClearTimer: 0,
        rotateCooldown: 0,
        flowRatio: 0,
        tiles: b0.tiles,
      };
      recomputeDay11Flow(state);
      return state;
    }

    case 'day13_villi': {
      const required = clamp(Math.round(targetValue || 14), 8, 20);
      const anchors = [240, 440, 640, 840, 1040];
      return {
        mode: 'day13_villi',
        selectedIndex: 2,
        pulseCooldown: 0,
        invulnTimer: 0,
        orbsAbsorbed: 0,
        orbsRequired: required,
        spawnTimer: 1.0,
        fronds: anchors.map((x, idx) => ({
          index: idx,
          baseX: x,
          baseY: 608,
          height: idx === 2 ? 120 : 88,
          targetHeight: idx === 2 ? 120 : 88,
          swayPhase: idx * 1.3,
          pulseTimer: 0,
          branchLevel: 1,
        })),
        orbs: [],
      };
    }

    case 'day14_compass': {
      const required = clamp(Math.round(targetValue || 6), 4, 8);
      const cx = WORLD_W * 0.5;
      const cy = WORLD_H * 0.5;
      const dipoles = Array.from({ length: required }, (_, i) => {
        const ang = (i / required) * Math.PI * 2 + 0.35;
        const rx = 250 + (i % 2) * 55;
        const ry = 160 + (i % 2) * 32;
        return {
          id: i + 1,
          x: cx + Math.cos(ang) * rx,
          y: cy + Math.sin(ang) * ry,
          angle: normalizeAngle(Math.PI * 0.35 + i * 0.95),
          driftSpeed: (i % 2 === 0 ? 1 : -1) * (0.48 + (i % 3) * 0.14),
          locked: false,
          lockFlash: 0,
        };
      });
      return {
        mode: 'day14_compass',
        cursorX: cx,
        cursorY: cy,
        pulseCooldown: 0,
        pulseWaveTimer: 0,
        pulseWaveX: cx,
        pulseWaveY: cy,
        dipolesLocked: 0,
        dipolesRequired: required,
        axisGlow: 0,
        dipoles,
      };
    }
  }
}

// ============================================================================
// HUD HELPER GETTERS FOR WEEK 2
// ============================================================================
export function getWeek2Progress(w: Week2CustomGameState): number {
  switch (w.mode) {
    case 'day8_burrow':
      return clamp((w.capillariesConnected / w.capillariesRequired) * 100, 0, 100);
    case 'day9_territory':
      return clamp((w.pocketsCaptured / w.pocketsRequired) * 100, 0, 100);
    case 'day10_amniotic':
      return clamp((w.stability / w.stabilityRequired) * 100, 0, 100);
    case 'day11_capillary':
      return clamp(((w.boardIndex + w.flowRatio * 0.7) / w.boardsRequired) * 100, 0, 100);
    case 'day13_villi':
      return clamp((w.orbsAbsorbed / w.orbsRequired) * 100, 0, 100);
    case 'day14_compass':
      return clamp((w.dipolesLocked / w.dipolesRequired) * 100, 0, 100);
  }
}

export function getWeek2Energy(w: Week2CustomGameState): { ratio: number; label: string } {
  switch (w.mode) {
    case 'day8_burrow':
      return { ratio: clamp(w.drillEnergy / 100, 0, 1), label: 'Enzymatic Drill' };
    case 'day9_territory':
      return { ratio: clamp(w.sealEnergy / 100, 0, 1), label: 'Syncytial Seal' };
    case 'day10_amniotic':
      return {
        ratio: clamp(w.pressure / 100, 0, 1),
        label:
          w.pressure >= w.targetMin && w.pressure <= w.targetMax
            ? 'Pressure: Optimal'
            : w.pressure < w.targetMin
              ? 'Pressure: Low'
              : 'Pressure: High',
      };
    case 'day11_capillary':
      return {
        ratio: clamp(w.flowRatio, 0, 1),
        label: `Capillary Flow (${w.boardIndex + 1}/${w.boardsRequired})`,
      };
    case 'day13_villi':
      return {
        ratio: clamp(1 - w.pulseCooldown / 0.35, 0, 1),
        label: 'Villus Sprout Pulse',
      };
    case 'day14_compass':
      return {
        ratio: clamp(1 - w.pulseCooldown / 0.38, 0, 1),
        label: 'Polarity Field',
      };
  }
}

export function getWeek2PhaseLabel(dayNumber: number, w: Week2CustomGameState): string {
  switch (w.mode) {
    case 'day8_burrow':
      return `Day ${dayNumber} · Endometrial Burrow (${w.capillariesConnected}/${w.capillariesRequired} Capillaries)`;
    case 'day9_territory':
      return `Day ${dayNumber} · Syncytial Expansion (${w.pocketsCaptured}/${w.pocketsRequired} Pockets)`;
    case 'day10_amniotic':
      return `Day ${dayNumber} · Amniotic Dome Balance (${Math.round(w.pressure)}% Pressure)`;
    case 'day11_capillary':
      return `Day ${dayNumber} · Capillary Network (Board ${Math.min(w.boardsRequired, w.boardIndex + 1)}/${w.boardsRequired})`;
    case 'day13_villi':
      return `Day ${dayNumber} · Chorionic Villi (${w.orbsAbsorbed}/${w.orbsRequired} Orbs)`;
    case 'day14_compass':
      return `Day ${dayNumber} · Prochordal Compass (${w.dipolesLocked}/${w.dipolesRequired} Dipoles)`;
  }
}

export function getWeek2Objective(w: Week2CustomGameState): string {
  switch (w.mode) {
    case 'day8_burrow':
      return 'Steer trophoblast roots into glowing maternal capillaries; Space/Click triggers enzymatic drill surge';
    case 'day9_territory':
      return 'Expand from the core to touch golden nutrient pockets & return home (or pulse Space/Click) to claim';
    case 'day10_amniotic':
      return 'Hold Space/Click/W to pump fluid or S/Down to vent — keep dome pressure inside the emerald band';
    case 'day11_capillary':
      return 'Click tiles (or WASD + Space) to rotate vessels and connect crimson Arterial Flow to the Golden Lacuna';
    case 'day13_villi':
      return 'Select fronds (Mouse or A/D) and press Space/Click to grow villi canopies & neutralize violet toxins';
    case 'day14_compass':
      return 'Move magnetic wand near drifting dipoles and pulse Space/Click to lock all 6 onto Cranial North';
  }
}

// ============================================================================
// MAIN STEP DISPATCHER FOR WEEK 2
// ============================================================================
export function stepWeek2Game(
  state: SimulationState,
  dt: number,
  input: InputSnapshot,
  out: Week1StepOutput,
  cb: Week1StepCallbacks
): void {
  const w = state.week2;
  if (!w) return;
  switch (w.mode) {
    case 'day8_burrow':
      stepDay8Burrow(state, w, dt, input, out, cb);
      break;
    case 'day9_territory':
      stepDay9Territory(state, w, dt, input, out, cb);
      break;
    case 'day10_amniotic':
      stepDay10Amniotic(state, w, dt, input, out, cb);
      break;
    case 'day11_capillary':
      stepDay11Capillary(state, w, dt, input, out, cb);
      break;
    case 'day13_villi':
      stepDay13Villi(state, w, dt, input, out, cb);
      break;
    case 'day14_compass':
      stepDay14Compass(state, w, dt, input, out, cb);
      break;
  }
}

// ----------------------------------------------------------------------------
// DAY 8: ENDOMETRIAL BURROW DIGGER
// ----------------------------------------------------------------------------
function stepDay8Burrow(
  state: SimulationState,
  w: Day8BurrowState,
  dt: number,
  input: InputSnapshot,
  out: Week1StepOutput,
  cb: Week1StepCallbacks
): void {
  w.invulnTimer = Math.max(0, w.invulnTimer - dt);
  w.drillTimer = Math.max(0, w.drillTimer - dt);
  w.drillEnergy = clamp(w.drillEnergy + dt * 22, 0, 100);

  // Enzymatic drill surge on Space / Click
  if ((input.actionJustPressed || input.pointerJustPressed) && w.drillEnergy >= 32) {
    w.drillEnergy -= 32;
    w.drillTimer = 0.65;
    out.sounds.push({ type: 'surge' });
    cb.spawnBurst(out.particles, w.tipX, w.tipY, 16, '#FCD34D', 'spark', 220, 4.5, 0.42);
    // Stun nearby leukocytes
    for (let i = 0; i < w.leukocytes.length; i++) {
      const l = w.leukocytes[i];
      const dist = Math.hypot(l.x - w.tipX, l.y - w.tipY);
      if (dist < 145) {
        l.stunTimer = 2.2;
        const pushAng = Math.atan2(l.y - w.tipY, l.x - w.tipX);
        l.x = clamp(l.x + Math.cos(pushAng) * 44, 110, WORLD_W - 110);
        l.y = clamp(l.y + Math.sin(pushAng) * 44, 175, WORLD_H - 90);
        cb.spawnBurst(out.particles, l.x, l.y, 10, '#A7F3D0', 'spark', 150, 4, 0.35);
      }
    }
  }

  const speed = (w.drillTimer > 0 ? 310 : 195) * state.daySpeedScale;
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
      w.vx = (dx / dist) * speed;
      w.vy = (dy / dist) * speed;
    } else {
      w.vx *= 0.82;
      w.vy *= 0.82;
    }
  } else {
    w.vx *= 0.86;
    w.vy *= 0.86;
  }

  w.tipX = clamp(w.tipX + w.vx * dt, 96, WORLD_W - 96);
  w.tipY = clamp(w.tipY + w.vy * dt, 132, WORLD_H - 76);

  if (Math.hypot(w.vx, w.vy) > 16) {
    w.angle = Math.atan2(w.vy, w.vx);
  }

  // Record organic carved root trail
  const last = w.trail[w.trail.length - 1];
  if (!last || Math.hypot(w.tipX - last.x, w.tipY - last.y) > 16) {
    w.trail.push({ x: w.tipX, y: w.tipY });
    if (w.trail.length > 260) {
      w.trail.shift();
    }
  }

  // Check maternal capillary targets
  for (let i = 0; i < w.capillaries.length; i++) {
    const cap = w.capillaries[i];
    cap.pulsePhase += dt * 3.1;
    if (!cap.connected && Math.hypot(w.tipX - cap.x, w.tipY - cap.y) < cap.radius + 20) {
      cap.connected = true;
      w.capillariesConnected += 1;
      cb.awardScore(state, 240);
      out.sounds.push({ type: 'lock' });
      cb.spawnBurst(out.particles, cap.x, cap.y, 24, '#FB7185', 'spark', 230, 5, 0.52);
      out.hudDirty = true;

      if (w.capillariesConnected >= w.capillariesRequired) {
        cb.finishChapter(state, out);
        return;
      }
      cb.triggerMilestone(
        state,
        `Maternal Capillary Anchored (${w.capillariesConnected}/${w.capillariesRequired})`,
        out
      );
    }
  }

  // Update patrolling endometrial leukocytes
  for (let i = 0; i < w.leukocytes.length; i++) {
    const l = w.leukocytes[i];
    l.phase += dt * 2.5;
    if (l.stunTimer > 0) {
      l.stunTimer = Math.max(0, l.stunTimer - dt);
      continue;
    }
    l.x += l.vx * dt * state.daySpeedScale;
    l.y += l.vy * dt * state.daySpeedScale;
    if (l.x < 120 || l.x > WORLD_W - 120) l.vx *= -1;
    if (l.y < 210 || l.y > WORLD_H - 90) l.vy *= -1;

    const dist = Math.hypot(l.x - w.tipX, l.y - w.tipY);
    if (dist < l.radius + 16 && w.drillTimer <= 0 && w.invulnTimer <= 0 && state.graceTimer <= 0) {
      if (cb.applyDamage(state, w.tipX, w.tipY, out, 'Immune Leukocyte Strike — Pulse Space/Click to Repel!')) {
        w.invulnTimer = 1.4;
        l.stunTimer = 1.1;
      }
    }
  }
}

// ----------------------------------------------------------------------------
// DAY 9: SYNCYTIOTROPHOBLAST TERRITORY PAINTER
// ----------------------------------------------------------------------------
function stepDay9Territory(
  state: SimulationState,
  w: Day9TerritoryState,
  dt: number,
  input: InputSnapshot,
  out: Week1StepOutput,
  cb: Week1StepCallbacks
): void {
  const cx = WORLD_W * 0.5;
  const cy = WORLD_H * 0.5;

  w.invulnTimer = Math.max(0, w.invulnTimer - dt);
  w.sealTimer = Math.max(0, w.sealTimer - dt);
  w.sealEnergy = clamp(w.sealEnergy + dt * 24, 0, 100);

  const wantSeal = input.actionJustPressed || input.pointerJustPressed;
  if (wantSeal && w.sealEnergy >= 34) {
    w.sealEnergy -= 34;
    w.sealTimer = 0.8;
    out.sounds.push({ type: 'deflect' });
    cb.spawnBurst(out.particles, w.playerX, w.playerY, 18, '#FCD34D', 'spark', 210, 4.5, 0.42);
    // Instant local syncytial capture for any pocket within 95px
    for (let i = 0; i < w.pockets.length; i++) {
      const p = w.pockets[i];
      if (!p.captured && Math.hypot(p.x - w.playerX, p.y - w.playerY) < p.radius + 78) {
        p.captured = true;
        w.pocketsCaptured += 1;
        w.homeRadius = Math.min(200, w.homeRadius + 14);
        cb.awardScore(state, 220);
        out.sounds.push({ type: 'lock' });
        cb.spawnBurst(out.particles, p.x, p.y, 20, '#34D399', 'spark', 240, 5, 0.5);
        out.hudDirty = true;
      }
    }
    if (w.pocketsCaptured >= w.pocketsRequired) {
      cb.finishChapter(state, out);
      return;
    }
  }

  const speed = (w.sealTimer > 0 ? 320 : 225) * state.daySpeedScale;
  const moveX = (input.right ? 1 : 0) - (input.left ? 1 : 0);
  const moveY = (input.down ? 1 : 0) - (input.up ? 1 : 0);
  if (moveX !== 0 || moveY !== 0) {
    const mag = Math.hypot(moveX, moveY) || 1;
    w.vx = (moveX / mag) * speed;
    w.vy = (moveY / mag) * speed;
  } else if (input.pointerActive) {
    const dx = input.pointerX - w.playerX;
    const dy = input.pointerY - w.playerY;
    const dist = Math.hypot(dx, dy);
    if (dist > 14) {
      w.vx = (dx / dist) * speed;
      w.vy = (dy / dist) * speed;
    } else {
      w.vx *= 0.8;
      w.vy *= 0.8;
    }
  } else {
    w.vx *= 0.85;
    w.vy *= 0.85;
  }

  w.playerX = clamp(w.playerX + w.vx * dt, 100, WORLD_W - 100);
  w.playerY = clamp(w.playerY + w.vy * dt, 108, WORLD_H - 88);

  const distFromCore = Math.hypot(w.playerX - cx, w.playerY - cy);
  if (distFromCore > w.homeRadius - 6) {
    const last = w.trail[w.trail.length - 1];
    if (!last || Math.hypot(w.playerX - last.x, w.playerY - last.y) > 14) {
      w.trail.push({ x: w.playerX, y: w.playerY });
      if (w.trail.length > 90) w.trail.shift();
    }
  } else if (w.trail.length > 0) {
    // Returned safely to core: seal ribbon and claim any pockets close to the ribbon
    let newlyClaimed = 0;
    for (let i = 0; i < w.pockets.length; i++) {
      const p = w.pockets[i];
      if (p.captured) continue;
      for (let t = 0; t < w.trail.length; t++) {
        if (Math.hypot(w.trail[t].x - p.x, w.trail[t].y - p.y) < p.radius + 54) {
          p.captured = true;
          w.pocketsCaptured += 1;
          w.homeRadius = Math.min(200, w.homeRadius + 14);
          newlyClaimed += 1;
          cb.awardScore(state, 240);
          cb.spawnBurst(out.particles, p.x, p.y, 22, '#34D399', 'spark', 240, 5, 0.5);
          break;
        }
      }
    }
    w.trail = [];
    if (newlyClaimed > 0) {
      out.sounds.push({ type: 'lock' });
      out.hudDirty = true;
      if (w.pocketsCaptured >= w.pocketsRequired) {
        cb.finishChapter(state, out);
        return;
      }
      cb.triggerMilestone(
        state,
        `Syncytial Border Expanded (${w.pocketsCaptured}/${w.pocketsRequired} Nutrient Pockets)`,
        out
      );
    }
  }

  // Direct overlap capture when gliding across a pocket
  for (let i = 0; i < w.pockets.length; i++) {
    const p = w.pockets[i];
    p.pulsePhase += dt * 3;
    if (!p.captured && Math.hypot(w.playerX - p.x, w.playerY - p.y) < p.radius + 16) {
      p.captured = true;
      w.pocketsCaptured += 1;
      w.homeRadius = Math.min(200, w.homeRadius + 14);
      cb.awardScore(state, 220);
      out.sounds.push({ type: 'pickup' });
      cb.spawnBurst(out.particles, p.x, p.y, 20, '#FCD34D', 'spark', 220, 5, 0.45);
      out.hudDirty = true;
      if (w.pocketsCaptured >= w.pocketsRequired) {
        cb.finishChapter(state, out);
        return;
      }
    }
  }

  // Patrolling lytic enzymes orbit outside the safe core
  for (let i = 0; i < w.enzymes.length; i++) {
    const e = w.enzymes[i];
    e.phase += dt * 2.8;
    e.x += e.vx * dt * state.daySpeedScale;
    e.y += e.vy * dt * state.daySpeedScale;
    if (e.x < 110 || e.x > WORLD_W - 110) e.vx *= -1;
    if (e.y < 110 || e.y > WORLD_H - 95) e.vy *= -1;

    // Bounce enzymes smoothly off the safe core boundary
    const dc = Math.hypot(e.x - cx, e.y - cy);
    const minDist = w.homeRadius + e.radius + 18;
    if (dc < minDist && dc > 1) {
      const nx = (e.x - cx) / dc;
      const ny = (e.y - cy) / dc;
      e.x = cx + nx * minDist;
      e.y = cy + ny * minDist;
      e.vx = Math.abs(e.vx) * Math.sign(nx || 1);
      e.vy = Math.abs(e.vy) * Math.sign(ny || 1);
    }

    if (w.sealTimer <= 0 && w.invulnTimer <= 0 && state.graceTimer <= 0 && distFromCore > w.homeRadius) {
      const hitHead = Math.hypot(e.x - w.playerX, e.y - w.playerY) < e.radius + 16;
      let hitTrail = false;
      for (let t = 0; t < w.trail.length; t += 2) {
        if (Math.hypot(e.x - w.trail[t].x, e.y - w.trail[t].y) < e.radius + 8) {
          hitTrail = true;
          break;
        }
      }
      if (hitHead || hitTrail) {
        if (cb.applyDamage(state, w.playerX, w.playerY, out, 'Lytic Enzyme Severed Your Syncytial Ribbon!')) {
          w.invulnTimer = 1.45;
          w.trail = [];
          w.playerX = cx;
          w.playerY = cy;
        }
      }
    }
  }
}

// ----------------------------------------------------------------------------
// DAY 10: AMNIOTIC CAVITY FLUID DOME BALANCER
// ----------------------------------------------------------------------------
function stepDay10Amniotic(
  state: SimulationState,
  w: Day10AmnioticState,
  dt: number,
  input: InputSnapshot,
  out: Week1StepOutput,
  cb: Week1StepCallbacks
): void {
  w.invulnTimer = Math.max(0, w.invulnTimer - dt);
  w.ventCooldown = Math.max(0, w.ventCooldown - dt);
  w.pumpFlash = Math.max(0, w.pumpFlash - dt);
  w.ventFlash = Math.max(0, w.ventFlash - dt);
  w.driftPhase += dt * (1.15 * state.daySpeedScale);

  // Natural gentle osmotic pressure oscillation
  const naturalDrift = Math.sin(w.driftPhase) * 14.5 + Math.cos(w.driftPhase * 0.53) * 6.5;
  w.pressure += naturalDrift * dt;

  // Player pump (Space / Click / W / Up) or vent (S / Down)
  const pumping = input.actionHeld || input.up || input.actionJustPressed || input.pointerJustPressed;
  const venting = input.down;

  if (pumping) {
    w.pressure += 34 * dt;
    w.pumpFlash = 0.2;
    if (input.actionJustPressed || input.pointerJustPressed) {
      w.pressure += 4.5;
      out.sounds.push({ type: 'pickup' });
      cb.spawnBurst(out.particles, WORLD_W * 0.5, 450, 8, '#67E8F9', 'mote', 110, 4, 0.35);
    }
  }
  if (venting) {
    w.pressure -= 38 * dt;
    w.ventFlash = 0.2;
  }

  // Spawn osmotic droplets descending into the dome
  w.spawnTimer -= dt;
  if (w.spawnTimer <= 0) {
    w.spawnTimer = 1.65 / state.daySpeedScale;
    const isSurge = Math.sin(w.driftPhase * 1.7) > 0.25;
    w.drops.push({
      id: state.nextEntityId++,
      x: WORLD_W * 0.5 + Math.sin(w.driftPhase * 2.3) * 150,
      y: 120,
      vy: 120 + (isSurge ? 35 : 0),
      deltaPressure: isSurge ? 7.5 : -6.5,
      kind: isSurge ? 'surge' : 'plasma',
    });
  }

  for (let i = w.drops.length - 1; i >= 0; i--) {
    const d = w.drops[i];
    d.y += d.vy * dt;
    if (d.y >= 340) {
      w.pressure += d.deltaPressure;
      cb.spawnBurst(
        out.particles,
        d.x,
        340,
        8,
        d.kind === 'surge' ? '#FBBF24' : '#38BDF8',
        'mote',
        120,
        4,
        0.35
      );
      w.drops.splice(i, 1);
    }
  }

  // Charge amniotic stability whenever pressure stays inside emerald equilibrium band
  const inZone = w.pressure >= w.targetMin && w.pressure <= w.targetMax;
  if (inZone) {
    w.stability += dt * 8.4;
    if (Math.floor(w.stability) % 25 === 0 && w.stability > 20) {
      out.hudDirty = true;
    }
    if (w.stability >= w.stabilityRequired) {
      cb.awardScore(state, 500);
      cb.finishChapter(state, out);
      return;
    }
  } else {
    w.stability = Math.max(0, w.stability - dt * 1.6);
  }

  // Over-inflation or collapse damages cellular integrity & recenter softly
  if ((w.pressure <= 6 || w.pressure >= 95) && w.invulnTimer <= 0 && state.graceTimer <= 0) {
    const reason =
      w.pressure >= 95
        ? 'Amniotic Dome Over-Pressurized — Hold S/Down to Vent!'
        : 'Amniotic Sac Collapsed — Hold Space/Click to Pump Plasma!';
    if (cb.applyDamage(state, WORLD_W * 0.5, 360, out, reason)) {
      w.invulnTimer = 1.4;
      w.pressure = 58;
    }
  }
  w.pressure = clamp(w.pressure, 4, 96);
}

// ----------------------------------------------------------------------------
// DAY 11: LACUNAR CAPILLARY PIPE-CONNECT
// ----------------------------------------------------------------------------
function stepDay11Capillary(
  state: SimulationState,
  w: Day11CapillaryState,
  dt: number,
  input: InputSnapshot,
  out: Week1StepOutput,
  cb: Week1StepCallbacks
): void {
  w.rotateCooldown = Math.max(0, w.rotateCooldown - dt);
  for (let i = 0; i < w.tiles.length; i++) {
    w.tiles[i].pulse = Math.max(0, w.tiles[i].pulse - dt * 3);
  }

  // Celebration delay between completed boards
  if (w.boardClearTimer > 0) {
    w.boardClearTimer -= dt;
    if (w.boardClearTimer <= 0) {
      w.boardIndex += 1;
      if (w.boardIndex >= w.boardsRequired) {
        cb.finishChapter(state, out);
        return;
      }
      const nextBoard = buildDay11Board(w.boardIndex);
      w.sourceRow = nextBoard.sourceRow;
      w.sinkRow = nextBoard.sinkRow;
      w.cursorRow = nextBoard.sourceRow;
      w.cursorCol = 1;
      w.tiles = nextBoard.tiles;
      recomputeDay11Flow(w);
      out.hudDirty = true;
    }
    return;
  }

  // Keyboard cursor movement
  if (input.leftJustPressed) w.cursorCol = Math.max(0, w.cursorCol - 1);
  if (input.rightJustPressed) w.cursorCol = Math.min(w.cols - 1, w.cursorCol + 1);
  if (input.upJustPressed) w.cursorRow = Math.max(0, w.cursorRow - 1);
  if (input.down && w.rotateCooldown <= 0) {
    w.cursorRow = Math.min(w.rows - 1, w.cursorRow + 1);
    w.rotateCooldown = 0.16;
  }

  // Hovering with mouse updates cursor cleanly
  if (input.pointerActive) {
    const col = Math.floor((input.pointerX - DAY11_ORIGIN_X) / DAY11_TILE_SIZE);
    const row = Math.floor((input.pointerY - DAY11_ORIGIN_Y) / DAY11_TILE_SIZE);
    if (col >= 0 && col < w.cols && row >= 0 && row < w.rows) {
      w.cursorCol = col;
      w.cursorRow = row;
    }
  }

  // Rotate tile on Click or Space
  if ((input.actionJustPressed || input.pointerJustPressed) && w.rotateCooldown <= 0) {
    const tile = w.tiles[w.cursorRow * w.cols + w.cursorCol];
    if (tile) {
      tile.rotation = (tile.rotation + 1) % 4;
      tile.pulse = 1;
      w.rotateCooldown = 0.1;
      out.sounds.push({ type: 'rotate' });

      const solved = recomputeDay11Flow(w);
      out.hudDirty = true;

      if (solved) {
        cb.awardScore(state, 320);
        out.sounds.push({ type: 'strand_clear' });
        const exitX = DAY11_ORIGIN_X + w.cols * DAY11_TILE_SIZE;
        const exitY = DAY11_ORIGIN_Y + (w.sinkRow + 0.5) * DAY11_TILE_SIZE;
        cb.spawnBurst(out.particles, exitX, exitY, 26, '#FCD34D', 'spark', 250, 5.5, 0.55);
        w.boardClearTimer = 0.8;
        cb.triggerMilestone(
          state,
          `Capillary Loop ${w.boardIndex + 1}/${w.boardsRequired} Oxygenated!`,
          out
        );
      }
    }
  }
}

// ----------------------------------------------------------------------------
// DAY 13: PRIMARY CHORIONIC VILLI CANOPY DEFENSE
// ----------------------------------------------------------------------------
function stepDay13Villi(
  state: SimulationState,
  w: Day13VilliState,
  dt: number,
  input: InputSnapshot,
  out: Week1StepOutput,
  cb: Week1StepCallbacks
): void {
  w.invulnTimer = Math.max(0, w.invulnTimer - dt);
  w.pulseCooldown = Math.max(0, w.pulseCooldown - dt);

  if (input.leftJustPressed) {
    w.selectedIndex = Math.max(0, w.selectedIndex - 1);
  }
  if (input.rightJustPressed) {
    w.selectedIndex = Math.min(w.fronds.length - 1, w.selectedIndex + 1);
  }
  if (input.pointerActive) {
    let bestIdx = w.selectedIndex;
    let bestDist = Infinity;
    for (let i = 0; i < w.fronds.length; i++) {
      const d = Math.abs(input.pointerX - w.fronds[i].baseX);
      if (d < bestDist) {
        bestDist = d;
        bestIdx = i;
      }
    }
    w.selectedIndex = bestIdx;
  }

  // Animate fronds
  for (let i = 0; i < w.fronds.length; i++) {
    const f = w.fronds[i];
    f.swayPhase += dt * 2.1;
    f.pulseTimer = Math.max(0, f.pulseTimer - dt);
    f.height += (f.targetHeight - f.height) * Math.min(1, dt * 8);
  }

  // Space / Click sprouts & pulses selected villus frond
  if ((input.actionJustPressed || input.pointerJustPressed) && w.pulseCooldown <= 0) {
    const frond = w.fronds[w.selectedIndex];
    w.pulseCooldown = 0.28;
    frond.targetHeight = clamp(frond.targetHeight + 48, 88, 285);
    frond.branchLevel = Math.min(3, frond.branchLevel + 1);
    frond.pulseTimer = 0.45;
    out.sounds.push({ type: 'deflect' });

    const tipX = frond.baseX + Math.sin(frond.swayPhase) * 18;
    const tipY = frond.baseY - frond.height;
    cb.spawnBurst(out.particles, tipX, tipY, 14, '#34D399', 'spark', 180, 4.5, 0.4);

    // Neutralize any violet metabolic toxins near this frond canopy
    for (let i = w.orbs.length - 1; i >= 0; i--) {
      const o = w.orbs[i];
      if (o.kind === 'toxin' && Math.hypot(o.x - tipX, o.y - tipY) < 125) {
        cb.awardScore(state, 90);
        cb.spawnBurst(out.particles, o.x, o.y, 14, '#C084FC', 'spark', 190, 4, 0.38);
        w.orbs.splice(i, 1);
      }
    }
  }

  // Spawn drifting oxygen, nutrient, and periodic toxin orbs
  w.spawnTimer -= dt;
  if (w.spawnTimer <= 0) {
    w.spawnTimer = 1.05 / state.daySpeedScale;
    const lane = Math.floor(Math.random() * w.fronds.length);
    const roll = Math.random();
    const kind: 'oxygen' | 'nutrient' | 'toxin' =
      state.chapterElapsed < 2.2
        ? 'oxygen'
        : roll < 0.48
          ? 'oxygen'
          : roll < 0.8
            ? 'nutrient'
            : 'toxin';
    w.orbs.push({
      id: state.nextEntityId++,
      x: w.fronds[lane].baseX + (Math.random() - 0.5) * 60,
      y: 74,
      vx: (Math.random() - 0.5) * 26,
      vy: (kind === 'toxin' ? 112 : 96) * state.daySpeedScale,
      radius: kind === 'toxin' ? 18 : 16,
      kind,
      phase: Math.random() * Math.PI * 2,
    });
  }

  // Step orbs & check frond canopy catches
  for (let i = w.orbs.length - 1; i >= 0; i--) {
    const o = w.orbs[i];
    o.phase += dt * 3;
    o.x = clamp(o.x + (o.vx + Math.sin(o.phase) * 18) * dt, 120, WORLD_W - 120);
    o.y += o.vy * dt;

    let caught = false;
    for (let j = 0; j < w.fronds.length; j++) {
      const f = w.fronds[j];
      const tipX = f.baseX + Math.sin(f.swayPhase) * 18;
      const tipY = f.baseY - f.height;
      const catchRadius = 34 + f.branchLevel * 12;
      if (o.kind !== 'toxin' && Math.hypot(o.x - tipX, o.y - tipY) < catchRadius + o.radius) {
        w.orbsAbsorbed += 1;
        cb.awardScore(state, o.kind === 'oxygen' ? 120 : 150);
        out.sounds.push({ type: 'pickup' });
        cb.spawnBurst(
          out.particles,
          o.x,
          o.y,
          14,
          o.kind === 'oxygen' ? '#34D399' : '#FCD34D',
          'spark',
          190,
          4.5,
          0.42
        );
        out.hudDirty = true;
        caught = true;
        break;
      }
      if (o.kind === 'toxin' && f.pulseTimer > 0 && Math.hypot(o.x - tipX, o.y - tipY) < catchRadius + 38) {
        cb.awardScore(state, 90);
        cb.spawnBurst(out.particles, o.x, o.y, 12, '#C084FC', 'spark', 180, 4, 0.35);
        caught = true;
        break;
      }
    }

    if (caught) {
      w.orbs.splice(i, 1);
      if (w.orbsAbsorbed >= w.orbsRequired) {
        cb.finishChapter(state, out);
        return;
      }
      continue;
    }

    if (o.y >= 604) {
      if (o.kind === 'toxin' && w.invulnTimer <= 0 && state.graceTimer <= 0) {
        if (cb.applyDamage(state, o.x, 600, out, 'Metabolic Toxin Reached Chorionic Plate — Pulse Frond to Clear!')) {
          w.invulnTimer = 1.2;
        }
      }
      w.orbs.splice(i, 1);
    }
  }
}

// ----------------------------------------------------------------------------
// DAY 14: PROCHORDAL PLATE POLARITY COMPASS LOCK
// ----------------------------------------------------------------------------
function stepDay14Compass(
  state: SimulationState,
  w: Day14CompassState,
  dt: number,
  input: InputSnapshot,
  out: Week1StepOutput,
  cb: Week1StepCallbacks
): void {
  w.pulseCooldown = Math.max(0, w.pulseCooldown - dt);
  w.pulseWaveTimer = Math.max(0, w.pulseWaveTimer - dt);

  const speed = 360 * state.daySpeedScale;
  const moveX = (input.right ? 1 : 0) - (input.left ? 1 : 0);
  const moveY = (input.down ? 1 : 0) - (input.up ? 1 : 0);
  if (moveX !== 0 || moveY !== 0) {
    const mag = Math.hypot(moveX, moveY) || 1;
    w.cursorX = clamp(w.cursorX + (moveX / mag) * speed * dt, 120, WORLD_W - 120);
    w.cursorY = clamp(w.cursorY + (moveY / mag) * speed * dt, 110, WORLD_H - 95);
  } else if (input.pointerActive) {
    w.cursorX += (clamp(input.pointerX, 120, WORLD_W - 120) - w.cursorX) * Math.min(1, dt * 15);
    w.cursorY += (clamp(input.pointerY, 110, WORLD_H - 95) - w.cursorY) * Math.min(1, dt * 15);
  }

  const targetAngle = -Math.PI * 0.5; // Cranial North (Head-to-Tail)

  // Gently drift unlocked dipoles
  for (let i = 0; i < w.dipoles.length; i++) {
    const d = w.dipoles[i];
    d.lockFlash = Math.max(0, d.lockFlash - dt * 2);
    if (!d.locked) {
      d.angle = normalizeAngle(d.angle + d.driftSpeed * dt * state.daySpeedScale);
      // Magnetic wand gently pulls nearby dipole closer to cranial north
      if (Math.hypot(d.x - w.cursorX, d.y - w.cursorY) < 145) {
        const diff = normalizeAngle(targetAngle - d.angle);
        d.angle = normalizeAngle(d.angle + clamp(diff * 4.2, -3.2, 3.2) * dt);
      }
    }
  }

  // Space / Click emits magnetic alignment field
  if ((input.actionJustPressed || input.pointerJustPressed) && w.pulseCooldown <= 0) {
    w.pulseCooldown = 0.34;
    w.pulseWaveTimer = 0.45;
    w.pulseWaveX = w.cursorX;
    w.pulseWaveY = w.cursorY;
    out.sounds.push({ type: 'deflect' });

    let newlyLocked = 0;
    for (let i = 0; i < w.dipoles.length; i++) {
      const d = w.dipoles[i];
      if (d.locked) continue;
      if (Math.hypot(d.x - w.cursorX, d.y - w.cursorY) < 165) {
        // Snap strongly toward Cranial North; lock if already close or within generous 1.3 rad sweep
        const diff = angleDiff(d.angle, targetAngle);
        if (diff < 1.35) {
          d.angle = targetAngle;
          d.locked = true;
          d.lockFlash = 1;
          w.dipolesLocked += 1;
          newlyLocked += 1;
          cb.awardScore(state, 220);
          cb.spawnBurst(out.particles, d.x, d.y, 20, '#FCD34D', 'spark', 220, 5, 0.48);
        } else {
          // Pull halfway toward Cranial North on first pulse
          const step = normalizeAngle(targetAngle - d.angle) * 0.65;
          d.angle = normalizeAngle(d.angle + step);
          cb.spawnBurst(out.particles, d.x, d.y, 10, '#67E8F9', 'spark', 150, 4, 0.32);
        }
      }
    }

    if (newlyLocked > 0) {
      out.sounds.push({ type: 'lock' });
      out.hudDirty = true;
      w.axisGlow = w.dipolesLocked / w.dipolesRequired;
      if (w.dipolesLocked >= w.dipolesRequired) {
        cb.finishChapter(state, out);
        return;
      }
      cb.triggerMilestone(
        state,
        `Polarity Dipole Aligned (${w.dipolesLocked}/${w.dipolesRequired}) — Cranial Axis Brightening!`,
        out
      );
    }
  }
}
