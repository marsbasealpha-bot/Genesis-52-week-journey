import { WORLD_H, WORLD_W } from './chapters';
import type {
  Day36FourValvesState,
  Day37MelaninMosaicState,
  Day37PigmentCell,
  Day38EarHillocksState,
  Day39FacialMergeState,
  Day40NeuronNode,
  Day40SynapseChainState,
  Day41DigitalRay,
  Day41RayTracerState,
  Day42JointPendulumState,
  InputSnapshot,
  SimulationState,
  Week6CustomGameState,
} from './types';
import type { Week1StepCallbacks, Week1StepOutput } from './week1Games';

export type Week6BespokeMode =
  | 'day36_four_valves'
  | 'day37_melanin_mosaic'
  | 'day38_ear_hillocks'
  | 'day39_facial_merge'
  | 'day40_synapse_chain'
  | 'day41_ray_tracer'
  | 'day42_joint_pendulum';

export function isWeek6BespokeMode(mode: string): mode is Week6BespokeMode {
  return (
    mode === 'day36_four_valves' ||
    mode === 'day37_melanin_mosaic' ||
    mode === 'day38_ear_hillocks' ||
    mode === 'day39_facial_merge' ||
    mode === 'day40_synapse_chain' ||
    mode === 'day41_ray_tracer' ||
    mode === 'day42_joint_pendulum'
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

// Shared valve geometry for Day 36
export const DAY36_VALVES = [
  { index: 0, label: 'Tricuspid', startX: 350, startY: 225, gateX: 525, gateY: 315, keyHint: 'A' },
  { index: 1, label: 'Pulmonary', startX: 350, startY: 505, gateX: 525, gateY: 425, keyHint: 'W' },
  { index: 2, label: 'Mitral', startX: 930, startY: 225, gateX: 755, gateY: 315, keyHint: 'D' },
  { index: 3, label: 'Aortic', startX: 930, startY: 505, gateX: 755, gateY: 425, keyHint: 'SPACE' },
] as const;

export const DAY39_LAYER_LABELS = [
  'Nasal Bridge',
  'Left & Right Nostrils',
  'Medial Nasal Seam',
  'Philtrum Groove',
  'Upper Lip Margin',
  'Palatal Arch',
] as const;

function buildDay37Cells(): Day37PigmentCell[] {
  const cells: Day37PigmentCell[] = [];
  const cols = 6;
  const rows = 3;
  const spacingX = 114;
  const spacingY = 104;
  const startX = WORLD_W * 0.5 - ((cols - 1) * spacingX) * 0.5;
  const startY = 265;
  let id = 1;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const offsetX = r % 2 === 1 ? 26 : -26;
      cells.push({
        id: id++,
        col: c,
        row: r,
        x: startX + c * spacingX + offsetX,
        y: startY + r * spacingY,
        shaded: false,
        shadeAnim: 0,
      });
    }
  }
  return cells;
}

function buildDay40Circuit(stage: number): Day40NeuronNode[] {
  const pts =
    stage === 1
      ? [
          { label: 'Brainstem', x: 230, y: 365 },
          { label: 'Cervical C1', x: 405, y: 245 },
          { label: 'Motor Relay', x: 580, y: 375 },
          { label: 'Dorsal Horn', x: 745, y: 235 },
          { label: 'Spinal Arc', x: 905, y: 385 },
          { label: 'Limb Muscle', x: 1055, y: 325 },
        ]
      : [
          { label: 'Pons Core', x: 225, y: 280 },
          { label: 'Medulla', x: 390, y: 465 },
          { label: 'Thoracic T2', x: 565, y: 265 },
          { label: 'Interneuron', x: 740, y: 465 },
          { label: 'Ventral Root', x: 905, y: 270 },
          { label: 'Reflex Fiber', x: 1055, y: 395 },
        ];

  const nodes: Day40NeuronNode[] = [];
  for (let i = 0; i < pts.length; i++) {
    const next = pts[i + 1];
    const targetAngle = next ? Math.atan2(next.y - pts[i].y, next.x - pts[i].x) : 0;
    const isLast = i === pts.length - 1;
    // Start misaligned by 1 or 2 quarter turns for all non-terminal relay nodes
    const misalign = isLast ? 0 : ((i + stage) % 2 === 0 ? Math.PI * 0.5 : -Math.PI * 0.5);
    nodes.push({
      id: i + 1,
      label: pts[i].label,
      x: pts[i].x,
      y: pts[i].y,
      angle: normalizeAngle(targetAngle + misalign),
      targetAngle,
      aligned: isLast,
      fired: false,
      fireFlash: 0,
    });
  }
  return nodes;
}

function buildDay41Rays(): Day41DigitalRay[] {
  const palmX = WORLD_W * 0.5;
  const palmY = 535;
  const defs = [
    { label: 'Thumb Ray', angle: -Math.PI * 0.78, len: 215 },
    { label: 'Index Ray', angle: -Math.PI * 0.62, len: 285 },
    { label: 'Middle Ray', angle: -Math.PI * 0.50, len: 310 },
    { label: 'Ring Ray', angle: -Math.PI * 0.38, len: 285 },
    { label: 'Pinky Ray', angle: -Math.PI * 0.24, len: 230 },
  ];

  return defs.map((d, idx) => {
    const nodes = [];
    for (let k = 1; k <= 5; k++) {
      const frac = 0.24 + (k / 5) * 0.76;
      nodes.push({
        x: palmX + Math.cos(d.angle) * d.len * frac,
        y: palmY + Math.sin(d.angle) * d.len * frac,
        condensed: false,
      });
    }
    return {
      index: idx,
      label: d.label,
      nodes,
      completed: false,
    };
  });
}

// ============================================================================
// INITIAL STATE FACTORIES FOR WEEK 6 (DAYS 36–42)
// ============================================================================
export function createWeek6GameState(mode: Week6BespokeMode, targetValue: number): Week6CustomGameState {
  switch (mode) {
    case 'day36_four_valves': {
      const required = clamp(Math.round(targetValue || 12), 8, 16);
      return {
        mode: 'day36_four_valves',
        selectedValve: 0,
        routedCount: 0,
        routedRequired: required,
        spawnTimer: 0.4,
        valveFlash: [0, 0, 0, 0],
        invulnTimer: 0,
        pulses: [],
      };
    }

    case 'day37_melanin_mosaic': {
      const cells = buildDay37Cells();
      return {
        mode: 'day37_melanin_mosaic',
        cursorX: WORLD_W * 0.5,
        cursorY: 365,
        shadedCount: 0,
        totalCells: cells.length,
        pulseCooldown: 0,
        pulseFlash: 0,
        glareTimer: 4.5,
        cells,
      };
    }

    case 'day38_ear_hillocks': {
      const cx = WORLD_W * 0.5;
      const cy = 368;
      const pieces = [
        { id: 1, label: '1 · Tragus', x: 245, y: 245, targetX: cx - 72, targetY: cy + 28, angle: 0.5, targetAngle: 0, radius: 34, locked: false },
        { id: 2, label: '2 · Helical Crus', x: 230, y: 395, targetX: cx - 58, targetY: cy - 68, angle: -0.6, targetAngle: 0, radius: 34, locked: false },
        { id: 3, label: '3 · Helix Crest', x: 280, y: 525, targetX: cx + 22, targetY: cy - 115, angle: 0.8, targetAngle: 0, radius: 36, locked: false },
        { id: 4, label: '4 · Antihelix', x: 1020, y: 245, targetX: cx + 92, targetY: cy - 42, angle: -0.7, targetAngle: 0, radius: 36, locked: false },
        { id: 5, label: '5 · Antitragus', x: 1035, y: 395, targetX: cx + 72, targetY: cy + 56, angle: 0.6, targetAngle: 0, radius: 34, locked: false },
        { id: 6, label: '6 · Ear Lobule', x: 990, y: 525, targetX: cx - 4, targetY: cy + 112, angle: -0.5, targetAngle: 0, radius: 36, locked: false },
      ];
      return {
        mode: 'day38_ear_hillocks',
        cursorX: 260,
        cursorY: 260,
        activeIndex: 0,
        lockedCount: 0,
        pulseCooldown: 0,
        pieces,
      };
    }

    case 'day39_facial_merge': {
      const required = clamp(Math.round(targetValue || 6), 4, 6);
      return {
        mode: 'day39_facial_merge',
        layer: 0,
        layersRequired: required,
        phase: 1.0,
        gap: 0.84,
        inMergeWindow: false,
        mergeCooldown: 0,
        mergeFlash: 0,
        invulnTimer: 0,
      };
    }

    case 'day40_synapse_chain': {
      const stages = clamp(Math.round(targetValue || 2), 1, 2);
      return {
        mode: 'day40_synapse_chain',
        stage: 1,
        totalStages: stages,
        selectedIndex: 0,
        nodes: buildDay40Circuit(1),
        cascadeActive: false,
        cascadeIndex: 0,
        cascadeTimer: 0,
        actionCooldown: 0,
      };
    }

    case 'day41_ray_tracer': {
      const rays = buildDay41Rays();
      return {
        mode: 'day41_ray_tracer',
        cursorX: WORLD_W * 0.5,
        cursorY: 470,
        activeRayIndex: 0,
        raysCompleted: 0,
        totalRays: rays.length,
        beamPulse: 0,
        rays,
      };
    }

    case 'day42_joint_pendulum': {
      const required = clamp(Math.round(targetValue || 8), 6, 12);
      return {
        mode: 'day42_joint_pendulum',
        swingPhase: 1.1,
        leftAngle: 0.9,
        rightAngle: -0.9,
        inTargetArc: false,
        flexionsDone: 0,
        flexionsRequired: required,
        flexCooldown: 0,
        flexFlash: 0,
        invulnTimer: 0,
      };
    }
  }
}

// ============================================================================
// HUD HELPER GETTERS FOR WEEK 6
// ============================================================================
export function getWeek6Progress(w: Week6CustomGameState): number {
  switch (w.mode) {
    case 'day36_four_valves':
      return clamp((w.routedCount / w.routedRequired) * 100, 0, 100);
    case 'day37_melanin_mosaic':
      return clamp((w.shadedCount / w.totalCells) * 100, 0, 100);
    case 'day38_ear_hillocks':
      return clamp((w.lockedCount / w.pieces.length) * 100, 0, 100);
    case 'day39_facial_merge':
      return clamp((w.layer / w.layersRequired) * 100, 0, 100);
    case 'day40_synapse_chain': {
      const alignedNow = w.nodes.filter((n) => n.aligned).length - 1;
      const perStage = Math.max(1, w.nodes.length - 1);
      const done = (w.stage - 1) * perStage + (w.cascadeActive ? perStage : alignedNow);
      return clamp((done / (w.totalStages * perStage)) * 100, 0, 100);
    }
    case 'day41_ray_tracer': {
      let condensed = 0;
      let total = 0;
      for (const r of w.rays) {
        for (const n of r.nodes) {
          total += 1;
          if (n.condensed) condensed += 1;
        }
      }
      return clamp((condensed / Math.max(1, total)) * 100, 0, 100);
    }
    case 'day42_joint_pendulum':
      return clamp((w.flexionsDone / w.flexionsRequired) * 100, 0, 100);
  }
}

export function getWeek6Energy(w: Week6CustomGameState): { ratio: number; label: string } {
  switch (w.mode) {
    case 'day36_four_valves':
      return {
        ratio: clamp(w.routedCount / w.routedRequired, 0, 1),
        label: `Valves Routed (${w.routedCount}/${w.routedRequired})`,
      };
    case 'day37_melanin_mosaic':
      return {
        ratio: clamp(1 - w.pulseCooldown / 0.28, 0, 1),
        label: `Melanin Shield (${w.shadedCount}/${w.totalCells})`,
      };
    case 'day38_ear_hillocks':
      return {
        ratio: clamp(w.lockedCount / w.pieces.length, 0, 1),
        label: `Ear Hillocks (${w.lockedCount}/${w.pieces.length})`,
      };
    case 'day39_facial_merge':
      return {
        ratio: clamp(1 - w.gap, 0, 1),
        label: w.inMergeWindow ? 'Midline Seam Ready!' : 'Prominences Converging',
      };
    case 'day40_synapse_chain': {
      const aligned = w.nodes.filter((n) => n.aligned).length;
      return {
        ratio: clamp(aligned / w.nodes.length, 0, 1),
        label: w.cascadeActive ? 'Brainwave Cascading!' : `Axons Linked (${aligned}/${w.nodes.length})`,
      };
    }
    case 'day41_ray_tracer':
      return {
        ratio: clamp(w.raysCompleted / w.totalRays, 0, 1),
        label: `Cartilage Rays (${w.raysCompleted}/${w.totalRays})`,
      };
    case 'day42_joint_pendulum':
      return {
        ratio: w.inTargetArc ? 1 : clamp(1 - Math.abs(Math.sin(w.swingPhase)), 0, 1),
        label: w.inTargetArc ? 'Flex Over Heart Now!' : 'Forelimb Pendulum',
      };
  }
}

export function getWeek6PhaseLabel(dayNumber: number, w: Week6CustomGameState): string {
  switch (w.mode) {
    case 'day36_four_valves':
      return `Day ${dayNumber} · Four-Valve Flow Controller (${w.routedCount}/${w.routedRequired})`;
    case 'day37_melanin_mosaic':
      return `Day ${dayNumber} · Melanin Mosaic Fill (${w.shadedCount}/${w.totalCells} Cells)`;
    case 'day38_ear_hillocks':
      return `Day ${dayNumber} · Six-Hillock Ear Tangram (${w.lockedCount}/${w.pieces.length})`;
    case 'day39_facial_merge':
      return `Day ${dayNumber} · Facial Arch Bridge-Merge (${w.layer}/${w.layersRequired})`;
    case 'day40_synapse_chain':
      return `Day ${dayNumber} · Synapse Chain Reaction (Arc ${w.stage}/${w.totalStages})`;
    case 'day41_ray_tracer':
      return `Day ${dayNumber} · Cartilage Ray Tracer (${w.raysCompleted}/${w.totalRays} Rays)`;
    case 'day42_joint_pendulum':
      return `Day ${dayNumber} · Joint Hinge Pendulum (${w.flexionsDone}/${w.flexionsRequired})`;
  }
}

export function getWeek6Objective(w: Week6CustomGameState): string {
  switch (w.mode) {
    case 'day36_four_valves':
      return 'Tap Space (or A/W/D/Click the active valve) as each blood pulse enters the emerald septal gate';
    case 'day37_melanin_mosaic':
      return 'Guide your pigment brush (WASD or Mouse) and pulse Space/Click to flood protective melanin across all 18 retinal cells';
    case 'day38_ear_hillocks':
      return 'Move the sculpting wand over each auricular hillock & hold/tap Space/Click to snap all 6 into the outer ear arch';
    case 'day39_facial_merge':
      return 'Press Space or Click right as the left & right facial prominences meet cleanly inside the emerald midline seam';
    case 'day40_synapse_chain':
      return 'Click neurons (or A/D + Space) to aim every axon bridge into the next neuron and spark a full-chain reflex wave';
    case 'day41_ray_tracer':
      return 'Sweep the chondrocyte beam along all 5 radiating hand-plate rays (WASD or Mouse) to condense pearlescent finger rods';
    case 'day42_joint_pendulum':
      return 'Tap Space or Click as the swinging embryonic forearms cross the emerald thoracic arc over the beating heart';
  }
}

// ============================================================================
// MAIN STEP DISPATCHER FOR WEEK 6
// ============================================================================
export function stepWeek6Game(
  state: SimulationState,
  dt: number,
  input: InputSnapshot,
  out: Week1StepOutput,
  cb: Week1StepCallbacks
): void {
  const w = state.week6;
  if (!w) return;
  switch (w.mode) {
    case 'day36_four_valves':
      stepDay36FourValves(state, w, dt, input, out, cb);
      break;
    case 'day37_melanin_mosaic':
      stepDay37MelaninMosaic(state, w, dt, input, out, cb);
      break;
    case 'day38_ear_hillocks':
      stepDay38EarHillocks(state, w, dt, input, out, cb);
      break;
    case 'day39_facial_merge':
      stepDay39FacialMerge(state, w, dt, input, out, cb);
      break;
    case 'day40_synapse_chain':
      stepDay40SynapseChain(state, w, dt, input, out, cb);
      break;
    case 'day41_ray_tracer':
      stepDay41RayTracer(state, w, dt, input, out, cb);
      break;
    case 'day42_joint_pendulum':
      stepDay42JointPendulum(state, w, dt, input, out, cb);
      break;
  }
}

// ----------------------------------------------------------------------------
// DAY 36: FOUR-VALVE FLOW CONTROLLER (4-CHAMBER SEPTATION)
// ----------------------------------------------------------------------------
function stepDay36FourValves(
  state: SimulationState,
  w: Day36FourValvesState,
  dt: number,
  input: InputSnapshot,
  out: Week1StepOutput,
  cb: Week1StepCallbacks
): void {
  w.invulnTimer = Math.max(0, w.invulnTimer - dt);
  for (let i = 0; i < 4; i++) {
    w.valveFlash[i] = Math.max(0, w.valveFlash[i] - dt * 3.2);
  }

  // Hover nearest valve with mouse
  if (input.pointerActive) {
    let best = 0;
    let bestD = Infinity;
    for (const v of DAY36_VALVES) {
      const d = Math.hypot(v.gateX - input.pointerX, v.gateY - input.pointerY);
      if (d < bestD) {
        bestD = d;
        best = v.index;
      }
    }
    w.selectedValve = best;
  }

  // Spawn sequential 4-chamber blood pulses (Tricuspid -> Pulmonary -> Mitral -> Aortic)
  w.spawnTimer -= dt;
  if (w.spawnTimer <= 0 && w.pulses.length < 3) {
    w.spawnTimer = 1.05 / state.daySpeedScale;
    const valveIndex = (w.routedCount + w.pulses.length) % 4;
    w.pulses.push({
      id: state.nextEntityId++,
      valveIndex,
      progress: 0,
      speed: 0.48 * state.daySpeedScale,
      oxygenated: valveIndex >= 2,
      routed: false,
      missed: false,
    });
  }

  // Determine triggered valve(s)
  const triggered: number[] = [];
  if (input.leftJustPressed) triggered.push(0);
  if (input.upJustPressed) triggered.push(1);
  if (input.rightJustPressed) triggered.push(2);
  if (input.pointerJustPressed) {
    // Allow clicking directly on whichever valve has a pulse near gate, or selected valve
    let match = w.selectedValve;
    for (const p of w.pulses) {
      if (!p.routed && !p.missed && p.progress >= 0.72 && p.progress <= 1.08) {
        const v = DAY36_VALVES[p.valveIndex];
        if (Math.hypot(v.gateX - input.pointerX, v.gateY - input.pointerY) < 150) {
          match = p.valveIndex;
          break;
        }
      }
    }
    triggered.push(match);
  } else if (input.actionJustPressed) {
    // Space triggers whichever valve currently has a pulse in the emerald window
    let bestValve = w.selectedValve;
    let bestErr = Infinity;
    for (const p of w.pulses) {
      if (!p.routed && !p.missed) {
        const err = Math.abs(p.progress - 0.92);
        if (err < 0.22 && err < bestErr) {
          bestErr = err;
          bestValve = p.valveIndex;
        }
      }
    }
    triggered.push(bestValve);
  }

  for (const vi of triggered) {
    w.selectedValve = vi;
    w.valveFlash[vi] = 1;
    let routedOne = false;
    for (const p of w.pulses) {
      if (!p.routed && !p.missed && p.valveIndex === vi && p.progress >= 0.72 && p.progress <= 1.08) {
        p.routed = true;
        routedOne = true;
        w.routedCount += 1;
        const v = DAY36_VALVES[vi];
        cb.awardScore(state, 180);
        out.sounds.push({ type: 'heartbeat' });
        cb.spawnBurst(out.particles, v.gateX, v.gateY, 18, p.oxygenated ? '#F43F5E' : '#38BDF8', 'spark', 200, 4.5, 0.45);
        out.hudDirty = true;

        if (w.routedCount >= w.routedRequired) {
          cb.finishChapter(state, out);
          return;
        }
        if (w.routedCount % 4 === 0) {
          cb.triggerMilestone(state, `4-Chamber Cardiac Cycle Complete (${w.routedCount}/${w.routedRequired})`, out);
        }
        break;
      }
    }
    if (!routedOne) {
      out.sounds.push({ type: 'rotate' });
    }
  }

  // Advance pulses
  for (let i = w.pulses.length - 1; i >= 0; i--) {
    const p = w.pulses[i];
    if (p.routed) {
      w.pulses.splice(i, 1);
      continue;
    }
    p.progress += p.speed * dt;
    if (p.progress > 1.12 && !p.missed) {
      p.missed = true;
      const v = DAY36_VALVES[p.valveIndex];
      if (w.invulnTimer <= 0 && state.graceTimer <= 0) {
        if (cb.applyDamage(state, v.gateX, v.gateY, out, 'Septal Backflow — Open Valve on Emerald Pulse!')) {
          w.invulnTimer = 1.0;
        }
      }
    }
    if (p.progress > 1.3) {
      w.pulses.splice(i, 1);
    }
  }
}

// ----------------------------------------------------------------------------
// DAY 37: MELANIN MOSAIC FLOOD-FILL (RETINAL PIGMENT)
// ----------------------------------------------------------------------------
function stepDay37MelaninMosaic(
  state: SimulationState,
  w: Day37MelaninMosaicState,
  dt: number,
  input: InputSnapshot,
  out: Week1StepOutput,
  cb: Week1StepCallbacks
): void {
  w.pulseCooldown = Math.max(0, w.pulseCooldown - dt);
  w.pulseFlash = Math.max(0, w.pulseFlash - dt * 2.8);

  const speed = 400 * state.daySpeedScale;
  const moveX = (input.right ? 1 : 0) - (input.left ? 1 : 0);
  const moveY = (input.down ? 1 : 0) - (input.up ? 1 : 0);
  if (moveX !== 0 || moveY !== 0) {
    const mag = Math.hypot(moveX, moveY) || 1;
    w.cursorX = clamp(w.cursorX + (moveX / mag) * speed * dt, 180, WORLD_W - 180);
    w.cursorY = clamp(w.cursorY + (moveY / mag) * speed * dt, 160, WORLD_H - 120);
  } else if (input.pointerActive) {
    w.cursorX += (clamp(input.pointerX, 180, WORLD_W - 180) - w.cursorX) * Math.min(1, dt * 16);
    w.cursorY += (clamp(input.pointerY, 160, WORLD_H - 120) - w.cursorY) * Math.min(1, dt * 16);
  }

  for (const c of w.cells) {
    if (c.shaded && c.shadeAnim < 1) {
      c.shadeAnim = Math.min(1, c.shadeAnim + dt * 4.5);
    }
  }

  // Pulse to flood-fill melanin into the targeted epithelial cell + up to 2 adjacent unshaded cells
  if ((input.actionJustPressed || input.pointerJustPressed) && w.pulseCooldown <= 0) {
    w.pulseCooldown = 0.28;
    w.pulseFlash = 1;

    let nearest = w.cells[0];
    let bestD = Infinity;
    for (const c of w.cells) {
      const d = Math.hypot(c.x - w.cursorX, c.y - w.cursorY);
      if (d < bestD) {
        bestD = d;
        nearest = c;
      }
    }

    let filled = 0;
    if (bestD < 145) {
      const candidates = w.cells
        .filter((c) => !c.shaded && Math.hypot(c.x - nearest.x, c.y - nearest.y) < 138)
        .sort((a, b) => Math.hypot(a.x - nearest.x, a.y - nearest.y) - Math.hypot(b.x - nearest.x, b.y - nearest.y))
        .slice(0, 3);

      for (const c of candidates) {
        c.shaded = true;
        c.shadeAnim = 0.25;
        filled += 1;
        cb.spawnBurst(out.particles, c.x, c.y, 12, '#F59E0B', 'spark', 150, 4, 0.36);
      }
    }

    if (filled > 0) {
      w.shadedCount = w.cells.filter((c) => c.shaded).length;
      cb.awardScore(state, 110 * filled);
      out.sounds.push({ type: 'sculpt' });
      out.hudDirty = true;

      if (w.shadedCount >= w.totalCells) {
        cb.finishChapter(state, out);
        return;
      }
      if (w.shadedCount >= 9 && w.shadedCount - filled < 9) {
        cb.triggerMilestone(state, 'Retinal Epithelium Half-Pigmented — Shield Remaining Cells!', out);
      }
    } else {
      out.sounds.push({ type: 'rotate' });
    }
  }
}

// ----------------------------------------------------------------------------
// DAY 38: SIX-HILLOCK TANGRAM FIT (EXTERNAL EAR HILLOCKS)
// ----------------------------------------------------------------------------
function stepDay38EarHillocks(
  state: SimulationState,
  w: Day38EarHillocksState,
  dt: number,
  input: InputSnapshot,
  out: Week1StepOutput,
  cb: Week1StepCallbacks
): void {
  w.pulseCooldown = Math.max(0, w.pulseCooldown - dt);

  const speed = 390 * state.daySpeedScale;
  const moveX = (input.right ? 1 : 0) - (input.left ? 1 : 0);
  const moveY = (input.down ? 1 : 0) - (input.up ? 1 : 0);
  if (moveX !== 0 || moveY !== 0) {
    const mag = Math.hypot(moveX, moveY) || 1;
    w.cursorX = clamp(w.cursorX + (moveX / mag) * speed * dt, 130, WORLD_W - 130);
    w.cursorY = clamp(w.cursorY + (moveY / mag) * speed * dt, 125, WORLD_H - 95);
  } else if (input.pointerActive) {
    w.cursorX += (clamp(input.pointerX, 130, WORLD_W - 130) - w.cursorX) * Math.min(1, dt * 16);
    w.cursorY += (clamp(input.pointerY, 125, WORLD_H - 95) - w.cursorY) * Math.min(1, dt * 16);
  }

  // Sticky active piece selection while sculpting so neighboring hillocks never steal focus mid-snap
  let bestIdx = -1;
  let bestDist = Infinity;
  const prev = w.activeIndex >= 0 ? w.pieces[w.activeIndex] : undefined;
  if (prev && !prev.locked) {
    const dPrev = Math.min(
      Math.hypot(prev.x - w.cursorX, prev.y - w.cursorY),
      Math.hypot(prev.targetX - w.cursorX, prev.targetY - w.cursorY)
    );
    if ((input.actionHeld || input.actionJustPressed || input.pointerJustPressed) && dPrev < 560) {
      bestIdx = w.activeIndex;
      bestDist = dPrev;
    }
  }
  if (bestIdx < 0) {
    for (let i = 0; i < w.pieces.length; i++) {
      const p = w.pieces[i];
      if (p.locked) continue;
      const d = Math.min(
        Math.hypot(p.x - w.cursorX, p.y - w.cursorY),
        Math.hypot(p.targetX - w.cursorX, p.targetY - w.cursorY)
      );
      if (d < bestDist) {
        bestDist = d;
        bestIdx = i;
      }
    }
  }
  w.activeIndex = bestIdx;

  if (bestIdx >= 0) {
    const p = w.pieces[bestIdx];
    if ((input.actionHeld || input.actionJustPressed || input.pointerJustPressed) && bestDist < 560) {
      const pull = input.actionJustPressed || input.pointerJustPressed ? 0.68 : Math.min(1, dt * 6.5);
      p.x += (p.targetX - p.x) * pull;
      p.y += (p.targetY - p.y) * pull;
      p.angle += normalizeAngle(p.targetAngle - p.angle) * pull;

      if (Math.hypot(p.x - p.targetX, p.y - p.targetY) < 48) {
        p.x = p.targetX;
        p.y = p.targetY;
        p.angle = p.targetAngle;
        p.locked = true;
        w.lockedCount += 1;
        cb.awardScore(state, 240);
        out.sounds.push({ type: 'lock' });
        cb.spawnBurst(out.particles, p.targetX, p.targetY, 18, '#34D399', 'spark', 200, 4.5, 0.45);
        out.hudDirty = true;

        if (w.lockedCount >= w.pieces.length) {
          cb.finishChapter(state, out);
          return;
        }
        cb.triggerMilestone(state, `${p.label} Fitted (${w.lockedCount}/${w.pieces.length})`, out);
      } else if ((input.actionJustPressed || input.pointerJustPressed) && w.pulseCooldown <= 0) {
        w.pulseCooldown = 0.18;
        out.sounds.push({ type: 'rotate' });
        cb.spawnBurst(out.particles, p.x, p.y, 10, '#FCD34D', 'spark', 150, 3.5, 0.3);
      }
    }
  }
}

// ----------------------------------------------------------------------------
// DAY 39: FACIAL ARCH BRIDGE-MERGE (NASAL PITS & UPPER LIP FUSION)
// ----------------------------------------------------------------------------
function stepDay39FacialMerge(
  state: SimulationState,
  w: Day39FacialMergeState,
  dt: number,
  input: InputSnapshot,
  out: Week1StepOutput,
  cb: Week1StepCallbacks
): void {
  w.invulnTimer = Math.max(0, w.invulnTimer - dt);
  w.mergeCooldown = Math.max(0, w.mergeCooldown - dt);
  w.mergeFlash = Math.max(0, w.mergeFlash - dt * 2.4);

  const speed = (1.65 + w.layer * 0.22) * state.daySpeedScale;
  w.phase += dt * speed;
  w.gap = Math.abs(Math.sin(w.phase));
  w.inMergeWindow = w.gap < 0.3;

  if ((input.actionJustPressed || input.pointerJustPressed) && w.mergeCooldown <= 0) {
    w.mergeCooldown = 0.36;
    if (w.inMergeWindow) {
      w.layer += 1;
      w.mergeFlash = 1;
      w.phase = Math.PI * 0.5;
      state.hitstopTimer = 0.04;
      cb.awardScore(state, 240);
      out.sounds.push({ type: 'zip' });
      cb.spawnBurst(out.particles, WORLD_W * 0.5, 220 + w.layer * 48, 22, '#34D399', 'spark', 220, 5, 0.48);
      out.hudDirty = true;

      if (w.layer >= w.layersRequired) {
        cb.finishChapter(state, out);
        return;
      }
      const label = DAY39_LAYER_LABELS[w.layer - 1] ?? 'Facial Arch';
      cb.triggerMilestone(state, `${label} Fused Cleanly (${w.layer}/${w.layersRequired})`, out);
    } else if (w.invulnTimer <= 0 && state.graceTimer <= 0) {
      if (cb.applyDamage(state, WORLD_W * 0.5, 360, out, 'Prominences Not Aligned — Tap on Emerald Seam!')) {
        w.invulnTimer = 0.95;
      }
    }
  }
}

// ----------------------------------------------------------------------------
// DAY 40: SYNAPSE CHAIN REACTION (FIRST REFLEXIVE BRAINWAVES)
// ----------------------------------------------------------------------------
function stepDay40SynapseChain(
  state: SimulationState,
  w: Day40SynapseChainState,
  dt: number,
  input: InputSnapshot,
  out: Week1StepOutput,
  cb: Week1StepCallbacks
): void {
  w.actionCooldown = Math.max(0, w.actionCooldown - dt);
  for (const n of w.nodes) {
    n.fireFlash = Math.max(0, n.fireFlash - dt * 2.5);
  }

  // If chain reaction cascade is running, fire domino sparks sequentially down all neurons!
  if (w.cascadeActive) {
    w.cascadeTimer -= dt;
    if (w.cascadeTimer <= 0) {
      w.cascadeTimer = 0.16;
      const node = w.nodes[w.cascadeIndex];
      if (node) {
        node.fired = true;
        node.fireFlash = 1;
        out.sounds.push({ type: 'zip' });
        cb.spawnBurst(out.particles, node.x, node.y, 18, '#FDE047', 'spark', 210, 4.5, 0.45);
        w.cascadeIndex += 1;
      } else {
        // Entire neural reflex chain fired!
        cb.awardScore(state, 350);
        out.hudDirty = true;
        if (w.stage >= w.totalStages) {
          cb.finishChapter(state, out);
          return;
        }
        w.stage += 1;
        w.nodes = buildDay40Circuit(w.stage);
        w.selectedIndex = 0;
        w.cascadeActive = false;
        w.cascadeIndex = 0;
        cb.triggerMilestone(state, 'Cervical Reflex Arc Sparked — Aligning Thoracic Motor Chain!', out);
      }
    }
    return;
  }

  const editableCount = Math.max(1, w.nodes.length - 1);
  if (input.leftJustPressed) {
    w.selectedIndex = (w.selectedIndex + editableCount - 1) % editableCount;
  } else if (input.rightJustPressed) {
    w.selectedIndex = (w.selectedIndex + 1) % editableCount;
  } else if (input.pointerActive) {
    let best = 0;
    let bestD = Infinity;
    for (let i = 0; i < editableCount; i++) {
      const d = Math.hypot(w.nodes[i].x - input.pointerX, w.nodes[i].y - input.pointerY);
      if (d < bestD) {
        bestD = d;
        best = i;
      }
    }
    if (bestD < 130) w.selectedIndex = best;
  }

  // Rotate selected neuron's axon by 90 degrees toward alignment
  if ((input.actionJustPressed || input.pointerJustPressed) && w.actionCooldown <= 0) {
    w.actionCooldown = 0.18;
    const node = w.nodes[w.selectedIndex];
    if (node) {
      node.angle = normalizeAngle(node.angle + Math.PI * 0.5);
      const err = Math.abs(normalizeAngle(node.angle - node.targetAngle));
      if (err < 0.25) {
        node.angle = node.targetAngle;
        node.aligned = true;
        cb.awardScore(state, 120);
        out.sounds.push({ type: 'lock' });
        cb.spawnBurst(out.particles, node.x, node.y, 12, '#34D399', 'spark', 160, 4, 0.35);

        // Auto-select next unaligned neuron for smooth keyboard flow
        const nextUnaligned = w.nodes.findIndex((n, idx) => idx < editableCount && !n.aligned);
        if (nextUnaligned >= 0) {
          w.selectedIndex = nextUnaligned;
        }
      } else {
        node.aligned = false;
        out.sounds.push({ type: 'rotate' });
      }
      out.hudDirty = true;

      // Once all neurons are aligned, trigger the unbroken domino reflex wave!
      if (w.nodes.every((n) => n.aligned)) {
        w.cascadeActive = true;
        w.cascadeIndex = 0;
        w.cascadeTimer = 0.05;
        cb.triggerMilestone(state, 'Synapse Chain Complete — Firing Reflex Brainwave!', out);
      }
    }
  }
}

// ----------------------------------------------------------------------------
// DAY 41: CARTILAGE RAY TRACER (DIGITAL RAYS CONDENSE)
// ----------------------------------------------------------------------------
function stepDay41RayTracer(
  state: SimulationState,
  w: Day41RayTracerState,
  dt: number,
  input: InputSnapshot,
  out: Week1StepOutput,
  cb: Week1StepCallbacks
): void {
  w.beamPulse += dt * 4.5;

  const speed = 385 * state.daySpeedScale;
  const moveX = (input.right ? 1 : 0) - (input.left ? 1 : 0);
  const moveY = (input.down ? 1 : 0) - (input.up ? 1 : 0);
  if (moveX !== 0 || moveY !== 0) {
    const mag = Math.hypot(moveX, moveY) || 1;
    w.cursorX = clamp(w.cursorX + (moveX / mag) * speed * dt, 180, WORLD_W - 180);
    w.cursorY = clamp(w.cursorY + (moveY / mag) * speed * dt, 140, WORLD_H - 95);
  } else if (input.pointerActive) {
    w.cursorX += (clamp(input.pointerX, 180, WORLD_W - 180) - w.cursorX) * Math.min(1, dt * 16);
    w.cursorY += (clamp(input.pointerY, 140, WORLD_H - 95) - w.cursorY) * Math.min(1, dt * 16);
  }

  // Condense any cartilage bead touched by the chondrocyte beam (larger magnetic radius when Space/Click pressed)
  const reach = input.actionHeld || input.actionJustPressed || input.pointerJustPressed ? 62 : 42;
  for (let rIdx = 0; rIdx < w.rays.length; rIdx++) {
    const ray = w.rays[rIdx];
    if (ray.completed) continue;

    for (const node of ray.nodes) {
      if (!node.condensed && Math.hypot(node.x - w.cursorX, node.y - w.cursorY) < reach) {
        node.condensed = true;
        w.activeRayIndex = rIdx;
        cb.awardScore(state, 80);
        out.sounds.push({ type: 'pickup' });
        cb.spawnBurst(out.particles, node.x, node.y, 10, '#E0F2FE', 'spark', 150, 3.5, 0.32);
        out.hudDirty = true;
      }
    }

    if (ray.nodes.every((n) => n.condensed)) {
      ray.completed = true;
      w.raysCompleted += 1;
      cb.awardScore(state, 200);
      out.sounds.push({ type: 'lock' });
      const tip = ray.nodes[ray.nodes.length - 1];
      cb.spawnBurst(out.particles, tip.x, tip.y, 20, '#34D399', 'spark', 210, 4.5, 0.45);
      out.hudDirty = true;

      if (w.raysCompleted >= w.totalRays) {
        cb.finishChapter(state, out);
        return;
      }
      cb.triggerMilestone(state, `${ray.label} Cartilage Condensed (${w.raysCompleted}/${w.totalRays})`, out);
    }
  }
}

// ----------------------------------------------------------------------------
// DAY 42: JOINT HINGE PENDULUM (ELBOW & WRIST FLEXION)
// ----------------------------------------------------------------------------
function stepDay42JointPendulum(
  state: SimulationState,
  w: Day42JointPendulumState,
  dt: number,
  input: InputSnapshot,
  out: Week1StepOutput,
  cb: Week1StepCallbacks
): void {
  w.invulnTimer = Math.max(0, w.invulnTimer - dt);
  w.flexCooldown = Math.max(0, w.flexCooldown - dt);
  w.flexFlash = Math.max(0, w.flexFlash - dt * 2.4);

  const speed = (1.85 + w.flexionsDone * 0.14) * state.daySpeedScale;
  w.swingPhase += dt * speed;
  const swing = Math.sin(w.swingPhase);
  w.leftAngle = swing * 0.95;
  w.rightAngle = -swing * 0.95;
  w.inTargetArc = Math.abs(swing) < 0.34;

  if ((input.actionJustPressed || input.pointerJustPressed || input.leftJustPressed || input.rightJustPressed) && w.flexCooldown <= 0) {
    w.flexCooldown = 0.36;
    if (w.inTargetArc) {
      w.flexionsDone += 1;
      w.flexFlash = 1;
      w.swingPhase = Math.PI * 0.5;
      state.hitstopTimer = 0.04;
      cb.awardScore(state, 220);
      out.sounds.push({ type: 'heartbeat' });
      cb.spawnBurst(out.particles, WORLD_W * 0.5, 385, 22, '#34D399', 'spark', 220, 5, 0.48);
      out.hudDirty = true;

      if (w.flexionsDone >= w.flexionsRequired) {
        cb.finishChapter(state, out);
        return;
      }
      if (w.flexionsDone % 2 === 0) {
        cb.triggerMilestone(
          state,
          `Elbow & Wrist Flexion Synchronized (${w.flexionsDone}/${w.flexionsRequired})`,
          out
        );
      }
    } else if (w.invulnTimer <= 0 && state.graceTimer <= 0) {
      if (cb.applyDamage(state, WORLD_W * 0.5, 385, out, 'Off-Arc Flexion — Tap When Hands Cross Emerald Heart Arc!')) {
        w.invulnTimer = 0.95;
      }
    }
  }
}
