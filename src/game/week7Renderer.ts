import { assetUrl } from './assets';
import { WORLD_H, WORLD_W } from './chapters';
import type {
  Day44CalciumMatchState,
  Day45PostureBalanceState,
  Day46CorneaGuardState,
  Day47CoronaryMazeState,
  Day48ToePopperState,
  Day49CaudalVortexState,
  SimulationState,
} from './types';
import type { Week1RenderHelpers } from './week1Renderer';
import {
  DAY44_CELL_STEP,
  DAY44_GRID_ORIGIN_X,
  DAY44_GRID_ORIGIN_Y,
  DAY49_VORTEX_X,
  DAY49_VORTEX_Y,
} from './week7Games';

export function renderWeek7Game(
  ctx: CanvasRenderingContext2D,
  state: SimulationState,
  h: Week1RenderHelpers
): void {
  const w = state.week7;
  if (!w) return;
  switch (w.mode) {
    case 'day44_calcium_match':
      renderDay44CalciumMatch(ctx, state, w, h);
      break;
    case 'day45_posture_balance':
      renderDay45PostureBalance(ctx, state, w, h);
      break;
    case 'day46_cornea_guard':
      renderDay46CorneaGuard(ctx, state, w, h);
      break;
    case 'day47_coronary_maze':
      renderDay47CoronaryMaze(ctx, state, w, h);
      break;
    case 'day48_toe_popper':
      renderDay48ToePopper(ctx, state, w, h);
      break;
    case 'day49_caudal_vortex':
      renderDay49CaudalVortex(ctx, state, w, h);
      break;
  }
}

// ============================================================================
// DAY 44: CALCIUM CRYSTAL MATCH-3 (FIRST BONE OSSIFICATION)
// ============================================================================
function renderDay44CalciumMatch(
  ctx: CanvasRenderingContext2D,
  state: SimulationState,
  w: Day44CalciumMatchState,
  h: Week1RenderHelpers
): void {
  const t = state.chapterElapsed;
  h.drawMicroscopicBackdrop(ctx, t, '#182438', '#0E1726', '#060B14');
  h.drawVideoStillBackdrop(ctx, assetUrl('assets/scenes/ch6_hand.jpg'), 0, 0, 0.2, 160);

  // Translucent clavicle ossification frame
  ctx.save();
  ctx.fillStyle = 'rgba(15, 23, 42, 0.52)';
  ctx.strokeStyle = 'rgba(103, 232, 249, 0.35)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.roundRect(DAY44_GRID_ORIGIN_X - 58, DAY44_GRID_ORIGIN_Y - 58, w.cols * DAY44_CELL_STEP + 18, w.rows * DAY44_CELL_STEP + 18, 24);
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  const colors = ['#38BDF8', '#FBBF24', '#FB7185'] as const;
  const labels = ['Ca²⁺', 'PO₄', 'Col'] as const;

  for (const cell of w.grid) {
    const cx = DAY44_GRID_ORIGIN_X + cell.col * DAY44_CELL_STEP;
    const cy = DAY44_GRID_ORIGIN_Y + cell.row * DAY44_CELL_STEP;
    const isSel = cell.row === w.cursorRow && cell.col === w.cursorCol;

    ctx.save();
    ctx.translate(cx, cy);
    ctx.fillStyle = colors[cell.kind];
    ctx.globalAlpha = 0.84 + cell.flash * 0.16;
    ctx.beginPath();
    ctx.roundRect(-34, -34, 68, 68, 16);
    ctx.fill();

    ctx.strokeStyle = isSel ? '#FFFFFF' : 'rgba(255, 255, 255, 0.38)';
    ctx.lineWidth = isSel ? 4.5 : 2;
    ctx.stroke();

    ctx.fillStyle = '#0F172A';
    ctx.font = 'bold 16px Inter, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(labels[cell.kind], 0, 0);
    ctx.restore();
  }

  h.drawLabelPill(
    ctx,
    `Clavicle & Mandible Ossification · Click Adjacent Matching Crystals (${w.crystalsFused}/${w.crystalsRequired})`,
    WORLD_W * 0.5,
    118,
    '#FDE047'
  );
}

// ============================================================================
// DAY 45: POSTURE GRAVITY BALANCER (TRUNK STRAIGHTENS)
// ============================================================================
function renderDay45PostureBalance(
  ctx: CanvasRenderingContext2D,
  state: SimulationState,
  w: Day45PostureBalanceState,
  h: Week1RenderHelpers
): void {
  const t = state.chapterElapsed;
  const cx = WORLD_W * 0.5;
  const baseY = 555;

  h.drawMicroscopicBackdrop(ctx, t, '#182A38', '#0F1B26', '#070E16');
  h.drawVideoStillBackdrop(ctx, assetUrl('assets/scenes/ch5_organs.jpg'), 0, 0, 0.22, 160);

  // Amniotic cross-current indicator arrows
  ctx.save();
  const dir = w.currentForce >= 0 ? 1 : -1;
  ctx.strokeStyle = 'rgba(103, 232, 249, 0.35)';
  ctx.lineWidth = 3;
  for (let i = 0; i < 4; i++) {
    const y = 210 + i * 82;
    const xStart = cx - dir * 240;
    const xEnd = cx + dir * 240;
    ctx.beginPath();
    ctx.moveTo(xStart, y);
    ctx.lineTo(xEnd, y);
    ctx.stroke();
  }
  ctx.restore();

  // Emerald upright balance gauge at top
  const barW = 460;
  const barX = cx - barW * 0.5;
  const barY = 165;
  ctx.save();
  ctx.fillStyle = 'rgba(15, 23, 42, 0.72)';
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.25)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(barX, barY - 14, barW, 28, 14);
  ctx.fill();
  ctx.stroke();

  // Safe emerald center zone
  ctx.fillStyle = 'rgba(52, 211, 153, 0.38)';
  ctx.fillRect(cx - barW * 0.19, barY - 12, barW * 0.38, 24);

  // Tilt marker bead
  const markerX = cx + w.tilt * (barW * 0.46);
  ctx.fillStyle = Math.abs(w.tilt) <= 0.38 ? '#34D399' : '#FB7185';
  ctx.beginPath();
  ctx.arc(markerX, barY, 13, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Uncurling multi-vertebra embryonic spine curve
  const segments = 12;
  const curlAmount = (1 - w.uprightProgress / 100) * 0.65;
  ctx.save();
  for (let i = 0; i < segments; i++) {
    const frac = i / (segments - 1);
    const sx = cx + Math.sin(frac * Math.PI * 0.85) * (w.tilt * 210 + curlAmount * 90);
    const sy = baseY - frac * 305;
    ctx.fillStyle = Math.abs(w.tilt) <= 0.38 ? '#34D399' : '#FCD34D';
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(sx, sy, 16 - frac * 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }
  ctx.restore();

  h.drawLabelPill(
    ctx,
    Math.abs(w.tilt) <= 0.38
      ? `Upright Posture Straightening (${Math.round(w.uprightProgress)}%)`
      : 'Counter-Steer A/D or Mouse Back Into Emerald Zone!',
    cx,
    120,
    Math.abs(w.tilt) <= 0.38 ? '#34D399' : '#FDA4AF'
  );
}

// ============================================================================
// DAY 46: CORNEA CURTAIN GUARD (EYELID FOLDS ARCH OVER EYES)
// ============================================================================
function renderDay46CorneaGuard(
  ctx: CanvasRenderingContext2D,
  state: SimulationState,
  w: Day46CorneaGuardState,
  h: Week1RenderHelpers
): void {
  const t = state.chapterElapsed;
  const cx = WORLD_W * 0.5;
  const cy = 370;

  h.drawMicroscopicBackdrop(ctx, t, '#241832', '#150D20', '#0A0612');
  h.drawVideoStillBackdrop(ctx, assetUrl('assets/scenes/ch6_hand.jpg'), 0, 0, 0.2, 160);

  // Gleaming developing eye & crystal cornea
  ctx.save();
  const eyeGrad = ctx.createRadialGradient(cx, cy, 12, cx, cy, 125);
  eyeGrad.addColorStop(0, '#E0F2FE');
  eyeGrad.addColorStop(0.45, '#38BDF8');
  eyeGrad.addColorStop(0.85, '#1E3A8A');
  eyeGrad.addColorStop(1, 'rgba(30, 58, 138, 0.15)');
  ctx.fillStyle = eyeGrad;
  ctx.beginPath();
  ctx.arc(cx, cy, 120, 0, Math.PI * 2);
  ctx.fill();

  // Pupil core
  ctx.fillStyle = '#0F172A';
  ctx.beginPath();
  ctx.arc(cx, cy, 38, 0, Math.PI * 2);
  ctx.fill();

  // Translucent upper & lower eyelid curtains sliding shut
  const lidTravel = w.eyelidClosure * 135;
  ctx.fillStyle = w.eyelidClosure > 0.45 ? 'rgba(253, 186, 116, 0.88)' : 'rgba(253, 186, 116, 0.65)';
  ctx.strokeStyle = w.eyelidClosure > 0.45 ? '#34D399' : '#FDE68A';
  ctx.lineWidth = 4;

  // Upper lid
  ctx.beginPath();
  ctx.roundRect(cx - 175, cy - 165, 350, 32 + lidTravel, [28, 28, 14, 14]);
  ctx.fill();
  ctx.stroke();

  // Lower lid
  ctx.beginPath();
  ctx.roundRect(cx - 175, cy + 133 - lidTravel, 350, 32 + lidTravel, [14, 14, 28, 28]);
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  // Incoming amniotic debris particles
  for (const d of w.debris) {
    ctx.save();
    ctx.fillStyle = '#C084FC';
    ctx.strokeStyle = '#F5D0FE';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(d.x, d.y, d.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  h.drawLabelPill(
    ctx,
    w.eyelidClosure > 0.45
      ? 'EYELID CURTAINS SEALED — DEFLECTING DEBRIS!'
      : 'Hold Space / Click When Purple Debris Approaches the Eye!',
    cx,
    122,
    w.eyelidClosure > 0.45 ? '#34D399' : '#FDE047'
  );
}

// ============================================================================
// DAY 47: MYOCARDIAL MAZE RUNNER (CORONARY VESSELS VASCULARIZE)
// ============================================================================
function renderDay47CoronaryMaze(
  ctx: CanvasRenderingContext2D,
  state: SimulationState,
  w: Day47CoronaryMazeState,
  h: Week1RenderHelpers
): void {
  const t = state.chapterElapsed;
  h.drawMicroscopicBackdrop(ctx, t, '#3E101C', '#260811', '#120308');
  h.drawVideoStillBackdrop(ctx, assetUrl('assets/scenes/ch4_neural.jpg'), 0, 0, 0.2, 160);

  // Blocked fibrotic pockets
  for (const p of w.pockets) {
    ctx.save();
    ctx.fillStyle = 'rgba(88, 28, 135, 0.65)';
    ctx.strokeStyle = '#C084FC';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
    h.drawLabelPill(ctx, 'Blocked Pocket', p.x, p.y, '#E9D5FF');
  }

  // Coronary arterial branching trail
  if (w.trail.length > 1) {
    ctx.save();
    ctx.strokeStyle = w.surgeTimer > 0 ? '#FDE047' : '#FB7185';
    ctx.lineWidth = w.surgeTimer > 0 ? 8 : 5.5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(w.trail[0].x, w.trail[0].y);
    for (let i = 1; i < w.trail.length; i++) {
      ctx.lineTo(w.trail[i].x, w.trail[i].y);
    }
    ctx.stroke();
    ctx.restore();
  }

  // Myocardial beacons
  for (const b of w.beacons) {
    if (b.collected) continue;
    const pulse = 1 + 0.14 * Math.sin(b.pulsePhase);
    ctx.save();
    ctx.fillStyle = '#34D399';
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(b.x, b.y, 16 * pulse, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  // Leading arterial tip
  ctx.save();
  ctx.fillStyle = '#FFFFFF';
  ctx.strokeStyle = '#F43F5E';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(w.tipX, w.tipY, 16, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  h.drawLabelPill(
    ctx,
    `Coronary Beacons Vascularized: ${w.collectedCount} / ${w.collectedRequired}`,
    WORLD_W * 0.5,
    116,
    '#6EE7B7'
  );
}

// ============================================================================
// DAY 48: FIVE-GAP WEB POPPER (FOOT PLATE TOE RAYS SEPARATE)
// ============================================================================
function renderDay48ToePopper(
  ctx: CanvasRenderingContext2D,
  state: SimulationState,
  w: Day48ToePopperState,
  h: Week1RenderHelpers
): void {
  const t = state.chapterElapsed;
  h.drawMicroscopicBackdrop(ctx, t, '#2D1422', '#1A0B15', '#0D050A');
  h.drawVideoStillBackdrop(ctx, assetUrl('assets/scenes/ch6_hand.jpg'), 0, 0, 0.24, 160);

  // Five pearl-white toe cartilage rays framing the 4 interdigital gaps
  const toeXs = [392, 516, 640, 764, 888];
  ctx.save();
  for (const tx of toeXs) {
    ctx.fillStyle = 'rgba(248, 250, 252, 0.85)';
    ctx.beginPath();
    ctx.roundRect(tx - 18, 195, 36, 325, 18);
    ctx.fill();
  }
  ctx.restore();

  // Pulsing amber interdigital webbing bubbles between the toe rays
  for (const b of w.bubbles) {
    if (b.popped) continue;
    const r = b.radius + Math.sin(b.pulsePhase) * 2.5;
    ctx.save();
    ctx.fillStyle = 'rgba(245, 158, 11, 0.82)';
    ctx.strokeStyle = '#FEF3C7';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(b.x, b.y, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  // Drifting purple stress spores
  for (const s of w.spores) {
    ctx.save();
    ctx.fillStyle = '#A855F7';
    ctx.strokeStyle = '#F3E8FF';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(s.x, s.y, s.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  // Apoptosis popper reticle
  ctx.save();
  ctx.strokeStyle = w.popFlash > 0 ? '#34D399' : '#FDE047';
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.arc(w.reticleX, w.reticleY, 26 + w.popFlash * 16, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();

  h.drawLabelPill(
    ctx,
    `Foot Plate Interdigital Webbing Cleared: ${w.poppedCount} / ${w.totalBubbles}`,
    WORLD_W * 0.5,
    118,
    '#FDE047'
  );
}

// ============================================================================
// DAY 49: CAUDAL REABSORPTION VORTEX (EMBRYONIC TAIL REGRESSES)
// ============================================================================
function renderDay49CaudalVortex(
  ctx: CanvasRenderingContext2D,
  state: SimulationState,
  w: Day49CaudalVortexState,
  h: Week1RenderHelpers
): void {
  const t = state.chapterElapsed;
  h.drawMicroscopicBackdrop(ctx, t, '#241536', '#160B22', '#0B0512');
  h.drawVideoStillBackdrop(ctx, assetUrl('assets/scenes/ch6_hand.jpg'), 0, 0, 0.2, 160);

  // Sacral base reabsorption vortex
  ctx.save();
  ctx.translate(DAY49_VORTEX_X, DAY49_VORTEX_Y);
  const vGrad = ctx.createRadialGradient(0, 0, 8, 0, 0, 105);
  vGrad.addColorStop(0, 'rgba(52, 211, 153, 0.92)');
  vGrad.addColorStop(0.55, 'rgba(16, 185, 129, 0.35)');
  vGrad.addColorStop(1, 'rgba(6, 78, 59, 0)');
  ctx.fillStyle = vGrad;
  ctx.beginPath();
  ctx.arc(0, 0, 105, 0, Math.PI * 2);
  ctx.fill();

  // Spinning golden vortex spiral arms
  ctx.rotate(w.vortexAngle);
  ctx.strokeStyle = '#6EE7B7';
  ctx.lineWidth = 3;
  for (let arm = 0; arm < 3; arm++) {
    ctx.rotate((Math.PI * 2) / 3);
    ctx.beginPath();
    ctx.arc(28, 0, 46, 0, Math.PI * 1.15);
    ctx.stroke();
  }
  ctx.restore();
  h.drawLabelPill(ctx, 'Sacral Reabsorption Vortex', DAY49_VORTEX_X, DAY49_VORTEX_Y + 112, '#6EE7B7');

  // Retreating caudal cells
  for (const c of w.cells) {
    if (c.absorbed) continue;
    ctx.save();
    ctx.fillStyle = '#FDBA74';
    ctx.strokeStyle = '#FEF3C7';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(c.x, c.y, c.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  // Swirl sweeper cursor
  ctx.save();
  ctx.strokeStyle = w.swirlActive ? '#34D399' : '#FCD34D';
  ctx.lineWidth = w.swirlActive ? 4 : 2.5;
  ctx.setLineDash([8, 6]);
  ctx.beginPath();
  ctx.arc(w.cursorX, w.cursorY, w.swirlActive ? 95 : 58, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.restore();

  h.drawLabelPill(
    ctx,
    `Caudal Tail Cells Reabsorbed: ${w.absorbedCount} / ${w.totalCells}`,
    WORLD_W * 0.5,
    118,
    '#FDE047'
  );
}
