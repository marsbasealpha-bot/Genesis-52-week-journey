import { WORLD_H, WORLD_W } from './chapters';
import type {
  Day29TwinLobeState,
  Day30FgfSlingshotState,
  Day31LensFocusState,
  Day31LensRing,
  Day32LungBranch,
  Day32LungTreeState,
  Day33LiverForgeState,
  Day34PaddlePressState,
  Day34PaddleZone,
  Day35SpineChainState,
  InputSnapshot,
  SimulationState,
  Week5CustomGameState,
} from './types';
import type { Week1StepCallbacks, Week1StepOutput } from './week1Games';

export type Week5BespokeMode =
  | 'day29_twin_lobe'
  | 'day30_fgf_slingshot'
  | 'day31_lens_focus'
  | 'day32_lung_tree'
  | 'day33_liver_forge'
  | 'day34_paddle_press'
  | 'day35_spine_chain';

export function isWeek5BespokeMode(mode: string): mode is Week5BespokeMode {
  return (
    mode === 'day29_twin_lobe' ||
    mode === 'day30_fgf_slingshot' ||
    mode === 'day31_lens_focus' ||
    mode === 'day32_lung_tree' ||
    mode === 'day33_liver_forge' ||
    mode === 'day34_paddle_press' ||
    mode === 'day35_spine_chain'
  );
}

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function normalizeAngle(a: number): number {
  let r = a % (Math.PI * 2);
  if (r > Math.PI) r -= Math.PI * 2;
  if (r < -Math.PI) r += Math.PI * 2;
  return r;
}

// Shared constants exported for renderer
export const DAY30_LAUNCH_X = WORLD_W * 0.5;
export const DAY30_LAUNCH_Y = 585;
export const DAY30_GRAVITY = 360;
export const DAY30_MAX_SPEED = 760;

export const DAY33_FORGE_SITES = [
  { x: 360, y: 365, label: 'Left Hepatic Cord' },
  { x: 920, y: 365, label: 'Right Hepatic Cord' },
] as const;

export const DAY35_BOUNDS = {
  minX: 115,
  maxX: WORLD_W - 115,
  minY: 115,
  maxY: WORLD_H - 95,
} as const;

function buildDay31Rings(stage: number): Day31LensRing[] {
  const offsets = stage === 1 ? [1.15, -1.35, 0.92] : [-1.45, 1.28, -1.05];
  return [
    { index: 0, label: 'Outer Corneal Ring', radius: 172, angle: offsets[0], targetAngle: 0, locked: false },
    { index: 1, label: 'Crystalline Lens', radius: 122, angle: offsets[1], targetAngle: 0, locked: false },
    { index: 2, label: 'Inner Retinal Prism', radius: 74, angle: offsets[2], targetAngle: 0, locked: false },
  ];
}

function buildDay34Zones(stage: number): Day34PaddleZone[] {
  const labels = ['Thumb Ray', 'Index Ray', 'Middle Ray', 'Ring Ray', 'Pinky Ray'];
  const startThickness = stage === 1 ? [0.84, 0.92, 0.78, 0.89, 0.82] : [0.91, 0.80, 0.94, 0.85, 0.88];
  const xs = [370, 505, 640, 775, 910];
  return labels.map((label, i) => ({
    index: i,
    label,
    x: xs[i],
    thickness: startThickness[i],
    locked: false,
  }));
}

// ============================================================================
// INITIAL STATE FACTORIES FOR WEEK 5 (DAYS 29–35)
// ============================================================================
export function createWeek5GameState(mode: Week5BespokeMode, targetValue: number): Week5CustomGameState {
  switch (mode) {
    case 'day29_twin_lobe': {
      const required = clamp(Math.round(targetValue || 14), 10, 20);
      return {
        mode: 'day29_twin_lobe',
        leftInflation: 8,
        rightInflation: 8,
        expectedSide: 'left',
        pumpsCompleted: 0,
        pumpsRequired: required,
        rhythmPhase: 0,
        pumpCooldown: 0,
        leftFlash: 0,
        rightFlash: 0,
        invulnTimer: 0,
      };
    }

    case 'day30_fgf_slingshot': {
      const required = clamp(Math.round(targetValue || 8), 6, 12);
      return {
        mode: 'day30_fgf_slingshot',
        aimAngle: -Math.PI * 0.65,
        aimPower: 0.78,
        launchCooldown: 0,
        hits: 0,
        hitsRequired: required,
        packets: [],
        pockets: [
          { id: 1, side: 'left', x: 255, y: 280, baseY: 280, radius: 46, bobPhase: 0, hitFlash: 0 },
          { id: 2, side: 'right', x: 1025, y: 295, baseY: 295, radius: 46, bobPhase: Math.PI, hitFlash: 0 },
        ],
        cloudPhase: 0,
      };
    }

    case 'day31_lens_focus': {
      const stages = clamp(Math.round(targetValue || 2), 1, 2);
      return {
        mode: 'day31_lens_focus',
        stage: 1,
        totalStages: stages,
        selectedRing: 0,
        rings: buildDay31Rings(1),
        focusSharpness: 0.25,
        lockCooldown: 0,
        stageFlash: 0,
      };
    }

    case 'day32_lung_tree': {
      const required = clamp(Math.round(targetValue || 10), 6, 14);
      const initialBranches: Day32LungBranch[] = [
        { id: 1, x1: 640, y1: 225, x2: 535, y2: 285, side: 'left', depth: 1, isTip: true, angle: Math.PI * 0.82 },
        { id: 2, x1: 640, y1: 225, x2: 745, y2: 285, side: 'right', depth: 1, isTip: true, angle: Math.PI * 0.18 },
      ];
      return {
        mode: 'day32_lung_tree',
        branches: initialBranches,
        selectedTipId: 1,
        splitsDone: 0,
        splitsRequired: required,
        leftSplits: 0,
        rightSplits: 0,
        pulsePhase: 1.0,
        inGrowthWindow: false,
        splitCooldown: 0,
        invulnTimer: 0,
      };
    }

    case 'day33_liver_forge': {
      const required = clamp(Math.round(targetValue || 10), 6, 14);
      return {
        mode: 'day33_liver_forge',
        siphonX: WORLD_W * 0.5,
        siphonY: WORLD_H * 0.52,
        carryIron: 0,
        carryHeme: 0,
        forgedCount: 0,
        forgedRequired: required,
        pulseCooldown: 0,
        pulseFlash: 0,
        spawnTimer: 0.2,
        invulnTimer: 0,
        droplets: [
          { id: 10, kind: 'iron', x: 520, y: 260, vx: 38, vy: 22, radius: 17 },
          { id: 11, kind: 'heme', x: 760, y: 270, vx: -36, vy: 24, radius: 17 },
          { id: 12, kind: 'iron', x: 560, y: 470, vx: 32, vy: -26, radius: 17 },
          { id: 13, kind: 'heme', x: 720, y: 465, vx: -30, vy: -24, radius: 17 },
        ],
        erythrocytes: [],
      };
    }

    case 'day34_paddle_press': {
      const stages = clamp(Math.round(targetValue || 2), 1, 2);
      return {
        mode: 'day34_paddle_press',
        stage: 1,
        totalStages: stages,
        rollerX: 370,
        pressing: false,
        pressDepth: 0,
        zonesLockedTotal: 0,
        zonesRequiredTotal: stages * 5,
        zones: buildDay34Zones(1),
        invulnTimer: 0,
        stageFlash: 0,
      };
    }

    case 'day35_spine_chain': {
      const required = clamp(Math.round(targetValue || 30), 16, 30);
      const startX = 360;
      const startY = 360;
      const trail: Array<{ x: number; y: number }> = [];
      for (let i = 0; i < 24; i++) {
        trail.push({ x: startX - i * 8, y: startY });
      }
      return {
        mode: 'day35_spine_chain',
        headX: startX,
        headY: startY,
        angle: 0,
        speed: 235,
        pairsCollected: 2,
        pairsRequired: required,
        orbX: 830,
        orbY: 320,
        orbPhase: 0,
        phaseEnergy: 100,
        phaseTimer: 0,
        invulnTimer: 0,
        trail,
      };
    }
  }
}

// ============================================================================
// HUD HELPER GETTERS FOR WEEK 5
// ============================================================================
export function getWeek5Progress(w: Week5CustomGameState): number {
  switch (w.mode) {
    case 'day29_twin_lobe':
      return clamp((w.pumpsCompleted / w.pumpsRequired) * 100, 0, 100);
    case 'day30_fgf_slingshot':
      return clamp((w.hits / w.hitsRequired) * 100, 0, 100);
    case 'day31_lens_focus': {
      const lockedNow = w.rings.filter((r) => r.locked).length;
      const done = (w.stage - 1) * 3 + lockedNow;
      return clamp((done / (w.totalStages * 3)) * 100, 0, 100);
    }
    case 'day32_lung_tree':
      return clamp((w.splitsDone / w.splitsRequired) * 100, 0, 100);
    case 'day33_liver_forge':
      return clamp((w.forgedCount / w.forgedRequired) * 100, 0, 100);
    case 'day34_paddle_press':
      return clamp((w.zonesLockedTotal / w.zonesRequiredTotal) * 100, 0, 100);
    case 'day35_spine_chain':
      return clamp((w.pairsCollected / w.pairsRequired) * 100, 0, 100);
  }
}

export function getWeek5Energy(w: Week5CustomGameState): { ratio: number; label: string } {
  switch (w.mode) {
    case 'day29_twin_lobe':
      return {
        ratio: clamp(1 - Math.abs(w.leftInflation - w.rightInflation) / 40, 0, 1),
        label: w.expectedSide === 'left' ? 'Pump LEFT Lobe (A/Click)' : 'Pump RIGHT Lobe (D/Click)',
      };
    case 'day30_fgf_slingshot':
      return {
        ratio: clamp(1 - w.launchCooldown / 0.34, 0, 1),
        label: `FGF-8 Slingshot (${w.hits}/${w.hitsRequired})`,
      };
    case 'day31_lens_focus':
      return {
        ratio: clamp(w.focusSharpness, 0, 1),
        label: `Optical Focus (${Math.round(w.focusSharpness * 100)}%)`,
      };
    case 'day32_lung_tree':
      return {
        ratio: w.inGrowthWindow ? 1 : 0.45 + 0.35 * Math.cos(w.pulsePhase),
        label: w.inGrowthWindow ? 'Bronchial Split Ready!' : 'Oxygen Pressure',
      };
    case 'day33_liver_forge':
      return {
        ratio: clamp(1 - w.pulseCooldown / 0.55, 0, 1),
        label: `Cargo: ${w.carryIron} Fe · ${w.carryHeme} Heme`,
      };
    case 'day34_paddle_press':
      return {
        ratio: clamp(w.zonesLockedTotal / w.zonesRequiredTotal, 0, 1),
        label: `Hand Plate ${w.stage}/${w.totalStages}`,
      };
    case 'day35_spine_chain':
      return {
        ratio: clamp(w.phaseEnergy / 100, 0, 1),
        label: w.phaseTimer > 0 ? 'Phase Glide Active' : `Somite Spine (${w.pairsCollected}/${w.pairsRequired})`,
      };
  }
}

export function getWeek5PhaseLabel(dayNumber: number, w: Week5CustomGameState): string {
  switch (w.mode) {
    case 'day29_twin_lobe':
      return `Day ${dayNumber} · Twin-Lobe Inflation (${w.pumpsCompleted}/${w.pumpsRequired})`;
    case 'day30_fgf_slingshot':
      return `Day ${dayNumber} · FGF Gradient Slingshot (${w.hits}/${w.hitsRequired} Buds)`;
    case 'day31_lens_focus':
      return `Day ${dayNumber} · Optic Focus Aperture (Eye ${w.stage}/${w.totalStages})`;
    case 'day32_lung_tree':
      return `Day ${dayNumber} · Bronchial Tree Sprouter (${w.splitsDone}/${w.splitsRequired} Splits)`;
    case 'day33_liver_forge':
      return `Day ${dayNumber} · Erythrocyte Forge (${w.forgedCount}/${w.forgedRequired} RBCs)`;
    case 'day34_paddle_press':
      return `Day ${dayNumber} · Hand Paddle Sculptor (Plate ${w.stage}/${w.totalStages})`;
    case 'day35_spine_chain':
      return `Day ${dayNumber} · Spine Chain Collector (${w.pairsCollected}/${w.pairsRequired} Pairs)`;
  }
}

export function getWeek5Objective(w: Week5CustomGameState): string {
  switch (w.mode) {
    case 'day29_twin_lobe':
      return 'Alternate A/Left (or Left Click) and D/Right (or Right Click), or Space, to expand both cerebral hemispheres evenly';
    case 'day30_fgf_slingshot':
      return 'Aim the elastic trajectory arc with Mouse or WASD & press Space/Click to launch FGF-8 packets into both leg buds';
    case 'day31_lens_focus':
      return 'Rotate each crystal lens ring (A/D or Mouse) until its emerald notch aligns with the light axis, then lock with Space/Click';
    case 'day32_lung_tree':
      return 'Select left/right bronchial tips (A/D or Mouse) and tap Space/Click on the emerald oxygen band to sprout balanced lung trees';
    case 'day33_liver_forge':
      return 'Scoop cyan Iron & amber Heme droplets and sweep through either Liver Cord Forge to synthesize 10 newborn red blood cells';
    case 'day34_paddle_press':
      return 'Glide the golden roller (A/D or Mouse) over raised mesenchyme ridges and hold Space/Click to flatten them into the emerald contour';
    case 'day35_spine_chain':
      return 'Steer the dorsal notochord head (WASD or Mouse) to collect golden somite pairs up to 30 segments · Space/Click to Phase Glide';
  }
}

// ============================================================================
// MAIN STEP DISPATCHER FOR WEEK 5
// ============================================================================
export function stepWeek5Game(
  state: SimulationState,
  dt: number,
  input: InputSnapshot,
  out: Week1StepOutput,
  cb: Week1StepCallbacks
): void {
  const w = state.week5;
  if (!w) return;
  switch (w.mode) {
    case 'day29_twin_lobe':
      stepDay29TwinLobe(state, w, dt, input, out, cb);
      break;
    case 'day30_fgf_slingshot':
      stepDay30FgfSlingshot(state, w, dt, input, out, cb);
      break;
    case 'day31_lens_focus':
      stepDay31LensFocus(state, w, dt, input, out, cb);
      break;
    case 'day32_lung_tree':
      stepDay32LungTree(state, w, dt, input, out, cb);
      break;
    case 'day33_liver_forge':
      stepDay33LiverForge(state, w, dt, input, out, cb);
      break;
    case 'day34_paddle_press':
      stepDay34PaddlePress(state, w, dt, input, out, cb);
      break;
    case 'day35_spine_chain':
      stepDay35SpineChain(state, w, dt, input, out, cb);
      break;
  }
}

// ----------------------------------------------------------------------------
// DAY 29: TWIN-LOBE INFLATION MATCH (CEREBRAL HEMISPHERES)
// ----------------------------------------------------------------------------
function stepDay29TwinLobe(
  state: SimulationState,
  w: Day29TwinLobeState,
  dt: number,
  input: InputSnapshot,
  out: Week1StepOutput,
  cb: Week1StepCallbacks
): void {
  w.rhythmPhase += dt * 3.1 * state.daySpeedScale;
  w.pumpCooldown = Math.max(0, w.pumpCooldown - dt);
  w.leftFlash = Math.max(0, w.leftFlash - dt * 2.6);
  w.rightFlash = Math.max(0, w.rightFlash - dt * 2.6);
  w.invulnTimer = Math.max(0, w.invulnTimer - dt);

  let chosenSide: 'left' | 'right' | null = null;
  if (input.leftJustPressed) {
    chosenSide = 'left';
  } else if (input.rightJustPressed) {
    chosenSide = 'right';
  } else if (input.pointerJustPressed) {
    chosenSide = input.pointerX < WORLD_W * 0.5 ? 'left' : 'right';
  } else if (input.actionJustPressed) {
    chosenSide = w.expectedSide;
  }

  if (chosenSide && w.pumpCooldown <= 0) {
    w.pumpCooldown = 0.22;
    const perPump = 92 / (w.pumpsRequired * 0.5);

    if (chosenSide === w.expectedSide) {
      if (chosenSide === 'left') {
        w.leftInflation = clamp(w.leftInflation + perPump, 0, 100);
        w.leftFlash = 1;
        cb.spawnBurst(out.particles, 445, 365, 16, '#C084FC', 'spark', 190, 4.5, 0.45);
      } else {
        w.rightInflation = clamp(w.rightInflation + perPump, 0, 100);
        w.rightFlash = 1;
        cb.spawnBurst(out.particles, 835, 365, 16, '#F472B6', 'spark', 190, 4.5, 0.45);
      }
      w.pumpsCompleted += 1;
      w.expectedSide = w.expectedSide === 'left' ? 'right' : 'left';
      cb.awardScore(state, 160);
      out.sounds.push({ type: 'heartbeat' });
      out.hudDirty = true;

      if (w.pumpsCompleted >= w.pumpsRequired) {
        w.leftInflation = 100;
        w.rightInflation = 100;
        cb.finishChapter(state, out);
        return;
      }
      if (w.pumpsCompleted % 4 === 0) {
        cb.triggerMilestone(
          state,
          `Bilateral Cerebral Expansion Balanced (${w.pumpsCompleted}/${w.pumpsRequired})`,
          out
        );
      }
    } else if (w.invulnTimer <= 0 && state.graceTimer <= 0) {
      const fx = chosenSide === 'left' ? 445 : 835;
      if (cb.applyDamage(state, fx, 365, out, 'Hemisphere Imbalance — Alternate Left & Right Lobes!')) {
        w.invulnTimer = 0.85;
      }
    }
  }
}

// ----------------------------------------------------------------------------
// DAY 30: FGF GRADIENT SLINGSHOT (LOWER LIMB BUDS)
// ----------------------------------------------------------------------------
function stepDay30FgfSlingshot(
  state: SimulationState,
  w: Day30FgfSlingshotState,
  dt: number,
  input: InputSnapshot,
  out: Week1StepOutput,
  cb: Week1StepCallbacks
): void {
  w.launchCooldown = Math.max(0, w.launchCooldown - dt);
  w.cloudPhase += dt * 1.45 * state.daySpeedScale;

  // Keyboard or pointer aiming
  const aimDelta = (input.right ? 1 : 0) - (input.left ? 1 : 0);
  const powerDelta = (input.up ? 1 : 0) - (input.down ? 1 : 0);
  if (aimDelta !== 0) {
    w.aimAngle = clamp(w.aimAngle + aimDelta * 1.65 * dt, -Math.PI + 0.22, -0.22);
  }
  if (powerDelta !== 0) {
    w.aimPower = clamp(w.aimPower + powerDelta * 0.55 * dt, 0.45, 1.0);
  }
  if (input.pointerActive && aimDelta === 0 && powerDelta === 0) {
    const dx = input.pointerX - DAY30_LAUNCH_X;
    const dy = Math.min(-35, input.pointerY - DAY30_LAUNCH_Y);
    w.aimAngle = clamp(Math.atan2(dy, dx), -Math.PI + 0.22, -0.22);
    const dist = Math.hypot(dx, dy);
    w.aimPower = clamp(dist / 420, 0.52, 1.0);
  }

  // Bob caudal limb bud pockets
  for (let i = 0; i < w.pockets.length; i++) {
    const p = w.pockets[i];
    p.bobPhase += dt * (1.3 + i * 0.25) * state.daySpeedScale;
    p.y = p.baseY + Math.sin(p.bobPhase) * 68;
    p.hitFlash = Math.max(0, p.hitFlash - dt * 2.8);
  }

  // Launch FGF-8 morphogen packet
  if ((input.actionJustPressed || input.pointerJustPressed) && w.launchCooldown <= 0 && w.packets.length < 4) {
    w.launchCooldown = 0.34;
    const speed = DAY30_MAX_SPEED * w.aimPower;
    w.packets.push({
      id: state.nextEntityId++,
      x: DAY30_LAUNCH_X,
      y: DAY30_LAUNCH_Y - 12,
      vx: Math.cos(w.aimAngle) * speed,
      vy: Math.sin(w.aimAngle) * speed,
      active: true,
    });
    out.sounds.push({ type: 'hcg' });
    cb.spawnBurst(out.particles, DAY30_LAUNCH_X, DAY30_LAUNCH_Y - 12, 10, '#34D399', 'spark', 150, 4, 0.32);
  }

  // Drifting central inhibitor cloud (deflects packets cleanly without hurting player)
  const cloudX = WORLD_W * 0.5 + Math.sin(w.cloudPhase) * 140;
  const cloudY = 320 + Math.cos(w.cloudPhase * 0.8) * 55;
  const cloudR = 44;

  // Step active packets
  for (let i = w.packets.length - 1; i >= 0; i--) {
    const pkt = w.packets[i];
    pkt.x += pkt.vx * dt;
    pkt.y += pkt.vy * dt;
    pkt.vy += DAY30_GRAVITY * dt;

    // Check inhibitor cloud
    if (Math.hypot(pkt.x - cloudX, pkt.y - cloudY) < cloudR + 10) {
      pkt.active = false;
      out.sounds.push({ type: 'deflect' });
      cb.spawnBurst(out.particles, pkt.x, pkt.y, 10, '#A78BFA', 'spark', 140, 3.5, 0.3);
    }

    // Check limb bud pockets
    if (pkt.active) {
      for (let j = 0; j < w.pockets.length; j++) {
        const pocket = w.pockets[j];
        if (Math.hypot(pkt.x - pocket.x, pkt.y - pocket.y) < pocket.radius + 14) {
          pkt.active = false;
          pocket.hitFlash = 1;
          w.hits += 1;
          // Gently shift pocket x within its flank so each shot feels fresh
          pocket.x =
            pocket.side === 'left'
              ? 185 + ((w.hits * 67) % 190)
              : WORLD_W - 185 - ((w.hits * 73) % 190);
          pocket.baseY = 230 + ((w.hits * 59) % 160);
          cb.awardScore(state, 220);
          out.sounds.push({ type: 'lock' });
          cb.spawnBurst(out.particles, pocket.x, pocket.y, 20, '#34D399', 'spark', 220, 5, 0.48);
          out.hudDirty = true;

          if (w.hits >= w.hitsRequired) {
            cb.finishChapter(state, out);
            return;
          }
          if (w.hits % 2 === 0) {
            cb.triggerMilestone(
              state,
              `Caudal Limb Bud FGF-8 Gradient Boosted (${w.hits}/${w.hitsRequired})`,
              out
            );
          }
          break;
        }
      }
    }

    if (!pkt.active || pkt.x < -30 || pkt.x > WORLD_W + 30 || pkt.y > WORLD_H + 30 || pkt.y < -120) {
      w.packets.splice(i, 1);
    }
  }
}

// ----------------------------------------------------------------------------
// DAY 31: OPTIC FOCUS APERTURE (LENS PLACODES)
// ----------------------------------------------------------------------------
function stepDay31LensFocus(
  state: SimulationState,
  w: Day31LensFocusState,
  dt: number,
  input: InputSnapshot,
  out: Week1StepOutput,
  cb: Week1StepCallbacks
): void {
  const cx = WORLD_W * 0.5;
  const cy = WORLD_H * 0.52;
  w.lockCooldown = Math.max(0, w.lockCooldown - dt);
  w.stageFlash = Math.max(0, w.stageFlash - dt * 2.2);

  // Auto-advance selectedRing if current ring is already locked
  if (w.rings[w.selectedRing]?.locked) {
    const nextUnlocked = w.rings.findIndex((r) => !r.locked);
    if (nextUnlocked >= 0) w.selectedRing = nextUnlocked;
  }

  // Ring selection with W/Up
  if (input.upJustPressed) {
    w.selectedRing = (w.selectedRing + 1) % 3;
  }

  const activeRing = w.rings[w.selectedRing];
  if (activeRing && !activeRing.locked) {
    const rotInput = (input.right ? 1 : 0) - (input.left ? 1 : 0);
    if (rotInput !== 0) {
      activeRing.angle = normalizeAngle(activeRing.angle + rotInput * 1.9 * dt * state.daySpeedScale);
    } else if (input.pointerActive) {
      const targetPointerAngle = Math.atan2(input.pointerY - cy, input.pointerX - cx);
      const diff = normalizeAngle(targetPointerAngle - activeRing.angle);
      activeRing.angle = normalizeAngle(activeRing.angle + diff * Math.min(1, dt * 8));
    }
  }

  // Compute overall focus sharpness across all 3 crystal rings
  let errSum = 0;
  for (let i = 0; i < w.rings.length; i++) {
    errSum += Math.abs(normalizeAngle(w.rings[i].angle - w.rings[i].targetAngle));
  }
  w.focusSharpness = clamp(1 - errSum / (Math.PI * 1.6), 0.08, 1);

  if ((input.actionJustPressed || input.pointerJustPressed) && w.lockCooldown <= 0 && activeRing && !activeRing.locked) {
    w.lockCooldown = 0.25;
    const err = Math.abs(normalizeAngle(activeRing.angle - activeRing.targetAngle));
    if (err < 0.34) {
      activeRing.angle = activeRing.targetAngle;
      activeRing.locked = true;
      cb.awardScore(state, 240);
      out.sounds.push({ type: 'lock' });
      cb.spawnBurst(out.particles, cx + activeRing.radius, cy, 18, '#FDE047', 'spark', 200, 4.5, 0.45);
      out.hudDirty = true;

      const nextUnlocked = w.rings.findIndex((r) => !r.locked);
      if (nextUnlocked >= 0) {
        w.selectedRing = nextUnlocked;
      } else {
        // Completed all 3 lens rings on this optic cup!
        if (w.stage >= w.totalStages) {
          w.focusSharpness = 1;
          cb.finishChapter(state, out);
          return;
        }
        w.stage += 1;
        w.stageFlash = 1;
        w.rings = buildDay31Rings(w.stage);
        w.selectedRing = 0;
        cb.triggerMilestone(state, 'Left Optic Lens Crystallized — Focusing Right Optic Cup!', out);
      }
    } else {
      // Gentle nudge toward alignment if clicked while slightly off
      const step = normalizeAngle(activeRing.targetAngle - activeRing.angle);
      activeRing.angle = normalizeAngle(activeRing.angle + clamp(step, -0.45, 0.45));
      out.sounds.push({ type: 'rotate' });
    }
  }
}

// ----------------------------------------------------------------------------
// DAY 32: FRACTAL TREE SPROUTER (PRIMARY BRONCHIAL LUNG BUDS)
// ----------------------------------------------------------------------------
function stepDay32LungTree(
  state: SimulationState,
  w: Day32LungTreeState,
  dt: number,
  input: InputSnapshot,
  out: Week1StepOutput,
  cb: Week1StepCallbacks
): void {
  w.splitCooldown = Math.max(0, w.splitCooldown - dt);
  w.invulnTimer = Math.max(0, w.invulnTimer - dt);
  w.pulsePhase += dt * (2.2 + w.splitsDone * 0.1) * state.daySpeedScale;
  w.inGrowthWindow = Math.abs(Math.sin(w.pulsePhase)) < 0.38;

  const tips = w.branches.filter((b) => b.isTip);
  if (tips.length === 0) return;

  // Select left or right bronchial tip
  if (input.leftJustPressed) {
    const leftTip = tips.find((b) => b.side === 'left');
    if (leftTip) w.selectedTipId = leftTip.id;
  } else if (input.rightJustPressed) {
    const rightTip = tips.find((b) => b.side === 'right');
    if (rightTip) w.selectedTipId = rightTip.id;
  } else if (input.pointerActive) {
    let closest = tips[0];
    let minD = Infinity;
    for (const t of tips) {
      const d = Math.hypot(t.x2 - input.pointerX, t.y2 - input.pointerY);
      if (d < minD) {
        minD = d;
        closest = t;
      }
    }
    w.selectedTipId = closest.id;
  }

  let selected = tips.find((b) => b.id === w.selectedTipId);
  if (!selected) {
    selected = tips[0];
    w.selectedTipId = selected.id;
  }

  if ((input.actionJustPressed || input.pointerJustPressed) && w.splitCooldown <= 0) {
    w.splitCooldown = 0.34;
    if (w.inGrowthWindow) {
      // Split selected tip into 2 clean daughter bronchioles inside ribcage bounds
      selected.isTip = false;
      const len = Math.max(46, 92 - selected.depth * 14);
      const spread = 0.44;
      const baseAngle = selected.angle;
      const childAngles = [baseAngle - spread, baseAngle + spread];

      for (const ca of childAngles) {
        const nx = clamp(selected.x2 + Math.cos(ca) * len, 185, WORLD_W - 185);
        const ny = clamp(selected.y2 + Math.sin(ca) * len, 210, WORLD_H - 110);
        w.branches.push({
          id: state.nextEntityId++,
          x1: selected.x2,
          y1: selected.y2,
          x2: nx,
          y2: ny,
          side: selected.side,
          depth: selected.depth + 1,
          isTip: true,
          angle: ca,
        });
      }

      w.splitsDone += 1;
      if (selected.side === 'left') w.leftSplits += 1;
      else w.rightSplits += 1;

      cb.awardScore(state, 190);
      out.sounds.push({ type: 'zip' });
      cb.spawnBurst(out.particles, selected.x2, selected.y2, 18, '#34D399', 'spark', 190, 4.5, 0.45);
      out.hudDirty = true;

      if (w.splitsDone >= w.splitsRequired) {
        cb.finishChapter(state, out);
        return;
      }

      // Auto-suggest opposite lung side to encourage symmetric bronchial canopy
      const preferSide = w.leftSplits <= w.rightSplits ? 'left' : 'right';
      const nextTip = w.branches.find((b) => b.isTip && b.side === preferSide) ?? w.branches.find((b) => b.isTip);
      if (nextTip) w.selectedTipId = nextTip.id;

      if (w.splitsDone % 3 === 0) {
        cb.triggerMilestone(
          state,
          `Bronchial Canopy Branching (${w.splitsDone}/${w.splitsRequired})`,
          out
        );
      }
    } else if (w.invulnTimer <= 0 && state.graceTimer <= 0) {
      if (cb.applyDamage(state, selected.x2, selected.y2, out, 'Premature Split — Tap on Emerald Oxygen Band!')) {
        w.invulnTimer = 0.9;
      }
    }
  }
}

// ----------------------------------------------------------------------------
// DAY 33: ERYTHROCYTE FORGE TRIAGE (HEPATIC LIVER CORDS)
// ----------------------------------------------------------------------------
function stepDay33LiverForge(
  state: SimulationState,
  w: Day33LiverForgeState,
  dt: number,
  input: InputSnapshot,
  out: Week1StepOutput,
  cb: Week1StepCallbacks
): void {
  w.pulseCooldown = Math.max(0, w.pulseCooldown - dt);
  w.pulseFlash = Math.max(0, w.pulseFlash - dt * 2.5);
  w.invulnTimer = Math.max(0, w.invulnTimer - dt);

  const speed = 390 * state.daySpeedScale;
  const moveX = (input.right ? 1 : 0) - (input.left ? 1 : 0);
  const moveY = (input.down ? 1 : 0) - (input.up ? 1 : 0);
  if (moveX !== 0 || moveY !== 0) {
    const mag = Math.hypot(moveX, moveY) || 1;
    w.siphonX = clamp(w.siphonX + (moveX / mag) * speed * dt, 100, WORLD_W - 100);
    w.siphonY = clamp(w.siphonY + (moveY / mag) * speed * dt, 110, WORLD_H - 95);
  } else if (input.pointerActive) {
    w.siphonX += (clamp(input.pointerX, 100, WORLD_W - 100) - w.siphonX) * Math.min(1, dt * 15);
    w.siphonY += (clamp(input.pointerY, 110, WORLD_H - 95) - w.siphonY) * Math.min(1, dt * 15);
  }

  // Magnetic hepatic pulse clears nearby violet waste & attracts iron/heme droplets
  if ((input.actionJustPressed || input.pointerJustPressed) && w.pulseCooldown <= 0) {
    w.pulseCooldown = 0.55;
    w.pulseFlash = 1;
    out.sounds.push({ type: 'deflect' });
    cb.spawnBurst(out.particles, w.siphonX, w.siphonY, 16, '#F59E0B', 'spark', 200, 4, 0.4);
    for (let i = w.droplets.length - 1; i >= 0; i--) {
      const d = w.droplets[i];
      const dist = Math.hypot(d.x - w.siphonX, d.y - w.siphonY);
      if (d.kind === 'waste' && dist < 175) {
        cb.spawnBurst(out.particles, d.x, d.y, 12, '#A78BFA', 'spark', 160, 4, 0.32);
        w.droplets.splice(i, 1);
      } else if (d.kind !== 'waste' && dist < 240) {
        const pull = 1 / Math.max(dist, 1);
        d.vx = (w.siphonX - d.x) * pull * 240;
        d.vy = (w.siphonY - d.y) * pull * 240;
      }
    }
  }

  // Spawn fresh iron, heme, and occasional bile-waste droplets
  w.spawnTimer -= dt;
  if (w.spawnTimer <= 0 && w.droplets.length < 11) {
    w.spawnTimer = 0.72 / state.daySpeedScale;
    const ironCount = w.droplets.filter((d) => d.kind === 'iron').length;
    const hemeCount = w.droplets.filter((d) => d.kind === 'heme').length;
    const wasteCount = w.droplets.filter((d) => d.kind === 'waste').length;
    const kind: 'iron' | 'heme' | 'waste' =
      ironCount <= hemeCount && ironCount < 4
        ? 'iron'
        : hemeCount < 4
          ? 'heme'
          : wasteCount < 2 && state.chapterElapsed > 1.2
            ? 'waste'
            : ironCount <= hemeCount
              ? 'iron'
              : 'heme';

    const fromTop = state.nextEntityId % 2 === 0;
    const spawnX = 210 + ((state.nextEntityId * 137) % (WORLD_W - 420));
    const spawnY = fromTop ? 120 : WORLD_H - 105;
    w.droplets.push({
      id: state.nextEntityId++,
      kind,
      x: spawnX,
      y: spawnY,
      vx: (((state.nextEntityId * 53) % 100) - 50) * 1.4,
      vy: (fromTop ? 1 : -1) * (45 + (state.nextEntityId % 35)),
      radius: kind === 'waste' ? 19 : 17,
    });
  }

  // Move droplets & check siphon pickup
  for (let i = w.droplets.length - 1; i >= 0; i--) {
    const d = w.droplets[i];
    d.x += d.vx * dt;
    d.y += d.vy * dt;
    if (d.x < 100 || d.x > WORLD_W - 100) d.vx = -d.vx;
    if (d.y < 110 || d.y > WORLD_H - 95) d.vy = -d.vy;

    const dist = Math.hypot(d.x - w.siphonX, d.y - w.siphonY);
    if (dist < d.radius + 26) {
      if (d.kind === 'iron' && w.carryIron < 2) {
        w.carryIron += 1;
        w.droplets.splice(i, 1);
        out.sounds.push({ type: 'pickup' });
        cb.spawnBurst(out.particles, d.x, d.y, 10, '#38BDF8', 'spark', 150, 3.5, 0.3);
        out.hudDirty = true;
      } else if (d.kind === 'heme' && w.carryHeme < 2) {
        w.carryHeme += 1;
        w.droplets.splice(i, 1);
        out.sounds.push({ type: 'pickup' });
        cb.spawnBurst(out.particles, d.x, d.y, 10, '#FBBF24', 'spark', 150, 3.5, 0.3);
        out.hudDirty = true;
      } else if (d.kind === 'waste' && w.invulnTimer <= 0 && state.graceTimer <= 0) {
        w.droplets.splice(i, 1);
        if (cb.applyDamage(state, w.siphonX, w.siphonY, out, 'Bile Toxin Contact — Pulse Space/Click to Disperse!')) {
          w.invulnTimer = 1.0;
        }
      }
    }
  }

  // Deliver Iron + Heme pairs to either Hepatic Cord Forge to mint newborn Erythrocytes
  if (w.carryIron > 0 && w.carryHeme > 0) {
    for (const forge of DAY33_FORGE_SITES) {
      if (Math.hypot(w.siphonX - forge.x, w.siphonY - forge.y) < 88) {
        const pairs = Math.min(w.carryIron, w.carryHeme);
        w.carryIron -= pairs;
        w.carryHeme -= pairs;
        w.forgedCount += pairs;
        cb.awardScore(state, 200 * pairs);
        out.sounds.push({ type: 'lock' });
        cb.spawnBurst(out.particles, forge.x, forge.y, 20, '#F43F5E', 'spark', 220, 5, 0.48);
        for (let k = 0; k < pairs; k++) {
          w.erythrocytes.push({
            id: state.nextEntityId++,
            x: forge.x,
            y: forge.y,
            vx: (forge.x < WORLD_W * 0.5 ? -1 : 1) * (150 + k * 30),
            vy: -70 - k * 25,
            life: 1.4,
          });
        }
        out.hudDirty = true;

        if (w.forgedCount >= w.forgedRequired) {
          cb.finishChapter(state, out);
          return;
        }
        if (w.forgedCount % 3 === 0) {
          cb.triggerMilestone(
            state,
            `Hepatic Erythrocytes Forged (${w.forgedCount}/${w.forgedRequired})`,
            out
          );
        }
        break;
      }
    }
  }

  // Animate newly forged erythrocytes zooming into bloodstream
  for (let i = w.erythrocytes.length - 1; i >= 0; i--) {
    const rbc = w.erythrocytes[i];
    rbc.x += rbc.vx * dt;
    rbc.y += rbc.vy * dt;
    rbc.life -= dt;
    if (rbc.life <= 0) w.erythrocytes.splice(i, 1);
  }
}

// ----------------------------------------------------------------------------
// DAY 34: PADDLE PRESS SCULPTOR (HAND PLATES FLATTEN)
// ----------------------------------------------------------------------------
function stepDay34PaddlePress(
  state: SimulationState,
  w: Day34PaddlePressState,
  dt: number,
  input: InputSnapshot,
  out: Week1StepOutput,
  cb: Week1StepCallbacks
): void {
  w.invulnTimer = Math.max(0, w.invulnTimer - dt);
  w.stageFlash = Math.max(0, w.stageFlash - dt * 2.2);

  const moveX = (input.right ? 1 : 0) - (input.left ? 1 : 0);
  if (moveX !== 0) {
    w.rollerX = clamp(w.rollerX + moveX * 420 * dt * state.daySpeedScale, 320, 960);
  } else if (input.pointerActive) {
    w.rollerX += (clamp(input.pointerX, 320, 960) - w.rollerX) * Math.min(1, dt * 16);
  }

  w.pressing = input.actionHeld || input.actionJustPressed || input.pointerJustPressed;
  w.pressDepth += ((w.pressing ? 1 : 0) - w.pressDepth) * Math.min(1, dt * 16);

  if (w.pressing) {
    // Find nearest unlocked zone beneath the compression roller
    let targetZone: Day34PaddleZone | null = null;
    let bestDist = Infinity;
    for (const z of w.zones) {
      const d = Math.abs(z.x - w.rollerX);
      if (d < bestDist && d < 82) {
        bestDist = d;
        targetZone = z;
      }
    }

    if (targetZone && !targetZone.locked) {
      const compressStep = input.actionJustPressed || input.pointerJustPressed ? 0.14 : 0.42 * dt * state.daySpeedScale;
      targetZone.thickness = Math.max(0.45, targetZone.thickness - compressStep);

      if (targetZone.thickness <= 0.54) {
        targetZone.thickness = 0.50;
        targetZone.locked = true;
        w.zonesLockedTotal += 1;
        cb.awardScore(state, 200);
        out.sounds.push({ type: 'lock' });
        cb.spawnBurst(out.particles, targetZone.x, 420, 18, '#34D399', 'spark', 190, 4.5, 0.45);
        out.hudDirty = true;

        if (w.zones.every((z) => z.locked)) {
          if (w.stage >= w.totalStages) {
            cb.finishChapter(state, out);
            return;
          }
          w.stage += 1;
          w.stageFlash = 1;
          w.zones = buildDay34Zones(w.stage);
          cb.triggerMilestone(state, 'Left Hand Plate Sculpted — Flattening Right Hand Plate!', out);
        }
      } else if (input.actionJustPressed || input.pointerJustPressed) {
        out.sounds.push({ type: 'rotate' });
        cb.spawnBurst(out.particles, targetZone.x, 385, 8, '#FCD34D', 'spark', 130, 3.5, 0.28);
      }
    }
  }
}

// ----------------------------------------------------------------------------
// DAY 35: SPINE CHAIN COLLECTOR (30 SOMITE PAIRS — SNAKE ARCADE)
// ----------------------------------------------------------------------------
function stepDay35SpineChain(
  state: SimulationState,
  w: Day35SpineChainState,
  dt: number,
  input: InputSnapshot,
  out: Week1StepOutput,
  cb: Week1StepCallbacks
): void {
  w.invulnTimer = Math.max(0, w.invulnTimer - dt);
  w.orbPhase += dt * 4.2;

  if (w.phaseTimer > 0) {
    w.phaseTimer = Math.max(0, w.phaseTimer - dt);
  } else {
    w.phaseEnergy = Math.min(100, w.phaseEnergy + 22 * dt);
  }

  if ((input.actionJustPressed || input.pointerJustPressed) && w.phaseEnergy >= 35 && w.phaseTimer <= 0) {
    w.phaseEnergy = Math.max(0, w.phaseEnergy - 38);
    w.phaseTimer = 1.1;
    out.sounds.push({ type: 'surge' });
    cb.spawnBurst(out.particles, w.headX, w.headY, 14, '#67E8F9', 'spark', 180, 4, 0.35);
    out.hudDirty = true;
  }

  // Smooth steering via WASD/Arrows or Mouse heading
  const moveX = (input.right ? 1 : 0) - (input.left ? 1 : 0);
  const moveY = (input.down ? 1 : 0) - (input.up ? 1 : 0);
  let targetAngle = w.angle;
  if (moveX !== 0 || moveY !== 0) {
    targetAngle = Math.atan2(moveY, moveX);
  } else if (input.pointerActive) {
    const dx = input.pointerX - w.headX;
    const dy = input.pointerY - w.headY;
    if (Math.hypot(dx, dy) > 22) {
      targetAngle = Math.atan2(dy, dx);
    }
  }

  const turnDiff = normalizeAngle(targetAngle - w.angle);
  const maxTurn = 5.4 * dt;
  w.angle = normalizeAngle(w.angle + clamp(turnDiff, -maxTurn, maxTurn));

  const currentSpeed = (w.phaseTimer > 0 ? 320 : w.speed) * state.daySpeedScale;
  w.headX += Math.cos(w.angle) * currentSpeed * dt;
  w.headY += Math.sin(w.angle) * currentSpeed * dt;

  // Bounce safely off outer mesoderm walls
  let hitWall = false;
  if (w.headX < DAY35_BOUNDS.minX) {
    w.headX = DAY35_BOUNDS.minX;
    w.angle = normalizeAngle(Math.PI - w.angle);
    hitWall = true;
  } else if (w.headX > DAY35_BOUNDS.maxX) {
    w.headX = DAY35_BOUNDS.maxX;
    w.angle = normalizeAngle(Math.PI - w.angle);
    hitWall = true;
  }
  if (w.headY < DAY35_BOUNDS.minY) {
    w.headY = DAY35_BOUNDS.minY;
    w.angle = normalizeAngle(-w.angle);
    hitWall = true;
  } else if (w.headY > DAY35_BOUNDS.maxY) {
    w.headY = DAY35_BOUNDS.maxY;
    w.angle = normalizeAngle(-w.angle);
    hitWall = true;
  }
  if (hitWall && w.phaseTimer <= 0 && w.invulnTimer <= 0 && state.graceTimer <= 0) {
    if (cb.applyDamage(state, w.headX, w.headY, out, 'Mesoderm Boundary Grazing — Steer Inside Somite Arena!')) {
      w.invulnTimer = 1.0;
    }
  }

  // Record smooth trail points at ~8px spacing
  const first = w.trail[0];
  if (!first || Math.hypot(w.headX - first.x, w.headY - first.y) >= 7.5) {
    w.trail.unshift({ x: w.headX, y: w.headY });
  }
  const desiredTrailLen = 14 + w.pairsCollected * 3;
  while (w.trail.length > desiredTrailLen) {
    w.trail.pop();
  }

  // Self-collision check (skip neck segments 0..16, ignore during Phase Glide or grace)
  if (w.phaseTimer <= 0 && w.invulnTimer <= 0 && state.graceTimer <= 0) {
    for (let i = 18; i < w.trail.length; i += 2) {
      const pt = w.trail[i];
      if (Math.hypot(w.headX - pt.x, w.headY - pt.y) < 16) {
        if (cb.applyDamage(state, w.headX, w.headY, out, 'Spine Self-Coil — Use Space/Click Phase Glide!')) {
          w.invulnTimer = 1.1;
          w.phaseTimer = 0.65;
        }
        break;
      }
    }
  }

  // Check golden somite pair pickup
  if (Math.hypot(w.headX - w.orbX, w.headY - w.orbY) < 34) {
    w.pairsCollected = Math.min(w.pairsRequired, w.pairsCollected + 2);
    w.phaseEnergy = Math.min(100, w.phaseEnergy + 20);
    cb.awardScore(state, 180);
    out.sounds.push({ type: 'pickup' });
    cb.spawnBurst(out.particles, w.orbX, w.orbY, 18, '#FDE047', 'spark', 210, 4.5, 0.45);
    out.hudDirty = true;

    if (w.pairsCollected >= w.pairsRequired) {
      cb.finishChapter(state, out);
      return;
    }

    // Spawn next somite pair orb away from current head
    const seed = state.nextEntityId++ * 193 + w.pairsCollected * 71;
    let nextX = DAY35_BOUNDS.minX + 90 + (seed % (DAY35_BOUNDS.maxX - DAY35_BOUNDS.minX - 180));
    let nextY = DAY35_BOUNDS.minY + 75 + ((seed * 3) % (DAY35_BOUNDS.maxY - DAY35_BOUNDS.minY - 150));
    if (Math.hypot(nextX - w.headX, nextY - w.headY) < 180) {
      nextX = w.headX < WORLD_W * 0.5 ? WORLD_W - 240 : 240;
      nextY = w.headY < WORLD_H * 0.5 ? WORLD_H - 190 : 195;
    }
    w.orbX = nextX;
    w.orbY = nextY;

    if (w.pairsCollected % 6 === 0) {
      cb.triggerMilestone(
        state,
        `${w.pairsCollected} Paired Vertebral Somites Established!`,
        out
      );
    }
  }
}
