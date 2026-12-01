import { assetUrl } from './assets';
import { WORLD_H, WORLD_W } from './chapters';
import type {
  Day1CiliaryState,
  Day2MucusState,
  Day3StealthState,
  Day6SpindleState,
  Day7HatchState,
  SimulationState,
} from './types';

export interface Week1RenderHelpers {
  drawMicroscopicBackdrop: (
    ctx: CanvasRenderingContext2D,
    time: number,
    topColor: string,
    midColor: string,
    botColor: string
  ) => void;
  drawVideoStillBackdrop: (
    ctx: CanvasRenderingContext2D,
    url: string,
    offsetX?: number,
    offsetY?: number,
    alpha?: number,
    bleed?: number
  ) => boolean;
  drawOrganicSwimmer: (
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    angle: number,
    tailPhase: number,
    scale: number,
    headColor: string,
    glowColor: string,
    surgeGlow?: boolean
  ) => void;
  drawLabelPill: (
    ctx: CanvasRenderingContext2D,
    text: string,
    x: number,
    y: number,
    color?: string
  ) => void;
}

export function renderWeek1Game(
  ctx: CanvasRenderingContext2D,
  state: SimulationState,
  h: Week1RenderHelpers
): void {
  const w = state.week1;
  if (!w) return;
  switch (w.mode) {
    case 'day1_ciliary':
      renderDay1Ciliary(ctx, state, w, h);
      break;
    case 'day2_mucus':
      renderDay2Mucus(ctx, state, w, h);
      break;
    case 'day3_stealth':
      renderDay3Stealth(ctx, state, w, h);
      break;
    case 'day6_spindle':
      renderDay6Spindle(ctx, state, w, h);
      break;
    case 'day7_hatch':
      renderDay7Hatch(ctx, state, w, h);
      break;
  }
}

// ============================================================================
// DAY 1: CILIARY WAVE RIDER
// ============================================================================
function renderDay1Ciliary(
  ctx: CanvasRenderingContext2D,
  state: SimulationState,
  w: Day1CiliaryState,
  h: Week1RenderHelpers
): void {
  const t = state.chapterElapsed;
  h.drawMicroscopicBackdrop(ctx, t, '#34121F', '#5D2337', '#17060C');
  if (h.drawVideoStillBackdrop(ctx, assetUrl('assets/video_stills/title-oocyte.jpg'), -w.scrollX * 0.04 % 140, 0, 0.34, 240)) {
    ctx.fillStyle = 'rgba(26, 8, 15, 0.56)';
    ctx.fillRect(-320, -320, WORLD_W + 640, WORLD_H + 640);
  }

  // Sweeping luminous ciliary fluid wave ribbons across the channel
  ctx.save();
  for (let band = 0; band < 3; band++) {
    ctx.beginPath();
    for (let x = -40; x <= WORLD_W + 40; x += 24) {
      const y =
        WORLD_H * 0.5 +
        Math.sin((x + w.scrollX * (0.7 + band * 0.15)) * 0.0085 + band * 1.4) * (110 + band * 25);
      if (x === -40) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.strokeStyle = band === 0 ? 'rgba(252, 211, 77, 0.24)' : 'rgba(103, 232, 249, 0.14)';
    ctx.lineWidth = band === 0 ? 4 : 2;
    ctx.stroke();
  }
  ctx.restore();

  // Top & bottom undulating ciliated fimbriae walls
  for (const isTop of [true, false]) {
    const baseY = isTop ? 82 : WORLD_H - 82;
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(-260, isTop ? -260 : WORLD_H + 260);
    for (let x = -260; x <= WORLD_W + 260; x += 36) {
      const wave = Math.sin((x + w.scrollX * 0.8) * 0.014) * 14;
      ctx.lineTo(x, baseY + (isTop ? wave : -wave));
    }
    ctx.lineTo(WORLD_W + 260, isTop ? -260 : WORLD_H + 260);
    ctx.closePath();
    ctx.fillStyle = isTop ? '#6E263A' : '#612134';
    ctx.fill();

    // Silky cilia hairs sweeping rhythmically
    ctx.strokeStyle = 'rgba(254, 215, 170, 0.55)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let x = -20; x <= WORLD_W + 20; x += 20) {
      const wave = Math.sin((x + w.scrollX * 0.8) * 0.014) * 14;
      const wy = baseY + (isTop ? wave : -wave);
      const sway = Math.sin(t * 7 + x * 0.06) * 10;
      ctx.moveTo(x, wy);
      ctx.quadraticCurveTo(x + sway * 0.5, wy + (isTop ? 12 : -12), x + sway, wy + (isTop ? 24 : -24));
    }
    ctx.stroke();
    ctx.restore();
  }

  // ATP pearls
  for (let i = 0; i < w.pearls.length; i++) {
    const p = w.pearls[i];
    const g = ctx.createRadialGradient(p.x, p.y, 2, p.x, p.y, 16);
    g.addColorStop(0, '#FFFBEB');
    g.addColorStop(0.5, '#FCD34D');
    g.addColorStop(1, 'rgba(252, 211, 77, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(p.x, p.y, 16, 0, Math.PI * 2);
    ctx.fill();
  }

  // Golden Ciliary Wave Slalom Gates
  for (let i = 0; i < w.gates.length; i++) {
    const g = w.gates[i];
    ctx.save();
    ctx.globalAlpha = g.passed ? 0.3 : 1;
    const pulse = 1 + Math.sin(g.phase) * 0.05;
    ctx.strokeStyle = g.passed ? '#34D399' : '#FCD34D';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.ellipse(g.x, g.y, 20 * pulse, g.radius * pulse, 0, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(103, 232, 249, 0.55)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(g.x, g.y, 28 * pulse, (g.radius + 8) * pulse, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  // Player wave rider swimmer
  ctx.save();
  if (w.invulnTimer > 0 && Math.floor(w.invulnTimer * 14) % 2 === 0) ctx.globalAlpha = 0.45;
  const tilt = Math.atan2(w.vy, 420);
  h.drawOrganicSwimmer(
    ctx,
    w.playerX,
    w.playerY,
    tilt,
    w.tailPhase,
    1.22,
    w.surgeTimer > 0 ? '#FEF08A' : '#FFFFFF',
    w.surgeTimer > 0 ? 'rgba(252, 211, 77, 0.9)' : 'rgba(103, 232, 249, 0.72)',
    w.surgeTimer > 0
  );
  ctx.restore();
}

// ============================================================================
// DAY 2: VISCOUS SHEARING DASH
// ============================================================================
function renderDay2Mucus(
  ctx: CanvasRenderingContext2D,
  state: SimulationState,
  w: Day2MucusState,
  h: Week1RenderHelpers
): void {
  const t = state.chapterElapsed;
  h.drawMicroscopicBackdrop(ctx, t, '#2E1120', '#4F1F35', '#14060D');
  if (h.drawVideoStillBackdrop(ctx, assetUrl('assets/video_stills/ch1-voyage.jpg'), -w.scrollX * 0.05 % 160, 0, 0.42, 240)) {
    ctx.fillStyle = 'rgba(24, 8, 16, 0.56)';
    ctx.fillRect(-320, -320, WORLD_W + 640, WORLD_H + 640);
  }

  // Stretching translucent vertical cervical mucus curtains with glowing cyan weak seams
  for (let i = 0; i < w.curtains.length; i++) {
    const c = w.curtains[i];
    ctx.save();
    const split = c.sheared ? c.shearAnim * 95 : 0;
    const alpha = c.sheared ? Math.max(0, 1 - c.shearAnim) : 1;
    ctx.globalAlpha = alpha;

    // Upper & lower dense mucus curtain bands
    const topEnd = c.seamY - c.seamHalfH - split;
    const botStart = c.seamY + c.seamHalfH + split;

    ctx.fillStyle = 'rgba(244, 196, 178, 0.24)';
    ctx.strokeStyle = 'rgba(255, 228, 220, 0.58)';
    ctx.lineWidth = 3;

    if (topEnd > 0) {
      ctx.beginPath();
      ctx.roundRect(c.x - 18, -10, 36, topEnd + 10, 14);
      ctx.fill();
      ctx.stroke();
    }
    if (botStart < WORLD_H) {
      ctx.beginPath();
      ctx.roundRect(c.x - 18, botStart, 36, WORLD_H - botStart + 10, 14);
      ctx.fill();
      ctx.stroke();
    }

    // Glowing cyan weak shearing seam across the gap
    if (!c.sheared) {
      const seamGrad = ctx.createLinearGradient(c.x, c.seamY - c.seamHalfH, c.x, c.seamY + c.seamHalfH);
      seamGrad.addColorStop(0, 'rgba(103, 232, 249, 0.15)');
      seamGrad.addColorStop(0.5, 'rgba(103, 232, 249, 0.72)');
      seamGrad.addColorStop(1, 'rgba(103, 232, 249, 0.15)');
      ctx.fillStyle = seamGrad;
      ctx.fillRect(c.x - 10, c.seamY - c.seamHalfH, 20, c.seamHalfH * 2);

      ctx.strokeStyle = '#67E8F9';
      ctx.lineWidth = 2.5;
      ctx.setLineDash([7, 5]);
      ctx.beginPath();
      ctx.moveTo(c.x, c.seamY - c.seamHalfH);
      ctx.lineTo(c.x, c.seamY + c.seamHalfH);
      ctx.stroke();
      ctx.setLineDash([]);

      h.drawLabelPill(ctx, 'SHEAR [SPACE]', c.x, c.seamY, '#67E8F9');
    }
    ctx.restore();
  }

  // Player swimmer with vivid shear-dash trail
  ctx.save();
  if (w.invulnTimer > 0 && Math.floor(w.invulnTimer * 14) % 2 === 0) ctx.globalAlpha = 0.45;
  if (w.dashTimer > 0) {
    ctx.strokeStyle = 'rgba(103, 232, 249, 0.75)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(w.playerX + 8, w.playerY, 26, -Math.PI * 0.42, Math.PI * 0.42);
    ctx.stroke();
  }
  h.drawOrganicSwimmer(
    ctx,
    w.playerX,
    w.playerY,
    Math.atan2(w.vy, 420),
    w.tailPhase,
    1.22,
    w.dashTimer > 0 ? '#67E8F9' : '#FFFFFF',
    w.dashTimer > 0 ? 'rgba(103, 232, 249, 0.95)' : 'rgba(252, 211, 77, 0.65)',
    w.dashTimer > 0
  );
  ctx.restore();
}

// ============================================================================
// DAY 3: STEALTH DRIFT EVASION
// ============================================================================
function renderDay3Stealth(
  ctx: CanvasRenderingContext2D,
  state: SimulationState,
  w: Day3StealthState,
  h: Week1RenderHelpers
): void {
  const t = state.chapterElapsed;
  h.drawMicroscopicBackdrop(ctx, t, '#210B18', '#3B152B', '#0E040B');
  if (h.drawVideoStillBackdrop(ctx, assetUrl('assets/video_stills/ch1-voyage.jpg'), 0, 0, 0.28, 220)) {
    ctx.fillStyle = 'rgba(18, 6, 14, 0.68)';
    ctx.fillRect(-320, -320, WORLD_W + 640, WORLD_H + 640);
  }

  // Dark violet Mucosal Shadow Pockets (safe hiding spots)
  for (let i = 0; i < w.shadows.length; i++) {
    const s = w.shadows[i];
    const g = ctx.createRadialGradient(s.x, s.y, 10, s.x, s.y, s.radius);
    g.addColorStop(0, 'rgba(30, 12, 46, 0.92)');
    g.addColorStop(0.75, 'rgba(67, 24, 102, 0.52)');
    g.addColorStop(1, 'rgba(67, 24, 102, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(s.x, s.y, s.radius, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = 'rgba(196, 181, 253, 0.45)';
    ctx.lineWidth = 2;
    ctx.setLineDash([6, 6]);
    ctx.beginPath();
    ctx.arc(s.x, s.y, s.radius - 4, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    h.drawLabelPill(ctx, 'SHADOW SAFE', s.x, s.y + s.radius + 14, '#C4B5FD');
  }

  // Golden Ampulla Exit Portal
  const exitPulse = 1 + Math.sin(t * 4) * 0.08;
  const eg = ctx.createRadialGradient(w.exitX, w.exitY, 8, w.exitX, w.exitY, w.exitRadius * 1.45);
  eg.addColorStop(0, '#FFFBEB');
  eg.addColorStop(0.45, 'rgba(252, 211, 77, 0.72)');
  eg.addColorStop(1, 'rgba(252, 211, 77, 0)');
  ctx.fillStyle = eg;
  ctx.beginPath();
  ctx.arc(w.exitX, w.exitY, w.exitRadius * 1.45 * exitPulse, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#FEF08A';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(w.exitX, w.exitY, w.exitRadius * exitPulse, 0, Math.PI * 2);
  ctx.stroke();
  h.drawLabelPill(ctx, 'AMPULLA EXIT', w.exitX, w.exitY + w.exitRadius + 18, '#FEF08A');

  // Patrolling Macrophages + rotating vision cones
  for (let i = 0; i < w.patrols.length; i++) {
    const p = w.patrols[i];
    ctx.save();
    // Vision cone wedge
    ctx.beginPath();
    ctx.moveTo(p.x, p.y);
    ctx.arc(p.x, p.y, p.coneLength, p.coneAngle - p.coneHalfAngle, p.coneAngle + p.coneHalfAngle);
    ctx.closePath();
    ctx.fillStyle =
      p.alertTimer > 0.1
        ? `rgba(244, 63, 94, ${0.28 + p.alertTimer * 0.35})`
        : 'rgba(251, 113, 133, 0.18)';
    ctx.fill();
    ctx.strokeStyle = p.alertTimer > 0.1 ? '#FDA4AF' : 'rgba(251, 113, 133, 0.45)';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Thorny macrophage body
    const mg = ctx.createRadialGradient(p.x - 5, p.y - 5, 4, p.x, p.y, 34);
    mg.addColorStop(0, p.alertTimer > 0.2 ? '#FDA4AF' : '#C4B5FD');
    mg.addColorStop(0.6, '#6D28D9');
    mg.addColorStop(1, '#3B0764');
    ctx.fillStyle = mg;
    ctx.beginPath();
    const spikes = 12;
    for (let s = 0; s < spikes * 2; s++) {
      const a = (s / (spikes * 2)) * Math.PI * 2 + t * 0.7;
      const r = s % 2 === 0 ? 31 : 21;
      const sx = p.x + Math.cos(a) * r;
      const sy = p.y + Math.sin(a) * r;
      if (s === 0) ctx.moveTo(sx, sy);
      else ctx.lineTo(sx, sy);
    }
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  // Player swimmer (cloaked translucent when inside a shadow pocket!)
  ctx.save();
  if (w.invulnTimer > 0 && Math.floor(w.invulnTimer * 14) % 2 === 0) {
    ctx.globalAlpha = 0.35;
  } else if (w.inShadow) {
    ctx.globalAlpha = 0.55;
  }
  h.drawOrganicSwimmer(
    ctx,
    w.playerX,
    w.playerY,
    w.facingAngle,
    w.tailPhase,
    1.18,
    w.inShadow ? '#C4B5FD' : '#FFFFFF',
    w.inShadow ? 'rgba(167, 139, 250, 0.8)' : 'rgba(103, 232, 249, 0.72)',
    w.cloakDashTimer > 0
  );
  ctx.restore();
  if (w.inShadow) {
    h.drawLabelPill(ctx, 'HIDDEN', w.playerX, w.playerY - 30, '#C4B5FD');
  }
}

// ============================================================================
// DAY 6: MITOTIC SPINDLE SLICER
// ============================================================================
function renderDay6Spindle(
  ctx: CanvasRenderingContext2D,
  state: SimulationState,
  w: Day6SpindleState,
  h: Week1RenderHelpers
): void {
  const t = state.chapterElapsed;
  const cx = WORLD_W * 0.5;
  const cy = WORLD_H * 0.5;
  h.drawMicroscopicBackdrop(ctx, t, '#251021', '#441B38', '#110510');
  if (h.drawVideoStillBackdrop(ctx, assetUrl('assets/video_stills/title-oocyte.jpg'), 0, 0, 0.3, 220)) {
    ctx.fillStyle = 'rgba(20, 7, 17, 0.62)';
    ctx.fillRect(-320, -320, WORLD_W + 640, WORLD_H + 640);
  }

  // Outer dividing zygote membrane
  const cellR = 232;
  const cellGrad = ctx.createRadialGradient(cx - 40, cy - 40, 20, cx, cy, cellR);
  cellGrad.addColorStop(0, 'rgba(255, 244, 214, 0.24)');
  cellGrad.addColorStop(0.65, 'rgba(229, 152, 102, 0.16)');
  cellGrad.addColorStop(1, 'rgba(168, 54, 84, 0.36)');
  ctx.fillStyle = cellGrad;
  ctx.beginPath();
  ctx.arc(cx, cy, cellR, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = w.inMetaphaseWindow ? '#34D399' : 'rgba(244, 196, 178, 0.6)';
  ctx.lineWidth = w.inMetaphaseWindow ? 5 : 3;
  ctx.stroke();

  // Draw spindle poles perpendicular to equatorAngle
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(w.equatorAngle);

  const poleDist = 175;
  // Spindle fibers stretching between top & bottom centrosomes
  ctx.strokeStyle = 'rgba(253, 224, 71, 0.28)';
  ctx.lineWidth = 1.6;
  for (let s = -4; s <= 4; s++) {
    ctx.beginPath();
    ctx.moveTo(0, -poleDist);
    ctx.quadraticCurveTo(s * 42, 0, 0, poleDist);
    ctx.stroke();
  }

  // Glowing golden centrosome poles
  for (const py of [-poleDist, poleDist]) {
    const pg = ctx.createRadialGradient(0, py, 2, 0, py, 24);
    pg.addColorStop(0, '#FFFBEB');
    pg.addColorStop(0.5, '#FCD34D');
    pg.addColorStop(1, 'rgba(252, 211, 77, 0)');
    ctx.fillStyle = pg;
    ctx.beginPath();
    ctx.arc(0, py, 24, 0, Math.PI * 2);
    ctx.fill();
  }

  // Target Metaphase Equator Guide Band
  ctx.strokeStyle = w.inMetaphaseWindow ? '#34D399' : 'rgba(252, 211, 77, 0.45)';
  ctx.lineWidth = w.inMetaphaseWindow ? 4 : 2;
  ctx.setLineDash([10, 8]);
  ctx.beginPath();
  ctx.moveTo(-cellR + 14, 0);
  ctx.lineTo(cellR - 14, 0);
  ctx.stroke();
  ctx.setLineDash([]);

  // Paired X-shaped sister chromatids converging onto the metaphase equator
  for (let i = 0; i < w.chromatids.length; i++) {
    const ch = w.chromatids[i];
    const sign = i % 2 === 0 ? 1 : -1;
    const yOff = Math.sin(w.alignmentTimer * 0.95) * ch.driftAmp * sign;
    const xOff = ch.offsetAlongEquator;

    ctx.save();
    ctx.translate(xOff, yOff);
    ctx.strokeStyle = w.inMetaphaseWindow ? '#A7F3D0' : ch.color;
    ctx.lineWidth = 6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-9, -14);
    ctx.lineTo(9, 14);
    ctx.moveTo(9, -14);
    ctx.lineTo(-9, 14);
    ctx.stroke();

    // Centromere pearl
    ctx.fillStyle = '#FFFBEB';
    ctx.beginPath();
    ctx.arc(0, 0, 4.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  ctx.restore();

  // Player-controlled glowing cytokinesis cleavage blade
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(w.bladeAngle);
  ctx.strokeStyle = w.cleaveFlashTimer > 0 ? '#FFFFFF' : w.inMetaphaseWindow ? '#34D399' : '#67E8F9';
  ctx.lineWidth = w.cleaveFlashTimer > 0 ? 7 : 3;
  ctx.beginPath();
  ctx.moveTo(-cellR - 26, 0);
  ctx.lineTo(cellR + 26, 0);
  ctx.stroke();
  ctx.restore();

  const statusText = w.inMetaphaseWindow
    ? 'METAPHASE LOCKED — PRESS SPACE / CLICK TO CLEAVE!'
    : 'WAIT FOR CHROMOSOMES TO ALIGN ON THE EQUATOR...';
  h.drawLabelPill(ctx, statusText, cx, cy + cellR + 34, w.inMetaphaseWindow ? '#34D399' : '#FCD34D');
}

// ============================================================================
// DAY 7: ZONA BREAKOUT PINBALL
// ============================================================================
function renderDay7Hatch(
  ctx: CanvasRenderingContext2D,
  state: SimulationState,
  w: Day7HatchState,
  h: Week1RenderHelpers
): void {
  const t = state.chapterElapsed;
  const cx = WORLD_W * 0.5;
  const cy = WORLD_H * 0.5;
  h.drawMicroscopicBackdrop(ctx, t, '#2B101B', '#4E1D30', '#13050B');
  if (h.drawVideoStillBackdrop(ctx, assetUrl('assets/video_stills/title-oocyte.jpg'), 0, 0, 0.3, 220)) {
    ctx.fillStyle = 'rgba(22, 7, 14, 0.62)';
    ctx.fillRect(-320, -320, WORLD_W + 640, WORLD_H + 640);
  }

  // Inner glowing hatching blastocyst core
  const coreG = ctx.createRadialGradient(cx, cy, 12, cx, cy, 92);
  coreG.addColorStop(0, 'rgba(255, 245, 214, 0.45)');
  coreG.addColorStop(0.65, 'rgba(245, 158, 108, 0.22)');
  coreG.addColorStop(1, 'rgba(245, 158, 108, 0)');
  ctx.fillStyle = coreG;
  ctx.beginPath();
  ctx.arc(cx, cy, 92, 0, Math.PI * 2);
  ctx.fill();

  // Inner blastomere cluster silhouettes
  for (let b = 0; b < 7; b++) {
    const ba = b * 0.9 + t * 0.25;
    const br = b === 0 ? 0 : 34;
    ctx.fillStyle = 'rgba(253, 230, 138, 0.22)';
    ctx.strokeStyle = 'rgba(253, 230, 138, 0.5)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(cx + Math.cos(ba) * br, cy + Math.sin(ba) * br, 20, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  // Outer Zona Pellucida Ring (8 amber fissure cracks + 6 solid crystalline wall segments)
  for (let i = 0; i < w.segments.length; i++) {
    const seg = w.segments[i];
    if (seg.isFissure && seg.hp <= 0) continue; // shattered open!

    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, w.shellRadius, seg.startAngle, seg.endAngle);
    if (seg.isFissure) {
      ctx.strokeStyle = seg.hitFlash > 0 ? '#FFFFFF' : '#FCD34D';
      ctx.lineWidth = 14;
      ctx.lineCap = 'round';
      ctx.stroke();
      ctx.strokeStyle = '#FEF08A';
      ctx.lineWidth = 4;
      ctx.stroke();
    } else {
      ctx.strokeStyle = seg.hitFlash > 0 ? '#BAE6FD' : 'rgba(244, 196, 178, 0.42)';
      ctx.lineWidth = 10;
      ctx.lineCap = 'round';
      ctx.stroke();
    }
    ctx.restore();
  }

  // Orbit guide track for trophoblast paddle
  ctx.strokeStyle = 'rgba(103, 232, 249, 0.16)';
  ctx.lineWidth = 2;
  ctx.setLineDash([6, 8]);
  ctx.beginPath();
  ctx.arc(cx, cy, w.paddleRadius, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);

  // Player curved Trophoblast Deflector Paddle
  ctx.save();
  ctx.strokeStyle = w.pulseFlash > 0 ? '#FEF08A' : '#67E8F9';
  ctx.lineWidth = w.pulseFlash > 0 ? 14 : 10;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(cx, cy, w.paddleRadius, w.paddleAngle - w.paddleHalfArc, w.paddleAngle + w.paddleHalfArc);
  ctx.stroke();
  ctx.restore();

  // Golden Lysin Enzyme Sparks
  for (let i = 0; i < w.sparks.length; i++) {
    const s = w.sparks[i];
    const sg = ctx.createRadialGradient(s.x, s.y, 2, s.x, s.y, s.radius * 2.1);
    sg.addColorStop(0, '#FFFFFF');
    sg.addColorStop(0.4, s.turboTimer > 0 ? '#67E8F9' : '#FCD34D');
    sg.addColorStop(1, 'rgba(252, 211, 77, 0)');
    ctx.fillStyle = sg;
    ctx.beginPath();
    ctx.arc(s.x, s.y, s.radius * 2.1, 0, Math.PI * 2);
    ctx.fill();
  }

  h.drawLabelPill(
    ctx,
    `BREAK ALL GLOWING AMBER ZONA CRACKS (${w.fissuresBroken}/${w.fissuresRequired})`,
    cx,
    cy + w.shellRadius + 38,
    '#FCD34D'
  );
}
