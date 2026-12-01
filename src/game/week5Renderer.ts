import { assetUrl } from './assets';
import { WORLD_H, WORLD_W } from './chapters';
import type {
  Day29TwinLobeState,
  Day30FgfSlingshotState,
  Day31LensFocusState,
  Day32LungTreeState,
  Day33LiverForgeState,
  Day34PaddlePressState,
  Day35SpineChainState,
  SimulationState,
} from './types';
import type { Week1RenderHelpers } from './week1Renderer';
import {
  DAY30_GRAVITY,
  DAY30_LAUNCH_X,
  DAY30_LAUNCH_Y,
  DAY30_MAX_SPEED,
  DAY33_FORGE_SITES,
  DAY35_BOUNDS,
} from './week5Games';

export function renderWeek5Game(
  ctx: CanvasRenderingContext2D,
  state: SimulationState,
  h: Week1RenderHelpers
): void {
  const w = state.week5;
  if (!w) return;
  switch (w.mode) {
    case 'day29_twin_lobe':
      renderDay29TwinLobe(ctx, state, w, h);
      break;
    case 'day30_fgf_slingshot':
      renderDay30FgfSlingshot(ctx, state, w, h);
      break;
    case 'day31_lens_focus':
      renderDay31LensFocus(ctx, state, w, h);
      break;
    case 'day32_lung_tree':
      renderDay32LungTree(ctx, state, w, h);
      break;
    case 'day33_liver_forge':
      renderDay33LiverForge(ctx, state, w, h);
      break;
    case 'day34_paddle_press':
      renderDay34PaddlePress(ctx, state, w, h);
      break;
    case 'day35_spine_chain':
      renderDay35SpineChain(ctx, state, w, h);
      break;
  }
}

// ============================================================================
// DAY 29: TWIN-LOBE INFLATION MATCH (CEREBRAL HEMISPHERES)
// ============================================================================
function renderDay29TwinLobe(
  ctx: CanvasRenderingContext2D,
  state: SimulationState,
  w: Day29TwinLobeState,
  h: Week1RenderHelpers
): void {
  const t = state.chapterElapsed;
  h.drawMicroscopicBackdrop(ctx, t, '#2D1036', '#1B0924', '#0E0415');
  h.drawVideoStillBackdrop(ctx, assetUrl('assets/scenes/ch5_organs.jpg'), 0, 0, 0.22, 160);

  const midX = WORLD_W * 0.5;
  const cy = 368;

  // Midline falx cerebri axis
  ctx.save();
  ctx.strokeStyle = 'rgba(252, 211, 77, 0.35)';
  ctx.lineWidth = 2;
  ctx.setLineDash([8, 8]);
  ctx.beginPath();
  ctx.moveTo(midX, 130);
  ctx.lineTo(midX, 595);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.restore();

  const drawLobe = (side: 'left' | 'right', cx: number, inflation: number, flash: number) => {
    const isExpected = w.expectedSide === side;
    const rx = 68 + (inflation / 100) * 118 + flash * 10;
    const ry = 84 + (inflation / 100) * 124 + flash * 10;
    const pulse = isExpected ? 1 + 0.05 * Math.sin(w.rhythmPhase * 2) : 1;

    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(pulse, pulse);

    // Outer target silhouette showing 100% cerebral cortex extent
    ctx.strokeStyle = isExpected ? 'rgba(52, 211, 153, 0.65)' : 'rgba(255, 255, 255, 0.16)';
    ctx.lineWidth = isExpected ? 3 : 1.5;
    ctx.setLineDash([7, 7]);
    ctx.beginPath();
    ctx.ellipse(0, 0, 186, 208, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);

    // Translucent glowing telencephalic lobe
    const grad = ctx.createRadialGradient(side === 'left' ? -24 : 24, -24, 10, 0, 0, ry);
    grad.addColorStop(0, side === 'left' ? 'rgba(233, 213, 255, 0.92)' : 'rgba(252, 231, 243, 0.92)');
    grad.addColorStop(0.55, side === 'left' ? 'rgba(168, 85, 247, 0.65)' : 'rgba(236, 72, 153, 0.65)');
    grad.addColorStop(1, 'rgba(30, 10, 48, 0.45)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = isExpected ? '#34D399' : '#F9A8D4';
    ctx.lineWidth = isExpected ? 4 : 2.5;
    ctx.stroke();

    // Organic cortical sulci folds emerging as inflation rises
    const foldCount = Math.floor(inflation / 22);
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.42)';
    ctx.lineWidth = 2.2;
    for (let i = 0; i < foldCount; i++) {
      const fy = -ry * 0.45 + i * (ry * 0.28);
      ctx.beginPath();
      ctx.moveTo(-rx * 0.45, fy);
      ctx.quadraticCurveTo(0, fy - 16 * Math.sin(t * 2 + i), rx * 0.45, fy);
      ctx.stroke();
    }

    ctx.restore();

    h.drawLabelPill(
      ctx,
      `${side === 'left' ? 'LEFT HEMISPHERE' : 'RIGHT HEMISPHERE'} · ${Math.round(inflation)}%`,
      cx,
      cy + 225,
      isExpected ? '#34D399' : '#E2E8F0'
    );
    if (isExpected) {
      h.drawLabelPill(
        ctx,
        side === 'left' ? 'PUMP LEFT [A / CLICK]' : 'PUMP RIGHT [D / CLICK]',
        cx,
        cy - 225,
        '#FDE047'
      );
    }
  };

  drawLobe('left', 435, w.leftInflation, w.leftFlash);
  drawLobe('right', 845, w.rightInflation, w.rightFlash);
}

// ============================================================================
// DAY 30: FGF GRADIENT SLINGSHOT (LOWER LIMB BUDS)
// ============================================================================
function renderDay30FgfSlingshot(
  ctx: CanvasRenderingContext2D,
  state: SimulationState,
  w: Day30FgfSlingshotState,
  h: Week1RenderHelpers
): void {
  const t = state.chapterElapsed;
  h.drawMicroscopicBackdrop(ctx, t, '#182832', '#101D24', '#081016');
  h.drawVideoStillBackdrop(ctx, assetUrl('assets/scenes/ch5_organs.jpg'), 0, 0, 0.2, 160);

  // Drifting inhibitor cloud in center
  const cloudX = WORLD_W * 0.5 + Math.sin(w.cloudPhase) * 140;
  const cloudY = 320 + Math.cos(w.cloudPhase * 0.8) * 55;
  const cloudGrad = ctx.createRadialGradient(cloudX, cloudY, 6, cloudX, cloudY, 48);
  cloudGrad.addColorStop(0, 'rgba(167, 139, 250, 0.72)');
  cloudGrad.addColorStop(1, 'rgba(109, 40, 217, 0.08)');
  ctx.fillStyle = cloudGrad;
  ctx.beginPath();
  ctx.arc(cloudX, cloudY, 48, 0, Math.PI * 2);
  ctx.fill();
  h.drawLabelPill(ctx, 'Inhibitor Cloud', cloudX, cloudY + 58, '#C4B5FD');

  // Caudal limb bud pockets (Left & Right flanks)
  for (const p of w.pockets) {
    const glow = ctx.createRadialGradient(p.x, p.y, 6, p.x, p.y, p.radius + 22);
    glow.addColorStop(0, p.hitFlash > 0 ? 'rgba(110, 231, 183, 0.95)' : 'rgba(251, 191, 36, 0.78)');
    glow.addColorStop(0.65, 'rgba(52, 211, 153, 0.34)');
    glow.addColorStop(1, 'rgba(16, 185, 129, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.radius + 22, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = p.hitFlash > 0 ? '#6EE7B7' : '#FCD34D';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
    ctx.stroke();

    h.drawLabelPill(
      ctx,
      p.side === 'left' ? 'Left Leg Bud Pocket' : 'Right Leg Bud Pocket',
      p.x,
      p.y - p.radius - 16,
      '#FDE68A'
    );
  }

  // Dotted parabolic FGF-8 trajectory preview
  const speed = DAY30_MAX_SPEED * w.aimPower;
  const vx = Math.cos(w.aimAngle) * speed;
  const vy = Math.sin(w.aimAngle) * speed;
  ctx.save();
  for (let i = 1; i <= 14; i++) {
    const dtStep = i * 0.065;
    const px = DAY30_LAUNCH_X + vx * dtStep;
    const py = DAY30_LAUNCH_Y - 12 + vy * dtStep + 0.5 * DAY30_GRAVITY * dtStep * dtStep;
    if (py > WORLD_H) break;
    ctx.fillStyle = `rgba(110, 231, 183, ${0.82 - i * 0.045})`;
    ctx.beginPath();
    ctx.arc(px, py, 4.5 - i * 0.18, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  // Slingshot cradle
  ctx.save();
  ctx.strokeStyle = '#FCD34D';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(DAY30_LAUNCH_X, DAY30_LAUNCH_Y, 26, Math.PI, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#34D399';
  ctx.beginPath();
  ctx.arc(DAY30_LAUNCH_X, DAY30_LAUNCH_Y - 12, 12, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Active flying FGF-8 packets
  for (const pkt of w.packets) {
    const g = ctx.createRadialGradient(pkt.x, pkt.y, 2, pkt.x, pkt.y, 18);
    g.addColorStop(0, '#FFFFFF');
    g.addColorStop(0.5, '#34D399');
    g.addColorStop(1, 'rgba(52, 211, 153, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(pkt.x, pkt.y, 18, 0, Math.PI * 2);
    ctx.fill();
  }

  h.drawLabelPill(ctx, `FGF-8 Slingshot · Power ${Math.round(w.aimPower * 100)}%`, DAY30_LAUNCH_X, DAY30_LAUNCH_Y + 34, '#6EE7B7');
}

// ============================================================================
// DAY 31: OPTIC FOCUS APERTURE (LENS PLACODES)
// ============================================================================
function renderDay31LensFocus(
  ctx: CanvasRenderingContext2D,
  state: SimulationState,
  w: Day31LensFocusState,
  h: Week1RenderHelpers
): void {
  const t = state.chapterElapsed;
  const cx = WORLD_W * 0.5;
  const cy = WORLD_H * 0.52;

  h.drawMicroscopicBackdrop(ctx, t, '#102438', '#0A1726', '#050C15');
  h.drawVideoStillBackdrop(ctx, assetUrl('assets/scenes/ch5_organs.jpg'), 0, 0, 0.2, 160);

  // Incoming golden light beams from left converging toward right retina
  const spread = (1 - w.focusSharpness) * 145;
  const retinaX = cx + 350;
  ctx.save();
  for (let i = -2; i <= 2; i++) {
    const startY = cy + i * 52;
    const endY = cy + i * (spread * 0.45);
    ctx.strokeStyle = w.focusSharpness > 0.85 ? 'rgba(253, 224, 71, 0.85)' : 'rgba(103, 232, 249, 0.45)';
    ctx.lineWidth = w.focusSharpness > 0.85 ? 3 : 2;
    ctx.beginPath();
    ctx.moveTo(95, startY);
    ctx.lineTo(cx, cy + i * 32);
    ctx.lineTo(retinaX, endY);
    ctx.stroke();
  }

  // Retinal cup arc on the right
  ctx.strokeStyle = '#F59E0B';
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.arc(cx + 215, cy, 145, -Math.PI * 0.38, Math.PI * 0.38);
  ctx.stroke();

  // Focal glow dot on retina
  const foveaGlow = ctx.createRadialGradient(retinaX, cy, 3, retinaX, cy, 18 + spread * 0.35);
  foveaGlow.addColorStop(0, '#FFFFFF');
  foveaGlow.addColorStop(0.5, w.focusSharpness > 0.8 ? '#FDE047' : '#38BDF8');
  foveaGlow.addColorStop(1, 'rgba(253, 224, 71, 0)');
  ctx.fillStyle = foveaGlow;
  ctx.beginPath();
  ctx.arc(retinaX, cy, 18 + spread * 0.35, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Target horizontal axis marker (angle 0 = right side)
  ctx.save();
  ctx.strokeStyle = 'rgba(52, 211, 153, 0.8)';
  ctx.lineWidth = 3;
  ctx.setLineDash([6, 6]);
  ctx.beginPath();
  ctx.moveTo(cx, cy);
  ctx.lineTo(cx + 205, cy);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.restore();

  // Draw the 3 nested crystal lens rings
  for (let i = 0; i < w.rings.length; i++) {
    const r = w.rings[i];
    const isSelected = i === w.selectedRing && !r.locked;
    ctx.save();
    ctx.strokeStyle = r.locked ? '#34D399' : isSelected ? '#FDE047' : 'rgba(148, 163, 184, 0.55)';
    ctx.lineWidth = isSelected ? 7 : 5;
    ctx.beginPath();
    ctx.arc(cx, cy, r.radius, 0, Math.PI * 2);
    ctx.stroke();

    // Prism alignment notch on the ring
    const nx = cx + Math.cos(r.angle) * r.radius;
    const ny = cy + Math.sin(r.angle) * r.radius;
    ctx.fillStyle = r.locked ? '#34D399' : isSelected ? '#FDE047' : '#38BDF8';
    ctx.beginPath();
    ctx.arc(nx, ny, isSelected ? 13 : 10, 0, Math.PI * 2);
    ctx.fill();

    // Target emerald notch on the optical axis
    ctx.strokeStyle = '#34D399';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(cx + r.radius, cy, 14, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  const active = w.rings[w.selectedRing];
  h.drawLabelPill(
    ctx,
    active && !active.locked
      ? `Tuning: ${active.label} — Align Notch to Emerald Axis & Press Space/Click`
      : `Optic Cup ${w.stage}/${w.totalStages} Crystallizing`,
    cx,
    138,
    '#FDE047'
  );
  h.drawLabelPill(ctx, 'Retinal Fovea', retinaX - 10, cy + 165, '#FCD34D');
}

// ============================================================================
// DAY 32: FRACTAL TREE SPROUTER (PRIMARY BRONCHIAL LUNG BUDS)
// ============================================================================
function renderDay32LungTree(
  ctx: CanvasRenderingContext2D,
  state: SimulationState,
  w: Day32LungTreeState,
  h: Week1RenderHelpers
): void {
  const t = state.chapterElapsed;
  h.drawMicroscopicBackdrop(ctx, t, '#26142A', '#170B1C', '#0C0510');
  h.drawVideoStillBackdrop(ctx, assetUrl('assets/scenes/ch5_organs.jpg'), 0, 0, 0.2, 160);

  // Translucent thoracic rib cage silhouette
  ctx.save();
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.28)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.ellipse(WORLD_W * 0.5, 405, 455, 220, 0, 0, Math.PI * 2);
  ctx.stroke();

  // Trachea trunk descending to carina
  ctx.strokeStyle = '#F9A8D4';
  ctx.lineWidth = 18;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(640, 125);
  ctx.lineTo(640, 225);
  ctx.stroke();

  // Bronchial branches
  for (const b of w.branches) {
    ctx.strokeStyle = b.side === 'left' ? '#38BDF8' : '#F472B6';
    ctx.lineWidth = Math.max(4, 14 - b.depth * 2.2);
    ctx.beginPath();
    ctx.moveTo(b.x1, b.y1);
    ctx.lineTo(b.x2, b.y2);
    ctx.stroke();

    if (b.isTip) {
      const isSelected = b.id === w.selectedTipId;
      ctx.fillStyle = isSelected ? '#FDE047' : '#E2E8F0';
      ctx.beginPath();
      ctx.arc(b.x2, b.y2, isSelected ? 12 : 8, 0, Math.PI * 2);
      ctx.fill();

      if (isSelected) {
        const ringR = 22 + Math.abs(Math.sin(w.pulsePhase)) * 34;
        ctx.strokeStyle = w.inGrowthWindow ? '#34D399' : '#FDE047';
        ctx.lineWidth = w.inGrowthWindow ? 4 : 2.5;
        ctx.beginPath();
        ctx.arc(b.x2, b.y2, ringR, 0, Math.PI * 2);
        ctx.stroke();
      }
    }
  }
  ctx.restore();

  h.drawLabelPill(
    ctx,
    w.inGrowthWindow ? 'OXYGEN BAND OPEN — TAP SPACE / CLICK TO SPROUT!' : 'Wait for Emerald Oxygen Band Around Active Tip',
    WORLD_W * 0.5,
    112,
    w.inGrowthWindow ? '#34D399' : '#FDE68A'
  );
  h.drawLabelPill(ctx, `Left Lung Splits: ${w.leftSplits}`, 260, 175, '#7DD3FC');
  h.drawLabelPill(ctx, `Right Lung Splits: ${w.rightSplits}`, WORLD_W - 260, 175, '#F9A8D4');
}

// ============================================================================
// DAY 33: ERYTHROCYTE FORGE TRIAGE (HEPATIC LIVER CORDS)
// ============================================================================
function renderDay33LiverForge(
  ctx: CanvasRenderingContext2D,
  state: SimulationState,
  w: Day33LiverForgeState,
  h: Week1RenderHelpers
): void {
  const t = state.chapterElapsed;
  h.drawMicroscopicBackdrop(ctx, t, '#3B1419', '#240B10', '#120508');
  h.drawVideoStillBackdrop(ctx, assetUrl('assets/scenes/ch5_organs.jpg'), 0, 0, 0.2, 160);

  // Hepatic Cord Forges
  for (const forge of DAY33_FORGE_SITES) {
    const ready = w.carryIron > 0 && w.carryHeme > 0;
    const grad = ctx.createRadialGradient(forge.x, forge.y, 10, forge.x, forge.y, 82);
    grad.addColorStop(0, ready ? 'rgba(52, 211, 153, 0.85)' : 'rgba(244, 63, 94, 0.72)');
    grad.addColorStop(1, 'rgba(136, 19, 55, 0.06)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(forge.x, forge.y, 82, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = ready ? '#34D399' : '#FB7185';
    ctx.lineWidth = ready ? 4 : 2.5;
    ctx.beginPath();
    ctx.arc(forge.x, forge.y, 64, 0, Math.PI * 2);
    ctx.stroke();

    h.drawLabelPill(
      ctx,
      ready ? `${forge.label} — DELIVER!` : forge.label,
      forge.x,
      forge.y - 84,
      ready ? '#34D399' : '#FDA4AF'
    );
  }

  // Drifting droplets (Iron, Heme, Waste)
  for (const d of w.droplets) {
    const color = d.kind === 'iron' ? '#38BDF8' : d.kind === 'heme' ? '#FBBF24' : '#A855F7';
    ctx.save();
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(d.x, d.y, d.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#0F172A';
    ctx.font = 'bold 12px Inter, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(d.kind === 'iron' ? 'Fe' : d.kind === 'heme' ? 'Hm' : '×', d.x, d.y);
    ctx.restore();
  }

  // Newborn erythrocytes flying out
  for (const rbc of w.erythrocytes) {
    ctx.save();
    ctx.fillStyle = '#F43F5E';
    ctx.beginPath();
    ctx.ellipse(rbc.x, rbc.y, 16, 11, 0.25, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#9F1239';
    ctx.beginPath();
    ctx.ellipse(rbc.x, rbc.y, 7, 4.5, 0.25, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Magnetic Hepatic Siphon cursor
  if (w.pulseFlash > 0) {
    ctx.save();
    ctx.strokeStyle = `rgba(251, 191, 36, ${w.pulseFlash * 0.8})`;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(w.siphonX, w.siphonY, 35 + (1 - w.pulseFlash) * 140, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  ctx.save();
  ctx.fillStyle = '#FDF4F0';
  ctx.strokeStyle = '#FCD34D';
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.arc(w.siphonX, w.siphonY, 22, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  h.drawLabelPill(
    ctx,
    `Siphon Cargo: ${w.carryIron} Fe + ${w.carryHeme} Heme`,
    w.siphonX,
    w.siphonY + 38,
    w.carryIron > 0 && w.carryHeme > 0 ? '#34D399' : '#FDE68A'
  );
}

// ============================================================================
// DAY 34: PADDLE PRESS SCULPTOR (HAND PLATES FLATTEN)
// ============================================================================
function renderDay34PaddlePress(
  ctx: CanvasRenderingContext2D,
  state: SimulationState,
  w: Day34PaddlePressState,
  h: Week1RenderHelpers
): void {
  const t = state.chapterElapsed;
  h.drawMicroscopicBackdrop(ctx, t, '#2D1624', '#1B0D16', '#0E060C');
  h.drawVideoStillBackdrop(ctx, assetUrl('assets/scenes/ch6_hand.jpg'), 0, 0, 0.24, 160);

  const baseY = 530;
  const maxColH = 260;
  const idealTopY = baseY - 0.50 * maxColH;

  // Ideal emerald paddle contour line
  ctx.save();
  ctx.strokeStyle = '#34D399';
  ctx.lineWidth = 3.5;
  ctx.setLineDash([10, 8]);
  ctx.beginPath();
  ctx.moveTo(290, idealTopY);
  ctx.lineTo(990, idealTopY);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.restore();
  h.drawLabelPill(ctx, 'Target Hand Paddle Contour', 640, idealTopY - 22, '#34D399');

  // 5 mesenchyme ridge columns
  for (const z of w.zones) {
    const colH = z.thickness * maxColH;
    const topY = baseY - colH;
    const colW = 104;
    const grad = ctx.createLinearGradient(z.x, topY, z.x, baseY);
    grad.addColorStop(0, z.locked ? '#34D399' : '#FDBA74');
    grad.addColorStop(1, z.locked ? '#065F46' : '#9A3412');

    ctx.save();
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.roundRect(z.x - colW * 0.5, topY, colW, colH, [24, 24, 10, 10]);
    ctx.fill();
    ctx.strokeStyle = z.locked ? '#A7F3D0' : '#FDE68A';
    ctx.lineWidth = 2.5;
    ctx.stroke();
    ctx.restore();

    h.drawLabelPill(ctx, z.locked ? `${z.label} ✓` : z.label, z.x, baseY + 26, z.locked ? '#6EE7B7' : '#FDE68A');
  }

  // Golden compression roller gliding above
  const rollerY = 215 + w.pressDepth * 135;
  ctx.save();
  ctx.fillStyle = '#FCD34D';
  ctx.strokeStyle = '#FEF3C7';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.roundRect(w.rollerX - 58, rollerY - 18, 116, 36, 18);
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  h.drawLabelPill(
    ctx,
    `Hand Plate ${w.stage}/${w.totalStages} · Hold Space / Click to Compress Ridge`,
    WORLD_W * 0.5,
    120,
    '#FDE047'
  );
}

// ============================================================================
// DAY 35: SPINE CHAIN COLLECTOR (30 SOMITE PAIRS)
// ============================================================================
function renderDay35SpineChain(
  ctx: CanvasRenderingContext2D,
  state: SimulationState,
  w: Day35SpineChainState,
  h: Week1RenderHelpers
): void {
  const t = state.chapterElapsed;
  h.drawMicroscopicBackdrop(ctx, t, '#241838', '#150D24', '#0A0614');
  h.drawVideoStillBackdrop(ctx, assetUrl('assets/scenes/ch5_organs.jpg'), 0, 0, 0.2, 160);

  // Paraxial mesoderm arena boundary
  ctx.save();
  ctx.strokeStyle = 'rgba(252, 211, 77, 0.35)';
  ctx.lineWidth = 3;
  ctx.strokeRect(
    DAY35_BOUNDS.minX - 18,
    DAY35_BOUNDS.minY - 18,
    DAY35_BOUNDS.maxX - DAY35_BOUNDS.minX + 36,
    DAY35_BOUNDS.maxY - DAY35_BOUNDS.minY + 36
  );
  ctx.restore();

  // Golden Somite Pair collectible orb
  const orbPulse = 1 + 0.12 * Math.sin(w.orbPhase);
  const orbGrad = ctx.createRadialGradient(w.orbX, w.orbY, 3, w.orbX, w.orbY, 28 * orbPulse);
  orbGrad.addColorStop(0, '#FFFFFF');
  orbGrad.addColorStop(0.5, '#FDE047');
  orbGrad.addColorStop(1, 'rgba(253, 224, 71, 0)');
  ctx.fillStyle = orbGrad;
  ctx.beginPath();
  ctx.arc(w.orbX, w.orbY, 28 * orbPulse, 0, Math.PI * 2);
  ctx.fill();
  h.drawLabelPill(ctx, '+2 Somite Pairs', w.orbX, w.orbY - 30, '#FDE047');

  // Notochord backbone line
  if (w.trail.length > 1) {
    ctx.save();
    ctx.strokeStyle = w.phaseTimer > 0 ? 'rgba(103, 232, 249, 0.7)' : 'rgba(253, 224, 71, 0.72)';
    ctx.lineWidth = 6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(w.trail[0].x, w.trail[0].y);
    for (let i = 1; i < w.trail.length; i++) {
      ctx.lineTo(w.trail[i].x, w.trail[i].y);
    }
    ctx.stroke();

    // Paired vertebral somite blocks flanking the spine
    for (let i = 3; i < w.trail.length - 1; i += 3) {
      const curr = w.trail[i];
      const prev = w.trail[i - 1];
      const segAngle = Math.atan2(prev.y - curr.y, prev.x - curr.x);
      const nx = -Math.sin(segAngle) * 12;
      const ny = Math.cos(segAngle) * 12;
      ctx.fillStyle = w.phaseTimer > 0 ? '#67E8F9' : '#34D399';
      ctx.beginPath();
      ctx.arc(curr.x + nx, curr.y + ny, 6, 0, Math.PI * 2);
      ctx.arc(curr.x - nx, curr.y - ny, 6, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // Cranial Notochord Head
  ctx.save();
  ctx.translate(w.headX, w.headY);
  ctx.rotate(w.angle);
  ctx.fillStyle = w.phaseTimer > 0 ? '#67E8F9' : '#FDE047';
  ctx.strokeStyle = '#FFFFFF';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.ellipse(0, 0, 18, 12, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  h.drawLabelPill(
    ctx,
    `Paired Somites: ${w.pairsCollected} / ${w.pairsRequired}`,
    WORLD_W * 0.5,
    112,
    '#6EE7B7'
  );
}
