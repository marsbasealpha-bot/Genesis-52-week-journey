import { assetUrl } from './assets';
import { WORLD_H, WORLD_W } from './chapters';
import type {
  Day8BurrowState,
  Day9TerritoryState,
  Day10AmnioticState,
  Day11CapillaryState,
  Day13VilliState,
  Day14CompassState,
  SimulationState,
} from './types';
import type { Week1RenderHelpers } from './week1Renderer';
import {
  DAY11_ORIGIN_X,
  DAY11_ORIGIN_Y,
  DAY11_TILE_SIZE,
  getPipeMask,
} from './week2Games';

export function renderWeek2Game(
  ctx: CanvasRenderingContext2D,
  state: SimulationState,
  h: Week1RenderHelpers
): void {
  const w = state.week2;
  if (!w) return;
  switch (w.mode) {
    case 'day8_burrow':
      renderDay8Burrow(ctx, state, w, h);
      break;
    case 'day9_territory':
      renderDay9Territory(ctx, state, w, h);
      break;
    case 'day10_amniotic':
      renderDay10Amniotic(ctx, state, w, h);
      break;
    case 'day11_capillary':
      renderDay11Capillary(ctx, state, w, h);
      break;
    case 'day13_villi':
      renderDay13Villi(ctx, state, w, h);
      break;
    case 'day14_compass':
      renderDay14Compass(ctx, state, w, h);
      break;
  }
}

// ============================================================================
// DAY 8: ENDOMETRIAL BURROW DIGGER
// ============================================================================
function renderDay8Burrow(
  ctx: CanvasRenderingContext2D,
  state: SimulationState,
  w: Day8BurrowState,
  h: Week1RenderHelpers
): void {
  const t = state.chapterElapsed;
  h.drawMicroscopicBackdrop(ctx, t, '#521728', '#330D19', '#1A060C');
  h.drawVideoStillBackdrop(ctx, assetUrl('assets/scenes/ch3_blastocyst.jpg'), 0, 0, 0.24, 150);

  // Soft warm endometrial epithelium band at top
  const surfGrad = ctx.createLinearGradient(0, 80, 0, 155);
  surfGrad.addColorStop(0, 'rgba(244, 156, 134, 0.34)');
  surfGrad.addColorStop(1, 'rgba(92, 24, 42, 0.08)');
  ctx.fillStyle = surfGrad;
  ctx.fillRect(0, 80, WORLD_W, 75);

  ctx.strokeStyle = 'rgba(253, 213, 177, 0.45)';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  for (let x = 0; x <= WORLD_W; x += 32) {
    const y = 122 + Math.sin(x * 0.02 + t) * 5;
    if (x === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.stroke();

  // Carved glowing trophoblast burrow trail
  if (w.trail.length > 1) {
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    // Dark carved stroma tunnel wall
    ctx.strokeStyle = 'rgba(24, 6, 12, 0.72)';
    ctx.lineWidth = 28;
    ctx.beginPath();
    ctx.moveTo(w.trail[0].x, w.trail[0].y);
    for (let i = 1; i < w.trail.length; i++) ctx.lineTo(w.trail[i].x, w.trail[i].y);
    ctx.stroke();

    // Inner warm golden trophoblast root filament
    ctx.strokeStyle = 'rgba(251, 191, 36, 0.62)';
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.moveTo(w.trail[0].x, w.trail[0].y);
    for (let i = 1; i < w.trail.length; i++) ctx.lineTo(w.trail[i].x, w.trail[i].y);
    ctx.stroke();
    ctx.restore();
  }

  // Maternal capillary pockets
  for (let i = 0; i < w.capillaries.length; i++) {
    const c = w.capillaries[i];
    const pulse = 1 + Math.sin(c.pulsePhase) * 0.08;
    const glow = ctx.createRadialGradient(c.x, c.y, 4, c.x, c.y, c.radius * 1.9);
    if (c.connected) {
      glow.addColorStop(0, 'rgba(52, 211, 153, 0.85)');
      glow.addColorStop(1, 'rgba(52, 211, 153, 0)');
    } else {
      glow.addColorStop(0, 'rgba(251, 113, 133, 0.88)');
      glow.addColorStop(0.55, 'rgba(244, 63, 94, 0.36)');
      glow.addColorStop(1, 'rgba(244, 63, 94, 0)');
    }
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(c.x, c.y, c.radius * 1.9 * pulse, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = c.connected ? '#10B981' : '#E11D48';
    ctx.strokeStyle = c.connected ? '#D1FAE5' : '#FECDD3';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(c.x, c.y, c.radius * 0.72 * pulse, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    h.drawLabelPill(
      ctx,
      c.connected ? 'LINKED' : 'CAPILLARY',
      c.x,
      c.y + c.radius + 14,
      c.connected ? '#A7F3D0' : '#FECDD3'
    );
  }

  // Patrolling endometrial leukocytes
  for (let i = 0; i < w.leukocytes.length; i++) {
    const l = w.leukocytes[i];
    ctx.save();
    ctx.translate(l.x, l.y);
    ctx.fillStyle = l.stunTimer > 0 ? 'rgba(148, 163, 184, 0.55)' : 'rgba(192, 132, 252, 0.82)';
    ctx.strokeStyle = l.stunTimer > 0 ? '#CBD5E1' : '#F3E8FF';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    for (let k = 0; k < 10; k++) {
      const a = (k / 10) * Math.PI * 2 + l.phase;
      const r = l.radius + Math.sin(k * 3 + l.phase * 2) * 3.5;
      if (k === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
      else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  // Burrowing Trophoblast Root Tip (player)
  ctx.save();
  ctx.translate(w.tipX, w.tipY);
  ctx.rotate(w.angle);
  if (w.drillTimer > 0) {
    ctx.strokeStyle = 'rgba(252, 211, 77, 0.78)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(0, 0, 32 + Math.sin(t * 28) * 4, 0, Math.PI * 2);
    ctx.stroke();
  }
  const tipGrad = ctx.createRadialGradient(4, 0, 2, 0, 0, 22);
  tipGrad.addColorStop(0, '#FFFBEB');
  tipGrad.addColorStop(0.55, '#F59E0B');
  tipGrad.addColorStop(1, '#B45309');
  ctx.fillStyle = tipGrad;
  ctx.beginPath();
  ctx.moveTo(22, 0);
  ctx.quadraticCurveTo(4, 16, -16, 11);
  ctx.lineTo(-12, 0);
  ctx.lineTo(-16, -11);
  ctx.quadraticCurveTo(4, -16, 22, 0);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

// ============================================================================
// DAY 9: SYNCYTIOTROPHOBLAST TERRITORY PAINTER
// ============================================================================
function renderDay9Territory(
  ctx: CanvasRenderingContext2D,
  state: SimulationState,
  w: Day9TerritoryState,
  h: Week1RenderHelpers
): void {
  const cx = WORLD_W * 0.5;
  const cy = WORLD_H * 0.5;
  const t = state.chapterElapsed;

  h.drawMicroscopicBackdrop(ctx, t, '#4A1527', '#2E0C18', '#16050B');
  h.drawVideoStillBackdrop(ctx, assetUrl('assets/scenes/ch3_blastocyst.jpg'), 0, 0, 0.2, 150);

  // Safe claimed Syncytial Territory core
  const coreGrad = ctx.createRadialGradient(cx, cy, 12, cx, cy, w.homeRadius);
  coreGrad.addColorStop(0, 'rgba(252, 211, 77, 0.44)');
  coreGrad.addColorStop(0.75, 'rgba(245, 158, 11, 0.25)');
  coreGrad.addColorStop(1, 'rgba(251, 191, 36, 0.08)');
  ctx.fillStyle = coreGrad;
  ctx.beginPath();
  ctx.arc(cx, cy, w.homeRadius, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = '#FCD34D';
  ctx.lineWidth = 3;
  ctx.setLineDash([8, 6]);
  ctx.beginPath();
  ctx.arc(cx, cy, w.homeRadius, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);

  h.drawLabelPill(ctx, 'SAFE EMBRYONIC CORE', cx, cy, '#FEF08A');

  // Active extending membrane ribbon
  if (w.trail.length > 1) {
    ctx.save();
    ctx.strokeStyle = w.sealTimer > 0 ? '#34D399' : '#FDE68A';
    ctx.lineWidth = 6;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(w.trail[0].x, w.trail[0].y);
    for (let i = 1; i < w.trail.length; i++) ctx.lineTo(w.trail[i].x, w.trail[i].y);
    ctx.stroke();
    ctx.restore();
  }

  // Nutrient pockets
  for (let i = 0; i < w.pockets.length; i++) {
    const p = w.pockets[i];
    const pulse = 1 + Math.sin(p.pulsePhase) * 0.09;
    ctx.save();
    ctx.fillStyle = p.captured ? 'rgba(52, 211, 153, 0.35)' : 'rgba(252, 211, 77, 0.85)';
    ctx.strokeStyle = p.captured ? '#34D399' : '#FFFBEB';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.radius * pulse, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
    h.drawLabelPill(
      ctx,
      p.captured ? 'CLAIMED' : 'NUTRIENT',
      p.x,
      p.y + p.radius + 14,
      p.captured ? '#6EE7B7' : '#FEF08A'
    );
  }

  // Patrolling lytic enzymes
  for (let i = 0; i < w.enzymes.length; i++) {
    const e = w.enzymes[i];
    ctx.save();
    ctx.translate(e.x, e.y);
    ctx.rotate(e.phase);
    ctx.fillStyle = '#E11D48';
    ctx.strokeStyle = '#FDA4AF';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    for (let k = 0; k < 6; k++) {
      const a = (k / 6) * Math.PI * 2;
      const r = k % 2 === 0 ? e.radius + 5 : e.radius - 4;
      if (k === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
      else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  // Player Syncytial Frontier Head
  ctx.save();
  ctx.translate(w.playerX, w.playerY);
  if (w.sealTimer > 0) {
    ctx.strokeStyle = '#34D399';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(0, 0, 34 + Math.sin(t * 20) * 4, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.fillStyle = '#FFFBEB';
  ctx.strokeStyle = '#F59E0B';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(0, 0, 15, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

// ============================================================================
// DAY 10: AMNIOTIC CAVITY FLUID DOME BALANCER
// ============================================================================
function renderDay10Amniotic(
  ctx: CanvasRenderingContext2D,
  state: SimulationState,
  w: Day10AmnioticState,
  h: Week1RenderHelpers
): void {
  const cx = WORLD_W * 0.5;
  const floorY = 485;
  const t = state.chapterElapsed;

  h.drawMicroscopicBackdrop(ctx, t, '#2E1432', '#1F0C22', '#120612');
  h.drawVideoStillBackdrop(ctx, assetUrl('assets/scenes/ch3_blastocyst.jpg'), 0, 0, 0.22, 160);

  const inZone = w.pressure >= w.targetMin && w.pressure <= w.targetMax;

  // Target equilibrium dome silhouette guide
  const minR = 120 + (w.targetMin / 100) * 145;
  const maxR = 120 + (w.targetMax / 100) * 145;
  ctx.save();
  ctx.strokeStyle = 'rgba(52, 211, 153, 0.55)';
  ctx.lineWidth = 2.5;
  ctx.setLineDash([7, 7]);
  ctx.beginPath();
  ctx.arc(cx, floorY, minR, Math.PI, 0);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(cx, floorY, maxR, Math.PI, 0);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.restore();

  // Live luminous amniotic fluid dome
  const domeR = 120 + (w.pressure / 100) * 145;
  const domeGrad = ctx.createRadialGradient(cx, floorY - domeR * 0.42, 18, cx, floorY, domeR);
  if (inZone) {
    domeGrad.addColorStop(0, 'rgba(103, 232, 249, 0.58)');
    domeGrad.addColorStop(0.65, 'rgba(52, 211, 153, 0.34)');
    domeGrad.addColorStop(1, 'rgba(16, 185, 129, 0.14)');
  } else if (w.pressure > w.targetMax) {
    domeGrad.addColorStop(0, 'rgba(251, 191, 36, 0.62)');
    domeGrad.addColorStop(1, 'rgba(244, 63, 94, 0.24)');
  } else {
    domeGrad.addColorStop(0, 'rgba(147, 197, 253, 0.45)');
    domeGrad.addColorStop(1, 'rgba(59, 130, 246, 0.14)');
  }

  ctx.save();
  ctx.fillStyle = domeGrad;
  ctx.strokeStyle = inZone ? '#34D399' : w.pressure > w.targetMax ? '#FB7185' : '#60A5FA';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.arc(cx, floorY, domeR, Math.PI, 0);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  // Bilaminar embryonic disc (Epiblast + Hypoblast floor)
  ctx.fillStyle = '#F59E0B';
  ctx.fillRect(cx - 210, floorY, 420, 18);
  ctx.fillStyle = '#FB7185';
  ctx.fillRect(cx - 195, floorY + 20, 390, 15);
  h.drawLabelPill(ctx, 'BILAMINAR EMBRYONIC DISC (EPIBLAST + HYPOBLAST)', cx, floorY + 56, '#FDE68A');

  // Falling osmotic droplets
  for (let i = 0; i < w.drops.length; i++) {
    const d = w.drops[i];
    ctx.fillStyle = d.kind === 'surge' ? '#FBBF24' : '#38BDF8';
    ctx.beginPath();
    ctx.arc(d.x, d.y, 10, 0, Math.PI * 2);
    ctx.fill();
  }

  // Vertical Pressure Gauge on Right Side (non-hue-only clear numeric affordance)
  const gx = 995;
  const gy = 175;
  const gw = 34;
  const gh = 310;
  ctx.fillStyle = 'rgba(22, 8, 14, 0.85)';
  ctx.strokeStyle = 'rgba(244, 196, 178, 0.38)';
  ctx.lineWidth = 2;
  ctx.fillRect(gx, gy, gw, gh);
  ctx.strokeRect(gx, gy, gw, gh);

  // Safe emerald target zone band
  const bandTop = gy + gh * (1 - w.targetMax / 100);
  const bandH = gh * ((w.targetMax - w.targetMin) / 100);
  ctx.fillStyle = 'rgba(52, 211, 153, 0.34)';
  ctx.fillRect(gx + 2, bandTop, gw - 4, bandH);

  // Current pressure indicator marker
  const markerY = gy + gh * (1 - w.pressure / 100);
  ctx.fillStyle = inZone ? '#34D399' : '#FCD34D';
  ctx.fillRect(gx - 6, markerY - 4, gw + 12, 8);

  h.drawLabelPill(
    ctx,
    `${Math.round(w.pressure)}% ${inZone ? 'STABLE' : w.pressure > w.targetMax ? 'HIGH' : 'LOW'}`,
    gx + gw * 0.5,
    gy - 18,
    inZone ? '#6EE7B7' : '#FEF08A'
  );
  h.drawLabelPill(
    ctx,
    inZone ? 'EQUILIBRIUM CHARGING' : w.pressure < w.targetMin ? 'HOLD SPACE / W TO PUMP' : 'HOLD S / DOWN TO VENT',
    cx,
    floorY - domeR - 22 + Math.sin(t * 3) * 2,
    inZone ? '#A7F3D0' : '#FDE68A'
  );
}

// ============================================================================
// DAY 11: LACUNAR CAPILLARY PIPE-CONNECT
// ============================================================================
function renderDay11Capillary(
  ctx: CanvasRenderingContext2D,
  state: SimulationState,
  w: Day11CapillaryState,
  h: Week1RenderHelpers
): void {
  const t = state.chapterElapsed;
  h.drawMicroscopicBackdrop(ctx, t, '#421223', '#290A15', '#15050B');
  h.drawVideoStillBackdrop(ctx, assetUrl('assets/scenes/ch3_blastocyst.jpg'), 0, 0, 0.18, 160);

  // Arterial Source Port (Left)
  const srcX = DAY11_ORIGIN_X - 52;
  const srcY = DAY11_ORIGIN_Y + (w.sourceRow + 0.5) * DAY11_TILE_SIZE;
  ctx.fillStyle = '#E11D48';
  ctx.strokeStyle = '#FECDD3';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(srcX, srcY, 26 + Math.sin(t * 5) * 2, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.strokeStyle = '#FB7185';
  ctx.lineWidth = 14;
  ctx.beginPath();
  ctx.moveTo(srcX + 24, srcY);
  ctx.lineTo(DAY11_ORIGIN_X + 6, srcY);
  ctx.stroke();
  h.drawLabelPill(ctx, 'MATERNAL ARTERY', srcX - 6, srcY + 46, '#FECDD3');

  // Embryonic Lacuna Sink Port (Right)
  const sinkX = DAY11_ORIGIN_X + w.cols * DAY11_TILE_SIZE + 52;
  const sinkY = DAY11_ORIGIN_Y + (w.sinkRow + 0.5) * DAY11_TILE_SIZE;
  const solved = w.boardClearTimer > 0;
  ctx.fillStyle = solved ? '#10B981' : '#D97706';
  ctx.strokeStyle = solved ? '#D1FAE5' : '#FEF08A';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(sinkX, sinkY, 28 + Math.sin(t * 4) * 2, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.strokeStyle = solved ? '#34D399' : 'rgba(252, 211, 77, 0.5)';
  ctx.lineWidth = 14;
  ctx.beginPath();
  ctx.moveTo(DAY11_ORIGIN_X + w.cols * DAY11_TILE_SIZE - 6, sinkY);
  ctx.lineTo(sinkX - 24, sinkY);
  ctx.stroke();
  h.drawLabelPill(ctx, solved ? 'OXYGENATED!' : 'EMBRYO LACUNA', sinkX + 6, sinkY + 46, solved ? '#A7F3D0' : '#FEF08A');

  // Draw 5x4 Capillary Tiles
  for (let i = 0; i < w.tiles.length; i++) {
    const tile = w.tiles[i];
    const x = DAY11_ORIGIN_X + tile.col * DAY11_TILE_SIZE;
    const y = DAY11_ORIGIN_Y + tile.row * DAY11_TILE_SIZE;
    const cx = x + DAY11_TILE_SIZE * 0.5;
    const cy = y + DAY11_TILE_SIZE * 0.5;
    const isCursor = tile.row === w.cursorRow && tile.col === w.cursorCol;

    // Tile backing cell
    ctx.fillStyle = tile.powered ? 'rgba(136, 19, 55, 0.58)' : 'rgba(30, 10, 18, 0.82)';
    ctx.strokeStyle = isCursor ? '#FCD34D' : tile.powered ? 'rgba(251, 113, 133, 0.65)' : 'rgba(244, 196, 178, 0.22)';
    ctx.lineWidth = isCursor ? 3.5 : 1.5;
    ctx.fillRect(x + 4, y + 4, DAY11_TILE_SIZE - 8, DAY11_TILE_SIZE - 8);
    ctx.strokeRect(x + 4, y + 4, DAY11_TILE_SIZE - 8, DAY11_TILE_SIZE - 8);

    // Draw capillary vessel arms for each active bit
    const mask = getPipeMask(tile.kind, tile.rotation);
    const half = DAY11_TILE_SIZE * 0.5 - 4;
    const drawArms = (color: string, width: number) => {
      ctx.strokeStyle = color;
      ctx.lineWidth = width;
      ctx.lineCap = 'round';
      ctx.beginPath();
      if (mask & 1) {
        ctx.moveTo(cx, cy);
        ctx.lineTo(cx, cy - half);
      }
      if (mask & 2) {
        ctx.moveTo(cx, cy);
        ctx.lineTo(cx + half, cy);
      }
      if (mask & 4) {
        ctx.moveTo(cx, cy);
        ctx.lineTo(cx, cy + half);
      }
      if (mask & 8) {
        ctx.moveTo(cx, cy);
        ctx.lineTo(cx - half, cy);
      }
      ctx.stroke();
    };

    drawArms(tile.powered ? 'rgba(251, 113, 133, 0.45)' : 'rgba(120, 48, 68, 0.55)', 22);
    drawArms(tile.powered ? '#FB7185' : '#7F2E46', 13);
    if (tile.powered) {
      drawArms('#FEF08A', 4.5);
    }

    // Center vascular node
    ctx.fillStyle = tile.powered ? '#FDE68A' : '#9D465E';
    ctx.beginPath();
    ctx.arc(cx, cy, tile.powered ? 8 : 6, 0, Math.PI * 2);
    ctx.fill();
  }
}

// ============================================================================
// DAY 13: PRIMARY CHORIONIC VILLI CANOPY DEFENSE
// ============================================================================
function renderDay13Villi(
  ctx: CanvasRenderingContext2D,
  state: SimulationState,
  w: Day13VilliState,
  h: Week1RenderHelpers
): void {
  const t = state.chapterElapsed;
  h.drawMicroscopicBackdrop(ctx, t, '#491426', '#2D0C17', '#16050B');
  h.drawVideoStillBackdrop(ctx, assetUrl('assets/scenes/ch3_blastocyst.jpg'), 0, 0, 0.2, 160);

  // Curved Chorionic Plate floor
  ctx.fillStyle = 'rgba(136, 19, 55, 0.72)';
  ctx.beginPath();
  ctx.moveTo(0, WORLD_H);
  ctx.lineTo(0, 616);
  ctx.quadraticCurveTo(WORLD_W * 0.5, 582, WORLD_W, 616);
  ctx.lineTo(WORLD_W, WORLD_H);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(252, 211, 77, 0.45)';
  ctx.lineWidth = 3;
  ctx.stroke();

  // Living Chorionic Villi Fronds
  for (let i = 0; i < w.fronds.length; i++) {
    const f = w.fronds[i];
    const selected = i === w.selectedIndex;
    const sway = Math.sin(f.swayPhase) * 18;
    const tipX = f.baseX + sway;
    const tipY = f.baseY - f.height;

    ctx.save();
    // Main trunk
    ctx.strokeStyle = selected ? '#FCD34D' : '#F48C72';
    ctx.lineWidth = selected ? 11 : 8;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(f.baseX, f.baseY);
    ctx.quadraticCurveTo(f.baseX + sway * 0.4, f.baseY - f.height * 0.55, tipX, tipY);
    ctx.stroke();

    // Branching canopy fronds based on branchLevel
    const branchSpan = 28 + f.branchLevel * 16;
    ctx.lineWidth = 5;
    ctx.strokeStyle = selected ? '#6EE7B7' : '#FCA5A5';
    for (let side = -1; side <= 1; side += 2) {
      ctx.beginPath();
      ctx.moveTo(f.baseX + sway * 0.65, f.baseY - f.height * 0.65);
      ctx.quadraticCurveTo(
        tipX + side * branchSpan * 0.7,
        tipY + 12,
        tipX + side * branchSpan,
        tipY - 14
      );
      ctx.stroke();
    }

    // Active canopy pulse ring
    if (f.pulseTimer > 0) {
      const pRatio = 1 - f.pulseTimer / 0.45;
      ctx.strokeStyle = `rgba(52, 211, 153, ${1 - pRatio})`;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(tipX, tipY, 34 + pRatio * 88, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Glowing tip receptor bulb
    ctx.fillStyle = selected ? '#FEF08A' : '#FECDD3';
    ctx.beginPath();
    ctx.arc(tipX, tipY, selected ? 12 : 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    if (selected) {
      h.drawLabelPill(ctx, `VILLUS ${i + 1} · LV.${f.branchLevel}`, f.baseX, f.baseY + 28, '#FEF08A');
    }
  }

  // Drifting Oxygen, Nutrient, and Toxin Orbs
  for (let i = 0; i < w.orbs.length; i++) {
    const o = w.orbs[i];
    ctx.save();
    ctx.translate(o.x, o.y);
    if (o.kind === 'toxin') {
      ctx.rotate(t * 2.5 + o.phase);
      ctx.fillStyle = '#9333EA';
      ctx.strokeStyle = '#E9D5FF';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      for (let k = 0; k < 8; k++) {
        const a = (k / 8) * Math.PI * 2;
        const r = k % 2 === 0 ? o.radius + 4 : o.radius - 5;
        if (k === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
        else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else {
      ctx.fillStyle = o.kind === 'oxygen' ? '#34D399' : '#FCD34D';
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.arc(0, 0, o.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#0F172A';
      ctx.font = '700 11px Plus Jakarta Sans, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(o.kind === 'oxygen' ? 'O2' : 'ATP', 0, 1);
    }
    ctx.restore();
  }
}

// ============================================================================
// DAY 14: PROCHORDAL PLATE POLARITY COMPASS LOCK
// ============================================================================
function renderDay14Compass(
  ctx: CanvasRenderingContext2D,
  state: SimulationState,
  w: Day14CompassState,
  h: Week1RenderHelpers
): void {
  const cx = WORLD_W * 0.5;
  const cy = WORLD_H * 0.5;
  const t = state.chapterElapsed;

  h.drawMicroscopicBackdrop(ctx, t, '#3D1326', '#260B18', '#13050C');
  h.drawVideoStillBackdrop(ctx, assetUrl('assets/scenes/ch3_blastocyst.jpg'), 0, 0, 0.2, 160);

  // Embryonic disc ellipse & glowing midline Head-to-Tail axis
  ctx.save();
  ctx.fillStyle = 'rgba(136, 19, 55, 0.28)';
  ctx.strokeStyle = 'rgba(252, 211, 77, 0.35)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.ellipse(cx, cy, 380, 235, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Cranial-Caudal Axis Line
  ctx.strokeStyle = `rgba(252, 211, 77, ${0.28 + w.axisGlow * 0.7})`;
  ctx.lineWidth = 3 + w.axisGlow * 5;
  ctx.setLineDash([10, 8]);
  ctx.beginPath();
  ctx.moveTo(cx, cy - 220);
  ctx.lineTo(cx, cy + 220);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.restore();

  h.drawLabelPill(ctx, 'CRANIAL POLE (HEAD ↑)', cx, cy - 236, '#FEF08A');
  h.drawLabelPill(ctx, 'CAUDAL POLE (TAIL)', cx, cy + 236, '#FDA4AF');

  // Signaling Dipoles
  for (let i = 0; i < w.dipoles.length; i++) {
    const d = w.dipoles[i];
    ctx.save();
    ctx.translate(d.x, d.y);

    // Outer halo
    ctx.strokeStyle = d.locked ? '#34D399' : 'rgba(244, 196, 178, 0.45)';
    ctx.lineWidth = d.locked ? 3.5 : 2;
    ctx.beginPath();
    ctx.arc(0, 0, 34, 0, Math.PI * 2);
    ctx.stroke();

    // Directional dipole needle
    ctx.rotate(d.angle);
    ctx.strokeStyle = d.locked ? '#FCD34D' : '#67E8F9';
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-22, 0);
    ctx.lineTo(22, 0);
    ctx.stroke();

    // Arrowhead (Cranial tip)
    ctx.fillStyle = d.locked ? '#34D399' : '#FCD34D';
    ctx.beginPath();
    ctx.moveTo(28, 0);
    ctx.lineTo(14, -9);
    ctx.lineTo(14, 9);
    ctx.closePath();
    ctx.fill();

    // Tail bulb
    ctx.fillStyle = '#FB7185';
    ctx.beginPath();
    ctx.arc(-20, 0, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    h.drawLabelPill(
      ctx,
      d.locked ? 'LOCKED NORTH' : 'ALIGN ↑',
      d.x,
      d.y + 48,
      d.locked ? '#6EE7B7' : '#BAE6FD'
    );
  }

  // Active magnetic alignment wave
  if (w.pulseWaveTimer > 0) {
    const ratio = 1 - w.pulseWaveTimer / 0.45;
    ctx.save();
    ctx.strokeStyle = `rgba(252, 211, 77, ${1 - ratio})`;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(w.pulseWaveX, w.pulseWaveY, 26 + ratio * 145, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  // Player Magnetic Wand Cursor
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
