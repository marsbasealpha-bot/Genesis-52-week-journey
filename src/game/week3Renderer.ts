import { assetUrl } from './assets';
import { WORLD_H, WORLD_W } from './chapters';
import type {
  Day15HerdingState,
  Day16SorterState,
  Day17BeamState,
  Day19OrigamiState,
  Day21ConstellationState,
  SimulationState,
} from './types';
import type { Week1RenderHelpers } from './week1Renderer';
import { DAY16_LANE_Y, DAY16_SPLITTER_X } from './week3Games';

export function renderWeek3Game(
  ctx: CanvasRenderingContext2D,
  state: SimulationState,
  h: Week1RenderHelpers
): void {
  const w = state.week3;
  if (!w) return;
  switch (w.mode) {
    case 'day15_herding':
      renderDay15Herding(ctx, state, w, h);
      break;
    case 'day16_sorter':
      renderDay16Sorter(ctx, state, w, h);
      break;
    case 'day17_shh_beam':
      renderDay17Beam(ctx, state, w, h);
      break;
    case 'day19_origami':
      renderDay19Origami(ctx, state, w, h);
      break;
    case 'day21_constellation':
      renderDay21Constellation(ctx, state, w, h);
      break;
  }
}

// ============================================================================
// DAY 15: GASTRULA CELL HERDING
// ============================================================================
function renderDay15Herding(
  ctx: CanvasRenderingContext2D,
  state: SimulationState,
  w: Day15HerdingState,
  h: Week1RenderHelpers
): void {
  const t = state.chapterElapsed;
  const grooveX = WORLD_W * 0.5;
  h.drawMicroscopicBackdrop(ctx, t, '#3E1428', '#260B18', '#12050C');
  h.drawVideoStillBackdrop(ctx, assetUrl('assets/scenes/ch4_neural.jpg'), 0, 0, 0.2, 160);

  // Embryonic disc backdrop oval
  ctx.save();
  ctx.fillStyle = 'rgba(136, 19, 55, 0.22)';
  ctx.strokeStyle = 'rgba(244, 196, 178, 0.28)';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.ellipse(grooveX, WORLD_H * 0.5, 480, 260, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Midline Primitive Groove target channel
  const grooveGrad = ctx.createLinearGradient(grooveX - 38, 0, grooveX + 38, 0);
  grooveGrad.addColorStop(0, 'rgba(52, 211, 153, 0)');
  grooveGrad.addColorStop(0.5, 'rgba(52, 211, 153, 0.55)');
  grooveGrad.addColorStop(1, 'rgba(52, 211, 153, 0)');
  ctx.fillStyle = grooveGrad;
  ctx.fillRect(grooveX - 38, 190, 76, 355);

  ctx.strokeStyle = '#6EE7B7';
  ctx.lineWidth = 3.5;
  ctx.setLineDash([8, 6]);
  ctx.strokeRect(grooveX - 24, 190, 48, 355);
  ctx.setLineDash([]);
  ctx.restore();

  h.drawLabelPill(ctx, 'PRIMITIVE GROOVE (HERD CELLS HERE)', grooveX, 168, '#A7F3D0');

  // Migrating epiblast stem cells
  for (let i = 0; i < w.cells.length; i++) {
    const c = w.cells[i];
    const pulse = 1 + Math.sin(c.phase) * 0.08;
    const grad = ctx.createRadialGradient(c.x - 4, c.y - 4, 2, c.x, c.y, c.radius * pulse);
    grad.addColorStop(0, '#FFFBEB');
    grad.addColorStop(0.55, '#F59E0B');
    grad.addColorStop(1, '#BE185D');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(c.x, c.y, c.radius * pulse, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#FEF08A';
    ctx.lineWidth = 2;
    ctx.stroke();
  }

  // Chemotactic pull pulse wave
  if (w.pulseWaveTimer > 0) {
    const r = 1 - w.pulseWaveTimer / 0.42;
    ctx.save();
    ctx.strokeStyle = `rgba(252, 211, 77, ${1 - r})`;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(w.pulseWaveX, w.pulseWaveY, 30 + r * 180, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  // Shepherd halo cursor
  ctx.save();
  ctx.translate(w.cursorX, w.cursorY);
  ctx.strokeStyle = '#FCD34D';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(0, 0, 36 + Math.sin(t * 5) * 3, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = 'rgba(252, 211, 77, 0.25)';
  ctx.fill();
  ctx.restore();
}

// ============================================================================
// DAY 16: TRILAMINAR LAYER SORTER
// ============================================================================
function renderDay16Sorter(
  ctx: CanvasRenderingContext2D,
  state: SimulationState,
  w: Day16SorterState,
  h: Week1RenderHelpers
): void {
  const t = state.chapterElapsed;
  h.drawMicroscopicBackdrop(ctx, t, '#351226', '#210A18', '#11050D');
  h.drawVideoStillBackdrop(ctx, assetUrl('assets/scenes/ch3_blastocyst.jpg'), 0, 0, 0.16, 160);

  // Incoming left gastrula conveyor belt
  ctx.fillStyle = 'rgba(30, 12, 22, 0.78)';
  ctx.strokeStyle = 'rgba(244, 196, 178, 0.32)';
  ctx.lineWidth = 2;
  ctx.fillRect(90, DAY16_LANE_Y[1] - 34, DAY16_SPLITTER_X - 90, 68);
  ctx.strokeRect(90, DAY16_LANE_Y[1] - 34, DAY16_SPLITTER_X - 90, 68);

  // Three Trilaminar Strata lanes on the right
  const laneMeta = [
    { label: 'ECTODERM (NERVES)', tag: 'ECTO', fill: 'rgba(56, 189, 248, 0.22)', stroke: '#38BDF8', text: '#BAE6FD' },
    { label: 'MESODERM (HEART/BONE)', tag: 'MESO', fill: 'rgba(251, 113, 133, 0.22)', stroke: '#FB7185', text: '#FECDD3' },
    { label: 'ENDODERM (ORGANS)', tag: 'ENDO', fill: 'rgba(251, 191, 36, 0.22)', stroke: '#FBBF24', text: '#FEF08A' },
  ];

  for (let lane = 0; lane < 3; lane++) {
    const y = DAY16_LANE_Y[lane];
    const active = lane === w.selectedLane;
    const m = laneMeta[lane];
    ctx.fillStyle = active ? m.fill : 'rgba(22, 8, 16, 0.72)';
    ctx.strokeStyle = active ? m.stroke : 'rgba(244, 196, 178, 0.22)';
    ctx.lineWidth = active ? 3.5 : 1.5;
    ctx.fillRect(DAY16_SPLITTER_X + 26, y - 42, 410, 84);
    ctx.strokeRect(DAY16_SPLITTER_X + 26, y - 42, 410, 84);

    h.drawLabelPill(ctx, m.label, DAY16_SPLITTER_X + 230, y - 54, m.text);
  }

  // Animated routing splitter arm connecting conveyor to active lane
  const targetY = DAY16_LANE_Y[w.selectedLane];
  ctx.save();
  ctx.strokeStyle = laneMeta[w.selectedLane].stroke;
  ctx.lineWidth = 10;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(DAY16_SPLITTER_X - 24, DAY16_LANE_Y[1]);
  ctx.lineTo(DAY16_SPLITTER_X + 36, targetY);
  ctx.stroke();

  ctx.fillStyle = '#FFFBEB';
  ctx.beginPath();
  ctx.arc(DAY16_SPLITTER_X - 24, DAY16_LANE_Y[1], 12, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Stem cell packets
  for (let i = 0; i < w.packets.length; i++) {
    const p = w.packets[i];
    const col = p.kind === 'ectoderm' ? '#38BDF8' : p.kind === 'mesoderm' ? '#FB7185' : '#FBBF24';
    const tag = p.kind === 'ectoderm' ? 'ECTO' : p.kind === 'mesoderm' ? 'MESO' : 'ENDO';
    ctx.save();
    ctx.fillStyle = col;
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(p.x, p.y, 24, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#0F172A';
    ctx.font = '800 12px Plus Jakarta Sans, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(tag, p.x, p.y + 1);
    ctx.restore();
  }
}

// ============================================================================
// DAY 17: SONIC HEDGEHOG BEAM RELAY
// ============================================================================
function renderDay17Beam(
  ctx: CanvasRenderingContext2D,
  state: SimulationState,
  w: Day17BeamState,
  h: Week1RenderHelpers
): void {
  const t = state.chapterElapsed;
  h.drawMicroscopicBackdrop(ctx, t, '#2B1330', '#1C0B22', '#0F0514');
  h.drawVideoStillBackdrop(ctx, assetUrl('assets/scenes/ch4_neural.jpg'), 0, 0, 0.18, 160);

  // Subtle dorsal alignment grid
  ctx.strokeStyle = 'rgba(244, 196, 178, 0.08)';
  ctx.lineWidth = 1;
  for (let x = 180; x <= 1100; x += 120) {
    ctx.beginPath();
    ctx.moveTo(x, 100);
    ctx.lineTo(x, 620);
    ctx.stroke();
  }

  // Glowing Sonic Hedgehog Morphogen Laser Beam
  if (w.beamPoints.length > 1) {
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = 'rgba(252, 211, 77, 0.28)';
    ctx.lineWidth = 18 + Math.sin(t * 14) * 3;
    ctx.beginPath();
    ctx.moveTo(w.beamPoints[0].x, w.beamPoints[0].y);
    for (let i = 1; i < w.beamPoints.length; i++) ctx.lineTo(w.beamPoints[i].x, w.beamPoints[i].y);
    ctx.stroke();

    ctx.strokeStyle = '#FEF08A';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(w.beamPoints[0].x, w.beamPoints[0].y);
    for (let i = 1; i < w.beamPoints.length; i++) ctx.lineTo(w.beamPoints[i].x, w.beamPoints[i].y);
    ctx.stroke();
    ctx.restore();
  }

  // Notochord Emitter
  ctx.save();
  ctx.fillStyle = '#F59E0B';
  ctx.strokeStyle = '#FFFBEB';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(w.emitterX, w.emitterY, 26, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
  h.drawLabelPill(ctx, 'NOTOCHORD Shh', w.emitterX, w.emitterY + 44, '#FEF08A');

  // Dormant / Lit Dorsal Neural Receptors
  for (let i = 0; i < w.receptors.length; i++) {
    const r = w.receptors[i];
    ctx.save();
    ctx.fillStyle = r.lit ? '#10B981' : 'rgba(51, 20, 44, 0.86)';
    ctx.strokeStyle = r.lit ? '#D1FAE5' : '#94A3B8';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.arc(r.x, r.y, r.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
    h.drawLabelPill(
      ctx,
      r.lit ? `RECEPTOR ${i + 1} LIT` : `RECEPTOR ${i + 1}`,
      r.x,
      r.y + r.radius + 18,
      r.lit ? '#6EE7B7' : '#CBD5E1'
    );
  }

  // Clickable Rotatable Crystalline Prism Mirrors
  for (let i = 0; i < w.mirrors.length; i++) {
    const m = w.mirrors[i];
    const selected = i === w.selectedMirrorIndex;
    ctx.save();
    ctx.translate(m.x, m.y);

    // Interactive target ring
    ctx.strokeStyle = selected ? '#FCD34D' : 'rgba(103, 232, 249, 0.45)';
    ctx.lineWidth = selected ? 3.5 : 2;
    ctx.beginPath();
    ctx.arc(0, 0, 36, 0, Math.PI * 2);
    ctx.stroke();

    // Reflective mirror slash ('/' = -45 deg, '\' = +45 deg)
    const ang = m.angleStep === 0 ? -Math.PI * 0.25 : Math.PI * 0.25;
    ctx.rotate(ang);
    ctx.strokeStyle = m.hit ? '#FEF08A' : '#67E8F9';
    ctx.lineWidth = 8;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-26, 0);
    ctx.lineTo(26, 0);
    ctx.stroke();
    ctx.restore();

    if (selected) {
      h.drawLabelPill(ctx, 'CLICK / SPACE TO FLIP', m.x, m.y - 48, '#FEF08A');
    }
  }
}

// ============================================================================
// DAY 19: BIO-ORIGAMI FOLD GUIDE
// ============================================================================
function renderDay19Origami(
  ctx: CanvasRenderingContext2D,
  state: SimulationState,
  w: Day19OrigamiState,
  h: Week1RenderHelpers
): void {
  const cx = WORLD_W * 0.5;
  const baseY = 465;
  const t = state.chapterElapsed;

  h.drawMicroscopicBackdrop(ctx, t, '#3A1328', '#240B1A', '#12050E');
  h.drawVideoStillBackdrop(ctx, assetUrl('assets/scenes/ch4_neural.jpg'), 0, 0, 0.22, 160);

  // Rhythmic crease ring pulsing around neural groove
  const ringR = 95 + w.waveError * 145;
  ctx.save();
  // Target emerald fold band
  ctx.strokeStyle = 'rgba(52, 211, 153, 0.5)';
  ctx.lineWidth = 18;
  ctx.beginPath();
  ctx.arc(cx, 345, 118, 0, Math.PI * 2);
  ctx.stroke();

  // Moving timing wave ring
  ctx.strokeStyle = w.inFoldWindow ? '#34D399' : '#FCD34D';
  ctx.lineWidth = w.inFoldWindow ? 6 : 3.5;
  ctx.beginPath();
  ctx.arc(cx, 345, ringR, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();

  // Symmetrical curling left & right neural folds (0 = flat plate, 1 = closed tube)
  const fold = w.currentAngle;
  const armLen = 215;
  const curlAngle = fold * 1.48; // radians curling upward & inward toward dorsal fusion

  ctx.save();
  for (const side of [-1, 1]) {
    const startX = cx + side * 24;
    const midX = cx + side * (24 + Math.cos(curlAngle * 0.6) * armLen * 0.55);
    const midY = baseY - Math.sin(curlAngle * 0.6) * armLen * 0.55 - 12;
    const tipX = cx + side * (24 + Math.cos(curlAngle) * armLen * (1 - fold * 0.84));
    const tipY = baseY - Math.sin(curlAngle) * armLen - fold * 60;

    ctx.strokeStyle = w.foldFlash > 0 ? '#6EE7B7' : '#F4978E';
    ctx.lineWidth = 22;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(startX, baseY);
    ctx.quadraticCurveTo(midX, midY, tipX, tipY);
    ctx.stroke();

    ctx.strokeStyle = '#FFF4EE';
    ctx.lineWidth = 6;
    ctx.stroke();

    // Glowing neural crest tip node
    ctx.fillStyle = w.inFoldWindow ? '#34D399' : '#FCD34D';
    ctx.beginPath();
    ctx.arc(tipX, tipY, 14, 0, Math.PI * 2);
    ctx.fill();
  }

  // Notochord anchor below the groove
  ctx.fillStyle = '#F59E0B';
  ctx.beginPath();
  ctx.arc(cx, baseY + 42, 18, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  h.drawLabelPill(ctx, 'NOTOCHORD ANCHOR', cx, baseY + 76, '#FDE68A');
  h.drawLabelPill(
    ctx,
    w.inFoldWindow ? 'EMERALD FOLD WINDOW — TAP SPACE / CLICK!' : `FOLD PROGRESS ${Math.round(fold * 100)}%`,
    cx,
    175 + Math.sin(t * 4) * 2,
    w.inFoldWindow ? '#6EE7B7' : '#FEF08A'
  );
}

// ============================================================================
// DAY 21: VASCULAR CONSTELLATION LINK
// ============================================================================
function renderDay21Constellation(
  ctx: CanvasRenderingContext2D,
  state: SimulationState,
  w: Day21ConstellationState,
  h: Week1RenderHelpers
): void {
  const t = state.chapterElapsed;
  h.drawMicroscopicBackdrop(ctx, t, '#481324', '#2C0A16', '#14040A');
  h.drawVideoStillBackdrop(ctx, assetUrl('assets/scenes/ch4_neural.jpg'), 0, 0, 0.18, 160);

  // Avascular Dead Zones (avoid)
  for (let i = 0; i < w.deadZones.length; i++) {
    const dz = w.deadZones[i];
    ctx.save();
    ctx.fillStyle = 'rgba(15, 4, 10, 0.85)';
    ctx.strokeStyle = 'rgba(192, 132, 252, 0.65)';
    ctx.lineWidth = 3;
    ctx.setLineDash([6, 6]);
    ctx.beginPath();
    ctx.arc(dz.x, dz.y, dz.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();
    h.drawLabelPill(ctx, 'DEAD ZONE', dz.x, dz.y, '#E9D5FF');
  }

  // Linked golden vascular vessels between islands
  if (w.linkedOrder.length > 0) {
    ctx.save();
    ctx.strokeStyle = '#FB7185';
    ctx.lineWidth = 12;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    const first = w.islands[w.linkedOrder[0]];
    ctx.moveTo(first.x, first.y);
    for (let i = 1; i < w.linkedOrder.length; i++) {
      const isl = w.islands[w.linkedOrder[i]];
      ctx.lineTo(isl.x, isl.y);
    }
    if (w.loopClosed) {
      ctx.lineTo(first.x, first.y);
    } else {
      ctx.lineTo(w.tipX, w.tipY);
    }
    ctx.stroke();

    ctx.strokeStyle = '#FEF08A';
    ctx.lineWidth = 4;
    ctx.stroke();
    ctx.restore();
  }

  // Blood Islands
  const readyToClose = w.linkedOrder.length >= w.islands.length && !w.loopClosed;
  for (let i = 0; i < w.islands.length; i++) {
    const isl = w.islands[i];
    const pulse = 1 + Math.sin(isl.pulsePhase) * 0.08;
    const isCloseTarget = readyToClose && i === 0;
    ctx.save();
    ctx.fillStyle = isCloseTarget ? '#10B981' : isl.linked ? '#F59E0B' : '#E11D48';
    ctx.strokeStyle = isCloseTarget ? '#D1FAE5' : isl.linked ? '#FEF08A' : '#FECDD3';
    ctx.lineWidth = isCloseTarget ? 4.5 : 3;
    ctx.beginPath();
    ctx.arc(isl.x, isl.y, isl.radius * pulse, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#FFFBEB';
    ctx.font = '800 13px Plus Jakarta Sans, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(i + 1), isl.x, isl.y + 1);
    ctx.restore();

    if (isCloseTarget) {
      h.drawLabelPill(ctx, 'RETURN HERE TO CLOSE LOOP!', isl.x, isl.y - 42, '#6EE7B7');
    }
  }

  // Active Endothelial Tip Cell
  ctx.save();
  ctx.translate(w.tipX, w.tipY);
  if (w.burstTimer > 0) {
    ctx.strokeStyle = '#FCD34D';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.arc(0, 0, 28 + Math.sin(t * 24) * 3, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.fillStyle = '#FFFBEB';
  ctx.strokeStyle = '#F59E0B';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(0, 0, 13, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}
