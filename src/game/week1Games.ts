import { WORLD_H, WORLD_W } from './chapters';
import type {
  Day1CiliaryState,
  Day2MucusState,
  Day3PatrolMacrophage,
  Day3StealthState,
  Day6SpindleState,
  Day7HatchState,
  InputSnapshot,
  ParticleSpawn,
  SimulationState,
  SoundEvent,
  Week1CustomGameState,
} from './types';

export interface Week1StepCallbacks {
  awardScore: (state: SimulationState, points: number) => void;
  applyDamage: (
    state: SimulationState,
    x: number,
    y: number,
    out: Week1StepOutput,
    reason?: string
  ) => boolean;
  triggerMilestone: (
    state: SimulationState,
    text: string,
    out?: Week1StepOutput,
    spokenText?: string | null
  ) => void;
  spawnBurst: (
    out: ParticleSpawn[],
    x: number,
    y: number,
    count: number,
    color: string,
    kind: ParticleSpawn['kind'],
    speed?: number,
    size?: number,
    life?: number
  ) => void;
  finishChapter: (state: SimulationState, out: Week1StepOutput) => void;
}

export interface Week1StepOutput {
  sounds: SoundEvent[];
  particles: ParticleSpawn[];
  hudDirty: boolean;
  summary: unknown;
  narration: string | null;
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

export type Week1BespokeMode =
  | 'day1_ciliary'
  | 'day2_mucus'
  | 'day3_stealth'
  | 'day6_spindle'
  | 'day7_hatch';

export function isWeek1BespokeMode(mode: string): mode is Week1BespokeMode {
  return (
    mode === 'day1_ciliary' ||
    mode === 'day2_mucus' ||
    mode === 'day3_stealth' ||
    mode === 'day6_spindle' ||
    mode === 'day7_hatch'
  );
}

// ============================================================================
// STATE FACTORIES FOR WEEK 1 BESPOKE GAMES
// ============================================================================
function createDay1CiliaryState(targetValue: number): Day1CiliaryState {
  const gatesRequired = clamp(Math.round(targetValue), 6, 16);
  return {
    mode: 'day1_ciliary',
    playerX: 250,
    playerY: WORLD_H * 0.5,
    vy: 0,
    tailPhase: 0,
    scrollX: 0,
    waveBoost: 0,
    surgeEnergy: 100,
    surgeTimer: 0,
    gatesCleared: 0,
    gatesRequired,
    gatesSpawned: 1,
    spawnTimer: 1.5,
    invulnTimer: 0,
    gates: [
      {
        id: 1,
        x: WORLD_W + 60,
        y: WORLD_H * 0.5,
        radius: 62,
        passed: false,
        missed: false,
        phase: 0,
      },
    ],
    pearls: [
      { id: 10, x: WORLD_W - 140, y: WORLD_H * 0.5, collected: false },
      { id: 11, x: WORLD_W - 60, y: WORLD_H * 0.5, collected: false },
    ],
  };
}

function createDay2MucusState(targetValue: number): Day2MucusState {
  const curtainsRequired = clamp(Math.round(targetValue), 6, 14);
  return {
    mode: 'day2_mucus',
    playerX: 260,
    playerY: WORLD_H * 0.5,
    vy: 0,
    tailPhase: 0,
    scrollX: 0,
    dragSlowTimer: 0,
    dashEnergy: 100,
    dashTimer: 0,
    curtainsSheared: 0,
    curtainsRequired,
    spawnTimer: 1.35,
    invulnTimer: 0,
    curtains: [
      {
        id: 1,
        x: WORLD_W + 90,
        seamY: WORLD_H * 0.5,
        seamHalfH: 64,
        sheared: false,
        shearAnim: 0,
        passed: false,
        speed: 245,
        phase: 0,
      },
    ],
  };
}

function buildDay3SectorPatrols(sectorIndex: number): Day3PatrolMacrophage[] {
  const speedScale = 1 + sectorIndex * 0.16;
  return [
    {
      id: 1 + sectorIndex * 10,
      baseX: 460,
      baseY: 225,
      x: 460,
      y: 225,
      orbitRadius: 56,
      orbitSpeed: 1.05 * speedScale,
      orbitPhase: 0.4,
      coneAngle: Math.PI * 0.5,
      coneTurnSpeed: 0.72 * speedScale,
      coneLength: 185,
      coneHalfAngle: 0.34,
      alertTimer: 0,
    },
    {
      id: 2 + sectorIndex * 10,
      baseX: 620,
      baseY: 500,
      x: 620,
      y: 500,
      orbitRadius: 62,
      orbitSpeed: -0.95 * speedScale,
      orbitPhase: 2.1,
      coneAngle: -Math.PI * 0.5,
      coneTurnSpeed: -0.8 * speedScale,
      coneLength: 190,
      coneHalfAngle: 0.34,
      alertTimer: 0,
    },
    {
      id: 3 + sectorIndex * 10,
      baseX: 840,
      baseY: 260,
      x: 840,
      y: 260,
      orbitRadius: 68,
      orbitSpeed: 1.15 * speedScale,
      orbitPhase: 4.0,
      coneAngle: Math.PI,
      coneTurnSpeed: 0.88 * speedScale,
      coneLength: 195,
      coneHalfAngle: 0.35,
      alertTimer: 0,
    },
    {
      id: 4 + sectorIndex * 10,
      baseX: 930,
      baseY: 515,
      x: 930,
      y: 515,
      orbitRadius: 52,
      orbitSpeed: -1.1 * speedScale,
      orbitPhase: 1.2,
      coneAngle: -Math.PI * 0.7,
      coneTurnSpeed: -0.78 * speedScale,
      coneLength: 185,
      coneHalfAngle: 0.34,
      alertTimer: 0,
    },
  ];
}

function createDay3StealthState(targetValue: number): Day3StealthState {
  const sectorsRequired = clamp(Math.round(targetValue), 2, 5);
  return {
    mode: 'day3_stealth',
    playerX: 148,
    playerY: WORLD_H * 0.5,
    vx: 0,
    vy: 0,
    facingAngle: 0,
    tailPhase: 0,
    inShadow: false,
    cloakDashEnergy: 100,
    cloakDashTimer: 0,
    sectorsCleared: 0,
    sectorsRequired,
    exitX: WORLD_W - 132,
    exitY: WORLD_H * 0.5,
    exitRadius: 52,
    invulnTimer: 0,
    shadows: [
      { x: 350, y: 360, radius: 66 },
      { x: 655, y: 245, radius: 64 },
      { x: 745, y: 505, radius: 66 },
    ],
    patrols: buildDay3SectorPatrols(0),
  };
}

function createDay6SpindleState(targetValue: number): Day6SpindleState {
  const divisionsRequired = clamp(Math.round(targetValue), 3, 5);
  const colors = ['#67E8F9', '#F472B6', '#FCD34D', '#34D399', '#A78BFA', '#FB923C'];
  return {
    mode: 'day6_spindle',
    divisionIndex: 0,
    divisionsRequired,
    equatorAngle: 0,
    bladeAngle: 0,
    alignmentTimer: 0,
    alignmentError: 1,
    inMetaphaseWindow: false,
    cleaveFlashTimer: 0,
    cleaveCooldown: 0,
    cellCount: 1,
    invulnTimer: 0,
    chromatids: colors.map((color, idx) => ({
      id: idx + 1,
      offsetAlongEquator: -125 + idx * 50,
      driftPhase: idx * 1.15,
      driftAmp: 74,
      driftSpeed: 1.55,
      color,
    })),
  };
}

function createDay7HatchState(targetValue: number): Day7HatchState {
  const fissuresRequired = clamp(Math.round(targetValue), 6, 10);
  const totalSegs = 14;
  const step = (Math.PI * 2) / totalSegs;
  const segments = [];
  let fissuresPlaced = 0;
  for (let i = 0; i < totalSegs; i++) {
    // Distribute fissures evenly around the circular zona shell
    const wantFissure =
      fissuresPlaced < fissuresRequired &&
      Math.floor(((i + 1) * fissuresRequired) / totalSegs) > fissuresPlaced;
    if (wantFissure) fissuresPlaced += 1;
    segments.push({
      id: i + 1,
      startAngle: normalizeAngle(-Math.PI + i * step + 0.04),
      endAngle: normalizeAngle(-Math.PI + (i + 1) * step - 0.04),
      isFissure: wantFissure,
      hp: wantFissure ? 1 : 99,
      maxHp: wantFissure ? 1 : 99,
      hitFlash: 0,
    });
  }

  return {
    mode: 'day7_hatch',
    paddleAngle: Math.PI * 0.5,
    paddleHalfArc: 0.44,
    shellRadius: 235,
    paddleRadius: 185,
    pulseCooldown: 0,
    pulseFlash: 0,
    fissuresBroken: 0,
    fissuresRequired: fissuresPlaced,
    invulnTimer: 0,
    segments,
    sparks: [
      {
        id: 1,
        x: WORLD_W * 0.5,
        y: WORLD_H * 0.5,
        vx: 195,
        vy: -225,
        radius: 12,
        turboTimer: 0,
      },
    ],
  };
}

export function createWeek1GameState(mode: Week1BespokeMode, targetValue: number): Week1CustomGameState {
  switch (mode) {
    case 'day1_ciliary':
      return createDay1CiliaryState(targetValue);
    case 'day2_mucus':
      return createDay2MucusState(targetValue);
    case 'day3_stealth':
      return createDay3StealthState(targetValue);
    case 'day6_spindle':
      return createDay6SpindleState(targetValue);
    case 'day7_hatch':
      return createDay7HatchState(targetValue);
  }
}

// ============================================================================
// HUD & PROGRESS QUERIES FOR WEEK 1 BESPOKE GAMES
// ============================================================================
export function getWeek1Progress(w: Week1CustomGameState): number {
  switch (w.mode) {
    case 'day1_ciliary':
      return clamp((w.gatesCleared / Math.max(1, w.gatesRequired)) * 100, 0, 100);
    case 'day2_mucus':
      return clamp((w.curtainsSheared / Math.max(1, w.curtainsRequired)) * 100, 0, 100);
    case 'day3_stealth':
      return clamp((w.sectorsCleared / Math.max(1, w.sectorsRequired)) * 100, 0, 100);
    case 'day6_spindle':
      return clamp((w.divisionIndex / Math.max(1, w.divisionsRequired)) * 100, 0, 100);
    case 'day7_hatch':
      return clamp((w.fissuresBroken / Math.max(1, w.fissuresRequired)) * 100, 0, 100);
  }
}

export function getWeek1Energy(w: Week1CustomGameState): { ratio: number; label: string } {
  switch (w.mode) {
    case 'day1_ciliary':
      return { ratio: clamp(w.surgeEnergy / 100, 0, 1), label: 'Ciliary Surge' };
    case 'day2_mucus':
      return { ratio: clamp(w.dashEnergy / 100, 0, 1), label: 'Shear Dash' };
    case 'day3_stealth':
      return { ratio: clamp(w.cloakDashEnergy / 100, 0, 1), label: 'Shadow Slip' };
    case 'day6_spindle':
      return {
        ratio: w.inMetaphaseWindow ? 1 : clamp(1 - w.alignmentError, 0, 0.85),
        label: w.inMetaphaseWindow ? 'Metaphase Ready!' : 'Spindle Align',
      };
    case 'day7_hatch':
      return { ratio: clamp(1 - w.pulseCooldown / 0.45, 0, 1), label: 'Lysin Boost' };
  }
}

export function getWeek1PhaseLabel(dayNumber: number, w: Week1CustomGameState): string {
  switch (w.mode) {
    case 'day1_ciliary':
      return `Day ${dayNumber} · Ciliary Wave Rider (${w.gatesCleared}/${w.gatesRequired} Gates)`;
    case 'day2_mucus':
      return `Day ${dayNumber} · Viscous Shearing Dash (${w.curtainsSheared}/${w.curtainsRequired} Curtains)`;
    case 'day3_stealth':
      return `Day ${dayNumber} · Stealth Drift (${w.sectorsCleared}/${w.sectorsRequired} Zones)`;
    case 'day6_spindle':
      return `Day ${dayNumber} · Mitotic Spindle Slicer (${w.cellCount}-Cell Stage)`;
    case 'day7_hatch':
      return `Day ${dayNumber} · Zona Breakout (${w.fissuresBroken}/${w.fissuresRequired} Cracks)`;
  }
}

export function getWeek1Objective(w: Week1CustomGameState): string {
  switch (w.mode) {
    case 'day1_ciliary':
      return 'Surf the golden ciliary wave ribbon through glowing flow gates · Space/Click to boost';
    case 'day2_mucus':
      return 'Align with each glowing cyan mucus seam & tap Space/Click right before impact to shear through';
    case 'day3_stealth':
      return 'Slip past macrophage vision cones · Hide in dark shadow pockets · Reach the golden exit';
    case 'day6_spindle':
      return 'Wait until chromosomes lock emerald-gold on the equator & press Space/Click to cleave cleanly';
    case 'day7_hatch':
      return 'Orbit your curved paddle (Mouse or A/D) to rebound golden lysin sparks into glowing shell cracks';
  }
}

// ============================================================================
// STEP DISPATCHER
// ============================================================================
export function stepWeek1Game(
  state: SimulationState,
  dt: number,
  input: InputSnapshot,
  out: Week1StepOutput,
  cb: Week1StepCallbacks
): void {
  const w = state.week1;
  if (!w) return;
  switch (w.mode) {
    case 'day1_ciliary':
      stepDay1Ciliary(state, w, dt, input, out, cb);
      break;
    case 'day2_mucus':
      stepDay2Mucus(state, w, dt, input, out, cb);
      break;
    case 'day3_stealth':
      stepDay3Stealth(state, w, dt, input, out, cb);
      break;
    case 'day6_spindle':
      stepDay6Spindle(state, w, dt, input, out, cb);
      break;
    case 'day7_hatch':
      stepDay7Hatch(state, w, dt, input, out, cb);
      break;
  }
}

// ----------------------------------------------------------------------------
// DAY 1: CILIARY WAVE RIDER
// ----------------------------------------------------------------------------
function stepDay1Ciliary(
  state: SimulationState,
  w: Day1CiliaryState,
  dt: number,
  input: InputSnapshot,
  out: Week1StepOutput,
  cb: Week1StepCallbacks
): void {
  w.invulnTimer = Math.max(0, w.invulnTimer - dt);
  w.surgeTimer = Math.max(0, w.surgeTimer - dt);
  w.waveBoost = Math.max(0, w.waveBoost - dt * 0.45);
  w.surgeEnergy = clamp(w.surgeEnergy + dt * 22, 0, 100);

  const wantSurge = input.actionJustPressed || input.pointerJustPressed;
  if (wantSurge && w.surgeEnergy >= 32 && w.surgeTimer <= 0) {
    w.surgeEnergy -= 32;
    w.surgeTimer = 0.42;
    out.sounds.push({ type: 'surge' });
    cb.spawnBurst(out.particles, w.playerX - 18, w.playerY, 12, '#FCD34D', 'spark', 200, 4.5, 0.36);
  }

  // Smooth vertical wave-riding steering
  const moveY = (input.down ? 1 : 0) - (input.up ? 1 : 0);
  if (input.pointerActive && moveY === 0) {
    const dy = input.pointerY - w.playerY;
    w.vy += clamp(dy * 9.5, -520, 520) * dt * 6;
    w.vy *= Math.exp(-8 * dt);
  } else {
    w.vy += moveY * 1450 * dt;
    w.vy *= Math.exp(-6.5 * dt);
  }
  w.playerY = clamp(w.playerY + w.vy * dt, 126, WORLD_H - 126);

  const flowSpeed = (290 + w.waveBoost * 95 + (w.surgeTimer > 0 ? 150 : 0)) * state.daySpeedScale;
  w.scrollX += flowSpeed * dt;
  w.tailPhase += dt * (w.surgeTimer > 0 ? 28 : 16);

  // Spawn sinusoidal slalom wave gates + leading ATP pearl trail
  w.spawnTimer -= dt;
  if (w.spawnTimer <= 0 && w.gates.filter((g) => !g.passed && !g.missed).length < 4) {
    w.gatesSpawned += 1;
    const waveY =
      WORLD_H * 0.5 +
      Math.sin(w.gatesSpawned * 1.15) * 165 +
      Math.cos(w.gatesSpawned * 0.55) * 38;
    const clampedY = clamp(waveY, 175, WORLD_H - 175);
    w.gates.push({
      id: state.nextEntityId++,
      x: WORLD_W + 90,
      y: clampedY,
      radius: 60,
      passed: false,
      missed: false,
      phase: w.gatesSpawned * 0.7,
    });
    for (let p = 0; p < 3; p++) {
      w.pearls.push({
        id: state.nextEntityId++,
        x: WORLD_W - 60 + p * 46,
        y: clampedY + Math.sin(p) * 14,
        collected: false,
      });
    }
    w.spawnTimer = clamp(1.55 - w.gatesCleared * 0.035, 1.05, 1.55);
  }

  // Update ATP pearls
  for (let i = w.pearls.length - 1; i >= 0; i--) {
    const p = w.pearls[i];
    p.x -= flowSpeed * dt;
    if (!p.collected && Math.hypot(p.x - w.playerX, p.y - w.playerY) < 34) {
      p.collected = true;
      w.surgeEnergy = clamp(w.surgeEnergy + 14, 0, 100);
      cb.awardScore(state, 45);
      out.sounds.push({ type: 'pickup' });
      cb.spawnBurst(out.particles, p.x, p.y, 7, '#FDE68A', 'orb', 120, 4, 0.3);
      out.hudDirty = true;
    }
    if (p.collected || p.x < -50) {
      w.pearls.splice(i, 1);
    }
  }

  // Update Ciliary Wave Gates
  for (let i = w.gates.length - 1; i >= 0; i--) {
    const g = w.gates[i];
    g.phase += dt * 3.2;
    g.x -= flowSpeed * dt;

    if (!g.passed && !g.missed && Math.abs(g.x - w.playerX) < 30) {
      const distY = Math.abs(g.y - w.playerY);
      if (distY <= g.radius + 14) {
        g.passed = true;
        w.gatesCleared += 1;
        w.waveBoost = Math.min(1.6, w.waveBoost + 0.45);
        w.surgeEnergy = clamp(w.surgeEnergy + 22, 0, 100);
        cb.awardScore(state, 140);
        out.sounds.push({ type: 'lock' });
        cb.spawnBurst(out.particles, g.x, g.y, 14, '#67E8F9', 'spark', 200, 4.5, 0.42);
        out.particles.push({ x: g.x, y: g.y, vx: 0, vy: 0, size: 42, life: 0.32, color: '#FCD34D', kind: 'ring' });
        out.hudDirty = true;

        if (w.gatesCleared === Math.floor(w.gatesRequired / 2)) {
          cb.triggerMilestone(state, 'Ciliary Current Accelerating — Ride the Golden Crest!', out);
        }
        if (w.gatesCleared >= w.gatesRequired) {
          cb.finishChapter(state, out);
          return;
        }
      } else if (g.x < w.playerX - 24) {
        g.missed = true;
        state.combo = 0;
        if (w.invulnTimer <= 0 && w.surgeTimer <= 0 && state.graceTimer <= 0) {
          if (cb.applyDamage(state, w.playerX, w.playerY, out, 'Missed Ciliary Wave Gate — Ride Inside the Rings!')) {
            w.invulnTimer = 1.1;
          }
        }
      }
    }

    if (g.x < -110) {
      w.gates.splice(i, 1);
    }
  }
}

// ----------------------------------------------------------------------------
// DAY 2: VISCOUS SHEARING DASH
// ----------------------------------------------------------------------------
function stepDay2Mucus(
  state: SimulationState,
  w: Day2MucusState,
  dt: number,
  input: InputSnapshot,
  out: Week1StepOutput,
  cb: Week1StepCallbacks
): void {
  w.invulnTimer = Math.max(0, w.invulnTimer - dt);
  w.dashTimer = Math.max(0, w.dashTimer - dt);
  w.dragSlowTimer = Math.max(0, w.dragSlowTimer - dt);
  w.dashEnergy = clamp(w.dashEnergy + dt * 36, 0, 100);

  const wantDash = input.actionJustPressed || input.pointerJustPressed;
  if (wantDash && w.dashEnergy >= 28 && w.dashTimer <= 0) {
    w.dashEnergy -= 28;
    w.dashTimer = 0.36;
    w.dragSlowTimer = 0;
    out.sounds.push({ type: 'surge' });
    cb.spawnBurst(out.particles, w.playerX + 18, w.playerY, 14, '#67E8F9', 'spark', 240, 4.5, 0.34);
  }

  const moveY = (input.down ? 1 : 0) - (input.up ? 1 : 0);
  const mobility = w.dragSlowTimer > 0 ? 0.55 : 1;
  if (input.pointerActive && moveY === 0) {
    const dy = input.pointerY - w.playerY;
    w.vy += clamp(dy * 10, -540, 540) * mobility * dt * 6;
    w.vy *= Math.exp(-8 * dt);
  } else {
    w.vy += moveY * 1500 * mobility * dt;
    w.vy *= Math.exp(-6.8 * dt);
  }
  w.playerY = clamp(w.playerY + w.vy * dt, 118, WORLD_H - 118);

  const speedMult = (w.dashTimer > 0 ? 1.55 : w.dragSlowTimer > 0 ? 0.55 : 1) * state.daySpeedScale;
  w.scrollX += 240 * speedMult * dt;
  w.tailPhase += dt * (w.dashTimer > 0 ? 30 : 15);

  w.spawnTimer -= dt;
  if (w.spawnTimer <= 0 && w.curtains.filter((c) => !c.sheared && !c.passed).length < 3) {
    const seamY = clamp(175 + ((state.nextEntityId * 137) % (WORLD_H - 350)), 175, WORLD_H - 175);
    w.curtains.push({
      id: state.nextEntityId++,
      x: WORLD_W + 90,
      seamY,
      seamHalfH: clamp(64 - w.curtainsSheared * 1.5, 48, 64),
      sheared: false,
      shearAnim: 0,
      passed: false,
      speed: 235 + w.curtainsSheared * 10,
      phase: state.chapterElapsed,
    });
    w.spawnTimer = clamp(2.1 - w.curtainsSheared * 0.06, 1.35, 2.1);
  }

  for (let i = w.curtains.length - 1; i >= 0; i--) {
    const c = w.curtains[i];
    c.phase += dt * 2.5;
    c.x -= c.speed * speedMult * dt;
    if (c.sheared) {
      c.shearAnim = Math.min(1, c.shearAnim + dt * 3.8);
    } else if (!c.passed) {
      const dx = Math.abs(c.x - w.playerX);
      const inSeam = Math.abs(w.playerY - c.seamY) <= c.seamHalfH + 14;

      // Active shear dash slicing cleanly through the cyan seam!
      if (w.dashTimer > 0 && dx < 72 && inSeam) {
        c.sheared = true;
        w.curtainsSheared += 1;
        w.dashEnergy = clamp(w.dashEnergy + 34, 0, 100);
        state.hitstopTimer = 0.032;
        cb.awardScore(state, 160);
        out.sounds.push({ type: 'zip' });
        cb.spawnBurst(out.particles, c.x, c.seamY, 18, '#67E8F9', 'spark', 260, 5, 0.45);
        out.particles.push({ x: c.x, y: c.seamY, vx: 0, vy: 0, size: 46, life: 0.34, color: '#FEF08A', kind: 'ring' });
        out.hudDirty = true;

        if (w.curtainsSheared === Math.floor(w.curtainsRequired / 2)) {
          cb.triggerMilestone(state, 'Mucus Viscosity Rising — Time Each Shear Dash Cleanly!', out);
        }
        if (w.curtainsSheared >= w.curtainsRequired) {
          cb.finishChapter(state, out);
          return;
        }
      } else if (dx < 22) {
        c.passed = true;
        w.dragSlowTimer = 1.1;
        if (w.invulnTimer <= 0 && state.graceTimer <= 0) {
          const reason = inSeam
            ? 'Press Space or Click to Shear Through the Cyan Seam!'
            : 'Caught in Dense Cervical Mucus — Aim for the Cyan Seam & Dash!';
          if (cb.applyDamage(state, w.playerX, w.playerY, out, reason)) {
            w.invulnTimer = 1.25;
          }
        }
      }
    }

    if (c.x < -120) {
      w.curtains.splice(i, 1);
    }
  }
}

// ----------------------------------------------------------------------------
// DAY 3: STEALTH DRIFT EVASION
// ----------------------------------------------------------------------------
function stepDay3Stealth(
  state: SimulationState,
  w: Day3StealthState,
  dt: number,
  input: InputSnapshot,
  out: Week1StepOutput,
  cb: Week1StepCallbacks
): void {
  w.invulnTimer = Math.max(0, w.invulnTimer - dt);
  w.cloakDashTimer = Math.max(0, w.cloakDashTimer - dt);
  w.cloakDashEnergy = clamp(w.cloakDashEnergy + dt * 24, 0, 100);

  const wantSlip = input.actionJustPressed || input.pointerJustPressed;
  if (wantSlip && w.cloakDashEnergy >= 45 && w.cloakDashTimer <= 0) {
    w.cloakDashEnergy -= 45;
    w.cloakDashTimer = 0.55;
    out.sounds.push({ type: 'surge' });
    cb.spawnBurst(out.particles, w.playerX, w.playerY, 12, '#A78BFA', 'mote', 160, 5, 0.35);
  }

  const mx = (input.right ? 1 : 0) - (input.left ? 1 : 0);
  const my = (input.down ? 1 : 0) - (input.up ? 1 : 0);
  const maxSpd = w.cloakDashTimer > 0 ? 440 : 275;
  if (input.pointerActive && mx === 0 && my === 0) {
    const dx = input.pointerX - w.playerX;
    const dy = input.pointerY - w.playerY;
    const dist = Math.hypot(dx, dy);
    if (dist > 8) {
      const spd = Math.min(maxSpd, dist * 4.5);
      w.vx = (dx / dist) * spd;
      w.vy = (dy / dist) * spd;
    } else {
      w.vx *= Math.exp(-10 * dt);
      w.vy *= Math.exp(-10 * dt);
    }
  } else {
    const len = Math.hypot(mx, my) || 1;
    w.vx += (mx / len) * (mx !== 0 ? 1500 : 0) * dt;
    w.vy += (my / len) * (my !== 0 ? 1500 : 0) * dt;
    w.vx *= Math.exp(-6.5 * dt);
    w.vy *= Math.exp(-6.5 * dt);
    const curSpd = Math.hypot(w.vx, w.vy);
    if (curSpd > maxSpd) {
      w.vx = (w.vx / curSpd) * maxSpd;
      w.vy = (w.vy / curSpd) * maxSpd;
    }
  }

  w.playerX = clamp(w.playerX + w.vx * dt, 70, WORLD_W - 70);
  w.playerY = clamp(w.playerY + w.vy * dt, 96, WORLD_H - 96);
  if (Math.hypot(w.vx, w.vy) > 18) {
    w.facingAngle = Math.atan2(w.vy, w.vx);
  }
  w.tailPhase += dt * (w.cloakDashTimer > 0 ? 24 : 13);

  // Check if player is hidden inside any dark Mucosal Shadow Pocket
  w.inShadow = w.cloakDashTimer > 0;
  for (let i = 0; i < w.shadows.length; i++) {
    const s = w.shadows[i];
    if (Math.hypot(w.playerX - s.x, w.playerY - s.y) < s.radius - 6) {
      w.inShadow = true;
      break;
    }
  }

  // Update patrolling macrophages & vision cones
  for (let i = 0; i < w.patrols.length; i++) {
    const p = w.patrols[i];
    p.orbitPhase += dt * p.orbitSpeed * state.daySpeedScale;
    p.x = p.baseX + Math.cos(p.orbitPhase) * p.orbitRadius;
    p.y = p.baseY + Math.sin(p.orbitPhase * 0.85) * (p.orbitRadius * 0.72);
    p.coneAngle = normalizeAngle(p.coneAngle + p.coneTurnSpeed * dt * state.daySpeedScale);

    const dx = w.playerX - p.x;
    const dy = w.playerY - p.y;
    const dist = Math.hypot(dx, dy);
    const angleToPlayer = Math.atan2(dy, dx);
    const inVisionCone =
      !w.inShadow &&
      dist < p.coneLength &&
      angleDiff(angleToPlayer, p.coneAngle) < p.coneHalfAngle;

    if (inVisionCone || dist < 38) {
      p.alertTimer = Math.min(1, p.alertTimer + dt * 2.4);
      // Lunge slightly toward spotted swimmer
      if (dist > 1) {
        p.x += (dx / dist) * 90 * dt;
        p.y += (dy / dist) * 90 * dt;
      }
      if ((p.alertTimer >= 0.72 || dist < 38) && w.invulnTimer <= 0 && state.graceTimer <= 0) {
        if (cb.applyDamage(state, w.playerX, w.playerY, out, 'Spotted by Patrol Macrophage — Hide in Shadow Pockets!')) {
          w.invulnTimer = 1.45;
          p.alertTimer = 0;
        }
      }
    } else {
      p.alertTimer = Math.max(0, p.alertTimer - dt * 1.4);
    }
  }

  // Check golden Ampulla Exit Beacon
  if (Math.hypot(w.playerX - w.exitX, w.playerY - w.exitY) < w.exitRadius + 16) {
    w.sectorsCleared += 1;
    cb.awardScore(state, 280);
    out.sounds.push({ type: 'lock' });
    cb.spawnBurst(out.particles, w.exitX, w.exitY, 22, '#FCD34D', 'spark', 250, 5, 0.55);
    out.hudDirty = true;

    if (w.sectorsCleared >= w.sectorsRequired) {
      cb.finishChapter(state, out);
      return;
    }

    // Advance to next stealth sector with shifted shadows & faster patrols
    w.playerX = 148;
    w.playerY = WORLD_H * 0.5;
    w.vx = 0;
    w.vy = 0;
    w.invulnTimer = 1.0;
    w.exitY = w.sectorsCleared % 2 === 1 ? 210 : WORLD_H - 210;
    w.shadows =
      w.sectorsCleared % 2 === 1
        ? [
            { x: 370, y: 470, radius: 64 },
            { x: 640, y: 350, radius: 62 },
            { x: 870, y: 410, radius: 64 },
          ]
        : [
            { x: 360, y: 245, radius: 64 },
            { x: 660, y: 465, radius: 62 },
            { x: 855, y: 270, radius: 64 },
          ];
    w.patrols = buildDay3SectorPatrols(w.sectorsCleared);
    cb.triggerMilestone(
      state,
      `Stealth Zone ${w.sectorsCleared}/${w.sectorsRequired} Cleared — Deeper Immune Patrol Ahead!`,
      out
    );
  }
}

// ----------------------------------------------------------------------------
// DAY 6: MITOTIC SPINDLE SLICER
// ----------------------------------------------------------------------------
function stepDay6Spindle(
  state: SimulationState,
  w: Day6SpindleState,
  dt: number,
  input: InputSnapshot,
  out: Week1StepOutput,
  cb: Week1StepCallbacks
): void {
  w.invulnTimer = Math.max(0, w.invulnTimer - dt);
  w.cleaveFlashTimer = Math.max(0, w.cleaveFlashTimer - dt);
  w.cleaveCooldown = Math.max(0, w.cleaveCooldown - dt);

  const speed = (1.35 + w.divisionIndex * 0.28) * state.daySpeedScale;
  w.alignmentTimer += dt * speed;

  // Metaphase alignment oscillates cleanly; chromatids converge tightly onto the equator at sine ~ 0
  const alignWave = Math.abs(Math.sin(w.alignmentTimer * 0.95));
  w.alignmentError = alignWave;
  w.inMetaphaseWindow = alignWave < 0.28;

  // Player can gently rotate/aim the cleavage plane with A/D or pointer, or hold steady along the equator
  const turn = (input.right ? 1 : 0) - (input.left ? 1 : 0);
  if (turn !== 0) {
    w.bladeAngle = normalizeAngle(w.bladeAngle + turn * 2.2 * dt);
  } else if (input.pointerActive) {
    const target = Math.atan2(input.pointerY - WORLD_H * 0.5, input.pointerX - WORLD_W * 0.5);
    const diff = normalizeAngle(target - w.bladeAngle);
    w.bladeAngle = normalizeAngle(w.bladeAngle + clamp(diff * 8, -4, 4) * dt);
  } else {
    // Gentle spring toward horizontal equator so keyboard-only Spacebar players can focus on timing
    const diff = normalizeAngle(w.equatorAngle - w.bladeAngle);
    w.bladeAngle = normalizeAngle(w.bladeAngle + diff * 3.5 * dt);
  }

  for (let i = 0; i < w.chromatids.length; i++) {
    w.chromatids[i].driftPhase += dt * w.chromatids[i].driftSpeed * (1 + w.divisionIndex * 0.2);
  }

  const wantSlice = input.actionJustPressed || input.pointerJustPressed;
  if (wantSlice && w.cleaveCooldown <= 0) {
    w.cleaveCooldown = 0.42;
    w.cleaveFlashTimer = 0.35;

    // Blade angle matches equator within either 0 or PI radians (line symmetry)
    const bladeDiff = Math.min(
      angleDiff(w.bladeAngle, w.equatorAngle),
      angleDiff(w.bladeAngle, normalizeAngle(w.equatorAngle + Math.PI))
    );
    const angleAligned = bladeDiff < 0.38;

    if (w.inMetaphaseWindow && angleAligned) {
      w.divisionIndex += 1;
      w.cellCount = Math.pow(2, w.divisionIndex);
      w.equatorAngle = normalizeAngle(w.equatorAngle + Math.PI * 0.5);
      w.alignmentTimer = Math.PI * 0.5; // start next cycle out of window so player times next convergence
      state.hitstopTimer = 0.045;
      cb.awardScore(state, 260);
      out.sounds.push({ type: 'divide' });
      cb.spawnBurst(out.particles, WORLD_W * 0.5, WORLD_H * 0.5, 24, '#34D399', 'spark', 260, 5.5, 0.55);
      out.particles.push({
        x: WORLD_W * 0.5,
        y: WORLD_H * 0.5,
        vx: 0,
        vy: 0,
        size: 80,
        life: 0.42,
        color: '#FCD34D',
        kind: 'ring',
      });
      out.hudDirty = true;

      cb.triggerMilestone(
        state,
        `Clean Equatorial Cleavage! Embryo Reaches ${w.cellCount}-Cell Stage`,
        out
      );

      if (w.divisionIndex >= w.divisionsRequired) {
        cb.finishChapter(state, out);
        return;
      }
    } else if (w.invulnTimer <= 0 && state.graceTimer <= 0) {
      const reason = !angleAligned
        ? 'Align Your Cleavage Blade Along the Glowing Metaphase Equator!'
        : 'Chromosomes Still Drifting — Wait for Emerald Metaphase Lock!';
      if (cb.applyDamage(state, WORLD_W * 0.5, WORLD_H * 0.5, out, reason)) {
        w.invulnTimer = 0.9;
      }
    }
  }
}

// ----------------------------------------------------------------------------
// DAY 7: ZONA BREAKOUT PINBALL
// ----------------------------------------------------------------------------
function stepDay7Hatch(
  state: SimulationState,
  w: Day7HatchState,
  dt: number,
  input: InputSnapshot,
  out: Week1StepOutput,
  cb: Week1StepCallbacks
): void {
  w.invulnTimer = Math.max(0, w.invulnTimer - dt);
  w.pulseCooldown = Math.max(0, w.pulseCooldown - dt);
  w.pulseFlash = Math.max(0, w.pulseFlash - dt);

  const cx = WORLD_W * 0.5;
  const cy = WORLD_H * 0.5;

  // Orbit curved trophoblast paddle around the inner blastocyst ring
  const turn = (input.right ? 1 : 0) - (input.left ? 1 : 0);
  if (turn !== 0) {
    w.paddleAngle = normalizeAngle(w.paddleAngle + turn * 3.8 * dt);
  } else if (input.pointerActive) {
    const target = Math.atan2(input.pointerY - cy, input.pointerX - cx);
    const diff = normalizeAngle(target - w.paddleAngle);
    w.paddleAngle = normalizeAngle(w.paddleAngle + clamp(diff * 12, -6.2, 6.2) * dt);
  }

  const wantBoost = input.actionJustPressed || input.pointerJustPressed;
  if (wantBoost && w.pulseCooldown <= 0) {
    w.pulseCooldown = 0.45;
    w.pulseFlash = 0.28;
    out.sounds.push({ type: 'deflect' });
    // Turbo boost any spark near the paddle
    for (let i = 0; i < w.sparks.length; i++) {
      const s = w.sparks[i];
      const ang = Math.atan2(s.y - cy, s.x - cx);
      const dist = Math.hypot(s.x - cx, s.y - cy);
      if (Math.abs(dist - w.paddleRadius) < 42 && angleDiff(ang, w.paddleAngle) < w.paddleHalfArc + 0.2) {
        s.turboTimer = 1.4;
        const speed = Math.max(360, Math.hypot(s.vx, s.vy) * 1.18);
        const dir = Math.atan2(s.vy, s.vx);
        s.vx = Math.cos(dir) * speed;
        s.vy = Math.sin(dir) * speed;
        cb.spawnBurst(out.particles, s.x, s.y, 12, '#FEF08A', 'spark', 200, 4, 0.35);
      }
    }
  }

  for (let i = 0; i < w.segments.length; i++) {
    w.segments[i].hitFlash = Math.max(0, w.segments[i].hitFlash - dt * 3);
  }

  for (let i = 0; i < w.sparks.length; i++) {
    const s = w.sparks[i];
    s.turboTimer = Math.max(0, s.turboTimer - dt);
    s.x += s.vx * dt * state.daySpeedScale;
    s.y += s.vy * dt * state.daySpeedScale;

    const dx = s.x - cx;
    const dy = s.y - cy;
    const dist = Math.hypot(dx, dy);
    const ang = Math.atan2(dy, dx);
    const radialVel = (dx * s.vx + dy * s.vy) / Math.max(1, dist);

    // Bounce off curved trophoblast paddle when moving outward through paddle ring
    if (
      radialVel > 0 &&
      dist >= w.paddleRadius - s.radius - 6 &&
      dist <= w.paddleRadius + 18 &&
      angleDiff(ang, w.paddleAngle) <= w.paddleHalfArc + 0.08
    ) {
      const offset = normalizeAngle(ang - w.paddleAngle) / w.paddleHalfArc;
      const bounceAngle = normalizeAngle(ang + Math.PI + offset * 0.55);
      const spd = clamp(Math.hypot(s.vx, s.vy) * 1.03, 275, 420);
      s.vx = Math.cos(bounceAngle) * spd;
      s.vy = Math.sin(bounceAngle) * spd;
      s.x = cx + Math.cos(ang) * (w.paddleRadius - s.radius - 8);
      s.y = cy + Math.sin(ang) * (w.paddleRadius - s.radius - 8);
      out.sounds.push({ type: 'deflect' });
      cb.spawnBurst(out.particles, s.x, s.y, 8, '#67E8F9', 'spark', 150, 3.5, 0.28);
      continue;
    }

    // Bounce off outer Zona Pellucida shell segments
    if (dist >= w.shellRadius - s.radius) {
      // Find matching segment
      let hitSeg = w.segments[0];
      let bestDiff = 99;
      for (let k = 0; k < w.segments.length; k++) {
        const seg = w.segments[k];
        const mid = normalizeAngle((seg.startAngle + seg.endAngle) * 0.5);
        // Handle wrap-around carefully
        const d = angleDiff(ang, mid);
        if (d < bestDiff) {
          bestDiff = d;
          hitSeg = seg;
        }
      }

      if (hitSeg && hitSeg.isFissure && hitSeg.hp > 0) {
        hitSeg.hp -= 1;
        hitSeg.hitFlash = 1;
        w.fissuresBroken += 1;
        cb.awardScore(state, 180);
        out.sounds.push({ type: 'sculpt' });
        cb.spawnBurst(out.particles, s.x, s.y, 18, '#FCD34D', 'spark', 240, 4.8, 0.48);
        out.particles.push({ x: s.x, y: s.y, vx: 0, vy: 0, size: 36, life: 0.34, color: '#FEF08A', kind: 'ring' });
        out.hudDirty = true;

        // Reflect inward
        const nx = dx / Math.max(1, dist);
        const ny = dy / Math.max(1, dist);
        const dot = s.vx * nx + s.vy * ny;
        s.vx = s.vx - 2 * dot * nx;
        s.vy = s.vy - 2 * dot * ny;
        s.x = cx + nx * (w.shellRadius - s.radius - 3);
        s.y = cy + ny * (w.shellRadius - s.radius - 3);

        if (w.fissuresBroken === Math.floor(w.fissuresRequired / 2)) {
          cb.triggerMilestone(state, 'Zona Pellucida Cracking Open — Keep Rebounding Lysin Sparks!', out);
        }
        if (w.fissuresBroken >= w.fissuresRequired) {
          cb.finishChapter(state, out);
          return;
        }
      } else {
        // Tough shell segment or already-broken gap: reflect cleanly inward (tiny nudge if broken gap)
        if (hitSeg) hitSeg.hitFlash = 0.55;
        const nx = dx / Math.max(1, dist);
        const ny = dy / Math.max(1, dist);
        const dot = s.vx * nx + s.vy * ny;
        s.vx = s.vx - 2 * dot * nx;
        s.vy = s.vy - 2 * dot * ny;
        // Slight tangential nudge so spark never loops vertically forever
        const tx = -ny;
        const ty = nx;
        s.vx += tx * 24;
        s.vy += ty * 24;
        const spd = clamp(Math.hypot(s.vx, s.vy), 270, 410);
        const dir = Math.atan2(s.vy, s.vx);
        s.vx = Math.cos(dir) * spd;
        s.vy = Math.sin(dir) * spd;
        s.x = cx + nx * (w.shellRadius - s.radius - 3);
        s.y = cy + ny * (w.shellRadius - s.radius - 3);
        out.sounds.push({ type: 'pickup' });
      }
    }
  }
}
