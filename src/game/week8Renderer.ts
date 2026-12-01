import { assetUrl } from './assets';
import { WORLD_H, WORLD_W } from './chapters';
import type {
  Day50FingerPianoState,
  Day51GlialClimberState,
  Day52ForamenShuntState,
  Day53GyroLabyrinthState,
  Day54AmnioticStretchState,
  Day55SystemsBlitzState,
  SimulationState,
} from './types';
import type { Week1RenderHelpers } from './week1Renderer';
import {
  DAY51_LANE_X,
  DAY52_ENTRY_Y,
  DAY52_LOWER_Y,
  DAY52_SWITCH_X,
  DAY52_UPPER_Y,
  DAY55_SYSTEMS,
} from './week8Games';

export function renderWeek8Game(
  ctx: CanvasRenderingContext2D,
  state: SimulationState,
  h: Week1RenderHelpers
): void {
  const w = state.week8;
  if (!w) return;
  switch (w.mode) {
    case 'day50_finger_piano':
      renderDay50FingerPiano(ctx, state, w, h);
      break;
    case 'day51_glial_climber':
      renderDay51GlialClimber(ctx, state, w, h);
      break;
    case 'day52_foramen_shunt':
      renderDay52ForamenShunt(ctx, state, w, h);
      break;
    case 'day53_gyro_labyrinth':
      renderDay53GyroLabyrinth(ctx, state, w, h);
      break;
    case 'day54_amniotic_stretch':
      renderDay54AmnioticStretch(ctx, state, w, h);
      break;
    case 'day55_systems_blitz':
      renderDay55SystemsBlitz(ctx, state, w, h);
      break;
  }
}

// ============================================================================
// DAY 50: TEN-DIGIT PIANO ETUDE (TEN DISTINCT FINGERS SCULPTED)
// ============================================================================
function renderDay50FingerPiano(
  ctx: CanvasRenderingContext2D,
  state: SimulationState,
  w: Day50FingerPianoState,
  h: Week1RenderHelpers
): void {
  const t = state.chapterElapsed;
  h.drawMicroscopicBackdrop(ctx, t, '#2D1628', '#1A0B18', '#0D050D');
  h.drawVideoStillBackdrop(ctx, assetUrl('assets/scenes/ch6_hand.jpg'), 0, 0, 0.24, 160);

  const targetIdx = w.sequence[w.stepIndex];

  for (const pad of w.pads) {
    const isTarget = pad.index === targetIdx;
    const isSelected = pad.index === w.selectedPad;
    const flexOffset = pad.flexAnim * 36;
    const hgt = 225 - flexOffset;
    const topY = 555 - hgt;

    ctx.save();
    const grad = ctx.createLinearGradient(pad.x, topY, pad.x, 555);
    if (pad.played) {
      grad.addColorStop(0, '#34D399');
      grad.addColorStop(1, '#065F46');
    } else if (isTarget) {
      grad.addColorStop(0, '#FDE047');
      grad.addColorStop(1, '#B45309');
    } else {
      grad.addColorStop(0, 'rgba(253, 186, 116, 0.72)');
      grad.addColorStop(1, 'rgba(154, 52, 18, 0.45)');
    }
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.roundRect(pad.x - 32, topY, 64, hgt, [28, 28, 12, 12]);
    ctx.fill();

    ctx.strokeStyle = isTarget ? '#FFFFFF' : isSelected ? '#67E8F9' : 'rgba(255, 255, 255, 0.35)';
    ctx.lineWidth = isTarget ? 4.5 : isSelected ? 3 : 2;
    ctx.stroke();

    // Nascent translucent fingernail oval at tip
    ctx.fillStyle = 'rgba(255, 255, 255, 0.55)';
    ctx.beginPath();
    ctx.ellipse(pad.x, topY + 26, 16, 12, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#0F172A';
    ctx.font = 'bold 15px Inter, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(pad.label, pad.x, 520);
    ctx.restore();
  }

  h.drawLabelPill(ctx, 'LEFT HAND (L5–L1)', 390, 200, '#FDE68A');
  h.drawLabelPill(ctx, 'RIGHT HAND (R1–R5)', 890, 200, '#FDE68A');
  h.drawLabelPill(
    ctx,
    `Ten-Digit Arpeggio: Strike Glowing Golden Finger (${w.stepIndex}/${w.sequence.length})`,
    WORLD_W * 0.5,
    120,
    '#34D399'
  );
}

// ============================================================================
// DAY 51: GLIAL LADDER CLIMBER (CORTICAL BRAIN FOLDS DEEPEN)
// ============================================================================
function renderDay51GlialClimber(
  ctx: CanvasRenderingContext2D,
  state: SimulationState,
  w: Day51GlialClimberState,
  h: Week1RenderHelpers
): void {
  const t = state.chapterElapsed;
  h.drawMicroscopicBackdrop(ctx, t, '#211338', '#140A24', '#0A0514');
  h.drawVideoStillBackdrop(ctx, assetUrl('assets/scenes/ch4_neural.jpg'), 0, 0, 0.22, 160);

  // Three vertical radial glial fiber ladders
  const scrollOffset = (w.altitude * 1.4) % 48;
  ctx.save();
  for (let i = 0; i < 3; i++) {
    const lx = DAY51_LANE_X[i];
    ctx.strokeStyle = i === w.lane ? 'rgba(192, 132, 252, 0.85)' : 'rgba(148, 163, 184, 0.35)';
    ctx.lineWidth = i === w.lane ? 8 : 5;
    ctx.beginPath();
    ctx.moveTo(lx, 125);
    ctx.lineTo(lx, 600);
    ctx.stroke();

    // Scrolling glial rungs
    ctx.strokeStyle = 'rgba(253, 224, 71, 0.32)';
    ctx.lineWidth = 3;
    for (let y = 130 + scrollOffset; y < 595; y += 48) {
      ctx.beginPath();
      ctx.moveTo(lx - 26, y);
      ctx.lineTo(lx + 26, y);
      ctx.stroke();
    }
  }
  ctx.restore();

  // Inhibitory roadblocks descending lanes
  for (const o of w.obstacles) {
    const ox = DAY51_LANE_X[o.lane];
    ctx.save();
    ctx.fillStyle = '#EF4444';
    ctx.strokeStyle = '#FECACA';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(ox - 34, o.y - 16, 68, 32, 12);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  // Migrating newborn cortical neuron
  ctx.save();
  const r = 22 + w.hopFlash * 7;
  ctx.fillStyle = '#34D399';
  ctx.strokeStyle = '#FFFFFF';
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.arc(w.playerX, w.playerY, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  h.drawLabelPill(
    ctx,
    `Cortical Plate Ascent: ${Math.round((w.altitude / w.targetAltitude) * 100)}% · Hop Lanes (A/D) & Leap (Space/Click)`,
    WORLD_W * 0.5,
    116,
    '#E9D5FF'
  );
}

// ============================================================================
// DAY 52: SHUNT SWITCHBOARD EXPRESS (FORAMEN OVALE CIRCULATION)
// ============================================================================
function renderDay52ForamenShunt(
  ctx: CanvasRenderingContext2D,
  state: SimulationState,
  w: Day52ForamenShuntState,
  h: Week1RenderHelpers
): void {
  const t = state.chapterElapsed;
  h.drawMicroscopicBackdrop(ctx, t, '#351020', '#200814', '#10030A');
  h.drawVideoStillBackdrop(ctx, assetUrl('assets/scenes/ch4_neural.jpg'), 0, 0, 0.2, 160);

  // Incoming venous-atrial channel + split tracks (Upper Systemic vs Lower Return)
  ctx.save();
  ctx.lineCap = 'round';
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.18)';
  ctx.lineWidth = 38;
  ctx.beginPath();
  ctx.moveTo(140, DAY52_ENTRY_Y);
  ctx.lineTo(DAY52_SWITCH_X, DAY52_ENTRY_Y);
  ctx.stroke();

  // Upper track (Crimson O2 -> Brain & Systemic Aorta)
  ctx.strokeStyle = w.flapUpper ? 'rgba(251, 113, 133, 0.55)' : 'rgba(251, 113, 133, 0.18)';
  ctx.lineWidth = 34;
  ctx.beginPath();
  ctx.moveTo(DAY52_SWITCH_X, DAY52_ENTRY_Y);
  ctx.quadraticCurveTo(760, DAY52_UPPER_Y, 1130, DAY52_UPPER_Y);
  ctx.stroke();

  // Lower track (Violet -> Return Circuit)
  ctx.strokeStyle = !w.flapUpper ? 'rgba(167, 139, 250, 0.55)' : 'rgba(167, 139, 250, 0.18)';
  ctx.lineWidth = 34;
  ctx.beginPath();
  ctx.moveTo(DAY52_SWITCH_X, DAY52_ENTRY_Y);
  ctx.quadraticCurveTo(760, DAY52_LOWER_Y, 1130, DAY52_LOWER_Y);
  ctx.stroke();

  // Articulated golden Foramen Ovale septal flap
  ctx.translate(DAY52_SWITCH_X, DAY52_ENTRY_Y);
  ctx.rotate(w.flapAngle);
  ctx.strokeStyle = '#FDE047';
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.moveTo(-12, 0);
  ctx.lineTo(95, 0);
  ctx.stroke();
  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.arc(0, 0, 12, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  h.drawLabelPill(ctx, 'UPPER TRACK · CRIMSON O₂ (SYSTEMIC BRAIN)', 935, DAY52_UPPER_Y - 38, '#FDA4AF');
  h.drawLabelPill(ctx, 'LOWER TRACK · VIOLET (RETURN CIRCUIT)', 935, DAY52_LOWER_Y + 42, '#C4B5FD');
  h.drawLabelPill(ctx, 'Foramen Ovale Flap [SPACE / CLICK TO FLIP]', DAY52_SWITCH_X, 132, '#FDE047');

  // Blood cells traveling the shunt
  for (const c of w.cells) {
    ctx.save();
    ctx.fillStyle = c.oxygenated ? '#F43F5E' : '#8B5CF6';
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(c.x, c.y, 20, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#FFFFFF';
    ctx.font = 'bold 12px Inter, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(c.oxygenated ? 'O₂' : 'CO₂', c.x, c.y);
    ctx.restore();
  }
}

// ============================================================================
// DAY 53: 3-AXIS GYROSCOPE LABYRINTH (SEMICIRCULAR BALANCE CANALS)
// ============================================================================
function renderDay53GyroLabyrinth(
  ctx: CanvasRenderingContext2D,
  state: SimulationState,
  w: Day53GyroLabyrinthState,
  h: Week1RenderHelpers
): void {
  const t = state.chapterElapsed;
  const cx = WORLD_W * 0.5;
  const cy = 365;

  h.drawMicroscopicBackdrop(ctx, t, '#102238', '#091526', '#040B14');
  h.drawVideoStillBackdrop(ctx, assetUrl('assets/scenes/ch5_organs.jpg'), 0, 0, 0.2, 160);

  // Three orthogonal translucent semicircular canal rings
  ctx.save();
  ctx.strokeStyle = 'rgba(103, 232, 249, 0.42)';
  ctx.lineWidth = 18;
  // Horizontal canal
  ctx.beginPath();
  ctx.ellipse(cx, cy, 315, 105, 0, 0, Math.PI * 2);
  ctx.stroke();
  // Anterior canal
  ctx.strokeStyle = 'rgba(253, 224, 71, 0.35)';
  ctx.beginPath();
  ctx.ellipse(cx, cy, 125, 205, 0, 0, Math.PI * 2);
  ctx.stroke();
  // Posterior canal
  ctx.strokeStyle = 'rgba(244, 114, 182, 0.35)';
  ctx.beginPath();
  ctx.ellipse(cx, cy, 245, 165, 0.58, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();

  // Equilibrium cupula sensors
  for (const s of w.sensors) {
    const pulse = 1 + 0.14 * Math.sin(s.pulsePhase);
    ctx.save();
    ctx.fillStyle = s.calibrated ? '#34D399' : '#FDE047';
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(s.x, s.y, s.calibrated ? 18 : 20 * pulse, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
    h.drawLabelPill(ctx, s.calibrated ? `${s.canal} ✓` : s.canal, s.x, s.y - 30, s.calibrated ? '#6EE7B7' : '#FDE68A');
  }

  // Rolling luminous endolymph fluid pearl
  const pearlGrad = ctx.createRadialGradient(w.marbleX - 4, w.marbleY - 4, 2, w.marbleX, w.marbleY, 20);
  pearlGrad.addColorStop(0, '#FFFFFF');
  pearlGrad.addColorStop(0.55, '#38BDF8');
  pearlGrad.addColorStop(1, '#0284C7');
  ctx.fillStyle = pearlGrad;
  ctx.beginPath();
  ctx.arc(w.marbleX, w.marbleY, 20, 0, Math.PI * 2);
  ctx.fill();

  h.drawLabelPill(
    ctx,
    `3-Axis Vestibular Calibration: ${w.calibratedCount} / ${w.sensors.length} Cupula Sensors`,
    cx,
    118,
    '#67E8F9'
  );
}

// ============================================================================
// DAY 54: AMNIOTIC STRETCH CHOREOGRAPHY (SPONTANEOUS LIMB MOTION)
// ============================================================================
function renderDay54AmnioticStretch(
  ctx: CanvasRenderingContext2D,
  state: SimulationState,
  w: Day54AmnioticStretchState,
  h: Week1RenderHelpers
): void {
  const t = state.chapterElapsed;
  const cx = WORLD_W * 0.5;
  const cy = 375;

  h.drawMicroscopicBackdrop(ctx, t, '#241838', '#150D24', '#0A0614');
  h.drawVideoStillBackdrop(ctx, assetUrl('assets/scenes/ch6_hand.jpg'), 0, 0, 0.24, 160);

  // Soft glowing weightless amniotic sac aura & embryonic torso silhouette
  ctx.save();
  const sacGrad = ctx.createRadialGradient(cx, cy, 30, cx, cy, 290);
  sacGrad.addColorStop(0, 'rgba(253, 186, 116, 0.28)');
  sacGrad.addColorStop(1, 'rgba(56, 189, 248, 0.04)');
  ctx.fillStyle = sacGrad;
  ctx.beginPath();
  ctx.arc(cx, cy, 290, 0, Math.PI * 2);
  ctx.fill();

  // Embryonic central head & torso silhouette
  ctx.fillStyle = 'rgba(254, 215, 170, 0.55)';
  ctx.beginPath();
  ctx.arc(cx, cy - 90, 52, 0, Math.PI * 2);
  ctx.ellipse(cx, cy + 25, 58, 92, 0, 0, Math.PI * 2);
  ctx.fill();

  // Active stretching limb line from torso to floating limb tip
  ctx.strokeStyle = '#FDBA74';
  ctx.lineWidth = 18;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(cx, cy);
  ctx.lineTo(w.limbX, w.limbY);
  ctx.stroke();

  ctx.fillStyle = '#FFF7ED';
  ctx.beginPath();
  ctx.arc(w.limbX, w.limbY, 18, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Active emerald choreography target ring
  const activePose = w.poses[w.poseIndex];
  if (activePose) {
    ctx.save();
    ctx.strokeStyle = '#34D399';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(activePose.targetX, activePose.targetY, 44, 0, Math.PI * 2);
    ctx.stroke();

    if (w.holdProgress > 0) {
      ctx.strokeStyle = '#FDE047';
      ctx.lineWidth = 7;
      ctx.beginPath();
      ctx.arc(
        activePose.targetX,
        activePose.targetY,
        44,
        -Math.PI * 0.5,
        -Math.PI * 0.5 + w.holdProgress * Math.PI * 2
      );
      ctx.stroke();
    }
    ctx.restore();

    h.drawLabelPill(
      ctx,
      `Stretch ${activePose.limb} Into Emerald Ring`,
      activePose.targetX,
      activePose.targetY - 60,
      '#6EE7B7'
    );
  }

  h.drawLabelPill(
    ctx,
    `Amniotic Stretch Poses: ${w.posesDone} / ${w.posesRequired}`,
    cx,
    118,
    '#FDE047'
  );
}

// ============================================================================
// DAY 55: FULL-BODY SYSTEMS BLITZ (ALL ORGAN BLUEPRINTS COMPLETE)
// ============================================================================
function renderDay55SystemsBlitz(
  ctx: CanvasRenderingContext2D,
  state: SimulationState,
  w: Day55SystemsBlitzState,
  h: Week1RenderHelpers
): void {
  const t = state.chapterElapsed;
  const cx = WORLD_W * 0.5;

  h.drawMicroscopicBackdrop(ctx, t, '#241432', '#160B20', '#0A0510');
  h.drawVideoStillBackdrop(ctx, assetUrl('assets/scenes/ch6_hand.jpg'), 0, 0, 0.24, 160);

  // Full embryonic silhouette connecting all 5 organ blueprint hubs
  ctx.save();
  ctx.strokeStyle = 'rgba(253, 224, 71, 0.35)';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(cx, 215, 70, 0, Math.PI * 2);
  ctx.moveTo(cx, 285);
  ctx.lineTo(cx, 515);
  ctx.stroke();
  ctx.restore();

  // Draw all 5 organ blueprint hubs
  for (let i = 0; i < DAY55_SYSTEMS.length; i++) {
    const sys = DAY55_SYSTEMS[i];
    const done = i < w.systemIndex;
    const isActive = i === w.systemIndex;
    ctx.save();
    ctx.fillStyle = done ? '#34D399' : isActive ? sys.color : 'rgba(148, 163, 184, 0.32)';
    ctx.strokeStyle = isActive ? '#FFFFFF' : 'rgba(255, 255, 255, 0.35)';
    ctx.lineWidth = isActive ? 4 : 2;
    ctx.beginPath();
    ctx.arc(sys.anchorX, sys.anchorY, isActive ? 30 : 22, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    h.drawLabelPill(
      ctx,
      done ? `${sys.name} ✓` : sys.name,
      sys.anchorX,
      sys.anchorY + 46,
      done ? '#6EE7B7' : isActive ? '#FDE047' : '#CBD5E1'
    );
  }

  // Pulsing active target ring
  const activeSys = DAY55_SYSTEMS[w.systemIndex] ?? DAY55_SYSTEMS[0];
  const r = 34 + Math.sin(w.ringPhase) * 8;
  ctx.save();
  ctx.strokeStyle = activeSys.color;
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.arc(w.targetX, w.targetY, r, 0, Math.PI * 2);
  ctx.stroke();

  // Verification reticle cursor
  ctx.strokeStyle = '#FFFFFF';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(w.cursorX, w.cursorY, 20, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();

  h.drawLabelPill(
    ctx,
    `Systems Blitz: Verify ${activeSys.name} (${w.totalChecksDone}/${w.totalChecksRequired})`,
    cx,
    118,
    '#FDE047'
  );
}
