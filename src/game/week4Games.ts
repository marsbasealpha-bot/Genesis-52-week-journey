import { WORLD_H, WORLD_W } from './chapters';
import type {
  Day24CranialIrisState,
  Day25CardiacLoopState,
  Day26SpinalCascadeState,
  Day28TwinCupsState,
  InputSnapshot,
  SimulationState,
  Week4CustomGameState,
} from './types';
import type { Week1StepCallbacks, Week1StepOutput } from './week1Games';

export type Week4BespokeMode =
  | 'day24_cranial_iris'
  | 'day25_cardiac_loop'
  | 'day26_spinal_cascade'
  | 'day28_twin_cups';

export function isWeek4BespokeMode(mode: string): mode is Week4BespokeMode {
  return (
    mode === 'day24_cranial_iris' ||
    mode === 'day25_cardiac_loop' ||
    mode === 'day26_spinal_cascade' ||
    mode === 'day28_twin_cups'
  );
}

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

// Day 26 Cascade Geometry
export const DAY26_LANE_X = [450, 640, 830] as const;
export const DAY26_HIT_Y = 545;

// ============================================================================
// INITIAL STATE FACTORIES FOR WEEK 4 (DAYS 24, 25, 26, 28)
// ============================================================================
export function createWeek4GameState(mode: Week4BespokeMode, targetValue: number): Week4CustomGameState {
  switch (mode) {
    case 'day24_cranial_iris': {
      const required = clamp(Math.round(targetValue || 6), 4, 8);
      return {
        mode: 'day24_cranial_iris',
        sealStage: 0,
        sealsRequired: required,
        apertureRadius: 175,
        targetAperture: 175,
        irisPhase: 1.1,
        irisError: 0.85,
        inSealWindow: false,
        sealCooldown: 0,
        sealFlash: 0,
        invulnTimer: 0,
      };
    }

    case 'day25_cardiac_loop': {
      return {
        mode: 'day25_cardiac_loop',
        cursorX: WORLD_W * 0.5,
        cursorY: 220,
        activeNodeIndex: 0,
        nodesLocked: 0,
        beatPhase: 0,
        pulseCooldown: 0,
        nodes: [
          { id: 1, label: 'Conotruncus', x: 640, y: 215, targetX: 675, targetY: 205, locked: false },
          { id: 2, label: 'Bulbus Cordis', x: 640, y: 315, targetX: 790, targetY: 335, locked: false },
          { id: 3, label: 'Ventricular Apex', x: 640, y: 420, targetX: 745, targetY: 485, locked: false },
          { id: 4, label: 'Atrial Pole', x: 640, y: 520, targetX: 525, targetY: 365, locked: false },
        ],
      };
    }

    case 'day26_spinal_cascade': {
      const required = clamp(Math.round(targetValue || 16), 10, 24);
      return {
        mode: 'day26_spinal_cascade',
        selectedLane: 1,
        sealedCount: 0,
        sealedRequired: required,
        spawnTimer: 0.45,
        laneFlash: [0, 0, 0],
        invulnTimer: 0,
        notes: [],
      };
    }

    case 'day28_twin_cups': {
      const required = clamp(Math.round(targetValue || 6), 4, 6);
      const pairs = [
        { id: 1, label: 'Optic Cup I', leftX: 435, y: 245, radius: 34, kind: 'optic' as const, locked: false, pulsePhase: 0 },
        { id: 2, label: 'Otic Pit I', leftX: 295, y: 345, radius: 34, kind: 'otic' as const, locked: false, pulsePhase: 1.0 },
        { id: 3, label: 'Optic Lens', leftX: 485, y: 330, radius: 32, kind: 'optic' as const, locked: false, pulsePhase: 2.0 },
        { id: 4, label: 'Otic Vesicle', leftX: 335, y: 465, radius: 34, kind: 'otic' as const, locked: false, pulsePhase: 3.0 },
        { id: 5, label: 'Retinal Rim', leftX: 460, y: 430, radius: 32, kind: 'optic' as const, locked: false, pulsePhase: 4.0 },
        { id: 6, label: 'Cochlear Bud', leftX: 255, y: 255, radius: 32, kind: 'otic' as const, locked: false, pulsePhase: 5.0 },
      ].slice(0, required);

      return {
        mode: 'day28_twin_cups',
        cursorX: 440,
        cursorY: 360,
        pulseCooldown: 0,
        pulseFlash: 0,
        pairsLocked: 0,
        pairsRequired: required,
        pairs,
      };
    }
  }
}

// ============================================================================
// HUD HELPER GETTERS FOR WEEK 4
// ============================================================================
export function getWeek4Progress(w: Week4CustomGameState): number {
  switch (w.mode) {
    case 'day24_cranial_iris':
      return clamp((w.sealStage / w.sealsRequired) * 100, 0, 100);
    case 'day25_cardiac_loop':
      return clamp((w.nodesLocked / w.nodes.length) * 100, 0, 100);
    case 'day26_spinal_cascade':
      return clamp((w.sealedCount / w.sealedRequired) * 100, 0, 100);
    case 'day28_twin_cups':
      return clamp((w.pairsLocked / w.pairsRequired) * 100, 0, 100);
  }
}

export function getWeek4Energy(w: Week4CustomGameState): { ratio: number; label: string } {
  switch (w.mode) {
    case 'day24_cranial_iris':
      return {
        ratio: clamp(1 - w.irisError, 0, 1),
        label: w.inSealWindow ? 'Cranial Seal Ready!' : 'Iris Converging',
      };
    case 'day25_cardiac_loop':
      return {
        ratio: clamp(w.nodesLocked / w.nodes.length, 0, 1),
        label: `S-Loop Nodes (${w.nodesLocked}/${w.nodes.length})`,
      };
    case 'day26_spinal_cascade':
      return {
        ratio: clamp(w.sealedCount / w.sealedRequired, 0, 1),
        label: `Vertebrae Sealed (${w.sealedCount}/${w.sealedRequired})`,
      };
    case 'day28_twin_cups':
      return {
        ratio: clamp(1 - w.pulseCooldown / 0.34, 0, 1),
        label: 'Bilateral Echo Pulse',
      };
  }
}

export function getWeek4PhaseLabel(dayNumber: number, w: Week4CustomGameState): string {
  switch (w.mode) {
    case 'day24_cranial_iris':
      return `Day ${dayNumber} · Cranial Dome Iris (${w.sealStage}/${w.sealsRequired} Cinches)`;
    case 'day25_cardiac_loop':
      return `Day ${dayNumber} · Cardiac S-Loop Sculptor (${w.nodesLocked}/${w.nodes.length} Anchored)`;
    case 'day26_spinal_cascade':
      return `Day ${dayNumber} · Spinal Tap Cascade (${w.sealedCount}/${w.sealedRequired} Sealed)`;
    case 'day28_twin_cups':
      return `Day ${dayNumber} · Twin Cup Echo-Match (${w.pairsLocked}/${w.pairsRequired} Pairs)`;
  }
}

export function getWeek4Objective(w: Week4CustomGameState): string {
  switch (w.mode) {
    case 'day24_cranial_iris':
      return 'Press Space or Click when all 6 cranial folds pulse emerald-gold to cinch the anterior neuropore shut';
    case 'day25_cardiac_loop':
      return 'Guide the sculpting wand over each glowing heart tube node & hold/tap Space/Click to bend it into the S-loop';
    case 'day26_spinal_cascade':
      return 'Tap A/Left, W/Space, or D/Right (or Click a lane) as each vertebral note crosses the emerald fusion bar';
    case 'day28_twin_cups':
      return 'Move the mirrored twin cursors into paired Optic & Otic vesicles and press Space/Click to echo-lock both';
  }
}

// ============================================================================
// MAIN STEP DISPATCHER FOR WEEK 4
// ============================================================================
export function stepWeek4Game(
  state: SimulationState,
  dt: number,
  input: InputSnapshot,
  out: Week1StepOutput,
  cb: Week1StepCallbacks
): void {
  const w = state.week4;
  if (!w) return;
  switch (w.mode) {
    case 'day24_cranial_iris':
      stepDay24CranialIris(state, w, dt, input, out, cb);
      break;
    case 'day25_cardiac_loop':
      stepDay25CardiacLoop(state, w, dt, input, out, cb);
      break;
    case 'day26_spinal_cascade':
      stepDay26SpinalCascade(state, w, dt, input, out, cb);
      break;
    case 'day28_twin_cups':
      stepDay28TwinCups(state, w, dt, input, out, cb);
      break;
  }
}

// ----------------------------------------------------------------------------
// DAY 24: CRANIAL DOME SEAL (6-PETAL IRIS TIMING)
// ----------------------------------------------------------------------------
function stepDay24CranialIris(
  state: SimulationState,
  w: Day24CranialIrisState,
  dt: number,
  input: InputSnapshot,
  out: Week1StepOutput,
  cb: Week1StepCallbacks
): void {
  w.invulnTimer = Math.max(0, w.invulnTimer - dt);
  w.sealCooldown = Math.max(0, w.sealCooldown - dt);
  w.sealFlash = Math.max(0, w.sealFlash - dt);

  const speed = (1.6 + w.sealStage * 0.22) * state.daySpeedScale;
  w.irisPhase += dt * speed;
  w.irisError = Math.abs(Math.sin(w.irisPhase));
  w.inSealWindow = w.irisError < 0.3;

  w.apertureRadius += (w.targetAperture - w.apertureRadius) * Math.min(1, dt * 6.5);

  if ((input.actionJustPressed || input.pointerJustPressed) && w.sealCooldown <= 0) {
    w.sealCooldown = 0.36;
    if (w.inSealWindow) {
      w.sealStage += 1;
      w.targetAperture = Math.max(14, 175 * (1 - w.sealStage / w.sealsRequired));
      w.sealFlash = 0.45;
      w.irisPhase = Math.PI * 0.5;
      state.hitstopTimer = 0.04;
      cb.awardScore(state, 240);
      out.sounds.push({ type: 'zip' });
      cb.spawnBurst(out.particles, WORLD_W * 0.5, WORLD_H * 0.5, 24, '#34D399', 'spark', 240, 5, 0.5);
      out.hudDirty = true;

      if (w.sealStage >= w.sealsRequired) {
        cb.finishChapter(state, out);
        return;
      }
      cb.triggerMilestone(
        state,
        `Cranial Iris Cinched (${w.sealStage}/${w.sealsRequired}) — Forebrain Dome Sealing!`,
        out
      );
    } else if (w.invulnTimer <= 0 && state.graceTimer <= 0) {
      if (cb.applyDamage(state, WORLD_W * 0.5, WORLD_H * 0.5, out, 'Fluid Pressure Surge — Tap on Emerald Iris Window!')) {
        w.invulnTimer = 0.95;
      }
    }
  }
}

// ----------------------------------------------------------------------------
// DAY 25: S-LOOP TUBE SCULPTOR (HEART LOOPING SPLINE)
// ----------------------------------------------------------------------------
function stepDay25CardiacLoop(
  state: SimulationState,
  w: Day25CardiacLoopState,
  dt: number,
  input: InputSnapshot,
  out: Week1StepOutput,
  cb: Week1StepCallbacks
): void {
  w.beatPhase += dt * 4.2;
  w.pulseCooldown = Math.max(0, w.pulseCooldown - dt);

  const speed = 370 * state.daySpeedScale;
  const moveX = (input.right ? 1 : 0) - (input.left ? 1 : 0);
  const moveY = (input.down ? 1 : 0) - (input.up ? 1 : 0);
  if (moveX !== 0 || moveY !== 0) {
    const mag = Math.hypot(moveX, moveY) || 1;
    w.cursorX = clamp(w.cursorX + (moveX / mag) * speed * dt, 140, WORLD_W - 140);
    w.cursorY = clamp(w.cursorY + (moveY / mag) * speed * dt, 120, WORLD_H - 95);
  } else if (input.pointerActive) {
    w.cursorX += (clamp(input.pointerX, 140, WORLD_W - 140) - w.cursorX) * Math.min(1, dt * 16);
    w.cursorY += (clamp(input.pointerY, 120, WORLD_H - 95) - w.cursorY) * Math.min(1, dt * 16);
  }

  // Pick nearest unlocked node as active highlight, keeping focus on an actively sculpted node until locked or cursor moves away
  let bestIdx = -1;
  let bestDist = Infinity;
  const prevNode = w.activeNodeIndex >= 0 ? w.nodes[w.activeNodeIndex] : undefined;
  if (prevNode && !prevNode.locked) {
    const prevDist = Math.min(
      Math.hypot(prevNode.x - w.cursorX, prevNode.y - w.cursorY),
      Math.hypot(prevNode.targetX - w.cursorX, prevNode.targetY - w.cursorY)
    );
    if ((input.actionHeld || input.actionJustPressed || input.pointerJustPressed) && prevDist < 220) {
      bestIdx = w.activeNodeIndex;
      bestDist = prevDist;
    }
  }
  if (bestIdx < 0) {
    for (let i = 0; i < w.nodes.length; i++) {
      const n = w.nodes[i];
      if (n.locked) continue;
      const d = Math.min(
        Math.hypot(n.x - w.cursorX, n.y - w.cursorY),
        Math.hypot(n.targetX - w.cursorX, n.targetY - w.cursorY)
      );
      if (d < bestDist) {
        bestDist = d;
        bestIdx = i;
      }
    }
  }
  w.activeNodeIndex = bestIdx;

  // Sculpt & bend active node smoothly when holding Space/Click or pulsing near it
  if (bestIdx >= 0) {
    const node = w.nodes[bestIdx];
    const nearNodeOrTarget = bestDist < 185;
    if ((input.actionHeld || input.actionJustPressed || input.pointerJustPressed) && nearNodeOrTarget) {
      // Smoothly bend toward the target S-loop socket
      const pullSpeed = input.actionJustPressed || input.pointerJustPressed ? 0.62 : Math.min(1, dt * 5.6);
      node.x += (node.targetX - node.x) * pullSpeed;
      node.y += (node.targetY - node.y) * pullSpeed;

      if (Math.hypot(node.x - node.targetX, node.y - node.targetY) < 38) {
        node.x = node.targetX;
        node.y = node.targetY;
        node.locked = true;
        w.nodesLocked += 1;
        cb.awardScore(state, 280);
        out.sounds.push({ type: 'lock' });
        cb.spawnBurst(out.particles, node.targetX, node.targetY, 22, '#FB7185', 'spark', 220, 5, 0.5);
        out.hudDirty = true;

        if (w.nodesLocked >= w.nodes.length) {
          cb.finishChapter(state, out);
          return;
        }
        cb.triggerMilestone(
          state,
          `${node.label} Sculpted into S-Loop (${w.nodesLocked}/${w.nodes.length})`,
          out
        );
      } else if ((input.actionJustPressed || input.pointerJustPressed) && w.pulseCooldown <= 0) {
        w.pulseCooldown = 0.2;
        out.sounds.push({ type: 'rotate' });
        cb.spawnBurst(out.particles, node.x, node.y, 10, '#FCD34D', 'spark', 150, 4, 0.32);
      }
    }
  }
}

// ----------------------------------------------------------------------------
// DAY 26: SPINAL TAP CASCADE (3-LANE RHYTHM SEAL)
// ----------------------------------------------------------------------------
function stepDay26SpinalCascade(
  state: SimulationState,
  w: Day26SpinalCascadeState,
  dt: number,
  input: InputSnapshot,
  out: Week1StepOutput,
  cb: Week1StepCallbacks
): void {
  w.invulnTimer = Math.max(0, w.invulnTimer - dt);
  for (let i = 0; i < 3; i++) {
    w.laneFlash[i] = Math.max(0, w.laneFlash[i] - dt * 3.5);
  }

  // Update hovered lane with mouse
  if (input.pointerActive) {
    w.selectedLane = input.pointerX < 545 ? 0 : input.pointerX < 735 ? 1 : 2;
  }

  // Determine which lane(s) were triggered this frame
  const triggeredLanes: number[] = [];
  if (input.leftJustPressed) {
    w.selectedLane = 0;
    triggeredLanes.push(0);
  }
  if (input.upJustPressed) {
    w.selectedLane = 1;
    triggeredLanes.push(1);
  }
  if (input.rightJustPressed) {
    w.selectedLane = 2;
    triggeredLanes.push(2);
  }
  if (input.pointerJustPressed) {
    triggeredLanes.push(w.selectedLane);
  } else if (input.actionJustPressed) {
    // Space hits whichever lane currently has a note inside the emerald hit window, else selectedLane
    let bestLane = w.selectedLane;
    let bestDist = Infinity;
    for (let i = 0; i < w.notes.length; i++) {
      const n = w.notes[i];
      if (n.hit || n.missed) continue;
      const d = Math.abs(n.y - DAY26_HIT_Y);
      if (d < 64 && d < bestDist) {
        bestDist = d;
        bestLane = n.lane;
      }
    }
    w.selectedLane = bestLane;
    triggeredLanes.push(bestLane);
  }

  // Spawn caudal vertebral notes
  w.spawnTimer -= dt;
  if (w.spawnTimer <= 0) {
    w.spawnTimer = 0.85 / state.daySpeedScale;
    const pattern = [1, 0, 2, 1, 2, 0, 1, 0, 1, 2];
    const lane = pattern[(w.sealedCount + w.notes.length) % pattern.length];
    w.notes.push({
      id: state.nextEntityId++,
      lane,
      y: 112,
      vy: 218 * state.daySpeedScale,
      hit: false,
      missed: false,
    });
  }

  // Process lane taps
  for (const lane of triggeredLanes) {
    w.laneFlash[lane] = 1;
    let hitAny = false;
    for (let i = 0; i < w.notes.length; i++) {
      const n = w.notes[i];
      if (!n.hit && !n.missed && n.lane === lane && Math.abs(n.y - DAY26_HIT_Y) <= 62) {
        n.hit = true;
        hitAny = true;
        w.sealedCount += 1;
        cb.awardScore(state, 150);
        out.sounds.push({ type: 'zip' });
        cb.spawnBurst(out.particles, DAY26_LANE_X[lane], DAY26_HIT_Y, 16, '#34D399', 'spark', 200, 4.5, 0.42);
        out.hudDirty = true;
        if (w.sealedCount >= w.sealedRequired) {
          cb.finishChapter(state, out);
          return;
        }
        break;
      }
    }
    if (!hitAny) {
      out.sounds.push({ type: 'rotate' });
    }
  }

  // Advance falling notes
  for (let i = w.notes.length - 1; i >= 0; i--) {
    const n = w.notes[i];
    if (n.hit) {
      w.notes.splice(i, 1);
      continue;
    }
    n.y += n.vy * dt;
    if (n.y > DAY26_HIT_Y + 64 && !n.missed) {
      n.missed = true;
      if (w.invulnTimer <= 0 && state.graceTimer <= 0) {
        if (cb.applyDamage(state, DAY26_LANE_X[n.lane], DAY26_HIT_Y, out, 'Missed Caudal Vertebra — Tap on Emerald Bar!')) {
          w.invulnTimer = 1.0;
        }
      }
    }
    if (n.y > WORLD_H + 30) {
      w.notes.splice(i, 1);
    }
  }
}

// ----------------------------------------------------------------------------
// DAY 28: TWIN CUP ECHO-MATCH (BILATERAL SYMMETRY)
// ----------------------------------------------------------------------------
function stepDay28TwinCups(
  state: SimulationState,
  w: Day28TwinCupsState,
  dt: number,
  input: InputSnapshot,
  out: Week1StepOutput,
  cb: Week1StepCallbacks
): void {
  w.pulseCooldown = Math.max(0, w.pulseCooldown - dt);
  w.pulseFlash = Math.max(0, w.pulseFlash - dt);

  const speed = 360 * state.daySpeedScale;
  const moveX = (input.right ? 1 : 0) - (input.left ? 1 : 0);
  const moveY = (input.down ? 1 : 0) - (input.up ? 1 : 0);
  if (moveX !== 0 || moveY !== 0) {
    const mag = Math.hypot(moveX, moveY) || 1;
    w.cursorX = clamp(w.cursorX + (moveX / mag) * speed * dt, 130, WORLD_W * 0.5 - 24);
    w.cursorY = clamp(w.cursorY + (moveY / mag) * speed * dt, 125, WORLD_H - 105);
  } else if (input.pointerActive) {
    // Allow steering from either left or right side — automatically mirror onto left coordinate
    const mirroredLeftX = input.pointerX > WORLD_W * 0.5 ? WORLD_W - input.pointerX : input.pointerX;
    w.cursorX += (clamp(mirroredLeftX, 130, WORLD_W * 0.5 - 24) - w.cursorX) * Math.min(1, dt * 15);
    w.cursorY += (clamp(input.pointerY, 125, WORLD_H - 105) - w.cursorY) * Math.min(1, dt * 15);
  }

  for (let i = 0; i < w.pairs.length; i++) {
    w.pairs[i].pulsePhase += dt * 3;
  }

  if ((input.actionJustPressed || input.pointerJustPressed) && w.pulseCooldown <= 0) {
    w.pulseCooldown = 0.34;
    w.pulseFlash = 0.38;
    out.sounds.push({ type: 'deflect' });

    const rightCursorX = WORLD_W - w.cursorX;
    cb.spawnBurst(out.particles, w.cursorX, w.cursorY, 10, '#67E8F9', 'spark', 160, 4, 0.35);
    cb.spawnBurst(out.particles, rightCursorX, w.cursorY, 10, '#67E8F9', 'spark', 160, 4, 0.35);

    for (let i = 0; i < w.pairs.length; i++) {
      const p = w.pairs[i];
      if (p.locked) continue;
      if (Math.hypot(w.cursorX - p.leftX, w.cursorY - p.y) < p.radius + 32) {
        p.locked = true;
        w.pairsLocked += 1;
        cb.awardScore(state, 240);
        out.sounds.push({ type: 'lock' });
        cb.spawnBurst(out.particles, p.leftX, p.y, 18, '#34D399', 'spark', 210, 5, 0.48);
        cb.spawnBurst(out.particles, WORLD_W - p.leftX, p.y, 18, '#34D399', 'spark', 210, 5, 0.48);
        out.hudDirty = true;

        if (w.pairsLocked >= w.pairsRequired) {
          cb.finishChapter(state, out);
          return;
        }
        cb.triggerMilestone(
          state,
          `Bilateral ${p.label} Synchronized (${w.pairsLocked}/${w.pairsRequired})`,
          out
        );
      }
    }
  }
}
