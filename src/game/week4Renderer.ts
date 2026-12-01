import { assetUrl } from './assets';
import { WORLD_H, WORLD_W } from './chapters';
import type {
  Day24CranialIrisState,
  Day25CardiacLoopState,
  Day26SpinalCascadeState,
  Day28TwinCupsState,
  SimulationState,
} from './types';
import type { Week1RenderHelpers } from './week1Renderer';
import { DAY26_HIT_Y, DAY26_LANE_X } from './week4Games';

export function renderWeek4Game(
  ctx: CanvasRenderingContext2D,
  state: SimulationState,
  h: Week1RenderHelpers
): void {
  const w = state.week4;
  if (!w) return;
  switch (w.mode) {
    case 'day24_cranial_iris':
      renderDay24CranialIris(ctx, state, w, h);
      break;
    case 'day25_cardiac_loop':
      renderDay25CardiacLoop(ctx, state, w, h);
      break;
    case 'day26_spinal_cascade':
      renderDay26SpinalCascade(ctx, state, w, h);
      break;
    case 'day28_twin_cups':
      renderDay28TwinCups(ctx, state, w, h);
      break;
  }
}

// ============================================================================
// DAY 24: CRANIAL DOME SEAL (6-PETAL IRIS)
// ============================================================================
function renderDay24CranialIris(
  ctx: CanvasRenderingContext2D,
  state: SimulationState,
  w: Day24CranialIrisState,
  h: Week1RenderHelpers
): void {
  const cx = WORLD_W * 0.5;
  const cy = WORLD_H * 0.5;
  const t = state.chapterElapsed;

  h.drawMicroscopicBackdrop(ctx, t, '#351228', '#200A19', '#10040D');
  h.drawVideoStillBackdrop(ctx, assetUrl('assets/scenes/ch4_neural.jpg'), 0, 0, 0.22, 160);

  // Inner cerebrospinal fluid glow inside aperture
  const fluidGrad = ctx.createRadialGradient(cx, cy, 8, cx, cy, w.apertureRadius + 25);
  fluidGrad.addColorStop(0, 'rgba(103, 232, 249, 0.72)');
  fluidGrad.addColorStop(0.65, 'rgba(56, 189, 248, 0.28)');
  fluidGrad.addColorStop(1, 'rgba(14, 165, 233, 0)');
  ctx.fillStyle = fluidGrad;
  ctx.beginPath();
  ctx.arc(cx, cy, w.apertureRadius + 25, 0, Math.PI * 2);
  ctx.fill();

  // 6 Converging Cranial Iris Petals
  const petalPull = w.irisError * 36;
  ctx.save();
  for (let i = 0; i < 6; i++) {
    const ang = (i / 6) * Math.PI * 2 + t * 0.2;
    const px = cx + Math.cos(ang) * (w.apertureRadius + petalPull);
    const py = cy + Math.sin(ang) * (w.apertureRadius + petalPull);
    const outerX = cx + Math.cos(ang) * 285;
    const outerY = cy + Math.sin(ang) * 285;

    ctx.strokeStyle = w.inSealWindow ? '#34D399' : '#F4978E';
    ctx.lineWidth = 28;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(outerX, outerY);
    ctx.lineTo(px, py);
    ctx.stroke();

    ctx.strokeStyle = '#FFF4EE';
    ctx.lineWidth = 6;
    ctx.stroke();

    // Glowing cranial tip node
    ctx.fillStyle = w.inSealWindow ? '#6EE7B7' : '#FCD34D';
    ctx.beginPath();
    ctx.arc(px, py, 14, 0, Math.PI * 2);
    ctx.fill();
  }

  // Target emerald seal band ring
  ctx.strokeStyle = 'rgba(52, 211, 153, 0.55)';
  ctx.lineWidth = 14;
  ctx.beginPath();
  ctx.arc(cx, cy, w.apertureRadius, 0, Math.PI * 2);
  ctx.stroke();

  // Live converging ring
  ctx.strokeStyle = w.inSealWindow ? '#34D399' : '#FCD34D';
  ctx.lineWidth = w.inSealWindow ? 5 : 3;
  ctx.beginPath();
  ctx.arc(cx, cy, w.apertureRadius + petalPull, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();

  h.drawLabelPill(
    ctx,
    w.inSealWindow ? 'IRIS LOCKED — PRESS SPACE / CLICK TO CINCH!' : `ANTERIOR NEUROPORE (${w.sealStage}/${w.sealsRequired} SEALED)`,
    cx,
    130,
    w.inSealWindow ? '#6EE7B7' : '#FEF08A'
  );
}

// ============================================================================
// DAY 25: S-LOOP TUBE SCULPTOR (CARDIAC LOOPING)
// ============================================================================
function renderDay25CardiacLoop(
  ctx: CanvasRenderingContext2D,
  state: SimulationState,
  w: Day25CardiacLoopState,
  h: Week1RenderHelpers
): void {
  const t = state.chapterElapsed;
  h.drawMicroscopicBackdrop(ctx, t, '#4B1224', '#2E0A16', '#16040A');
  h.drawVideoStillBackdrop(ctx, assetUrl('assets/scenes/ch4_neural.jpg'), 0, 0, 0.18, 160);

  const beatScale = 1 + Math.pow(Math.max(0, Math.sin(w.beatPhase)), 4) * 0.12;

  // Target S-Loop ghost guide path
  ctx.save();
  ctx.strokeStyle = 'rgba(252, 211, 77, 0.35)';
  ctx.lineWidth = 22;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.setLineDash([12, 10]);
  ctx.beginPath();
  ctx.moveTo(640, 145);
  for (let i = 0; i < w.nodes.length; i++) {
    ctx.lineTo(w.nodes[i].targetX, w.nodes[i].targetY);
  }
  ctx.lineTo(540, 565);
  ctx.stroke();
  ctx.setLineDash([]);

  // Live beating Primitive Heart Tube spline
  ctx.strokeStyle = '#E11D48';
  ctx.lineWidth = 34 * beatScale;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(640, 145);
  for (let i = 0; i < w.nodes.length; i++) {
    ctx.lineTo(w.nodes[i].x, w.nodes[i].y);
  }
  ctx.lineTo(540, 565);
  ctx.stroke();

  ctx.strokeStyle = '#FDA4AF';
  ctx.lineWidth = 10 * beatScale;
  ctx.stroke();
  ctx.restore();

  // Target Sockets & Control Nodes
  for (let i = 0; i < w.nodes.length; i++) {
    const n = w.nodes[i];
    const isActive = i === w.activeNodeIndex;

    // Target socket ring
    ctx.save();
    ctx.strokeStyle = n.locked ? '#34D399' : '#FCD34D';
    ctx.lineWidth = n.locked ? 4 : 3;
    ctx.setLineDash(n.locked ? [] : [6, 5]);
    ctx.beginPath();
    ctx.arc(n.targetX, n.targetY, 26, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();

    // Dotted bend line from node to target
    if (!n.locked) {
      ctx.save();
      ctx.strokeStyle = 'rgba(254, 240, 138, 0.45)';
      ctx.lineWidth = 2;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.moveTo(n.x, n.y);
      ctx.lineTo(n.targetX, n.targetY);
      ctx.stroke();
      ctx.restore();
    }

    // Draggable heart node handle
    ctx.save();
    ctx.fillStyle = n.locked ? '#10B981' : isActive ? '#FCD34D' : '#FB7185';
    ctx.strokeStyle = '#FFFBEB';
    ctx.lineWidth = isActive ? 4 : 2.5;
    ctx.beginPath();
    ctx.arc(n.x, n.y, isActive ? 20 : 16, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    h.drawLabelPill(
      ctx,
      n.locked ? `${n.label} ✓` : n.label,
      n.targetX,
      n.targetY + 42,
      n.locked ? '#6EE7B7' : '#FEF08A'
    );
  }

  // Sculpting cursor wand
  ctx.save();
  ctx.translate(w.cursorX, w.cursorY);
  ctx.strokeStyle = '#FEF08A';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(0, 0, 26 + Math.sin(t * 6) * 2, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#FCD34D';
  ctx.beginPath();
  ctx.arc(0, 0, 7, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

// ============================================================================
// DAY 26: SPINAL TAP CASCADE (3-LANE RHYTHM SEAL)
// ============================================================================
function renderDay26SpinalCascade(
  ctx: CanvasRenderingContext2D,
  state: SimulationState,
  w: Day26SpinalCascadeState,
  h: Week1RenderHelpers
): void {
  const t = state.chapterElapsed;
  h.drawMicroscopicBackdrop(ctx, t, '#2D1430', '#1B0A1E', '#0E0412');
  h.drawVideoStillBackdrop(ctx, assetUrl('assets/scenes/ch4_neural.jpg'), 0, 0, 0.18, 160);

  const laneLabels = ['LEFT [A]', 'MID [W / SPACE]', 'RIGHT [D]'];
  const laneColors = ['#38BDF8', '#FCD34D', '#FB7185'];

  // Three Vertical Neural Cord Tracks
  for (let lane = 0; lane < 3; lane++) {
    const x = DAY26_LANE_X[lane];
    const selected = lane === w.selectedLane;
    const flash = w.laneFlash[lane];

    ctx.fillStyle = flash > 0 ? 'rgba(52, 211, 153, 0.24)' : selected ? 'rgba(255, 244, 238, 0.08)' : 'rgba(20, 8, 16, 0.72)';
    ctx.strokeStyle = selected ? laneColors[lane] : 'rgba(244, 196, 178, 0.22)';
    ctx.lineWidth = selected ? 3 : 1.5;
    ctx.fillRect(x - 68, 108, 136, 488);
    ctx.strokeRect(x - 68, 108, 136, 488);

    // Target receptor pad on the Caudal Fusion Bar
    ctx.fillStyle = flash > 0 ? '#34D399' : 'rgba(52, 211, 153, 0.26)';
    ctx.strokeStyle = '#6EE7B7';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(x, DAY26_HIT_Y, 32, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    h.drawLabelPill(ctx, laneLabels[lane], x, DAY26_HIT_Y + 52, laneColors[lane]);
  }

  // Horizontal Emerald Fusion Bar across all 3 lanes
  ctx.strokeStyle = 'rgba(52, 211, 153, 0.65)';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(DAY26_LANE_X[0] - 80, DAY26_HIT_Y);
  ctx.lineTo(DAY26_LANE_X[2] + 80, DAY26_HIT_Y);
  ctx.stroke();

  // Falling Caudal Vertebral Closure Notes
  for (let i = 0; i < w.notes.length; i++) {
    const n = w.notes[i];
    const x = DAY26_LANE_X[n.lane];
    const inZone = Math.abs(n.y - DAY26_HIT_Y) <= 62;
    ctx.save();
    ctx.fillStyle = inZone ? '#34D399' : laneColors[n.lane];
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(x, n.y, inZone ? 26 : 22, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }
}

// ============================================================================
// DAY 28: TWIN CUP ECHO-MATCH (BILATERAL SYMMETRY)
// ============================================================================
function renderDay28TwinCups(
  ctx: CanvasRenderingContext2D,
  state: SimulationState,
  w: Day28TwinCupsState,
  h: Week1RenderHelpers
): void {
  const cx = WORLD_W * 0.5;
  const cy = WORLD_H * 0.5;
  const t = state.chapterElapsed;

  h.drawMicroscopicBackdrop(ctx, t, '#3A1428', '#220B1A', '#11050D');
  h.drawVideoStillBackdrop(ctx, assetUrl('assets/scenes/ch5_organogenesis.jpg'), 0, 0, 0.2, 160);

  // Bilateral Cephalic Midline Mirror Plane
  ctx.save();
  ctx.strokeStyle = 'rgba(252, 211, 77, 0.45)';
  ctx.lineWidth = 2.5;
  ctx.setLineDash([8, 8]);
  ctx.beginPath();
  ctx.moveTo(cx, 105);
  ctx.lineTo(cx, WORLD_H - 95);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.restore();

  h.drawLabelPill(ctx, 'BILATERAL SYMMETRY AXIS', cx, 128, '#FEF08A');

  // Paired Left & Right Optic/Otic Vesicles
  for (let i = 0; i < w.pairs.length; i++) {
    const p = w.pairs[i];
    const pulse = 1 + Math.sin(p.pulsePhase) * 0.08;
    const xs = [p.leftX, WORLD_W - p.leftX];

    for (const x of xs) {
      ctx.save();
      ctx.fillStyle = p.locked
        ? 'rgba(52, 211, 153, 0.45)'
        : p.kind === 'optic'
          ? 'rgba(56, 189, 248, 0.34)'
          : 'rgba(251, 191, 36, 0.34)';
      ctx.strokeStyle = p.locked ? '#34D399' : p.kind === 'optic' ? '#67E8F9' : '#FCD34D';
      ctx.lineWidth = p.locked ? 4 : 3;
      ctx.beginPath();
      ctx.arc(x, p.y, p.radius * pulse, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Inner cup pit
      ctx.beginPath();
      ctx.arc(x, p.y, p.radius * 0.42, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    h.drawLabelPill(
      ctx,
      p.locked ? `${p.label} ✓` : p.label,
      p.leftX,
      p.y + p.radius + 16,
      p.locked ? '#6EE7B7' : p.kind === 'optic' ? '#BAE6FD' : '#FEF08A'
    );
  }

  // Twin Mirrored Cursors (Left & Right)
  const cursorXs = [w.cursorX, WORLD_W - w.cursorX];
  for (const x of cursorXs) {
    ctx.save();
    ctx.translate(x, w.cursorY);
    if (w.pulseFlash > 0) {
      const r = 1 - w.pulseFlash / 0.38;
      ctx.strokeStyle = `rgba(103, 232, 249, ${1 - r})`;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(0, 0, 24 + r * 55, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.strokeStyle = '#FFFBEB';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 0, 22 + Math.sin(t * 6) * 2, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#38BDF8';
    ctx.beginPath();
    ctx.arc(0, 0, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Subtle connecting resonance chord between twin cursors
  ctx.save();
  ctx.strokeStyle = 'rgba(103, 232, 249, 0.25)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(w.cursorX + 22, w.cursorY);
  ctx.lineTo(WORLD_W - w.cursorX - 22, w.cursorY);
  ctx.stroke();
  ctx.restore();
}
