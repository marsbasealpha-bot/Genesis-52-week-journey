import { WORLD_H, WORLD_W } from './chapters';
import type {
  Day50FingerPad,
  Day50FingerPianoState,
  Day51GlialClimberState,
  Day52ForamenShuntState,
  Day53GyroLabyrinthState,
  Day54AmnioticStretchState,
  Day54StretchPose,
  Day55SystemsBlitzState,
  InputSnapshot,
  SimulationState,
  Week8CustomGameState,
} from './types';
import type { Week1StepCallbacks, Week1StepOutput } from './week1Games';

export type Week8BespokeMode =
  | 'day50_finger_piano'
  | 'day51_glial_climber'
  | 'day52_foramen_shunt'
  | 'day53_gyro_labyrinth'
  | 'day54_amniotic_stretch'
  | 'day55_systems_blitz';

export function isWeek8BespokeMode(mode: string): mode is Week8BespokeMode {
  return (
    mode === 'day50_finger_piano' ||
    mode === 'day51_glial_climber' ||
    mode === 'day52_foramen_shunt' ||
    mode === 'day53_gyro_labyrinth' ||
    mode === 'day54_amniotic_stretch' ||
    mode === 'day55_systems_blitz'
  );
}

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

// Exported geometry for Week 8 renderer
export const DAY51_LANE_X = [450, 640, 830] as const;
export const DAY52_SWITCH_X = 610;
export const DAY52_ENTRY_Y = 370;
export const DAY52_UPPER_Y = 230;
export const DAY52_LOWER_Y = 510;

export const DAY55_SYSTEMS = [
  { name: 'Brain Cortex', color: '#C084FC', anchorX: 640, anchorY: 215 },
  { name: '4-Chamber Heart', color: '#FB7185', anchorX: 640, anchorY: 345 },
  { name: 'Bronchial Lungs', color: '#38BDF8', anchorX: 520, anchorY: 330 },
  { name: 'Hepatic Liver', color: '#FBBF24', anchorX: 745, anchorY: 420 },
  { name: 'Ten Sculpted Digits', color: '#34D399', anchorX: 640, anchorY: 505 },
] as const;

function buildDay50Pads(): Day50FingerPad[] {
  const labels = ['L5', 'L4', 'L3', 'L2', 'L1', 'R1', 'R2', 'R3', 'R4', 'R5'];
  return labels.map((label, i) => {
    const gap = i >= 5 ? 54 : 0;
    return {
      index: i,
      label,
      x: 208 + i * 90 + gap,
      flexAnim: 0,
      played: false,
    };
  });
}

function buildDay54Poses(count: number): Day54StretchPose[] {
  const raw: Day54StretchPose[] = [
    { id: 1, limb: 'Left Hand', targetX: 430, targetY: 250, completed: false },
    { id: 2, limb: 'Right Hand', targetX: 850, targetY: 255, completed: false },
    { id: 3, limb: 'Left Foot', targetX: 470, targetY: 525, completed: false },
    { id: 4, limb: 'Right Foot', targetX: 810, targetY: 520, completed: false },
    { id: 5, limb: 'Left Hand', targetX: 365, targetY: 365, completed: false },
    { id: 6, limb: 'Right Hand', targetX: 915, targetY: 365, completed: false },
    { id: 7, limb: 'Left Foot', targetX: 525, targetY: 470, completed: false },
    { id: 8, limb: 'Right Foot', targetX: 755, targetY: 470, completed: false },
  ];
  return raw.slice(0, clamp(count, 4, raw.length));
}

// ============================================================================
// INITIAL STATE FACTORIES FOR WEEK 8 (DAYS 50–55)
// ============================================================================
export function createWeek8GameState(mode: Week8BespokeMode, targetValue: number): Week8CustomGameState {
  switch (mode) {
    case 'day50_finger_piano': {
      const sequence = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9];
      return {
        mode: 'day50_finger_piano',
        selectedPad: 0,
        sequence,
        stepIndex: 0,
        pressCooldown: 0,
        invulnTimer: 0,
        pads: buildDay50Pads(),
      };
    }

    case 'day51_glial_climber': {
      const targetAlt = clamp(Math.round(targetValue || 1000), 600, 1400);
      return {
        mode: 'day51_glial_climber',
        lane: 1,
        playerX: DAY51_LANE_X[1],
        playerY: 515,
        altitude: 0,
        targetAltitude: targetAlt,
        hopCooldown: 0,
        hopFlash: 0,
        spawnTimer: 0.75,
        invulnTimer: 0,
        obstacles: [],
      };
    }

    case 'day52_foramen_shunt': {
      const required = clamp(Math.round(targetValue || 12), 8, 16);
      return {
        mode: 'day52_foramen_shunt',
        flapUpper: true,
        flapAngle: -0.45,
        routedCount: 0,
        routedRequired: required,
        spawnTimer: 0.5,
        flipCooldown: 0,
        invulnTimer: 0,
        cells: [],
      };
    }

    case 'day53_gyro_labyrinth': {
      return {
        mode: 'day53_gyro_labyrinth',
        marbleX: WORLD_W * 0.5,
        marbleY: 365,
        vx: 0,
        vy: 0,
        tiltX: 0,
        tiltY: 0,
        calibratedCount: 0,
        pulseCooldown: 0,
        sensors: [
          { id: 1, canal: 'Horizontal', x: 350, y: 365, calibrated: false, pulsePhase: 0 },
          { id: 2, canal: 'Horizontal', x: 930, y: 365, calibrated: false, pulsePhase: 1.0 },
          { id: 3, canal: 'Anterior', x: 640, y: 185, calibrated: false, pulsePhase: 2.0 },
          { id: 4, canal: 'Anterior', x: 640, y: 545, calibrated: false, pulsePhase: 3.0 },
          { id: 5, canal: 'Posterior', x: 465, y: 235, calibrated: false, pulsePhase: 4.0 },
          { id: 6, canal: 'Posterior', x: 815, y: 495, calibrated: false, pulsePhase: 5.0 },
        ],
      };
    }

    case 'day54_amniotic_stretch': {
      const count = clamp(Math.round(targetValue || 8), 4, 8);
      const poses = buildDay54Poses(count);
      return {
        mode: 'day54_amniotic_stretch',
        cursorX: WORLD_W * 0.5,
        cursorY: 365,
        poseIndex: 0,
        posesDone: 0,
        posesRequired: poses.length,
        holdProgress: 0,
        limbX: WORLD_W * 0.5,
        limbY: 365,
        poses,
      };
    }

    case 'day55_systems_blitz': {
      return {
        mode: 'day55_systems_blitz',
        systemIndex: 0,
        subHits: 0,
        totalChecksDone: 0,
        totalChecksRequired: 10,
        cursorX: WORLD_W * 0.5,
        cursorY: 365,
        targetX: DAY55_SYSTEMS[0].anchorX,
        targetY: DAY55_SYSTEMS[0].anchorY,
        ringPhase: 0,
        actionCooldown: 0,
        systemFlash: 0,
      };
    }
  }
}

// ============================================================================
// HUD HELPER GETTERS FOR WEEK 8
// ============================================================================
export function getWeek8Progress(w: Week8CustomGameState): number {
  switch (w.mode) {
    case 'day50_finger_piano':
      return clamp((w.stepIndex / w.sequence.length) * 100, 0, 100);
    case 'day51_glial_climber':
      return clamp((w.altitude / w.targetAltitude) * 100, 0, 100);
    case 'day52_foramen_shunt':
      return clamp((w.routedCount / w.routedRequired) * 100, 0, 100);
    case 'day53_gyro_labyrinth':
      return clamp((w.calibratedCount / w.sensors.length) * 100, 0, 100);
    case 'day54_amniotic_stretch':
      return clamp((w.posesDone / w.posesRequired) * 100, 0, 100);
    case 'day55_systems_blitz':
      return clamp((w.totalChecksDone / w.totalChecksRequired) * 100, 0, 100);
  }
}

export function getWeek8Energy(w: Week8CustomGameState): { ratio: number; label: string } {
  switch (w.mode) {
    case 'day50_finger_piano':
      return {
        ratio: clamp(w.stepIndex / w.sequence.length, 0, 1),
        label: `Digits Flexed (${w.stepIndex}/${w.sequence.length})`,
      };
    case 'day51_glial_climber':
      return {
        ratio: clamp(1 - w.hopCooldown / 0.25, 0, 1),
        label: `Cortical Layer (${Math.min(6, 1 + Math.floor((w.altitude / w.targetAltitude) * 6))}/6)`,
      };
    case 'day52_foramen_shunt':
      return {
        ratio: w.flapUpper ? 1 : 0.45,
        label: w.flapUpper ? 'Shunt: UPPER (Oxygenated)' : 'Shunt: LOWER (Return)',
      };
    case 'day53_gyro_labyrinth':
      return {
        ratio: clamp(w.calibratedCount / w.sensors.length, 0, 1),
        label: `Cupula Sensors (${w.calibratedCount}/${w.sensors.length})`,
      };
    case 'day54_amniotic_stretch':
      return {
        ratio: clamp(w.holdProgress > 0 ? w.holdProgress : w.posesDone / w.posesRequired, 0, 1),
        label: `Stretch Poses (${w.posesDone}/${w.posesRequired})`,
      };
    case 'day55_systems_blitz': {
      const sys = DAY55_SYSTEMS[w.systemIndex] ?? DAY55_SYSTEMS[0];
      return {
        ratio: clamp(w.totalChecksDone / w.totalChecksRequired, 0, 1),
        label: `Active Check: ${sys.name}`,
      };
    }
  }
}

export function getWeek8PhaseLabel(dayNumber: number, w: Week8CustomGameState): string {
  switch (w.mode) {
    case 'day50_finger_piano':
      return `Day ${dayNumber} · Ten-Digit Piano Etude (${w.stepIndex}/${w.sequence.length})`;
    case 'day51_glial_climber':
      return `Day ${dayNumber} · Glial Ladder Climber (${Math.round((w.altitude / w.targetAltitude) * 100)}%)`;
    case 'day52_foramen_shunt':
      return `Day ${dayNumber} · Foramen Ovale Shunt (${w.routedCount}/${w.routedRequired})`;
    case 'day53_gyro_labyrinth':
      return `Day ${dayNumber} · 3-Axis Gyroscope Labyrinth (${w.calibratedCount}/${w.sensors.length})`;
    case 'day54_amniotic_stretch':
      return `Day ${dayNumber} · Amniotic Stretch Choreography (${w.posesDone}/${w.posesRequired})`;
    case 'day55_systems_blitz':
      return `Day ${dayNumber} · Full-Body Systems Blitz (${w.totalChecksDone}/${w.totalChecksRequired})`;
  }
}

export function getWeek8Objective(w: Week8CustomGameState): string {
  switch (w.mode) {
    case 'day50_finger_piano':
      return 'Click each glowing finger pad in arpeggio order (or A/D + Space) to flex all 10 newly sculpted digits';
    case 'day51_glial_climber':
      return 'Hop between the 3 radial glial fibers (A/D or Mouse) & tap W/Space/Click to climb to the top cortical plate';
    case 'day52_foramen_shunt':
      return 'Press Space, W/S, or Click to flip the Foramen Ovale flap: route Crimson O₂ cells UP and Violet cells DOWN';
    case 'day53_gyro_labyrinth':
      return 'Tilt the 3-axis inner ear (WASD or Mouse) to roll the fluid pearl across all 6 balance cupula sensors';
    case 'day54_amniotic_stretch':
      return 'Guide the choreography cursor into each glowing emerald pose ring & tap/hold Space or Click to stretch the limb';
    case 'day55_systems_blitz':
      return 'Sweep to each flashing organ hub (Brain, Heart, Lungs, Liver, Hands) & tap Space/Click to verify all 5 systems!';
  }
}

// ============================================================================
// MAIN STEP DISPATCHER FOR WEEK 8
// ============================================================================
export function stepWeek8Game(
  state: SimulationState,
  dt: number,
  input: InputSnapshot,
  out: Week1StepOutput,
  cb: Week1StepCallbacks
): void {
  const w = state.week8;
  if (!w) return;
  switch (w.mode) {
    case 'day50_finger_piano':
      stepDay50FingerPiano(state, w, dt, input, out, cb);
      break;
    case 'day51_glial_climber':
      stepDay51GlialClimber(state, w, dt, input, out, cb);
      break;
    case 'day52_foramen_shunt':
      stepDay52ForamenShunt(state, w, dt, input, out, cb);
      break;
    case 'day53_gyro_labyrinth':
      stepDay53GyroLabyrinth(state, w, dt, input, out, cb);
      break;
    case 'day54_amniotic_stretch':
      stepDay54AmnioticStretch(state, w, dt, input, out, cb);
      break;
    case 'day55_systems_blitz':
      stepDay55SystemsBlitz(state, w, dt, input, out, cb);
      break;
  }
}

// ----------------------------------------------------------------------------
// DAY 50: TEN-DIGIT PIANO ETUDE (TEN DISTINCT FINGERS SCULPTED)
// ----------------------------------------------------------------------------
function stepDay50FingerPiano(
  state: SimulationState,
  w: Day50FingerPianoState,
  dt: number,
  input: InputSnapshot,
  out: Week1StepOutput,
  cb: Week1StepCallbacks
): void {
  w.pressCooldown = Math.max(0, w.pressCooldown - dt);
  w.invulnTimer = Math.max(0, w.invulnTimer - dt);
  for (const pad of w.pads) {
    pad.flexAnim = Math.max(0, pad.flexAnim - dt * 2.5);
  }

  if (input.leftJustPressed) w.selectedPad = (w.selectedPad + 9) % 10;
  if (input.rightJustPressed) w.selectedPad = (w.selectedPad + 1) % 10;

  if (input.pointerActive) {
    let best = w.selectedPad;
    let bestD = Infinity;
    for (const pad of w.pads) {
      const d = Math.abs(pad.x - input.pointerX);
      if (d < bestD) {
        bestD = d;
        best = pad.index;
      }
    }
    w.selectedPad = best;
  }

  const targetPadIndex = w.sequence[w.stepIndex];
  if ((input.actionJustPressed || input.pointerJustPressed) && w.pressCooldown <= 0) {
    w.pressCooldown = 0.2;
    // Clicking strikes selectedPad; pressing Space smoothly strikes selectedPad if right or advances if on target
    const struckIndex = input.pointerJustPressed ? w.selectedPad : targetPadIndex;
    const pad = w.pads[struckIndex];
    if (pad) {
      pad.flexAnim = 1;
      if (struckIndex === targetPadIndex) {
        pad.played = true;
        w.stepIndex += 1;
        w.selectedPad = w.sequence[w.stepIndex] ?? struckIndex;
        cb.awardScore(state, 180);
        out.sounds.push({ type: 'lock' });
        cb.spawnBurst(out.particles, pad.x, 420, 16, '#34D399', 'spark', 190, 4.5, 0.42);
        out.hudDirty = true;

        if (w.stepIndex >= w.sequence.length) {
          cb.finishChapter(state, out);
          return;
        }
        if (w.stepIndex === 5) {
          cb.triggerMilestone(state, 'Left Hand 5-Digit Arpeggio Complete — Flexing Right Hand!', out);
        }
      } else if (w.invulnTimer <= 0 && state.graceTimer <= 0) {
        if (cb.applyDamage(state, pad.x, 450, out, 'Strike the Glowing Golden Finger Pad Next!')) {
          w.invulnTimer = 0.85;
        }
      }
    }
  }
}

// ----------------------------------------------------------------------------
// DAY 51: GLIAL LADDER CLIMBER (CORTICAL BRAIN FOLDS DEEPEN)
// ----------------------------------------------------------------------------
function stepDay51GlialClimber(
  state: SimulationState,
  w: Day51GlialClimberState,
  dt: number,
  input: InputSnapshot,
  out: Week1StepOutput,
  cb: Week1StepCallbacks
): void {
  w.hopCooldown = Math.max(0, w.hopCooldown - dt);
  w.hopFlash = Math.max(0, w.hopFlash - dt * 3);
  w.invulnTimer = Math.max(0, w.invulnTimer - dt);

  // Switch radial glial fiber lane
  if (input.leftJustPressed) w.lane = Math.max(0, w.lane - 1);
  if (input.rightJustPressed) w.lane = Math.min(2, w.lane + 1);
  if (input.pointerActive && !input.leftJustPressed && !input.rightJustPressed) {
    w.lane = input.pointerX < 545 ? 0 : input.pointerX < 735 ? 1 : 2;
  }

  const targetX = DAY51_LANE_X[w.lane];
  w.playerX += (targetX - w.playerX) * Math.min(1, dt * 16);

  // Steady migration climb + boosted leap on Space/Up/Click
  let climbSpeed = 88 * state.daySpeedScale;
  if ((input.actionJustPressed || input.upJustPressed || input.pointerJustPressed) && w.hopCooldown <= 0) {
    w.hopCooldown = 0.24;
    w.hopFlash = 1;
    w.altitude += 52;
    cb.awardScore(state, 90);
    out.sounds.push({ type: 'surge' });
    cb.spawnBurst(out.particles, w.playerX, w.playerY, 12, '#C084FC', 'spark', 160, 4, 0.34);
    out.hudDirty = true;
  }
  w.altitude += climbSpeed * dt;

  if (w.altitude >= w.targetAltitude) {
    w.altitude = w.targetAltitude;
    cb.awardScore(state, 350);
    cb.finishChapter(state, out);
    return;
  }

  // Spawn drifting inhibitory roadblocks on lanes (never directly on top of player during grace)
  w.spawnTimer -= dt;
  if (w.spawnTimer <= 0 && w.obstacles.length < 4) {
    w.spawnTimer = 0.95 / state.daySpeedScale;
    const lane = (state.nextEntityId++ + Math.floor(w.altitude / 120)) % 3;
    w.obstacles.push({
      id: state.nextEntityId++,
      lane,
      y: 115,
      vy: 235 * state.daySpeedScale,
    });
  }

  for (let i = w.obstacles.length - 1; i >= 0; i--) {
    const o = w.obstacles[i];
    o.y += o.vy * dt;
    const ox = DAY51_LANE_X[o.lane];
    if (Math.hypot(ox - w.playerX, o.y - w.playerY) < 34) {
      w.obstacles.splice(i, 1);
      if (w.invulnTimer <= 0 && state.graceTimer <= 0) {
        if (cb.applyDamage(state, w.playerX, w.playerY, out, 'Glial Roadblock — Hop Lanes with A/D or Mouse!')) {
          w.invulnTimer = 1.0;
        }
      }
      continue;
    }
    if (o.y > WORLD_H + 30) {
      w.obstacles.splice(i, 1);
    }
  }
}

// ----------------------------------------------------------------------------
// DAY 52: SHUNT SWITCHBOARD EXPRESS (FORAMEN OVALE CIRCULATION)
// ----------------------------------------------------------------------------
function stepDay52ForamenShunt(
  state: SimulationState,
  w: Day52ForamenShuntState,
  dt: number,
  input: InputSnapshot,
  out: Week1StepOutput,
  cb: Week1StepCallbacks
): void {
  w.flipCooldown = Math.max(0, w.flipCooldown - dt);
  w.invulnTimer = Math.max(0, w.invulnTimer - dt);

  if (input.upJustPressed) {
    w.flapUpper = true;
    out.sounds.push({ type: 'rotate' });
    out.hudDirty = true;
  } else if (input.down && w.flapUpper && w.flipCooldown <= 0) {
    w.flapUpper = false;
    w.flipCooldown = 0.16;
    out.sounds.push({ type: 'rotate' });
    out.hudDirty = true;
  } else if ((input.actionJustPressed || input.pointerJustPressed) && w.flipCooldown <= 0) {
    w.flapUpper = !w.flapUpper;
    w.flipCooldown = 0.16;
    out.sounds.push({ type: 'rotate' });
    out.hudDirty = true;
  }

  const targetAngle = w.flapUpper ? -0.45 : 0.45;
  w.flapAngle += (targetAngle - w.flapAngle) * Math.min(1, dt * 16);

  // Spawn incoming atrial blood cells approaching the Foramen Ovale junction from the left
  w.spawnTimer -= dt;
  if (w.spawnTimer <= 0 && w.cells.length < 3) {
    w.spawnTimer = 1.25 / state.daySpeedScale;
    const oxygenated = (state.nextEntityId++ % 2) === 0;
    w.cells.push({
      id: state.nextEntityId++,
      oxygenated,
      x: 150,
      y: DAY52_ENTRY_Y,
      speed: 245 * state.daySpeedScale,
      decided: false,
      routedUpper: true,
    });
  }

  for (let i = w.cells.length - 1; i >= 0; i--) {
    const c = w.cells[i];
    c.x += c.speed * dt;

    if (!c.decided && c.x >= DAY52_SWITCH_X) {
      c.decided = true;
      c.routedUpper = w.flapUpper;
      const correct = c.routedUpper === c.oxygenated;
      if (correct) {
        w.routedCount += 1;
        cb.awardScore(state, 190);
        out.sounds.push({ type: 'lock' });
        cb.spawnBurst(out.particles, DAY52_SWITCH_X, DAY52_ENTRY_Y, 16, c.oxygenated ? '#FB7185' : '#A78BFA', 'spark', 190, 4.5, 0.4);
        out.hudDirty = true;

        if (w.routedCount >= w.routedRequired) {
          cb.finishChapter(state, out);
          return;
        }
        if (w.routedCount % 4 === 0) {
          cb.triggerMilestone(state, `Foramen Ovale Shunt Balanced (${w.routedCount}/${w.routedRequired})`, out);
        }
      } else if (w.invulnTimer <= 0 && state.graceTimer <= 0) {
        if (cb.applyDamage(state, DAY52_SWITCH_X, DAY52_ENTRY_Y, out, 'Misrouted Blood Cell — Crimson O₂ UP, Violet DOWN!')) {
          w.invulnTimer = 1.0;
        }
      }
    }

    if (c.decided) {
      const targetY = c.routedUpper ? DAY52_UPPER_Y : DAY52_LOWER_Y;
      c.y += (targetY - c.y) * Math.min(1, dt * 6.5);
    }

    if (c.x > WORLD_W - 110) {
      w.cells.splice(i, 1);
    }
  }
}

// ----------------------------------------------------------------------------
// DAY 53: 3-AXIS GYROSCOPE LABYRINTH (SEMICIRCULAR BALANCE CANALS)
// ----------------------------------------------------------------------------
function stepDay53GyroLabyrinth(
  state: SimulationState,
  w: Day53GyroLabyrinthState,
  dt: number,
  input: InputSnapshot,
  out: Week1StepOutput,
  cb: Week1StepCallbacks
): void {
  w.pulseCooldown = Math.max(0, w.pulseCooldown - dt);

  let tx = (input.right ? 1 : 0) - (input.left ? 1 : 0);
  let ty = (input.down ? 1 : 0) - (input.up ? 1 : 0);
  if (tx === 0 && ty === 0 && input.pointerActive) {
    tx = clamp((input.pointerX - w.marbleX) / 220, -1, 1);
    ty = clamp((input.pointerY - w.marbleY) / 220, -1, 1);
  }
  w.tiltX += (tx - w.tiltX) * Math.min(1, dt * 10);
  w.tiltY += (ty - w.tiltY) * Math.min(1, dt * 10);

  // Stabilize / impulse boost toward nearest uncalibrated cupula on Space/Click
  if ((input.actionJustPressed || input.pointerJustPressed) && w.pulseCooldown <= 0) {
    w.pulseCooldown = 0.35;
    const nextSensor = w.sensors.find((s) => !s.calibrated);
    if (nextSensor) {
      const dx = nextSensor.x - w.marbleX;
      const dy = nextSensor.y - w.marbleY;
      const d = Math.hypot(dx, dy) || 1;
      w.vx += (dx / d) * 260;
      w.vy += (dy / d) * 260;
    }
    out.sounds.push({ type: 'deflect' });
    cb.spawnBurst(out.particles, w.marbleX, w.marbleY, 12, '#67E8F9', 'spark', 160, 4, 0.35);
  }

  w.vx += w.tiltX * 680 * dt * state.daySpeedScale;
  w.vy += w.tiltY * 680 * dt * state.daySpeedScale;
  w.vx *= Math.max(0, 1 - dt * 2.2);
  w.vy *= Math.max(0, 1 - dt * 2.2);

  w.marbleX = clamp(w.marbleX + w.vx * dt, 240, WORLD_W - 240);
  w.marbleY = clamp(w.marbleY + w.vy * dt, 145, WORLD_H - 115);

  for (const s of w.sensors) {
    s.pulsePhase += dt * 3.4;
    if (!s.calibrated && Math.hypot(w.marbleX - s.x, w.marbleY - s.y) < 42) {
      s.calibrated = true;
      w.calibratedCount += 1;
      cb.awardScore(state, 220);
      out.sounds.push({ type: 'lock' });
      cb.spawnBurst(out.particles, s.x, s.y, 20, '#34D399', 'spark', 210, 4.5, 0.45);
      out.hudDirty = true;

      if (w.calibratedCount >= w.sensors.length) {
        cb.finishChapter(state, out);
        return;
      }
      cb.triggerMilestone(state, `${s.canal} Canal Equilibrium Calibrated (${w.calibratedCount}/${w.sensors.length})`, out);
    }
  }
}

// ----------------------------------------------------------------------------
// DAY 54: AMNIOTIC STRETCH CHOREOGRAPHY (SPONTANEOUS LIMB MOTION)
// ----------------------------------------------------------------------------
function stepDay54AmnioticStretch(
  state: SimulationState,
  w: Day54AmnioticStretchState,
  dt: number,
  input: InputSnapshot,
  out: Week1StepOutput,
  cb: Week1StepCallbacks
): void {
  const speed = 410 * state.daySpeedScale;
  const moveX = (input.right ? 1 : 0) - (input.left ? 1 : 0);
  const moveY = (input.down ? 1 : 0) - (input.up ? 1 : 0);
  if (moveX !== 0 || moveY !== 0) {
    const mag = Math.hypot(moveX, moveY) || 1;
    w.cursorX = clamp(w.cursorX + (moveX / mag) * speed * dt, 180, WORLD_W - 180);
    w.cursorY = clamp(w.cursorY + (moveY / mag) * speed * dt, 140, WORLD_H - 105);
  } else if (input.pointerActive) {
    w.cursorX += (clamp(input.pointerX, 180, WORLD_W - 180) - w.cursorX) * Math.min(1, dt * 16);
    w.cursorY += (clamp(input.pointerY, 140, WORLD_H - 105) - w.cursorY) * Math.min(1, dt * 16);
  }

  const activePose = w.poses[w.poseIndex];
  if (!activePose) return;

  // Smoothly extend active embryonic limb toward cursor
  w.limbX += (w.cursorX - w.limbX) * Math.min(1, dt * 10);
  w.limbY += (w.cursorY - w.limbY) * Math.min(1, dt * 10);

  const dist = Math.hypot(w.cursorX - activePose.targetX, w.cursorY - activePose.targetY);
  if (dist < 68) {
    const boost = input.actionJustPressed || input.pointerJustPressed ? 0.65 : input.actionHeld ? 2.4 * dt : 1.15 * dt;
    w.holdProgress = Math.min(1, w.holdProgress + boost);
    if (w.holdProgress >= 1) {
      activePose.completed = true;
      w.posesDone += 1;
      w.poseIndex += 1;
      w.holdProgress = 0;
      cb.awardScore(state, 210);
      out.sounds.push({ type: 'lock' });
      cb.spawnBurst(out.particles, activePose.targetX, activePose.targetY, 20, '#34D399', 'spark', 210, 4.5, 0.45);
      out.hudDirty = true;

      if (w.posesDone >= w.posesRequired) {
        cb.finishChapter(state, out);
        return;
      }
      if (w.posesDone % 2 === 0) {
        cb.triggerMilestone(state, `${activePose.limb} Amniotic Stretch Complete (${w.posesDone}/${w.posesRequired})`, out);
      }
    }
  } else {
    w.holdProgress = Math.max(0, w.holdProgress - dt * 1.4);
  }
}

// ----------------------------------------------------------------------------
// DAY 55: FULL-BODY SYSTEMS BLITZ (ALL ORGAN BLUEPRINTS COMPLETE)
// ----------------------------------------------------------------------------
function stepDay55SystemsBlitz(
  state: SimulationState,
  w: Day55SystemsBlitzState,
  dt: number,
  input: InputSnapshot,
  out: Week1StepOutput,
  cb: Week1StepCallbacks
): void {
  w.ringPhase += dt * 4.2;
  w.actionCooldown = Math.max(0, w.actionCooldown - dt);
  w.systemFlash = Math.max(0, w.systemFlash - dt * 2.6);

  const speed = 440 * state.daySpeedScale;
  const moveX = (input.right ? 1 : 0) - (input.left ? 1 : 0);
  const moveY = (input.down ? 1 : 0) - (input.up ? 1 : 0);
  if (moveX !== 0 || moveY !== 0) {
    const mag = Math.hypot(moveX, moveY) || 1;
    w.cursorX = clamp(w.cursorX + (moveX / mag) * speed * dt, 180, WORLD_W - 180);
    w.cursorY = clamp(w.cursorY + (moveY / mag) * speed * dt, 140, WORLD_H - 105);
  } else if (input.pointerActive) {
    w.cursorX += (clamp(input.pointerX, 180, WORLD_W - 180) - w.cursorX) * Math.min(1, dt * 18);
    w.cursorY += (clamp(input.pointerY, 140, WORLD_H - 105) - w.cursorY) * Math.min(1, dt * 18);
  }

  const sys = DAY55_SYSTEMS[w.systemIndex] ?? DAY55_SYSTEMS[0];
  const dist = Math.hypot(w.cursorX - w.targetX, w.cursorY - w.targetY);

  if ((input.actionJustPressed || input.pointerJustPressed) && w.actionCooldown <= 0) {
    if (dist < 115) {
      w.actionCooldown = 0.22;
      w.subHits += 1;
      w.totalChecksDone += 1;
      w.systemFlash = 1;
      cb.awardScore(state, 200);
      out.sounds.push({ type: 'heartbeat' });
      cb.spawnBurst(out.particles, w.targetX, w.targetY, 20, sys.color, 'spark', 210, 4.5, 0.45);
      out.hudDirty = true;

      if (w.totalChecksDone >= w.totalChecksRequired) {
        cb.finishChapter(state, out);
        return;
      }

      if (w.subHits >= 2) {
        w.subHits = 0;
        w.systemIndex = Math.min(DAY55_SYSTEMS.length - 1, w.systemIndex + 1);
        const nextSys = DAY55_SYSTEMS[w.systemIndex];
        w.targetX = nextSys.anchorX;
        w.targetY = nextSys.anchorY;
        cb.triggerMilestone(state, `${sys.name} Blueprint Verified — Checking ${nextSys.name}!`, out);
      } else {
        // Slightly offset second check node inside same organ region
        w.targetX = sys.anchorX + (w.systemIndex % 2 === 0 ? 58 : -58);
        w.targetY = sys.anchorY + 28;
      }
    } else {
      out.sounds.push({ type: 'rotate' });
    }
  }
}
