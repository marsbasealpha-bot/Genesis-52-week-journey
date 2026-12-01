import { WORLD_H, WORLD_W } from './chapters';
import type {
  Day15HerdingState,
  Day16SorterState,
  Day17BeamState,
  Day17Mirror,
  Day17Receptor,
  Day19OrigamiState,
  Day21ConstellationState,
  GermLayerKind,
  InputSnapshot,
  SimulationState,
  Week3CustomGameState,
} from './types';
import type { Week1StepCallbacks, Week1StepOutput } from './week1Games';

export type Week3BespokeMode =
  | 'day15_herding'
  | 'day16_sorter'
  | 'day17_shh_beam'
  | 'day19_origami'
  | 'day21_constellation';

export function isWeek3BespokeMode(mode: string): mode is Week3BespokeMode {
  return (
    mode === 'day15_herding' ||
    mode === 'day16_sorter' ||
    mode === 'day17_shh_beam' ||
    mode === 'day19_origami' ||
    mode === 'day21_constellation'
  );
}

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

// ============================================================================
// DAY 16 LANE GEOMETRY & HELPERS
// ============================================================================
export const DAY16_SPLITTER_X = 760;
export const DAY16_LANE_Y = [210, 365, 520] as const;

export function germKindToLane(kind: GermLayerKind): number {
  if (kind === 'ectoderm') return 0;
  if (kind === 'mesoderm') return 1;
  return 2;
}

// ============================================================================
// DAY 17 SONIC HEDGEHOG BEAM RAYTRACER
// angleStep: 0 = '/' mirror ((dx,dy)->(-dy,-dx)), 1 = '\' mirror ((dx,dy)->(dy,dx)),
//            2 = pass-through horizontal / reflect vertical, 3 = pass-through vertical / reflect horizontal
// ============================================================================
function buildDay17Board(boardIndex: number): {
  emitterX: number;
  emitterY: number;
  emitterDirX: number;
  emitterDirY: number;
  mirrors: Day17Mirror[];
  receptors: Day17Receptor[];
} {
  if (boardIndex % 2 === 0) {
    return {
      emitterX: 175,
      emitterY: 360,
      emitterDirX: 1,
      emitterDirY: 0,
      mirrors: [
        { id: 1, x: 540, y: 360, angleStep: 1, hit: false }, // solved at 0 ('/')
        { id: 2, x: 540, y: 185, angleStep: 1, hit: false }, // solved at 0 ('/')
        { id: 3, x: 910, y: 185, angleStep: 0, hit: false }, // solved at 1 ('\')
      ],
      receptors: [
        { id: 1, x: 355, y: 360, radius: 26, lit: false },
        { id: 2, x: 725, y: 185, radius: 26, lit: false },
        { id: 3, x: 910, y: 485, radius: 28, lit: false },
      ],
    };
  }
  return {
    emitterX: 175,
    emitterY: 210,
    emitterDirX: 1,
    emitterDirY: 0,
    mirrors: [
      { id: 1, x: 430, y: 210, angleStep: 0, hit: false }, // solved at 1 ('\')
      { id: 2, x: 430, y: 520, angleStep: 0, hit: false }, // solved at 1 ('\')
      { id: 3, x: 890, y: 520, angleStep: 1, hit: false }, // solved at 0 ('/')
    ],
    receptors: [
      { id: 1, x: 430, y: 365, radius: 26, lit: false },
      { id: 2, x: 660, y: 520, radius: 26, lit: false },
      { id: 3, x: 890, y: 245, radius: 28, lit: false },
    ],
  };
}

export function recomputeDay17Beam(w: Day17BeamState): boolean {
  for (let i = 0; i < w.mirrors.length; i++) w.mirrors[i].hit = false;
  for (let i = 0; i < w.receptors.length; i++) w.receptors[i].lit = false;

  const points: Array<{ x: number; y: number }> = [{ x: w.emitterX, y: w.emitterY }];
  let curX = w.emitterX;
  let curY = w.emitterY;
  let dx = w.emitterDirX;
  let dy = w.emitterDirY;
  let lastMirrorId = -1;

  for (let bounce = 0; bounce < 8; bounce++) {
    // Find nearest mirror along ray (curX, curY) + t*(dx, dy), t > 10
    let bestT = Infinity;
    let hitMirror: Day17Mirror | null = null;

    for (let i = 0; i < w.mirrors.length; i++) {
      const m = w.mirrors[i];
      if (m.id === lastMirrorId) continue;
      const rx = m.x - curX;
      const ry = m.y - curY;
      const proj = rx * dx + ry * dy;
      if (proj <= 10) continue;
      const perp = Math.abs(rx * -dy + ry * dx);
      if (perp <= 26 && proj < bestT) {
        bestT = proj;
        hitMirror = m;
      }
    }

    // Wall stop if no mirror hit
    let endX = curX + dx * 1200;
    let endY = curY + dy * 1200;
    if (hitMirror) {
      endX = hitMirror.x;
      endY = hitMirror.y;
    } else {
      // Clamp cleanly to arena bounds
      if (dx > 0) bestT = (WORLD_W - 80 - curX) / dx;
      else if (dx < 0) bestT = (80 - curX) / dx;
      else if (dy > 0) bestT = (WORLD_H - 80 - curY) / dy;
      else if (dy < 0) bestT = (85 - curY) / dy;
      bestT = Math.max(20, bestT);
      endX = curX + dx * bestT;
      endY = curY + dy * bestT;
    }

    // Light any receptors intersecting segment [cur -> end]
    const segLen = Math.hypot(endX - curX, endY - curY);
    for (let r = 0; r < w.receptors.length; r++) {
      const rec = w.receptors[r];
      const rx = rec.x - curX;
      const ry = rec.y - curY;
      const proj = rx * dx + ry * dy;
      const perp = Math.abs(rx * -dy + ry * dx);
      if (proj >= -rec.radius && proj <= segLen + rec.radius && perp <= rec.radius + 10) {
        rec.lit = true;
      }
    }

    points.push({ x: endX, y: endY });
    if (!hitMirror) break;

    hitMirror.hit = true;
    lastMirrorId = hitMirror.id;
    curX = hitMirror.x;
    curY = hitMirror.y;

    // Reflect ray cleanly based on mirror step
    const step = ((hitMirror.angleStep % 4) + 4) % 4;
    if (step === 0) {
      // '/' mirror: (dx, dy) -> (-dy, -dx)
      const ndx = -dy;
      const ndy = -dx;
      dx = ndx;
      dy = ndy;
    } else if (step === 1) {
      // '\' mirror: (dx, dy) -> (dy, dx)
      const ndx = dy;
      const ndy = dx;
      dx = ndx;
      dy = ndy;
    } else if (step === 2) {
      // Horizontal prism: reflect vertical, pass horizontal
      if (dy !== 0) dy = -dy;
    } else {
      // Vertical prism: reflect horizontal, pass vertical
      if (dx !== 0) dx = -dx;
    }
  }

  w.beamPoints = points;
  w.receptorsLit = w.receptors.filter((r) => r.lit).length;
  return w.receptorsLit >= w.receptors.length;
}

// ============================================================================
// INITIAL STATE FACTORIES FOR WEEK 3 (DAYS 15, 16, 17, 19, 21)
// ============================================================================
export function createWeek3GameState(mode: Week3BespokeMode, targetValue: number): Week3CustomGameState {
  switch (mode) {
    case 'day15_herding': {
      const required = clamp(Math.round(targetValue || 14), 8, 20);
      const initialCells = Array.from({ length: 6 }, (_, i) => {
        const leftSide = i % 2 === 0;
        return {
          id: 100 + i,
          x: leftSide ? 240 + (i % 3) * 45 : WORLD_W - 240 - (i % 3) * 45,
          y: 210 + i * 52,
          vx: leftSide ? 24 : -24,
          vy: (i % 2 === 0 ? 1 : -1) * 14,
          radius: 17,
          herded: false,
          phase: i * 1.1,
        };
      });
      return {
        mode: 'day15_herding',
        cursorX: WORLD_W * 0.5,
        cursorY: WORLD_H * 0.5,
        pulseCooldown: 0,
        pulseWaveTimer: 0,
        pulseWaveX: WORLD_W * 0.5,
        pulseWaveY: WORLD_H * 0.5,
        cellsHerded: 0,
        cellsRequired: required,
        spawnTimer: 1.4,
        cells: initialCells,
      };
    }

    case 'day16_sorter': {
      const required = clamp(Math.round(targetValue || 16), 10, 24);
      return {
        mode: 'day16_sorter',
        selectedLane: 1,
        sortedCount: 0,
        sortedRequired: required,
        spawnTimer: 0.45,
        invulnTimer: 0,
        gateFlash: 0,
        packets: [],
      };
    }

    case 'day17_shh_beam': {
      const boardsRequired = clamp(Math.round(targetValue || 2), 2, 3);
      const b0 = buildDay17Board(0);
      const state: Day17BeamState = {
        mode: 'day17_shh_beam',
        boardIndex: 0,
        boardsRequired,
        selectedMirrorIndex: 0,
        rotateCooldown: 0,
        boardClearTimer: 0,
        emitterX: b0.emitterX,
        emitterY: b0.emitterY,
        emitterDirX: b0.emitterDirX,
        emitterDirY: b0.emitterDirY,
        mirrors: b0.mirrors,
        receptors: b0.receptors,
        beamPoints: [],
        receptorsLit: 0,
      };
      recomputeDay17Beam(state);
      return state;
    }

    case 'day19_origami': {
      const required = clamp(Math.round(targetValue || 6), 4, 8);
      return {
        mode: 'day19_origami',
        foldStage: 0,
        foldsRequired: required,
        currentAngle: 0,
        targetAngle: 0,
        wavePhase: 1.2,
        waveError: 0.8,
        inFoldWindow: false,
        foldCooldown: 0,
        foldFlash: 0,
        invulnTimer: 0,
      };
    }

    case 'day21_constellation': {
      const count = clamp(Math.round(targetValue || 8), 6, 8);
      const cx = WORLD_W * 0.5;
      const cy = WORLD_H * 0.5 + 10;
      const islands = Array.from({ length: count }, (_, i) => {
        const ang = (i / count) * Math.PI * 2 - Math.PI * 0.5;
        const rx = 340 + (i % 2 === 0 ? 35 : -30);
        const ry = 200 + (i % 2 === 0 ? 18 : -16);
        return {
          id: i + 1,
          x: cx + Math.cos(ang) * rx,
          y: cy + Math.sin(ang) * ry,
          radius: 26,
          linked: i === 0,
          pulsePhase: i * 0.9,
        };
      });
      return {
        mode: 'day21_constellation',
        tipX: islands[0].x,
        tipY: islands[0].y,
        vx: 0,
        vy: 0,
        burstEnergy: 100,
        burstTimer: 0,
        invulnTimer: 0,
        linkedOrder: [0],
        islands,
        deadZones: [
          { x: cx - 145, y: cy - 35, radius: 46 },
          { x: cx + 150, y: cy + 45, radius: 46 },
        ],
        loopClosed: false,
      };
    }
  }
}

// ============================================================================
// HUD HELPER GETTERS FOR WEEK 3
// ============================================================================
export function getWeek3Progress(w: Week3CustomGameState): number {
  switch (w.mode) {
    case 'day15_herding':
      return clamp((w.cellsHerded / w.cellsRequired) * 100, 0, 100);
    case 'day16_sorter':
      return clamp((w.sortedCount / w.sortedRequired) * 100, 0, 100);
    case 'day17_shh_beam':
      return clamp(((w.boardIndex + w.receptorsLit / Math.max(1, w.receptors.length)) / w.boardsRequired) * 100, 0, 100);
    case 'day19_origami':
      return clamp((w.foldStage / w.foldsRequired) * 100, 0, 100);
    case 'day21_constellation': {
      const totalSteps = w.islands.length; // link all + close loop back to 0
      const done = w.loopClosed ? totalSteps : Math.max(0, w.linkedOrder.length - 1);
      return clamp((done / totalSteps) * 100, 0, 100);
    }
  }
}

export function getWeek3Energy(w: Week3CustomGameState): { ratio: number; label: string } {
  switch (w.mode) {
    case 'day15_herding':
      return { ratio: clamp(1 - w.pulseCooldown / 0.42, 0, 1), label: 'Chemotactic Pull' };
    case 'day16_sorter': {
      const names = ['Lane 1: Ectoderm', 'Lane 2: Mesoderm', 'Lane 3: Endoderm'];
      return { ratio: clamp((w.sortedCount / w.sortedRequired), 0, 1), label: names[w.selectedLane] };
    }
    case 'day17_shh_beam':
      return {
        ratio: clamp(w.receptorsLit / Math.max(1, w.receptors.length), 0, 1),
        label: `Receptors Lit (${w.receptorsLit}/${w.receptors.length})`,
      };
    case 'day19_origami':
      return {
        ratio: clamp(1 - w.waveError, 0, 1),
        label: w.inFoldWindow ? 'Fold Ready!' : 'Aligning Ridges',
      };
    case 'day21_constellation':
      return { ratio: clamp(w.burstEnergy / 100, 0, 1), label: 'VEGF Growth Burst' };
  }
}

export function getWeek3PhaseLabel(dayNumber: number, w: Week3CustomGameState): string {
  switch (w.mode) {
    case 'day15_herding':
      return `Day ${dayNumber} · Primitive Streak Herding (${w.cellsHerded}/${w.cellsRequired} Cells)`;
    case 'day16_sorter':
      return `Day ${dayNumber} · Trilaminar Layer Sorter (${w.sortedCount}/${w.sortedRequired} Sorted)`;
    case 'day17_shh_beam':
      return `Day ${dayNumber} · Sonic Hedgehog Relay (Board ${Math.min(w.boardsRequired, w.boardIndex + 1)}/${w.boardsRequired})`;
    case 'day19_origami':
      return `Day ${dayNumber} · Neural Groove Origami (${w.foldStage}/${w.foldsRequired} Folds)`;
    case 'day21_constellation':
      return `Day ${dayNumber} · Blood Island Circuit (${w.linkedOrder.length}/${w.islands.length} Linked)`;
  }
}

export function getWeek3Objective(w: Week3CustomGameState): string {
  switch (w.mode) {
    case 'day15_herding':
      return 'Steer the morphogen halo & pulse Space/Click to herd migrating epiblast cells into the midline groove';
    case 'day16_sorter':
      return 'Use W/S, Up/Down, or Mouse height to aim the splitter into Ectoderm, Mesoderm, or Endoderm lanes';
    case 'day17_shh_beam':
      return 'Click any prism mirror (or A/D + Space) to bounce the Sonic Hedgehog beam onto all 3 neural receptors';
    case 'day19_origami':
      return 'Press Space or Click whenever the crease ring turns emerald-gold to fold both neural ridges cleanly shut';
    case 'day21_constellation':
      return 'Steer around dark dead zones to link all blood islands & return to Island 1 to close the vascular loop';
  }
}

// ============================================================================
// MAIN STEP DISPATCHER FOR WEEK 3
// ============================================================================
export function stepWeek3Game(
  state: SimulationState,
  dt: number,
  input: InputSnapshot,
  out: Week1StepOutput,
  cb: Week1StepCallbacks
): void {
  const w = state.week3;
  if (!w) return;
  switch (w.mode) {
    case 'day15_herding':
      stepDay15Herding(state, w, dt, input, out, cb);
      break;
    case 'day16_sorter':
      stepDay16Sorter(state, w, dt, input, out, cb);
      break;
    case 'day17_shh_beam':
      stepDay17Beam(state, w, dt, input, out, cb);
      break;
    case 'day19_origami':
      stepDay19Origami(state, w, dt, input, out, cb);
      break;
    case 'day21_constellation':
      stepDay21Constellation(state, w, dt, input, out, cb);
      break;
  }
}

// ----------------------------------------------------------------------------
// DAY 15: GASTRULA CELL HERDING
// ----------------------------------------------------------------------------
function stepDay15Herding(
  state: SimulationState,
  w: Day15HerdingState,
  dt: number,
  input: InputSnapshot,
  out: Week1StepOutput,
  cb: Week1StepCallbacks
): void {
  const grooveX = WORLD_W * 0.5;
  const grooveTop = 190;
  const grooveBot = 545;

  w.pulseCooldown = Math.max(0, w.pulseCooldown - dt);
  w.pulseWaveTimer = Math.max(0, w.pulseWaveTimer - dt);

  const speed = 380 * state.daySpeedScale;
  const moveX = (input.right ? 1 : 0) - (input.left ? 1 : 0);
  const moveY = (input.down ? 1 : 0) - (input.up ? 1 : 0);
  if (moveX !== 0 || moveY !== 0) {
    const mag = Math.hypot(moveX, moveY) || 1;
    w.cursorX = clamp(w.cursorX + (moveX / mag) * speed * dt, 100, WORLD_W - 100);
    w.cursorY = clamp(w.cursorY + (moveY / mag) * speed * dt, 110, WORLD_H - 90);
  } else if (input.pointerActive) {
    w.cursorX += (clamp(input.pointerX, 100, WORLD_W - 100) - w.cursorX) * Math.min(1, dt * 14);
    w.cursorY += (clamp(input.pointerY, 110, WORLD_H - 90) - w.cursorY) * Math.min(1, dt * 14);
  }

  // Chemotactic pull pulse pushes nearby epiblast cells briskly toward the midline groove
  if ((input.actionJustPressed || input.pointerJustPressed) && w.pulseCooldown <= 0) {
    w.pulseCooldown = 0.4;
    w.pulseWaveTimer = 0.42;
    w.pulseWaveX = w.cursorX;
    w.pulseWaveY = w.cursorY;
    out.sounds.push({ type: 'surge' });
    cb.spawnBurst(out.particles, w.cursorX, w.cursorY, 14, '#FCD34D', 'spark', 200, 4.5, 0.38);

    for (let i = 0; i < w.cells.length; i++) {
      const c = w.cells[i];
      if (Math.hypot(c.x - w.cursorX, c.y - w.cursorY) < 220) {
        const toGrooveX = grooveX - c.x;
        const toGrooveY = clamp(c.y, grooveTop + 30, grooveBot - 30) - c.y;
        const d = Math.hypot(toGrooveX, toGrooveY) || 1;
        c.vx += (toGrooveX / d) * 240;
        c.vy += (toGrooveY / d) * 240;
      }
    }
  }

  // Spawn fresh epiblast cells from outer flanks
  w.spawnTimer -= dt;
  if (w.spawnTimer <= 0 && w.cells.length < 11) {
    w.spawnTimer = 1.25 / state.daySpeedScale;
    const leftSide = Math.random() < 0.5;
    w.cells.push({
      id: state.nextEntityId++,
      x: leftSide ? 135 : WORLD_W - 135,
      y: 195 + Math.random() * 340,
      vx: (leftSide ? 1 : -1) * (35 + Math.random() * 25),
      vy: (Math.random() - 0.5) * 32,
      radius: 17,
      herded: false,
      phase: Math.random() * Math.PI * 2,
    });
  }

  for (let i = w.cells.length - 1; i >= 0; i--) {
    const c = w.cells[i];
    c.phase += dt * 2.8;

    // Shepherd halo gently herds cells inward away from cursor or toward groove
    const dx = c.x - w.cursorX;
    const dy = c.y - w.cursorY;
    const dist = Math.hypot(dx, dy);
    if (dist < 135 && dist > 1) {
      const push = (1 - dist / 135) * 360 * dt;
      // Bias slightly toward midline groove so herding always feels intuitive and cooperative
      const gx = grooveX - c.x;
      const gd = Math.abs(gx) || 1;
      c.vx += ((dx / dist) * 0.55 + (gx / gd) * 0.45) * push;
      c.vy += (dy / dist) * push * 0.7;
    }

    c.vx *= 0.975;
    c.vy *= 0.975;
    c.x = clamp(c.x + c.vx * dt, 95, WORLD_W - 95);
    c.y = clamp(c.y + c.vy * dt, 125, WORLD_H - 95);

    // Check entry into midline primitive groove
    if (Math.abs(c.x - grooveX) < 34 && c.y >= grooveTop && c.y <= grooveBot) {
      w.cellsHerded += 1;
      cb.awardScore(state, 130);
      out.sounds.push({ type: 'pickup' });
      cb.spawnBurst(out.particles, grooveX, c.y, 16, '#34D399', 'spark', 190, 4.5, 0.42);
      out.hudDirty = true;
      w.cells.splice(i, 1);

      if (w.cellsHerded >= w.cellsRequired) {
        cb.finishChapter(state, out);
        return;
      }
    }
  }
}

// ----------------------------------------------------------------------------
// DAY 16: TRILAMINAR LAYER SORTER
// ----------------------------------------------------------------------------
function stepDay16Sorter(
  state: SimulationState,
  w: Day16SorterState,
  dt: number,
  input: InputSnapshot,
  out: Week1StepOutput,
  cb: Week1StepCallbacks
): void {
  w.invulnTimer = Math.max(0, w.invulnTimer - dt);
  w.gateFlash = Math.max(0, w.gateFlash - dt);

  // Lane selection via W/S, Up/Down, or Mouse Y
  if (input.upJustPressed) {
    w.selectedLane = Math.max(0, w.selectedLane - 1);
    w.gateFlash = 0.22;
    out.sounds.push({ type: 'rotate' });
    out.hudDirty = true;
  } else if (input.down && w.gateFlash <= 0) {
    w.selectedLane = Math.min(2, w.selectedLane + 1);
    w.gateFlash = 0.22;
    out.sounds.push({ type: 'rotate' });
    out.hudDirty = true;
  } else if (input.pointerActive) {
    const lane = input.pointerY < 290 ? 0 : input.pointerY < 445 ? 1 : 2;
    if (lane !== w.selectedLane) {
      w.selectedLane = lane;
      out.hudDirty = true;
    }
  }

  // Space / Click cycles lane quickly for one-button play as well
  if (input.actionJustPressed) {
    w.selectedLane = (w.selectedLane + 1) % 3;
    w.gateFlash = 0.22;
    out.sounds.push({ type: 'rotate' });
    out.hudDirty = true;
  }

  // Spawn labeled stem packets on the left conveyor
  w.spawnTimer -= dt;
  if (w.spawnTimer <= 0) {
    w.spawnTimer = 1.55 / state.daySpeedScale;
    const kinds: GermLayerKind[] = ['ectoderm', 'mesoderm', 'endoderm'];
    const kind = kinds[(w.sortedCount + w.packets.length) % 3];
    w.packets.push({
      id: state.nextEntityId++,
      x: 118,
      y: DAY16_LANE_Y[1],
      vx: 205 * state.daySpeedScale,
      kind,
      routedLane: null,
      resolved: false,
    });
  }

  for (let i = w.packets.length - 1; i >= 0; i--) {
    const p = w.packets[i];
    p.x += p.vx * dt;

    // Cross splitter gate -> route into selected germ-layer stratum
    if (p.routedLane === null && p.x >= DAY16_SPLITTER_X) {
      p.routedLane = w.selectedLane;
      const expectedLane = germKindToLane(p.kind);
      if (p.routedLane === expectedLane) {
        w.sortedCount += 1;
        cb.awardScore(state, 140);
        out.sounds.push({ type: 'lock' });
        cb.spawnBurst(out.particles, p.x, DAY16_LANE_Y[p.routedLane], 14, '#34D399', 'spark', 190, 4.5, 0.4);
        out.hudDirty = true;
        if (w.sortedCount >= w.sortedRequired) {
          cb.finishChapter(state, out);
          return;
        }
      } else if (w.invulnTimer <= 0 && state.graceTimer <= 0) {
        const expectedName =
          p.kind === 'ectoderm' ? 'Ectoderm (Top)' : p.kind === 'mesoderm' ? 'Mesoderm (Mid)' : 'Endoderm (Bottom)';
        if (cb.applyDamage(state, p.x, p.y, out, `Misrouted Stem Cell — Send to ${expectedName}!`)) {
          w.invulnTimer = 1.0;
        }
      }
    }

    if (p.routedLane !== null) {
      const targetY = DAY16_LANE_Y[p.routedLane];
      p.y += (targetY - p.y) * Math.min(1, dt * 14);
    }

    if (p.x > WORLD_W - 80) {
      w.packets.splice(i, 1);
    }
  }
}

// ----------------------------------------------------------------------------
// DAY 17: SONIC HEDGEHOG BEAM RELAY
// ----------------------------------------------------------------------------
function stepDay17Beam(
  state: SimulationState,
  w: Day17BeamState,
  dt: number,
  input: InputSnapshot,
  out: Week1StepOutput,
  cb: Week1StepCallbacks
): void {
  w.rotateCooldown = Math.max(0, w.rotateCooldown - dt);

  if (w.boardClearTimer > 0) {
    w.boardClearTimer -= dt;
    if (w.boardClearTimer <= 0) {
      w.boardIndex += 1;
      if (w.boardIndex >= w.boardsRequired) {
        cb.finishChapter(state, out);
        return;
      }
      const next = buildDay17Board(w.boardIndex);
      w.emitterX = next.emitterX;
      w.emitterY = next.emitterY;
      w.emitterDirX = next.emitterDirX;
      w.emitterDirY = next.emitterDirY;
      w.mirrors = next.mirrors;
      w.receptors = next.receptors;
      w.selectedMirrorIndex = 0;
      recomputeDay17Beam(w);
      out.hudDirty = true;
    }
    return;
  }

  if (input.leftJustPressed) {
    w.selectedMirrorIndex = (w.selectedMirrorIndex - 1 + w.mirrors.length) % w.mirrors.length;
  }
  if (input.rightJustPressed) {
    w.selectedMirrorIndex = (w.selectedMirrorIndex + 1) % w.mirrors.length;
  }

  // Hovering near any mirror selects it cleanly
  if (input.pointerActive) {
    let bestIdx = w.selectedMirrorIndex;
    let bestDist = 115;
    for (let i = 0; i < w.mirrors.length; i++) {
      const d = Math.hypot(input.pointerX - w.mirrors[i].x, input.pointerY - w.mirrors[i].y);
      if (d < bestDist) {
        bestDist = d;
        bestIdx = i;
      }
    }
    w.selectedMirrorIndex = bestIdx;
  }

  if ((input.actionJustPressed || input.pointerJustPressed) && w.rotateCooldown <= 0) {
    const m = w.mirrors[w.selectedMirrorIndex];
    if (m) {
      // Toggle cleanly between '/' (0) and '\' (1) so every click yields crisp 90° beam reflection
      m.angleStep = m.angleStep === 0 ? 1 : 0;
      w.rotateCooldown = 0.14;
      out.sounds.push({ type: 'rotate' });
      cb.spawnBurst(out.particles, m.x, m.y, 12, '#67E8F9', 'spark', 150, 4, 0.32);

      const solved = recomputeDay17Beam(w);
      out.hudDirty = true;

      if (solved) {
        cb.awardScore(state, 360);
        out.sounds.push({ type: 'strand_clear' });
        for (let r = 0; r < w.receptors.length; r++) {
          cb.spawnBurst(out.particles, w.receptors[r].x, w.receptors[r].y, 18, '#FCD34D', 'spark', 220, 5, 0.5);
        }
        w.boardClearTimer = 0.9;
        cb.triggerMilestone(
          state,
          `Sonic Hedgehog Relay ${w.boardIndex + 1}/${w.boardsRequired} Awakened!`,
          out
        );
      }
    }
  }
}

// ----------------------------------------------------------------------------
// DAY 19: BIO-ORIGAMI FOLD GUIDE
// ----------------------------------------------------------------------------
function stepDay19Origami(
  state: SimulationState,
  w: Day19OrigamiState,
  dt: number,
  input: InputSnapshot,
  out: Week1StepOutput,
  cb: Week1StepCallbacks
): void {
  w.invulnTimer = Math.max(0, w.invulnTimer - dt);
  w.foldCooldown = Math.max(0, w.foldCooldown - dt);
  w.foldFlash = Math.max(0, w.foldFlash - dt);

  const waveSpeed = (1.55 + w.foldStage * 0.2) * state.daySpeedScale;
  w.wavePhase += dt * waveSpeed;
  w.waveError = Math.abs(Math.sin(w.wavePhase));
  w.inFoldWindow = w.waveError < 0.3;

  // Smoothly animate ridges toward target fold stage
  w.currentAngle += (w.targetAngle - w.currentAngle) * Math.min(1, dt * 7);

  if ((input.actionJustPressed || input.pointerJustPressed) && w.foldCooldown <= 0) {
    w.foldCooldown = 0.36;
    if (w.inFoldWindow) {
      w.foldStage += 1;
      w.targetAngle = w.foldStage / w.foldsRequired;
      w.foldFlash = 0.45;
      w.wavePhase = Math.PI * 0.5;
      state.hitstopTimer = 0.04;
      cb.awardScore(state, 220);
      out.sounds.push({ type: 'zip' });
      cb.spawnBurst(out.particles, WORLD_W * 0.5, 340, 22, '#34D399', 'spark', 240, 5, 0.5);
      out.hudDirty = true;

      if (w.foldStage >= w.foldsRequired) {
        cb.finishChapter(state, out);
        return;
      }
      cb.triggerMilestone(
        state,
        `Neural Crease Folded (${w.foldStage}/${w.foldsRequired}) — Ridges Rising Symmetrically!`,
        out
      );
    } else if (w.invulnTimer <= 0 && state.graceTimer <= 0) {
      if (cb.applyDamage(state, WORLD_W * 0.5, 380, out, 'Crease Out of Sync — Tap Space/Click on Emerald Fold Band!')) {
        w.invulnTimer = 0.95;
      }
    }
  }
}

// ----------------------------------------------------------------------------
// DAY 21: VASCULAR CONSTELLATION LINK
// ----------------------------------------------------------------------------
function stepDay21Constellation(
  state: SimulationState,
  w: Day21ConstellationState,
  dt: number,
  input: InputSnapshot,
  out: Week1StepOutput,
  cb: Week1StepCallbacks
): void {
  w.invulnTimer = Math.max(0, w.invulnTimer - dt);
  w.burstTimer = Math.max(0, w.burstTimer - dt);
  w.burstEnergy = clamp(w.burstEnergy + dt * 24, 0, 100);

  if ((input.actionJustPressed || input.pointerJustPressed) && w.burstEnergy >= 32) {
    w.burstEnergy -= 32;
    w.burstTimer = 0.65;
    out.sounds.push({ type: 'surge' });
    cb.spawnBurst(out.particles, w.tipX, w.tipY, 14, '#FCD34D', 'spark', 190, 4.5, 0.38);
  }

  const speed = (w.burstTimer > 0 ? 340 : 230) * state.daySpeedScale;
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
    if (dist > 12) {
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

  w.tipX = clamp(w.tipX + w.vx * dt, 95, WORLD_W - 95);
  w.tipY = clamp(w.tipY + w.vy * dt, 105, WORLD_H - 85);

  // Dead zone avoidance
  for (let i = 0; i < w.deadZones.length; i++) {
    const dz = w.deadZones[i];
    if (Math.hypot(w.tipX - dz.x, w.tipY - dz.y) < dz.radius + 14 && w.burstTimer <= 0 && w.invulnTimer <= 0 && state.graceTimer <= 0) {
      if (cb.applyDamage(state, w.tipX, w.tipY, out, 'Entered Avascular Dead Zone — Weave Around Dark Pockets!')) {
        w.invulnTimer = 1.3;
      }
    }
  }

  // Link blood islands
  for (let i = 0; i < w.islands.length; i++) {
    const isl = w.islands[i];
    isl.pulsePhase += dt * 3;
    if (!isl.linked && Math.hypot(w.tipX - isl.x, w.tipY - isl.y) < isl.radius + 18) {
      isl.linked = true;
      w.linkedOrder.push(i);
      cb.awardScore(state, 180);
      out.sounds.push({ type: 'lock' });
      cb.spawnBurst(out.particles, isl.x, isl.y, 18, '#FB7185', 'spark', 210, 5, 0.45);
      out.hudDirty = true;

      if (w.linkedOrder.length >= w.islands.length) {
        cb.triggerMilestone(
          state,
          'All Blood Islands Linked! Return to Island 1 to Close the Vascular Loop!',
          out
        );
      }
    }
  }

  // Close the circuit back to Island 0 once all islands are linked
  if (w.linkedOrder.length >= w.islands.length && !w.loopClosed) {
    const start = w.islands[0];
    if (Math.hypot(w.tipX - start.x, w.tipY - start.y) < start.radius + 22) {
      w.loopClosed = true;
      cb.awardScore(state, 400);
      out.sounds.push({ type: 'strand_clear' });
      cb.spawnBurst(out.particles, start.x, start.y, 28, '#FCD34D', 'spark', 260, 5.5, 0.55);
      cb.finishChapter(state, out);
    }
  }
}
