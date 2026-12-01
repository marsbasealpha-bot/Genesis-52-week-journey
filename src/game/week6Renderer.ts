import { assetUrl } from './assets';
import { WORLD_H, WORLD_W } from './chapters';
import type {
  Day36FourValvesState,
  Day37MelaninMosaicState,
  Day38EarHillocksState,
  Day39FacialMergeState,
  Day40SynapseChainState,
  Day41RayTracerState,
  Day42JointPendulumState,
  SimulationState,
} from './types';
import type { Week1RenderHelpers } from './week1Renderer';
import { DAY36_VALVES, DAY39_LAYER_LABELS } from './week6Games';

export function renderWeek6Game(
  ctx: CanvasRenderingContext2D,
  state: SimulationState,
  h: Week1RenderHelpers
): void {
  const w = state.week6;
  if (!w) return;
  switch (w.mode) {
    case 'day36_four_valves':
      renderDay36FourValves(ctx, state, w, h);
      break;
    case 'day37_melanin_mosaic':
      renderDay37MelaninMosaic(ctx, state, w, h);
      break;
    case 'day38_ear_hillocks':
      renderDay38EarHillocks(ctx, state, w, h);
      break;
    case 'day39_facial_merge':
      renderDay39FacialMerge(ctx, state, w, h);
      break;
    case 'day40_synapse_chain':
      renderDay40SynapseChain(ctx, state, w, h);
      break;
    case 'day41_ray_tracer':
      renderDay41RayTracer(ctx, state, w, h);
      break;
    case 'day42_joint_pendulum':
      renderDay42JointPendulum(ctx, state, w, h);
      break;
  }
}

// ============================================================================
// DAY 36: FOUR-VALVE FLOW CONTROLLER (4-CHAMBER HEART)
// ============================================================================
function renderDay36FourValves(
  ctx: CanvasRenderingContext2D,
  state: SimulationState,
  w: Day36FourValvesState,
  h: Week1RenderHelpers
): void {
  const t = state.chapterElapsed;
  const cx = WORLD_W * 0.5;
  const cy = 370;

  h.drawMicroscopicBackdrop(ctx, t, '#3A111D', '#220912', '#110409');
  h.drawVideoStillBackdrop(ctx, assetUrl('assets/scenes/ch4_neural.jpg'), 0, 0, 0.2, 160);

  // Four-chamber translucent heart silhouette & septal cross
  ctx.save();
  const heartGrad = ctx.createRadialGradient(cx, cy, 18, cx, cy, 240);
  heartGrad.addColorStop(0, 'rgba(244, 63, 94, 0.34)');
  heartGrad.addColorStop(1, 'rgba(136, 19, 55, 0.05)');
  ctx.fillStyle = heartGrad;
  ctx.beginPath();
  ctx.ellipse(cx, cy, 250, 205, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = 'rgba(253, 164, 175, 0.45)';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(cx, cy - 185);
  ctx.lineTo(cx, cy + 185);
  ctx.moveTo(cx - 225, cy);
  ctx.lineTo(cx + 225, cy);
  ctx.stroke();
  ctx.restore();

  // Four valve channels and emerald timing gates
  for (const v of DAY36_VALVES) {
    const flash = w.valveFlash[v.index];
    ctx.save();
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.16)';
    ctx.lineWidth = 14;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(v.startX, v.startY);
    ctx.lineTo(v.gateX, v.gateY);
    ctx.stroke();

    // Emerald gate ring
    ctx.strokeStyle = flash > 0 ? '#6EE7B7' : '#34D399';
    ctx.lineWidth = flash > 0 ? 5.5 : 3.5;
    ctx.beginPath();
    ctx.arc(v.gateX, v.gateY, 26 + flash * 8, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    h.drawLabelPill(ctx, `${v.label} [${v.keyHint}]`, v.startX, v.startY - 26, v.index >= 2 ? '#FDA4AF' : '#7DD3FC');
  }

  // Incoming blood pulses
  for (const p of w.pulses) {
    const v = DAY36_VALVES[p.valveIndex];
    const px = v.startX + (v.gateX - v.startX) * Math.min(1.15, p.progress);
    const py = v.startY + (v.gateY - v.startY) * Math.min(1.15, p.progress);
    const inWin = p.progress >= 0.72 && p.progress <= 1.08;
    const color = inWin ? '#34D399' : p.oxygenated ? '#FB7185' : '#38BDF8';
    ctx.save();
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(px, py, inWin ? 18 : 14, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 2.5;
    ctx.stroke();
    ctx.restore();
  }

  h.drawLabelPill(ctx, '4-Chamber Cardiac Septum — Tap Space / Key / Click on Emerald Gate', cx, 118, '#FDE047');
}

// ============================================================================
// DAY 37: MELANIN MOSAIC FLOOD-FILL (RETINAL PIGMENT)
// ============================================================================
function renderDay37MelaninMosaic(
  ctx: CanvasRenderingContext2D,
  state: SimulationState,
  w: Day37MelaninMosaicState,
  h: Week1RenderHelpers
): void {
  const t = state.chapterElapsed;
  h.drawMicroscopicBackdrop(ctx, t, '#24180E', '#160E08', '#0A0604');
  h.drawVideoStillBackdrop(ctx, assetUrl('assets/scenes/ch5_organs.jpg'), 0, 0, 0.2, 160);

  // Outer retinal dome boundary
  ctx.save();
  ctx.strokeStyle = 'rgba(251, 191, 36, 0.35)';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.ellipse(WORLD_W * 0.5, 370, 415, 220, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();

  // Pigment epithelium cells (hexagonal tiles)
  for (const c of w.cells) {
    ctx.save();
    ctx.translate(c.x, c.y);
    ctx.beginPath();
    for (let i = 0; i < 6; i++) {
      const a = (i * Math.PI) / 3 + Math.PI / 6;
      const rx = Math.cos(a) * 44;
      const ry = Math.sin(a) * 44;
      if (i === 0) ctx.moveTo(rx, ry);
      else ctx.lineTo(rx, ry);
    }
    ctx.closePath();

    if (c.shaded) {
      ctx.fillStyle = `rgba(92, 45, 16, ${0.55 + c.shadeAnim * 0.4})`;
      ctx.strokeStyle = '#F59E0B';
      ctx.lineWidth = 3;
    } else {
      ctx.fillStyle = 'rgba(254, 243, 199, 0.16)';
      ctx.strokeStyle = 'rgba(253, 224, 71, 0.45)';
      ctx.lineWidth = 2;
    }
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  // Melanin brush pulse & reticle
  if (w.pulseFlash > 0) {
    ctx.save();
    ctx.strokeStyle = `rgba(245, 158, 11, ${w.pulseFlash * 0.85})`;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(w.cursorX, w.cursorY, 26 + (1 - w.pulseFlash) * 115, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  ctx.save();
  ctx.strokeStyle = '#FDE047';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(w.cursorX, w.cursorY, 22, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();

  h.drawLabelPill(
    ctx,
    `Retinal Melanin Shield: ${w.shadedCount} / ${w.totalCells} Epithelial Cells`,
    WORLD_W * 0.5,
    118,
    '#FCD34D'
  );
}

// ============================================================================
// DAY 38: SIX-HILLOCK TANGRAM FIT (EXTERNAL EAR HILLOCKS)
// ============================================================================
function renderDay38EarHillocks(
  ctx: CanvasRenderingContext2D,
  state: SimulationState,
  w: Day38EarHillocksState,
  h: Week1RenderHelpers
): void {
  const t = state.chapterElapsed;
  const cx = WORLD_W * 0.5;
  const cy = 368;

  h.drawMicroscopicBackdrop(ctx, t, '#2E1826', '#1C0E18', '#0F070D');
  h.drawVideoStillBackdrop(ctx, assetUrl('assets/scenes/ch5_organs.jpg'), 0, 0, 0.2, 160);

  // First pharyngeal cleft center ear canal opening
  ctx.save();
  ctx.fillStyle = 'rgba(15, 23, 42, 0.72)';
  ctx.strokeStyle = '#F9A8D4';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.ellipse(cx + 4, cy + 6, 36, 48, 0.15, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
  h.drawLabelPill(ctx, 'Pharyngeal Cleft', cx + 4, cy + 6, '#FBCFE8');

  // Target auricular sockets
  for (let i = 0; i < w.pieces.length; i++) {
    const p = w.pieces[i];
    ctx.save();
    ctx.strokeStyle = p.locked ? '#34D399' : i === w.activeIndex ? '#FDE047' : 'rgba(255, 255, 255, 0.28)';
    ctx.lineWidth = p.locked ? 3.5 : 2.5;
    ctx.setLineDash(p.locked ? [] : [6, 6]);
    ctx.beginPath();
    ctx.arc(p.targetX, p.targetY, p.radius, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();
  }

  // Hillock pieces
  for (let i = 0; i < w.pieces.length; i++) {
    const p = w.pieces[i];
    const isActive = i === w.activeIndex && !p.locked;
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(p.angle);
    const grad = ctx.createRadialGradient(-6, -6, 4, 0, 0, p.radius);
    grad.addColorStop(0, '#FFF1F2');
    grad.addColorStop(0.55, p.locked ? '#34D399' : isActive ? '#FBBF24' : '#F472B6');
    grad.addColorStop(1, p.locked ? '#065F46' : '#831843');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.ellipse(0, 0, p.radius, p.radius * 0.78, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = isActive ? '#FFFFFF' : '#FDE68A';
    ctx.lineWidth = isActive ? 3.5 : 2;
    ctx.stroke();
    ctx.restore();

    h.drawLabelPill(ctx, p.label, p.x, p.y - p.radius - 12, p.locked ? '#6EE7B7' : '#FDE68A');
  }

  // Sculpting wand cursor
  ctx.save();
  ctx.strokeStyle = '#67E8F9';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(w.cursorX, w.cursorY, 20, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}

// ============================================================================
// DAY 39: FACIAL ARCH BRIDGE-MERGE (NASAL PITS & UPPER LIP FUSION)
// ============================================================================
function renderDay39FacialMerge(
  ctx: CanvasRenderingContext2D,
  state: SimulationState,
  w: Day39FacialMergeState,
  h: Week1RenderHelpers
): void {
  const t = state.chapterElapsed;
  const cx = WORLD_W * 0.5;

  h.drawMicroscopicBackdrop(ctx, t, '#341624', '#200C17', '#10050B');
  h.drawVideoStillBackdrop(ctx, assetUrl('assets/scenes/ch5_organs.jpg'), 0, 0, 0.2, 160);

  // Midline philtrum emerald alignment band
  ctx.save();
  ctx.fillStyle = w.inMergeWindow ? 'rgba(52, 211, 153, 0.28)' : 'rgba(52, 211, 153, 0.1)';
  ctx.fillRect(cx - 42, 160, 84, 415);
  ctx.strokeStyle = w.inMergeWindow ? '#34D399' : 'rgba(52, 211, 153, 0.45)';
  ctx.lineWidth = 3;
  ctx.strokeRect(cx - 42, 160, 84, 415);
  ctx.restore();

  // Draw all 6 facial arch layers (fused + active oscillating prominences)
  for (let i = 0; i < w.layersRequired; i++) {
    const y = 215 + i * 58;
    const isFused = i < w.layer;
    const isActive = i === w.layer;
    const halfGap = isFused ? 0 : isActive ? w.gap * 240 : 190;

    ctx.save();
    if (isFused) {
      ctx.fillStyle = '#34D399';
      ctx.beginPath();
      ctx.roundRect(cx - 210, y - 16, 420, 32, 16);
      ctx.fill();
    } else {
      const color = isActive ? (w.inMergeWindow ? '#34D399' : '#FDBA74') : 'rgba(244, 196, 178, 0.35)';
      ctx.fillStyle = color;
      // Left prominence
      ctx.beginPath();
      ctx.roundRect(cx - halfGap - 185, y - 16, 185, 32, 16);
      ctx.fill();
      // Right prominence
      ctx.beginPath();
      ctx.roundRect(cx + halfGap, y - 16, 185, 32, 16);
      ctx.fill();
    }
    ctx.restore();

    const lbl = DAY39_LAYER_LABELS[i] ?? `Arch ${i + 1}`;
    h.drawLabelPill(ctx, isFused ? `${lbl} ✓` : lbl, cx, y, isFused ? '#A7F3D0' : isActive ? '#FDE047' : '#CBD5E1');
  }

  h.drawLabelPill(
    ctx,
    w.inMergeWindow ? 'MIDLINE SEAM ALIGNED — PRESS SPACE / CLICK TO FUSE!' : 'Wait for Left & Right Facial Arches to Meet at Center',
    cx,
    122,
    w.inMergeWindow ? '#34D399' : '#FDE68A'
  );
}

// ============================================================================
// DAY 40: SYNAPSE CHAIN REACTION (FIRST REFLEXIVE BRAINWAVES)
// ============================================================================
function renderDay40SynapseChain(
  ctx: CanvasRenderingContext2D,
  state: SimulationState,
  w: Day40SynapseChainState,
  h: Week1RenderHelpers
): void {
  const t = state.chapterElapsed;
  h.drawMicroscopicBackdrop(ctx, t, '#101B38', '#091024', '#040712');
  h.drawVideoStillBackdrop(ctx, assetUrl('assets/scenes/ch4_neural.jpg'), 0, 0, 0.22, 160);

  // Target neural reflex pathway hints
  ctx.save();
  ctx.strokeStyle = 'rgba(103, 232, 249, 0.25)';
  ctx.lineWidth = 3;
  ctx.setLineDash([8, 8]);
  ctx.beginPath();
  for (let i = 0; i < w.nodes.length; i++) {
    if (i === 0) ctx.moveTo(w.nodes[i].x, w.nodes[i].y);
    else ctx.lineTo(w.nodes[i].x, w.nodes[i].y);
  }
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.restore();

  // Draw axon beams and neurons
  for (let i = 0; i < w.nodes.length; i++) {
    const n = w.nodes[i];
    const next = w.nodes[i + 1];
    const isSelected = i === w.selectedIndex && !w.cascadeActive;

    // Axon directional ray
    if (next) {
      const len = Math.hypot(next.x - n.x, next.y - n.y);
      const ax = n.x + Math.cos(n.angle) * (n.aligned ? len : 92);
      const ay = n.y + Math.sin(n.angle) * (n.aligned ? len : 92);
      ctx.save();
      ctx.strokeStyle = n.fired ? '#FDE047' : n.aligned ? '#34D399' : '#38BDF8';
      ctx.lineWidth = n.fired ? 7 : n.aligned ? 4.5 : 3;
      ctx.beginPath();
      ctx.moveTo(n.x, n.y);
      ctx.lineTo(ax, ay);
      ctx.stroke();
      ctx.restore();
    }

    // Neuron soma
    ctx.save();
    const r = isSelected ? 32 : 26;
    ctx.fillStyle = n.fired ? '#FDE047' : n.aligned ? '#10B981' : '#1E293B';
    ctx.strokeStyle = isSelected ? '#FDE047' : n.aligned ? '#6EE7B7' : '#67E8F9';
    ctx.lineWidth = isSelected ? 4.5 : 2.5;
    ctx.beginPath();
    ctx.arc(n.x, n.y, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    h.drawLabelPill(ctx, n.label, n.x, n.y + 44, n.fired ? '#FDE047' : n.aligned ? '#6EE7B7' : '#E2E8F0');
  }

  h.drawLabelPill(
    ctx,
    w.cascadeActive
      ? 'REFLEX BRAINWAVE CASCADING ACROSS ALL MOTOR NEURONS!'
      : `Reflex Circuit ${w.stage}/${w.totalStages} · Click Any Neuron (or A/D + Space) to Rotate Axon`,
    WORLD_W * 0.5,
    118,
    w.cascadeActive ? '#FDE047' : '#67E8F9'
  );
}

// ============================================================================
// DAY 41: CARTILAGE RAY TRACER (DIGITAL RAYS CONDENSE)
// ============================================================================
function renderDay41RayTracer(
  ctx: CanvasRenderingContext2D,
  state: SimulationState,
  w: Day41RayTracerState,
  h: Week1RenderHelpers
): void {
  const t = state.chapterElapsed;
  const palmX = WORLD_W * 0.5;
  const palmY = 535;

  h.drawMicroscopicBackdrop(ctx, t, '#2B1624', '#180B15', '#0C050B');
  h.drawVideoStillBackdrop(ctx, assetUrl('assets/scenes/ch6_hand.jpg'), 0, 0, 0.26, 160);

  // Translucent flattened hand plate silhouette
  ctx.save();
  const plateGrad = ctx.createRadialGradient(palmX, 420, 25, palmX, 420, 290);
  plateGrad.addColorStop(0, 'rgba(253, 186, 116, 0.36)');
  plateGrad.addColorStop(1, 'rgba(251, 146, 60, 0.04)');
  ctx.fillStyle = plateGrad;
  ctx.beginPath();
  ctx.ellipse(palmX, 415, 290, 215, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Five digital rays & cartilage condensation nodes
  for (const ray of w.rays) {
    const tip = ray.nodes[ray.nodes.length - 1];
    ctx.save();
    ctx.strokeStyle = ray.completed ? '#F8FAFC' : 'rgba(253, 224, 71, 0.35)';
    ctx.lineWidth = ray.completed ? 12 : 4;
    ctx.lineCap = 'round';
    ctx.setLineDash(ray.completed ? [] : [8, 8]);
    ctx.beginPath();
    ctx.moveTo(palmX, palmY);
    ctx.lineTo(tip.x, tip.y);
    ctx.stroke();
    ctx.setLineDash([]);

    for (const n of ray.nodes) {
      ctx.fillStyle = n.condensed ? '#F8FAFC' : 'rgba(253, 224, 71, 0.45)';
      ctx.strokeStyle = n.condensed ? '#34D399' : '#FCD34D';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(n.x, n.y, n.condensed ? 12 : 9, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    ctx.restore();

    h.drawLabelPill(ctx, ray.completed ? `${ray.label} ✓` : ray.label, tip.x, tip.y - 24, ray.completed ? '#6EE7B7' : '#FDE68A');
  }

  // Chondrocyte tracing beam reticle
  const r = 24 + Math.sin(w.beamPulse) * 4;
  ctx.save();
  ctx.strokeStyle = '#34D399';
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.arc(w.cursorX, w.cursorY, r, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}

// ============================================================================
// DAY 42: JOINT HINGE PENDULUM (ELBOW & WRIST FLEXION)
// ============================================================================
function renderDay42JointPendulum(
  ctx: CanvasRenderingContext2D,
  state: SimulationState,
  w: Day42JointPendulumState,
  h: Week1RenderHelpers
): void {
  const t = state.chapterElapsed;
  const cx = WORLD_W * 0.5;
  const heartY = 395;

  h.drawMicroscopicBackdrop(ctx, t, '#351428', '#1F0A18', '#10040C');
  h.drawVideoStillBackdrop(ctx, assetUrl('assets/scenes/ch6_hand.jpg'), 0, 0, 0.22, 160);

  // Beating central heart glow
  const beat = 1 + 0.08 * Math.sin(t * 5.2) + w.flexFlash * 0.16;
  const heartGrad = ctx.createRadialGradient(cx, heartY, 10, cx, heartY, 110 * beat);
  heartGrad.addColorStop(0, 'rgba(251, 113, 133, 0.92)');
  heartGrad.addColorStop(0.55, 'rgba(244, 63, 94, 0.42)');
  heartGrad.addColorStop(1, 'rgba(136, 19, 55, 0)');
  ctx.fillStyle = heartGrad;
  ctx.beginPath();
  ctx.arc(cx, heartY, 110 * beat, 0, Math.PI * 2);
  ctx.fill();

  // Emerald target flexion zone over the heart
  ctx.save();
  ctx.strokeStyle = w.inTargetArc ? '#34D399' : 'rgba(52, 211, 153, 0.42)';
  ctx.lineWidth = w.inTargetArc ? 6 : 3;
  ctx.beginPath();
  ctx.arc(cx, heartY, 82, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();

  // Draw Left & Right hinged embryonic forearms
  const drawForearm = (shoulderX: number, dir: 1 | -1, angle: number) => {
    const shoulderY = 250;
    const elbowX = shoulderX + dir * 130;
    const elbowY = 395;
    const forearmLen = 195;
    const handX = elbowX + Math.cos(angle + (dir === 1 ? 0 : Math.PI)) * forearmLen;
    const handY = elbowY + Math.sin(angle + (dir === 1 ? 0 : Math.PI)) * forearmLen;

    ctx.save();
    ctx.strokeStyle = '#FDBA74';
    ctx.lineWidth = 18;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(shoulderX, shoulderY);
    ctx.lineTo(elbowX, elbowY);
    ctx.lineTo(handX, handY);
    ctx.stroke();

    // Elbow hinge glow
    ctx.fillStyle = '#FDE047';
    ctx.beginPath();
    ctx.arc(elbowX, elbowY, 11, 0, Math.PI * 2);
    ctx.fill();

    // Tiny sculpted hand paddle
    ctx.fillStyle = w.inTargetArc ? '#34D399' : '#FFF7ED';
    ctx.strokeStyle = '#FDE68A';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(handX, handY, 20, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  };

  drawForearm(285, 1, w.leftAngle);
  drawForearm(WORLD_W - 285, -1, w.rightAngle);

  h.drawLabelPill(
    ctx,
    w.inTargetArc ? 'HANDS OVER HEART — TAP SPACE / CLICK TO FLEX!' : 'Time Elbow Flexion When Both Hands Cross the Emerald Ring',
    cx,
    122,
    w.inTargetArc ? '#34D399' : '#FDE68A'
  );
}
