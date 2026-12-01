import { assetUrl } from './assets';
import { WORLD_H, WORLD_W } from './chapters';
import {
  CH2_SHIELD_HALF_ARC,
  CH3_BOARD_X,
  CH3_BOARD_Y,
  CH3_CELL_SIZE,
  CH3_COLS,
  CH3_ROWS,
  CH6_FINGER_RAYS,
  CH6_HAND_CENTER_X,
  CH6_HAND_CENTER_Y,
  getMoleculeGhostY,
  getSomitePosition,
  MOLECULE_TEMPLATES,
} from './logic';
import type { ParticlePool } from './particles';
import type { MoleculeCellOffset, SimulationState } from './types';
import { renderWeek1Game } from './week1Renderer';
import { renderWeek2Game } from './week2Renderer';
import { renderWeek3Game } from './week3Renderer';
import { renderWeek4Game } from './week4Renderer';
import { renderWeek5Game } from './week5Renderer';
import { renderWeek6Game } from './week6Renderer';
import { renderWeek7Game } from './week7Renderer';
import { renderWeek8Game } from './week8Renderer';

function drawOrganicSwimmer(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  angle: number,
  tailPhase: number,
  scale: number,
  headColor: string,
  glowColor: string,
  surgeGlow = false
): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.scale(scale, scale);

  // Animated sinusoidal flagellum tail
  ctx.beginPath();
  ctx.moveTo(-10, 0);
  for (let i = 1; i <= 14; i++) {
    const t = i / 14;
    const tx = -10 - i * 4.4;
    const amp = (2.5 + t * 9.5) * (surgeGlow ? 1.35 : 1);
    const ty = Math.sin(tailPhase - i * 0.65) * amp;
    ctx.lineTo(tx, ty);
  }
  ctx.strokeStyle = surgeGlow ? '#FDE68A' : 'rgba(244, 240, 255, 0.84)';
  ctx.lineWidth = surgeGlow ? 3.2 : 2.3;
  ctx.lineCap = 'round';
  ctx.stroke();

  // Midpiece neck glow
  const midGrad = ctx.createRadialGradient(-8, 0, 1, -8, 0, 10);
  midGrad.addColorStop(0, glowColor);
  midGrad.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = midGrad;
  ctx.beginPath();
  ctx.arc(-8, 0, 10, 0, Math.PI * 2);
  ctx.fill();

  // Pearlescent oval sperm head
  const headGrad = ctx.createRadialGradient(4, -3, 1.5, 1, 0, 15);
  headGrad.addColorStop(0, '#FFFFFF');
  headGrad.addColorStop(0.45, headColor);
  headGrad.addColorStop(1, '#7A688A');
  ctx.fillStyle = headGrad;
  ctx.beginPath();
  ctx.ellipse(2, 0, 13, 8.2, 0, 0, Math.PI * 2);
  ctx.fill();

  // Acrosome highlight tip
  ctx.fillStyle = 'rgba(255, 255, 255, 0.65)';
  ctx.beginPath();
  ctx.ellipse(7, -2.4, 5, 2.2, -0.2, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

const backdropCache = new Map<string, HTMLCanvasElement>();
const sceneImageCache = new Map<string, HTMLImageElement>();

function getSceneImage(url: string): HTMLImageElement | null {
  if (typeof Image === 'undefined') return null;
  let img = sceneImageCache.get(url);
  if (!img) {
    img = new Image();
    img.src = url;
    sceneImageCache.set(url, img);
  }
  return img.complete && img.naturalWidth > 0 ? img : null;
}

function drawVideoStillBackdrop(
  ctx: CanvasRenderingContext2D,
  url: string,
  offsetX = 0,
  offsetY = 0,
  alpha = 1,
  bleed = 190
): boolean {
  const img = getSceneImage(url);
  if (!img) return false;
  ctx.save();
  ctx.globalAlpha = alpha;
  const targetW = WORLD_W + bleed * 2;
  const targetH = WORLD_H + bleed * 2;
  const imgRatio = img.naturalWidth / img.naturalHeight;
  const boxRatio = targetW / targetH;
  let drawW = targetW;
  let drawH = targetH;
  if (imgRatio > boxRatio) {
    drawH = targetH;
    drawW = targetH * imgRatio;
  } else {
    drawW = targetW;
    drawH = targetW / imgRatio;
  }
  const dx = (WORLD_W - drawW) * 0.5 + offsetX;
  const dy = (WORLD_H - drawH) * 0.5 + offsetY;
  ctx.drawImage(img, dx, dy, drawW, drawH);
  ctx.restore();
  return true;
}

function getBackdropCanvas(topColor: string, midColor: string, botColor: string): HTMLCanvasElement | null {
  if (typeof document === 'undefined') return null;
  const key = `${topColor}|${midColor}|${botColor}`;
  const cached = backdropCache.get(key);
  if (cached) return cached;

  const off = document.createElement('canvas');
  off.width = 320;
  off.height = 180;
  const octx = off.getContext('2d');
  if (!octx) return null;

  const bg = octx.createRadialGradient(176, 81, 14, 160, 90, 210);
  bg.addColorStop(0, midColor);
  bg.addColorStop(0.58, topColor);
  bg.addColorStop(1, botColor);
  octx.fillStyle = bg;
  octx.fillRect(0, 0, 320, 180);
  backdropCache.set(key, off);
  return off;
}

function drawMicroscopicBackdrop(
  ctx: CanvasRenderingContext2D,
  time: number,
  topColor: string,
  midColor: string,
  botColor: string
): void {
  const cached = getBackdropCanvas(topColor, midColor, botColor);
  if (cached) {
    // Fast scaled blit covering full bleed beyond 16:9 edges
    ctx.drawImage(cached, -320, -320, WORLD_W + 640, WORLD_H + 640);
  } else {
    ctx.fillStyle = topColor;
    ctx.fillRect(-320, -320, WORLD_W + 640, WORLD_H + 640);
  }

  // Soft out-of-focus biological bokeh motes
  ctx.save();
  ctx.fillStyle = 'rgba(255, 214, 170, 0.05)';
  ctx.beginPath();
  for (let i = 0; i < 14; i++) {
    const bx = ((i * 197.3 + time * (10 + (i % 5) * 4)) % (WORLD_W + 120)) - 60;
    const by = ((i * 113.7 + Math.sin(time * 0.6 + i) * 28) % (WORLD_H + 80)) - 40;
    const br = 8 + (i % 5) * 5;
    ctx.moveTo(bx + br, by);
    ctx.arc(bx, by, br, 0, Math.PI * 2);
  }
  ctx.fill();
  ctx.restore();
}

function drawLabelPill(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  color = '#FDE6D8'
): void {
  ctx.save();
  ctx.font = '600 12px "Plus Jakarta Sans", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = 'rgba(22, 8, 13, 0.78)';
  const w = ctx.measureText(text).width + 18;
  ctx.beginPath();
  ctx.roundRect(x - w / 2, y - 12, w, 24, 6);
  ctx.fill();
  ctx.strokeStyle = 'rgba(244, 196, 178, 0.25)';
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.fillStyle = color;
  ctx.fillText(text, x, y + 0.5);
  ctx.restore();
}

export function renderSimulation(
  ctx: CanvasRenderingContext2D,
  state: SimulationState,
  particles: ParticlePool,
  pointerWorldX: number,
  pointerWorldY: number
): void {
  ctx.save();

  // Camera shake from trauma * trauma
  if (state.trauma > 0.005) {
    const shake = state.trauma * state.trauma * 15;
    const ox = (Math.random() - 0.5) * 2 * shake;
    const oy = (Math.random() - 0.5) * 2 * shake;
    ctx.translate(ox, oy);
  }

  if (state.gameState === 'title') {
    renderTitleScene(ctx, state.titleTime, pointerWorldX, pointerWorldY);
    ctx.restore();
    return;
  }

  if (state.week1) {
    renderWeek1Game(ctx, state, {
      drawMicroscopicBackdrop,
      drawVideoStillBackdrop,
      drawOrganicSwimmer,
      drawLabelPill,
    });
  } else if (state.week2) {
    renderWeek2Game(ctx, state, {
      drawMicroscopicBackdrop,
      drawVideoStillBackdrop,
      drawOrganicSwimmer,
      drawLabelPill,
    });
  } else if (state.week3) {
    renderWeek3Game(ctx, state, {
      drawMicroscopicBackdrop,
      drawVideoStillBackdrop,
      drawOrganicSwimmer,
      drawLabelPill,
    });
  } else if (state.week4) {
    renderWeek4Game(ctx, state, {
      drawMicroscopicBackdrop,
      drawVideoStillBackdrop,
      drawOrganicSwimmer,
      drawLabelPill,
    });
  } else if (state.week5) {
    renderWeek5Game(ctx, state, {
      drawMicroscopicBackdrop,
      drawVideoStillBackdrop,
      drawOrganicSwimmer,
      drawLabelPill,
    });
  } else if (state.week6) {
    renderWeek6Game(ctx, state, {
      drawMicroscopicBackdrop,
      drawVideoStillBackdrop,
      drawOrganicSwimmer,
      drawLabelPill,
    });
  } else if (state.week7) {
    renderWeek7Game(ctx, state, {
      drawMicroscopicBackdrop,
      drawVideoStillBackdrop,
      drawOrganicSwimmer,
      drawLabelPill,
    });
  } else if (state.week8) {
    renderWeek8Game(ctx, state, {
      drawMicroscopicBackdrop,
      drawVideoStillBackdrop,
      drawOrganicSwimmer,
      drawLabelPill,
    });
  } else {
    switch (state.chapterId) {
      case 1:
        renderChapter1(ctx, state);
        break;
      case 2:
        renderChapter2(ctx, state);
        break;
      case 3:
        renderChapter3(ctx, state);
        break;
      case 4:
        renderChapter4(ctx, state);
        break;
      case 5:
        renderChapter5(ctx, state);
        break;
      case 6:
        renderChapter6(ctx, state);
        break;
    }
  }

  // Pooled particles render on top of world
  particles.render(ctx);

  // Subtle crimson damage flash vignette
  if (state.hurtFlash > 0) {
    const alpha = Math.min(0.42, state.hurtFlash * 1.2);
    const vg = ctx.createRadialGradient(WORLD_W * 0.5, WORLD_H * 0.5, WORLD_H * 0.25, WORLD_W * 0.5, WORLD_H * 0.5, WORLD_W * 0.65);
    vg.addColorStop(0, 'rgba(225, 29, 72, 0)');
    vg.addColorStop(1, `rgba(225, 29, 72, ${alpha})`);
    ctx.fillStyle = vg;
    ctx.fillRect(0, 0, WORLD_W, WORLD_H);
  }

  // Critical low integrity peripheral vignette
  if (state.gameState === 'playing' && state.integrity === 1) {
    const pulse = 0.14 + 0.08 * Math.sin(state.elapsedSeconds * 5.2);
    const vg = ctx.createRadialGradient(WORLD_W * 0.5, WORLD_H * 0.5, WORLD_H * 0.3, WORLD_W * 0.5, WORLD_H * 0.5, WORLD_W * 0.66);
    vg.addColorStop(0, 'rgba(190, 18, 60, 0)');
    vg.addColorStop(1, `rgba(190, 18, 60, ${pulse})`);
    ctx.fillStyle = vg;
    ctx.fillRect(0, 0, WORLD_W, WORLD_H);
  }

  ctx.restore();
}

// ============================================================================
// TITLE SCREEN: LIVE INTERACTIVE VIDEO STILL CENTERPIECE (IMAGE #1)
// ============================================================================
function renderTitleScene(ctx: CanvasRenderingContext2D, t: number, px: number, py: number): void {
  drawMicroscopicBackdrop(ctx, t, '#2A1019', '#4A1D2B', '#14060B');

  // Cursor-reactive gentle parallax offset
  const parX = ((px - WORLD_W * 0.5) / WORLD_W) * 24;
  const parY = ((py - WORLD_H * 0.5) / WORLD_H) * 16;

  // Image #1: Real 3D Oocyte in the ciliated Fallopian Channel extracted from the video (zero Chinese)
  const hasPhoto = drawVideoStillBackdrop(
    ctx,
    assetUrl('assets/video_stills/title-oocyte.jpg'),
    125 + parX * 0.85,
    12 + parY * 0.85,
    0.92,
    240
  );

  // Subtle warm atmospheric bloom tying the video still into the game palette
  const ox = WORLD_W * 0.62 + parX;
  const oy = WORLD_H * 0.54 + parY;
  const oocyteR = 152 + Math.sin(t * 1.4) * 4;

  if (!hasPhoto) {
    // Fallback procedural oocyte while image decodes on first frame
    const core = ctx.createRadialGradient(ox - 34, oy - 34, 12, ox, oy, oocyteR);
    core.addColorStop(0, '#FFF5D6');
    core.addColorStop(0.32, '#F7B955');
    core.addColorStop(0.75, '#C86736');
    core.addColorStop(1, '#7D2C2B');
    ctx.fillStyle = core;
    ctx.beginPath();
    ctx.arc(ox, oy, oocyteR - 5, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // Soft warm amber rim glow + gentle living respiration over the real 3D oocyte
    const breath = 0.12 + 0.05 * Math.sin(t * 1.6);
    const halo = ctx.createRadialGradient(ox, oy, oocyteR * 0.3, ox, oy, oocyteR * 1.9);
    halo.addColorStop(0, `rgba(255, 214, 140, ${breath})`);
    halo.addColorStop(0.6, 'rgba(186, 62, 82, 0.08)');
    halo.addColorStop(1, 'rgba(20, 6, 11, 0.35)');
    ctx.fillStyle = halo;
    ctx.fillRect(-320, -320, WORLD_W + 640, WORLD_H + 640);
  }

  // Orbiting ambient swimmers gliding gracefully across the real 3D oocyte scene
  for (let i = 0; i < 6; i++) {
    const a = t * (0.28 + (i % 3) * 0.08) + i * 1.05;
    const rad = oocyteR + 75 + (i % 3) * 44;
    const sx = ox + Math.cos(a) * rad;
    const sy = oy + Math.sin(a) * rad * 0.88;
    const tangent = a + Math.PI * 0.5;
    drawOrganicSwimmer(ctx, sx, sy, tangent, t * 12 + i * 2, 0.85, '#E2F1FF', 'rgba(103, 232, 249, 0.45)');
  }

  // Soft left-side dark velvet scrim so left title lockup always sits over calm 35% negative space
  const leftScrim = ctx.createLinearGradient(0, 0, WORLD_W * 0.62, 0);
  leftScrim.addColorStop(0, 'rgba(18, 6, 10, 0.92)');
  leftScrim.addColorStop(0.58, 'rgba(18, 6, 10, 0.64)');
  leftScrim.addColorStop(1, 'rgba(18, 6, 10, 0)');
  ctx.fillStyle = leftScrim;
  ctx.fillRect(-320, -320, WORLD_W * 0.62 + 320, WORLD_H + 640);
}

// ============================================================================
// CHAPTER 1 RENDERER: FALLOPIAN VOYAGE (IMAGE #2)
// ============================================================================
function renderChapter1(ctx: CanvasRenderingContext2D, state: SimulationState): void {
  const c = state.ch1;
  const t = state.chapterElapsed;
  drawMicroscopicBackdrop(ctx, t, '#351420', '#582233', '#19080E');

  // Image #2: Real 3D Fallopian Voyage frame extracted from the video (zero Chinese) with gentle parallax drift
  const parallaxX = 85 - (c.distance / Math.max(1, c.targetDistance)) * 170;
  const parallaxY = Math.sin(t * 0.6) * 8;
  const hasPhoto = drawVideoStillBackdrop(
    ctx,
    assetUrl('assets/video_stills/ch1-voyage.jpg'),
    parallaxX,
    parallaxY,
    0.66,
    240
  );
  if (hasPhoto) {
    // Deep rose-crimson readability wash so active foreground swimmer, ATP, & threats stay razor sharp
    ctx.fillStyle = 'rgba(28, 9, 17, 0.42)';
    ctx.fillRect(-320, -320, WORLD_W + 640, WORLD_H + 640);
  }

  // Background cavernous mucosal depth folds (0.4x parallax speed)
  ctx.save();
  for (let layer = 0; layer < 2; layer++) {
    const isTop = layer === 0;
    const baseY = isTop ? 132 : WORLD_H - 132;
    ctx.fillStyle = 'rgba(130, 48, 66, 0.24)';
    ctx.beginPath();
    ctx.moveTo(-260, isTop ? -260 : WORLD_H + 260);
    for (let x = -260; x <= WORLD_W + 260; x += 64) {
      const w = Math.sin((x + c.scrollOffset * 0.38) * 0.009 + layer) * 24;
      ctx.lineTo(x, baseY + (isTop ? w : -w));
    }
    ctx.lineTo(WORLD_W + 260, isTop ? -260 : WORLD_H + 260);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();

  // Undulating top & bottom ciliated fallopian mucosal walls (bleeding past viewport top/bottom)
  const drawWall = (isTop: boolean) => {
    ctx.save();
    ctx.beginPath();
    const baseY = isTop ? 76 : WORLD_H - 76;
    ctx.moveTo(-260, isTop ? -260 : WORLD_H + 260);
    for (let x = -260; x <= WORLD_W + 260; x += 36) {
      const wave =
        Math.sin((x + c.scrollOffset * 0.75) * 0.012) * 16 +
        Math.cos((x + c.scrollOffset * 0.4) * 0.025) * 8;
      ctx.lineTo(x, baseY + (isTop ? wave : -wave));
    }
    ctx.lineTo(WORLD_W + 260, isTop ? -260 : WORLD_H + 260);
    ctx.closePath();

    const grad = ctx.createLinearGradient(0, isTop ? -40 : WORLD_H + 40, 0, baseY + (isTop ? 30 : -30));
    grad.addColorStop(0, '#4E1B2A');
    grad.addColorStop(0.65, '#8F3F4F');
    grad.addColorStop(1, '#DC8A86');
    ctx.fillStyle = grad;
    ctx.fill();

    // Soft specular mucosal rim highlight
    ctx.strokeStyle = 'rgba(255, 220, 208, 0.38)';
    ctx.lineWidth = 3;
    ctx.stroke();

    // Batched silky undulating cilia hairs in a SINGLE canvas path (10x faster!)
    ctx.strokeStyle = 'rgba(255, 212, 198, 0.45)';
    ctx.lineWidth = 1.8;
    ctx.lineCap = 'round';
    ctx.beginPath();
    for (let x = -40; x <= WORLD_W + 40; x += 22) {
      const wave =
        Math.sin((x + c.scrollOffset * 0.75) * 0.012) * 16 +
        Math.cos((x + c.scrollOffset * 0.4) * 0.025) * 8;
      const wy = baseY + (isTop ? wave : -wave);
      const sway = Math.sin(t * 6.5 + x * 0.055) * 8;
      ctx.moveTo(x, wy);
      ctx.quadraticCurveTo(x + sway * 0.5, wy + (isTop ? 10 : -10), x + sway, wy + (isTop ? 19 : -19));
    }
    ctx.stroke();
    ctx.restore();
  };
  drawWall(true);
  drawWall(false);

  // Subtle glowing Ampulla beacon appearing as player nears finish
  const progress = c.distance / c.targetDistance;
  if (progress > 0.68) {
    const ampX = WORLD_W + 140 - (progress - 0.68) * 950;
    const g = ctx.createRadialGradient(ampX, WORLD_H * 0.5, 20, ampX, WORLD_H * 0.5, 260);
    g.addColorStop(0, 'rgba(253, 211, 109, 0.68)');
    g.addColorStop(0.5, 'rgba(245, 166, 35, 0.22)');
    g.addColorStop(1, 'rgba(245, 166, 35, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(ampX, WORLD_H * 0.5, 260, 0, Math.PI * 2);
    ctx.fill();
  }

  // Pickups (ATP & Companion Swimmers)
  for (let i = 0; i < c.pickups.length; i++) {
    const p = c.pickups[i];
    if (p.kind === 'atp') {
      const g = ctx.createRadialGradient(p.x, p.y, 2, p.x, p.y, p.radius * 1.8);
      g.addColorStop(0, '#FFFBEB');
      g.addColorStop(0.45, '#FCD34D');
      g.addColorStop(1, 'rgba(252, 211, 77, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.radius * 1.8, 0, Math.PI * 2);
      ctx.fill();
    } else {
      drawOrganicSwimmer(ctx, p.x, p.y, 0, t * 14 + p.id, 0.78, '#BAE6FD', 'rgba(186,230,253,0.45)');
    }
  }

  // 3 Distinct Threat Visuals
  for (let i = 0; i < c.threats.length; i++) {
    const th = c.threats[i];
    ctx.save();
    if (th.koTimer > 0) ctx.globalAlpha = th.koTimer / 0.35;

    if (th.kind === 'mucus') {
      // Silky translucent cervical mucus filament web with glossy micro-droplets (matching video 00:19!)
      const r = th.radius;
      const wg = ctx.createRadialGradient(th.x, th.y, 4, th.x, th.y, r * 1.15);
      wg.addColorStop(0, th.hitFlash > 0 ? 'rgba(255,255,255,0.72)' : 'rgba(255, 232, 224, 0.34)');
      wg.addColorStop(0.7, 'rgba(235, 185, 178, 0.16)');
      wg.addColorStop(1, 'rgba(235, 185, 178, 0)');
      ctx.fillStyle = wg;
      ctx.beginPath();
      ctx.arc(th.x, th.y, r * 1.15, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = 'rgba(255, 235, 228, 0.56)';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      for (let s = 0; s < 5; s++) {
        const a1 = (s / 5) * Math.PI * 2 + th.phase * 0.2;
        const a2 = a1 + Math.PI * 0.85;
        ctx.moveTo(th.x + Math.cos(a1) * r * 0.95, th.y + Math.sin(a1) * r * 0.95);
        ctx.quadraticCurveTo(
          th.x + Math.sin(th.phase + s) * 14,
          th.y + Math.cos(th.phase + s) * 14,
          th.x + Math.cos(a2) * r * 0.9,
          th.y + Math.sin(a2) * r * 0.9
        );
      }
      ctx.stroke();

      ctx.fillStyle = 'rgba(255, 248, 245, 0.65)';
      ctx.beginPath();
      ctx.arc(th.x - 10, th.y - 8, 4.5, 0, Math.PI * 2);
      ctx.arc(th.x + 12, th.y + 6, 3.5, 0, Math.PI * 2);
      ctx.fill();
    } else if (th.kind === 'eddy') {
      // Swirling mucosal crypt vortex
      ctx.strokeStyle = 'rgba(251, 146, 134, 0.55)';
      ctx.lineWidth = 3;
      for (let ring = 0; ring < 3; ring++) {
        ctx.beginPath();
        const r = th.radius * (0.55 + ring * 0.42);
        const startA = th.phase * (ring % 2 === 0 ? 1.5 : -1.5) + ring;
        ctx.arc(th.x, th.y, r, startA, startA + Math.PI * 1.3);
        ctx.stroke();
      }
      ctx.fillStyle = 'rgba(159, 18, 57, 0.52)';
      ctx.beginPath();
      ctx.arc(th.x, th.y, th.radius * 0.45, 0, Math.PI * 2);
      ctx.fill();
    } else {
      // Thorny purple Macrophage (matching video 00:26!) with clear lunge telegraph ring!
      if (th.telegraph > 0.05 && th.lungeTimer <= 0) {
        ctx.strokeStyle = `rgba(251, 113, 133, ${0.35 + th.telegraph * 0.65})`;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(th.x, th.y, th.radius + 14 + (1 - th.telegraph) * 26, 0, Math.PI * 2);
        ctx.stroke();
      }
      const mg = ctx.createRadialGradient(th.x - 6, th.y - 6, 4, th.x, th.y, th.radius + 8);
      mg.addColorStop(0, th.telegraph > 0.6 ? '#FDA4AF' : '#C4B5FD');
      mg.addColorStop(0.55, '#6D28D9');
      mg.addColorStop(1, '#3B0764');
      ctx.fillStyle = mg;
      ctx.beginPath();
      const spikes = 14;
      for (let s = 0; s < spikes * 2; s++) {
        const ang = (s / (spikes * 2)) * Math.PI * 2 + th.phase * 0.35;
        const r = s % 2 === 0 ? th.radius + 7 : th.radius - 4;
        const sx = th.x + Math.cos(ang) * r;
        const sy = th.y + Math.sin(ang) * r;
        if (s === 0) ctx.moveTo(sx, sy);
        else ctx.lineTo(sx, sy);
      }
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }

  // Companion swimmers flanking player
  for (let i = 0; i < c.companions; i++) {
    const offY = (i % 2 === 0 ? -1 : 1) * (36 + Math.floor(i / 2) * 24);
    const offX = -46 - Math.floor(i / 2) * 26;
    drawOrganicSwimmer(
      ctx,
      c.playerX + offX,
      c.playerY + offY + Math.sin(t * 4 + i) * 7,
      c.vy * 0.001,
      c.tailPhase - i * 1.1,
      0.72,
      '#DBEAFE',
      'rgba(191, 219, 254, 0.35)'
    );
  }

  // Player lead swimmer
  ctx.save();
  if (c.invulnTimer > 0 && Math.floor(c.invulnTimer * 14) % 2 === 0) {
    ctx.globalAlpha = 0.45;
  }
  const tilt = Math.atan2(c.vy, 380);
  drawOrganicSwimmer(
    ctx,
    c.playerX,
    c.playerY,
    tilt,
    c.tailPhase,
    1.18,
    c.surgeActiveTimer > 0 ? '#FEF08A' : '#FFFFFF',
    c.surgeActiveTimer > 0 ? 'rgba(252, 211, 77, 0.85)' : 'rgba(103, 232, 249, 0.65)',
    c.surgeActiveTimer > 0
  );
  ctx.restore();
}

// ============================================================================
// CHAPTER 2 RENDERER: MOLECULAR FUSION (IZUMO1–JUNO & ZONA SHIELD)
// ============================================================================
function renderChapter2(ctx: CanvasRenderingContext2D, state: SimulationState): void {
  const c = state.ch2;
  const t = state.chapterElapsed;
  const cx = WORLD_W * 0.5;
  const cy = WORLD_H * 0.5;
  const oocyteR = 132;

  drawMicroscopicBackdrop(ctx, t, '#2E111B', '#542031', '#15060C');

  // Subtle orbital ring guide
  ctx.strokeStyle = 'rgba(255, 228, 210, 0.14)';
  ctx.lineWidth = 1.5;
  ctx.setLineDash([6, 8]);
  ctx.beginPath();
  ctx.arc(cx, cy, c.playerRadius, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);

  // Oocyte warm golden core
  const core = ctx.createRadialGradient(cx - 30, cy - 30, 14, cx, cy, oocyteR);
  core.addColorStop(0, '#FFF8E1');
  core.addColorStop(0.38, '#F6B752');
  core.addColorStop(0.78, '#BD5E34');
  core.addColorStop(1, '#6D232A');
  ctx.fillStyle = core;
  ctx.beginPath();
  ctx.arc(cx, cy, oocyteR, 0, Math.PI * 2);
  ctx.fill();

  // Zona pellucida membrane (transforms into crystalline diamond facets in zona_shield phase!)
  if (c.phase === 'zona_shield') {
    const sealRatio = c.shieldProgress / 100;
    ctx.save();
    ctx.strokeStyle = `rgba(165, 243, 252, ${0.45 + sealRatio * 0.55})`;
    ctx.lineWidth = 5 + sealRatio * 5;
    ctx.beginPath();
    const facets = 18;
    for (let i = 0; i <= facets; i++) {
      const a = (i / facets) * Math.PI * 2 + c.oocyteRotation * 0.5;
      const r = oocyteR + 10 + (i % 2 === 0 ? 5 : -2);
      const x = cx + Math.cos(a) * r;
      const y = cy + Math.sin(a) * r;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.closePath();
    ctx.stroke();
    ctx.restore();

    // Expanding cortical shield pulse wave (matched to compact shield arc)
    if (c.shieldWaveRadius > 0) {
      ctx.strokeStyle = 'rgba(103, 232, 249, 0.78)';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.arc(
        cx,
        cy,
        c.shieldWaveRadius,
        c.playerAngle - (CH2_SHIELD_HALF_ARC + 0.08),
        c.playerAngle + (CH2_SHIELD_HALF_ARC + 0.08)
      );
      ctx.stroke();
    }
    drawLabelPill(ctx, 'ZONA PELLUCIDA SHIELD', cx, cy + oocyteR + 42, '#A5F3FC');
  } else {
    ctx.strokeStyle = 'rgba(255, 236, 214, 0.55)';
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.arc(cx, cy, oocyteR + 6, 0, Math.PI * 2);
    ctx.stroke();
  }

  // JUNO receptor docking arcs during docking phase (8 distinct receptors cleanly spaced)
  if (c.phase === 'docking') {
    for (let i = 0; i < c.junoAngles.length; i++) {
      const a = c.junoAngles[i] + c.oocyteRotation;
      const locked = c.junoLocked[i];
      ctx.save();
      ctx.strokeStyle = locked ? '#34D399' : '#FCD34D';
      ctx.lineWidth = locked ? 7 : 10;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(cx, cy, oocyteR + 14, a - 0.19, a + 0.19);
      ctx.stroke();

      if (!locked) {
        const jx = cx + Math.cos(a) * (oocyteR + 36);
        const jy = cy + Math.sin(a) * (oocyteR + 36);
        drawLabelPill(ctx, `J${i + 1}`, jx, jy, '#FDE68A');
      }
      ctx.restore();
    }
  }

  // DNA Double Helix fusion showcase inside oocyte during fusion phase
  if (c.phase === 'fusion' || c.phase === 'zona_shield') {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(t * 0.7);
    for (let s = 0; s < 2; s++) {
      ctx.strokeStyle = s === 0 ? '#67E8F9' : '#FDE68A';
      ctx.lineWidth = 4;
      ctx.beginPath();
      for (let i = -65; i <= 65; i += 5) {
        const x = Math.sin(i * 0.08 + t * 5 + s * Math.PI) * 28;
        if (i === -65) ctx.moveTo(x, i);
        else ctx.lineTo(x, i);
      }
      ctx.stroke();
    }
    ctx.restore();
    if (c.phase === 'fusion') {
      drawLabelPill(ctx, 'GENETIC FUSION', cx, cy, '#FFFFFF');
    }
  }

  // Rival sperm
  for (let i = 0; i < c.rivals.length; i++) {
    const r = c.rivals[i];
    const rx = cx + Math.cos(r.angle) * r.dist;
    const ry = cy + Math.sin(r.angle) * r.dist;
    const heading = r.state === 'deflected' ? r.angle : r.angle + Math.PI;
    drawOrganicSwimmer(
      ctx,
      rx,
      ry,
      heading,
      r.tailPhase,
      0.86,
      r.state === 'deflected' ? '#A5F3FC' : '#E5D5EC',
      'rgba(244, 114, 182, 0.35)'
    );
  }

  // Player swimmer (in docking) or Shield Guardian Arc (in zona_shield)
  const px = cx + Math.cos(c.playerAngle) * c.playerRadius;
  const py = cy + Math.sin(c.playerAngle) * c.playerRadius;
  if (c.phase === 'docking') {
    const headToEgg = Math.atan2(cy - py, cx - px);
    drawOrganicSwimmer(ctx, px, py, headToEgg, t * 14, 1.15, '#FFFFFF', 'rgba(103, 232, 249, 0.85)', true);
    drawLabelPill(ctx, 'IZUMO1', px, py - 28, '#67E8F9');
  } else if (c.phase === 'zona_shield') {
    ctx.save();
    ctx.strokeStyle = '#67E8F9';
    ctx.lineWidth = 10;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(cx, cy, oocyteR + 48, c.playerAngle - CH2_SHIELD_HALF_ARC, c.playerAngle + CH2_SHIELD_HALF_ARC);
    ctx.stroke();
    ctx.restore();
  }
}

// ============================================================================
// CHAPTER 3 RENDERER: MOLECULAR BUILDING-MATERIALS TETRIS & hCG SIGNAL
// ============================================================================
function drawMolecularAtom(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  radius: number,
  color: string,
  accentColor: string,
  atomTag: string,
  alpha = 1,
  flash = 0
): void {
  ctx.save();
  ctx.globalAlpha = alpha;

  // Outer receptor pegs (molecular docking sockets on N/S/E/W)
  ctx.fillStyle = color;
  const pegOffset = radius + 2.5;
  ctx.beginPath();
  ctx.arc(cx, cy - pegOffset, 3.2, 0, Math.PI * 2);
  ctx.arc(cx, cy + pegOffset, 3.2, 0, Math.PI * 2);
  ctx.arc(cx - pegOffset, cy, 3.2, 0, Math.PI * 2);
  ctx.arc(cx + pegOffset, cy, 3.2, 0, Math.PI * 2);
  ctx.fill();

  // Translucent shaded atomic sphere
  const g = ctx.createRadialGradient(cx - radius * 0.3, cy - radius * 0.3, 2, cx, cy, radius);
  g.addColorStop(0, flash > 0.2 ? '#FFFFFF' : accentColor);
  g.addColorStop(0.55, color);
  g.addColorStop(1, 'rgba(24, 9, 14, 0.85)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(cx, cy, radius, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = 'rgba(255, 255, 255, 0.55)';
  ctx.lineWidth = 1.6;
  ctx.stroke();

  // Element / Nucleotide tag
  ctx.fillStyle = '#18090E';
  ctx.font = '700 12px "JetBrains Mono", monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(atomTag, cx, cy + 0.5);
  ctx.restore();
}

function drawCovalentBonds(
  ctx: CanvasRenderingContext2D,
  cells: MoleculeCellOffset[],
  originX: number,
  originY: number,
  boardX: number,
  boardY: number,
  cellSize: number,
  color: string,
  alpha = 0.85
): void {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.strokeStyle = color;
  ctx.lineWidth = 7;
  ctx.lineCap = 'round';
  ctx.beginPath();
  for (let i = 0; i < cells.length; i++) {
    for (let j = i + 1; j < cells.length; j++) {
      const dist = Math.abs(cells[i].dx - cells[j].dx) + Math.abs(cells[i].dy - cells[j].dy);
      if (dist === 1) {
        const x1 = boardX + (originX + cells[i].dx + 0.5) * cellSize;
        const y1 = boardY + (originY + cells[i].dy + 0.5) * cellSize;
        const x2 = boardX + (originX + cells[j].dx + 0.5) * cellSize;
        const y2 = boardY + (originY + cells[j].dy + 0.5) * cellSize;
        ctx.moveTo(x1, y1);
        ctx.lineTo(x2, y2);
      }
    }
  }
  ctx.stroke();
  ctx.restore();
}

function renderChapter3(ctx: CanvasRenderingContext2D, state: SimulationState): void {
  const c = state.ch3;
  const t = state.chapterElapsed;
  drawMicroscopicBackdrop(ctx, t, '#34131E', '#572231', '#18070D');

  if (c.phase === 'molecular_tetris') {
    const boardW = CH3_COLS * CH3_CELL_SIZE;
    const boardH = CH3_ROWS * CH3_CELL_SIZE;

    // Organic cellular synthesis chamber container
    ctx.save();
    ctx.fillStyle = 'rgba(20, 7, 12, 0.86)';
    ctx.strokeStyle = c.strandFlashTimer > 0 ? '#6EE7B7' : 'rgba(244, 196, 178, 0.34)';
    ctx.lineWidth = c.strandFlashTimer > 0 ? 4 : 2.5;
    ctx.beginPath();
    ctx.roundRect(CH3_BOARD_X - 12, CH3_BOARD_Y - 12, boardW + 24, boardH + 24, 18);
    ctx.fill();
    ctx.stroke();

    // Subtle molecular hydrogen-bond lattice dots (NOT boxy grid squares!)
    ctx.fillStyle = 'rgba(244, 196, 178, 0.14)';
    ctx.beginPath();
    for (let r = 0; r < CH3_ROWS; r++) {
      for (let col = 0; col < CH3_COLS; col++) {
        const cx = CH3_BOARD_X + (col + 0.5) * CH3_CELL_SIZE;
        const cy = CH3_BOARD_Y + (r + 0.5) * CH3_CELL_SIZE;
        ctx.moveTo(cx + 2.5, cy);
        ctx.arc(cx, cy, 2.5, 0, Math.PI * 2);
      }
    }
    ctx.fill();

    // Draw covalent bridges between locked adjacent nodes
    ctx.strokeStyle = 'rgba(110, 231, 183, 0.45)';
    ctx.lineWidth = 6;
    ctx.beginPath();
    for (let r = 0; r < CH3_ROWS; r++) {
      for (let col = 0; col < CH3_COLS; col++) {
        const node = c.grid[r][col];
        if (!node) continue;
        const cx = CH3_BOARD_X + (col + 0.5) * CH3_CELL_SIZE;
        const cy = CH3_BOARD_Y + (r + 0.5) * CH3_CELL_SIZE;
        if (col + 1 < CH3_COLS && c.grid[r][col + 1]) {
          ctx.moveTo(cx, cy);
          ctx.lineTo(cx + CH3_CELL_SIZE, cy);
        }
        if (r + 1 < CH3_ROWS && c.grid[r + 1][col]) {
          ctx.moveTo(cx, cy);
          ctx.lineTo(cx, cy + CH3_CELL_SIZE);
        }
      }
    }
    ctx.stroke();

    // Locked molecular atoms
    for (let r = 0; r < CH3_ROWS; r++) {
      for (let col = 0; col < CH3_COLS; col++) {
        const node = c.grid[r][col];
        if (!node) continue;
        const cx = CH3_BOARD_X + (col + 0.5) * CH3_CELL_SIZE;
        const cy = CH3_BOARD_Y + (r + 0.5) * CH3_CELL_SIZE;
        drawMolecularAtom(ctx, cx, cy, 15.5, node.color, node.accentColor, node.atomTag, 1, node.flash);
      }
    }

    // Ghost landing silhouette (shows exact molecular snap position!)
    const ghostY = getMoleculeGhostY(c.grid, c.activePiece);
    drawCovalentBonds(
      ctx,
      c.activePiece.cells,
      c.activePiece.x,
      ghostY,
      CH3_BOARD_X,
      CH3_BOARD_Y,
      CH3_CELL_SIZE,
      c.activePiece.color,
      0.24
    );
    for (let i = 0; i < c.activePiece.cells.length; i++) {
      const cell = c.activePiece.cells[i];
      const gx = c.activePiece.x + cell.dx;
      const gy = ghostY + cell.dy;
      if (gy < 0) continue;
      const cx = CH3_BOARD_X + (gx + 0.5) * CH3_CELL_SIZE;
      const cy = CH3_BOARD_Y + (gy + 0.5) * CH3_CELL_SIZE;
      ctx.strokeStyle = `${c.activePiece.color}88`;
      ctx.lineWidth = 2;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.arc(cx, cy, 15, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    // Active falling organic molecular complex
    drawCovalentBonds(
      ctx,
      c.activePiece.cells,
      c.activePiece.x,
      c.activePiece.y,
      CH3_BOARD_X,
      CH3_BOARD_Y,
      CH3_CELL_SIZE,
      c.activePiece.color,
      0.92
    );
    for (let i = 0; i < c.activePiece.cells.length; i++) {
      const cell = c.activePiece.cells[i];
      const gx = c.activePiece.x + cell.dx;
      const gy = c.activePiece.y + cell.dy;
      if (gy < 0) continue;
      const cx = CH3_BOARD_X + (gx + 0.5) * CH3_CELL_SIZE;
      const cy = CH3_BOARD_Y + (gy + 0.5) * CH3_CELL_SIZE;
      drawMolecularAtom(ctx, cx, cy, 16, c.activePiece.color, c.activePiece.accentColor, cell.atomTag, 1, 0);
    }

    // Right side panel: Next Molecular Complex + Growing Embryo Cleavage Preview
    const sideX = CH3_BOARD_X + boardW + 46;
    const sideY = CH3_BOARD_Y;
    ctx.fillStyle = 'rgba(20, 7, 12, 0.84)';
    ctx.strokeStyle = 'rgba(244, 196, 178, 0.25)';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.roundRect(sideX, sideY, 210, 170, 14);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#F4C4B2';
    ctx.font = '600 11px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('NEXT MOLECULAR COMPLEX', sideX + 16, sideY + 26);

    const nextTpl = MOLECULE_TEMPLATES[c.nextKind];
    ctx.fillStyle = nextTpl.color;
    ctx.font = '700 13px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(nextTpl.name, sideX + 16, sideY + 46);

    const previewBaseX = sideX + 78;
    const previewBaseY = sideY + 95;
    drawCovalentBonds(ctx, nextTpl.cells, 0, 0, previewBaseX, previewBaseY, 34, nextTpl.color, 0.85);
    for (let i = 0; i < nextTpl.cells.length; i++) {
      const cell = nextTpl.cells[i];
      drawMolecularAtom(
        ctx,
        previewBaseX + (cell.dx + 0.5) * 34,
        previewBaseY + (cell.dy + 0.5) * 34,
        12.5,
        nextTpl.color,
        nextTpl.accentColor,
        cell.atomTag
      );
    }

    // Live dividing embryo preview right below Next Complex
    const embX = sideX + 105;
    const embY = sideY + 290;
    ctx.strokeStyle = 'rgba(52, 211, 153, 0.55)';
    ctx.lineWidth = 3;
    ctx.fillStyle = 'rgba(255, 235, 228, 0.1)';
    ctx.beginPath();
    ctx.arc(embX, embY, 64, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    const drawCount = Math.min(c.cellCount, 16);
    const cellR = drawCount <= 2 ? 24 : drawCount <= 4 ? 19 : drawCount <= 8 ? 14 : 11;
    for (let i = 0; i < drawCount; i++) {
      const ring = drawCount <= 2 ? 16 : drawCount <= 4 ? 22 : 29;
      const ang = (i / drawCount) * Math.PI * 2 + t * 0.5;
      const px = embX + Math.cos(ang) * ring;
      const py = embY + Math.sin(ang) * ring;
      const cg = ctx.createRadialGradient(px - 3, py - 3, 1, px, py, cellR);
      cg.addColorStop(0, '#FFFFFF');
      cg.addColorStop(0.55, '#F5D6CE');
      cg.addColorStop(1, 'rgba(186, 118, 122, 0.7)');
      ctx.fillStyle = cg;
      ctx.beginPath();
      ctx.arc(px, py, cellR, 0, Math.PI * 2);
      ctx.fill();
    }
    drawLabelPill(ctx, `${c.cellCount}-CELL EMBRYO`, embX, embY + 84, '#6EE7B7');
    drawLabelPill(ctx, `ACTIVE: ${c.activePiece.name.toUpperCase()}`, CH3_BOARD_X + boardW * 0.5, CH3_BOARD_Y - 26, c.activePiece.color);
    ctx.restore();
    return;
  }

  // Phase B: Implanted Blastocyst hCG Broadcast
  const grad = ctx.createLinearGradient(320, 0, 0, 0);
  grad.addColorStop(0, 'rgba(190, 62, 82, 0.04)');
  grad.addColorStop(1, 'rgba(190, 62, 82, 0.45)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 320, WORLD_H);

  ctx.save();
  ctx.strokeStyle = 'rgba(225, 29, 72, 0.35)';
  ctx.lineWidth = 16;
  for (let i = -1; i <= 1; i++) {
    ctx.beginPath();
    ctx.moveTo(c.blastocystX, c.blastocystY);
    ctx.quadraticCurveTo(WORLD_W * 0.52, WORLD_H * 0.5 + i * 160, c.luteumX, c.luteumY);
    ctx.stroke();
  }
  ctx.restore();

  const lg = ctx.createRadialGradient(c.luteumX, c.luteumY, 16, c.luteumX, c.luteumY, 84);
  lg.addColorStop(0, '#FEF08A');
  lg.addColorStop(0.65, '#EAB308');
  lg.addColorStop(1, 'rgba(202, 138, 4, 0.1)');
  ctx.fillStyle = lg;
  ctx.beginPath();
  ctx.arc(c.luteumX, c.luteumY, 84, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#FDE047';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(c.luteumX, c.luteumY, 54, 0, Math.PI * 2);
  ctx.stroke();
  drawLabelPill(ctx, 'CORPUS LUTEUM', c.luteumX, c.luteumY + 96, '#FEF08A');

  ctx.save();
  ctx.strokeStyle = 'rgba(52, 211, 153, 0.45)';
  ctx.lineWidth = 2;
  ctx.setLineDash([8, 8]);
  ctx.beginPath();
  ctx.moveTo(c.blastocystX, c.blastocystY);
  ctx.lineTo(c.blastocystX + Math.cos(c.aimAngle) * 320, c.blastocystY + Math.sin(c.aimAngle) * 320);
  ctx.stroke();
  ctx.restore();

  for (let i = 0; i < c.molecules.length; i++) {
    const m = c.molecules[i];
    const g = ctx.createRadialGradient(m.x, m.y, 2, m.x, m.y, m.radius * 1.7);
    g.addColorStop(0, '#FFFFFF');
    g.addColorStop(0.45, '#34D399');
    g.addColorStop(1, 'rgba(52,211,153,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(m.x, m.y, m.radius * 1.7, 0, Math.PI * 2);
    ctx.fill();
  }

  for (let i = 0; i < c.hazards.length; i++) {
    const h = c.hazards[i];
    ctx.save();
    if (h.koTimer > 0) ctx.globalAlpha = h.koTimer / 0.25;
    if (h.kind === 'barrier') {
      // Hexagonal Violet Mid-Lane Barrier Spore (blocks shots until broken!)
      const g = ctx.createRadialGradient(h.x, h.y, 4, h.x, h.y, h.radius);
      g.addColorStop(0, h.telegraph > 0 ? '#FFFFFF' : '#E9D5FF');
      g.addColorStop(0.6, '#7E22CE');
      g.addColorStop(1, 'rgba(59, 7, 100, 0.28)');
      ctx.fillStyle = g;
      ctx.beginPath();
      for (let s = 0; s < 6; s++) {
        const a = (s / 6) * Math.PI * 2 + t * 1.4;
        const rx = h.x + Math.cos(a) * h.radius;
        const ry = h.y + Math.sin(a) * h.radius;
        if (s === 0) ctx.moveTo(rx, ry);
        else ctx.lineTo(rx, ry);
      }
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = h.hp && h.hp > 1 ? '#D8B4FE' : '#F472B6';
      ctx.lineWidth = 3;
      ctx.stroke();
    } else {
      // Crimson Homing Decay Spore
      const g = ctx.createRadialGradient(h.x, h.y, 4, h.x, h.y, h.radius);
      g.addColorStop(0, '#FECDD3');
      g.addColorStop(0.6, '#E11D48');
      g.addColorStop(1, 'rgba(136, 19, 55, 0.25)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(h.x, h.y, h.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#FDA4AF';
      ctx.lineWidth = 2;
      ctx.stroke();
    }
    ctx.restore();
  }

  ctx.save();
  ctx.translate(c.blastocystX, c.blastocystY);
  ctx.strokeStyle = 'rgba(52, 211, 153, 0.8)';
  ctx.lineWidth = 4;
  ctx.fillStyle = 'rgba(255, 235, 228, 0.14)';
  ctx.beginPath();
  ctx.arc(0, 0, 46, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  for (let i = 0; i < 14; i++) {
    const ring = i < 5 ? 11 : 24;
    const ang = (i / (i < 5 ? 5 : 9)) * Math.PI * 2 + t * 0.4;
    ctx.fillStyle = '#F5D6CE';
    ctx.beginPath();
    ctx.arc(Math.cos(ang) * ring, Math.sin(ang) * ring, 10, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
  drawLabelPill(ctx, 'IMPLANTED BLASTOCYST · W/S DODGE', c.blastocystX, c.blastocystY + 66, '#6EE7B7');
}

// ============================================================================
// CHAPTER 4 RENDERER: NEURAL ZIPPER & FIRST HEARTBEAT (WEEK 4)
// ============================================================================
function renderChapter4(ctx: CanvasRenderingContext2D, state: SimulationState): void {
  const c = state.ch4;
  const t = state.chapterElapsed;
  const cx = WORLD_W * 0.5;
  const cy = WORLD_H * 0.5;

  drawMicroscopicBackdrop(ctx, t, '#38121E', '#622034', '#18060C');

  if (c.phase === 'neural_zip') {
    // Central dorsal neural groove backdrop (matching video 01:08-01:10!)
    ctx.save();
    ctx.fillStyle = 'rgba(20, 6, 11, 0.82)';
    ctx.beginPath();
    ctx.ellipse(cx, cy, 120, WORLD_H * 0.42, 0, 0, Math.PI * 2);
    ctx.fill();

    // Left & right pulsing neural crest ridges
    for (let side = -1; side <= 1; side += 2) {
      ctx.beginPath();
      for (let i = 0; i < c.nodes.length; i++) {
        const n = c.nodes[i];
        const x = cx + side * (16 + n.gap * 78);
        if (i === 0) ctx.moveTo(x, n.y);
        else ctx.lineTo(x, n.y);
      }
      ctx.strokeStyle = '#F5B5B0';
      ctx.lineWidth = 28;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.stroke();

      ctx.strokeStyle = 'rgba(255, 236, 224, 0.65)';
      ctx.lineWidth = 6;
      ctx.stroke();
    }

    // Nodes along neural fold
    for (let i = 0; i < c.nodes.length; i++) {
      const n = c.nodes[i];
      const isTarget = i === c.activeNodeIndex;
      const spread = n.gap * 76;

      if (n.zipped) {
        // Bioluminescent sealed suture glow
        const sg = ctx.createRadialGradient(cx, n.y, 2, cx, n.y, 24);
        sg.addColorStop(0, '#FFFFFF');
        sg.addColorStop(0.5, '#67E8F9');
        sg.addColorStop(1, 'rgba(103,232,249,0)');
        ctx.fillStyle = sg;
        ctx.beginPath();
        ctx.arc(cx, n.y, 24, 0, Math.PI * 2);
        ctx.fill();
      } else {
        const readyToZip = n.gap < 0.44;
        if (isTarget) {
          // Unmistakable active target beacon around the required center-outward crest node
          ctx.strokeStyle = readyToZip ? '#34D399' : '#FCD34D';
          ctx.lineWidth = readyToZip ? 3.5 : 2;
          ctx.setLineDash([6, 4]);
          ctx.beginPath();
          ctx.arc(cx, n.y, readyToZip ? 32 : 38, 0, Math.PI * 2);
          ctx.stroke();
          ctx.setLineDash([]);
        }

        // Golden convergence cue strictly highlights when active node is ready (< 0.44)
        ctx.strokeStyle = isTarget
          ? readyToZip
            ? '#34D399'
            : '#FCD34D'
          : 'rgba(251, 146, 134, 0.35)';
        ctx.lineWidth = isTarget ? (readyToZip ? 5 : 3.5) : 1.8;
        ctx.beginPath();
        ctx.moveTo(cx - spread - 12, n.y);
        ctx.lineTo(cx + spread + 12, n.y);
        ctx.stroke();

        ctx.fillStyle = isTarget ? (readyToZip ? '#6EE7B7' : '#FEF08A') : 'rgba(253, 164, 175, 0.55)';
        ctx.beginPath();
        ctx.arc(cx - spread - 12, n.y, isTarget ? 11 : 6, 0, Math.PI * 2);
        ctx.arc(cx + spread + 12, n.y, isTarget ? 11 : 6, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Drifting purple Misfold Interference Spores crossing the neural groove
    for (let i = 0; i < c.misfoldSpores.length; i++) {
      const sp = c.misfoldSpores[i];
      const sg = ctx.createRadialGradient(sp.x, sp.y, 2, sp.x, sp.y, sp.radius);
      sg.addColorStop(0, '#F5D0FE');
      sg.addColorStop(0.55, '#A855F7');
      sg.addColorStop(1, 'rgba(59, 7, 100, 0.2)');
      ctx.fillStyle = sg;
      ctx.beginPath();
      ctx.arc(sp.x, sp.y, sp.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#E879F9';
      ctx.lineWidth = 2;
      ctx.stroke();
    }

    // Player bio-zipper cursor
    ctx.strokeStyle = '#67E8F9';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(c.cursorX, c.cursorY, 22, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = 'rgba(103, 232, 249, 0.25)';
    ctx.fill();
    ctx.restore();

    drawLabelPill(ctx, 'NEURAL CREST GROOVE · ZIP GLOWING ACTIVE NODE WHEN GREEN', cx, 94, '#A5F3FC');
  } else {
    // Phase B: Guided Primitive Heart Tube Ignition (clear green lock band + prep countdown)
    const isPrep = c.beatPrepTimer > 0;

    // 1. Thick translucent emerald Target Lock Band (targetRadius ± 28)
    ctx.save();
    ctx.strokeStyle = c.beatWindowOpen ? 'rgba(52, 211, 153, 0.42)' : 'rgba(52, 211, 153, 0.2)';
    ctx.lineWidth = 56;
    ctx.beginPath();
    ctx.arc(cx, cy, c.targetRadius, 0, Math.PI * 2);
    ctx.stroke();

    // Inner & outer dashed edges of the sweet-spot band
    ctx.strokeStyle = c.beatWindowOpen ? '#6EE7B7' : 'rgba(110, 231, 183, 0.58)';
    ctx.lineWidth = 2;
    ctx.setLineDash([7, 5]);
    ctx.beginPath();
    ctx.arc(cx, cy, c.targetRadius + 28, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(cx, cy, c.targetRadius - 28, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();

    // 2. Symmetrical primitive heart tube silhouette
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(c.heartScale, c.heartScale);
    const hg = ctx.createRadialGradient(-16, -24, 12, 0, 0, 115);
    hg.addColorStop(0, '#FDA4AF');
    hg.addColorStop(0.55, '#E11D48');
    hg.addColorStop(1, '#7F1D1D');
    ctx.fillStyle = hg;
    ctx.beginPath();
    ctx.moveTo(0, -82);
    ctx.bezierCurveTo(64, -95, 96, -15, 58, 45);
    ctx.bezierCurveTo(32, 85, 16, 108, 0, 108);
    ctx.bezierCurveTo(-16, 108, -32, 85, -58, 45);
    ctx.bezierCurveTo(-96, -15, -64, -95, 0, -82);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255, 224, 224, 0.6)';
    ctx.lineWidth = 4;
    ctx.stroke();
    ctx.restore();

    // 3. Center ideal sync line
    ctx.strokeStyle = c.beatWindowOpen ? '#34D399' : 'rgba(110, 231, 183, 0.65)';
    ctx.lineWidth = c.beatWindowOpen ? 6 : 3;
    ctx.beginPath();
    ctx.arc(cx, cy, c.targetRadius, 0, Math.PI * 2);
    ctx.stroke();

    // 4. Shrinking golden pacemaker ring (glows bright emerald the instant it enters the green band)
    ctx.save();
    ctx.strokeStyle = c.beatWindowOpen ? '#6EE7B7' : '#FEF08A';
    ctx.lineWidth = c.beatWindowOpen ? 8 : 5;
    ctx.beginPath();
    ctx.arc(cx, cy, c.beatRingRadius, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    // 5. Clear Top Instruction Banner + Bottom Live Action Cue + Beat Progress Dots
    drawLabelPill(
      ctx,
      'HOW TO PLAY: PRESS SPACE OR CLICK WHEN THE GOLD RING ENTERS THE GREEN BAND',
      cx,
      106,
      '#FEF08A'
    );

    const cueLabel = isPrep
      ? `LISTEN & GET READY (${Math.ceil(c.beatPrepTimer)}s) — WATCH THE SHRINKING RING`
      : c.beatWindowOpen
        ? 'NOW! PRESS SPACE OR CLICK!'
        : 'WAIT FOR GOLD RING TO ENTER GREEN BAND...';
    const cueColor = isPrep ? '#FDE68A' : c.beatWindowOpen ? '#34D399' : '#FDA4AF';
    drawLabelPill(ctx, cueLabel, cx, cy + 162, cueColor);

    // Beat progress indicator pips
    const dotSpacing = 26;
    const startX = cx - ((c.beatsRequired - 1) * dotSpacing) * 0.5;
    for (let i = 0; i < c.beatsRequired; i++) {
      const synced = i < c.beatsSynced;
      ctx.fillStyle = synced ? '#34D399' : 'rgba(255, 255, 255, 0.22)';
      ctx.beginPath();
      ctx.arc(startX + i * dotSpacing, cy + 198, synced ? 7 : 5, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

// ============================================================================
// CHAPTER 5 RENDERER: ORGANOGENESIS ARCHITECT (WEEKS 5–6)
// ============================================================================
function renderChapter5(ctx: CanvasRenderingContext2D, state: SimulationState): void {
  const c = state.ch5;
  const t = state.chapterElapsed;
  drawMicroscopicBackdrop(ctx, t, '#2E111B', '#4D1F2D', '#15060C');

  // Luminous translucent C-shaped embryo silhouette (matching video 01:20–02:28!)
  ctx.save();
  const embGrad = ctx.createRadialGradient(WORLD_W * 0.54, WORLD_H * 0.48, 30, WORLD_W * 0.54, WORLD_H * 0.5, 290);
  embGrad.addColorStop(0, 'rgba(255, 214, 198, 0.24)');
  embGrad.addColorStop(0.7, 'rgba(218, 128, 124, 0.14)');
  embGrad.addColorStop(1, 'rgba(218, 128, 124, 0.02)');
  ctx.fillStyle = embGrad;
  ctx.strokeStyle = 'rgba(255, 224, 210, 0.28)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.ellipse(WORLD_W * 0.54, WORLD_H * 0.5, 245, 255, -0.15, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  if (c.phase === 'morphogens') {
    // Glowing ambient dorsal somite vertebrae spine along left curve (20-30 pairs from video 01:22!)
    for (let i = 0; i < 12; i++) {
      const frac = i / 11;
      const ang = -Math.PI * 0.62 - frac * Math.PI * 0.85;
      const sx = WORLD_W * 0.54 + Math.cos(ang) * 185;
      const sy = WORLD_H * 0.5 + Math.sin(ang) * 205;
      const glow = 0.55 + 0.45 * Math.sin(c.somiteGlow - i * 0.4);
      ctx.fillStyle = `rgba(251, 146, 60, ${0.35 + glow * 0.45})`;
      ctx.beginPath();
      ctx.arc(sx, sy, 9, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    // Organ primordia targets
    const organColor: Record<string, string> = {
      brain: '#FCD34D',
      optic: '#67E8F9',
      heart: '#FB7185',
      limb: '#34D399',
    };
    for (let i = 0; i < c.organs.length; i++) {
      const o = c.organs[i];
      const col = organColor[o.kind];
      const r = 44 + o.pulse * 12;

      ctx.save();
      const g = ctx.createRadialGradient(o.x, o.y, 4, o.x, o.y, r * 1.45);
      g.addColorStop(0, col);
      g.addColorStop(0.55, `${col}44`);
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(o.x, o.y, r * 1.45, 0, Math.PI * 2);
      ctx.fill();

      // Progress arc around organ bud
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.2)';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.arc(o.x, o.y, r, 0, Math.PI * 2);
      ctx.stroke();

      ctx.strokeStyle = col;
      ctx.lineWidth = 6;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(o.x, o.y, r, -Math.PI / 2, -Math.PI / 2 + (o.progress / 100) * Math.PI * 2);
      ctx.stroke();
      ctx.restore();

      drawLabelPill(
        ctx,
        `${o.label.toUpperCase()} · ${Math.round(o.progress)}%`,
        o.x,
        o.y + r + 20,
        o.progress >= 100 ? '#6EE7B7' : col
      );
    }

    // Morphogen Orbs with directional tether when carried
    for (let i = 0; i < c.orbs.length; i++) {
      const orb = c.orbs[i];
      if (orb.carried) {
        const target = c.organs.find((o) => o.kind === orb.targetOrgan);
        if (target) {
          ctx.strokeStyle = `${orb.color}88`;
          ctx.lineWidth = 2;
          ctx.setLineDash([6, 6]);
          ctx.beginPath();
          ctx.moveTo(orb.x, orb.y);
          ctx.lineTo(target.x, target.y);
          ctx.stroke();
          ctx.setLineDash([]);
        }
      }
      const g = ctx.createRadialGradient(orb.x, orb.y, 2, orb.x, orb.y, orb.radius * 1.6);
      g.addColorStop(0, '#FFFFFF');
      g.addColorStop(0.45, orb.color);
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(orb.x, orb.y, orb.radius * 1.6, 0, Math.PI * 2);
      ctx.fill();
    }

    // Radicals (3 distinct silhouettes)
    for (let i = 0; i < c.radicals.length; i++) {
      const r = c.radicals[i];
      ctx.save();
      if (r.koTimer > 0) ctx.globalAlpha = r.koTimer / 0.28;
      if (r.kind === 'seeker' && r.telegraph > 0.1) {
        ctx.strokeStyle = `rgba(244, 63, 94, ${0.4 + r.telegraph * 0.6})`;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(r.x, r.y, r.radius + 10 + (1 - r.telegraph) * 18, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.fillStyle = r.kind === 'seeker' ? '#E11D48' : r.kind === 'blocker' ? '#9333EA' : '#EA580C';
      ctx.beginPath();
      const sides = r.kind === 'blocker' ? 6 : r.kind === 'seeker' ? 4 : 8;
      for (let s = 0; s < sides; s++) {
        const a = (s / sides) * Math.PI * 2 + t * 2;
        const rad = s % 2 === 0 ? r.radius : r.radius * 0.68;
        const rx = r.x + Math.cos(a) * rad;
        const ry = r.y + Math.sin(a) * rad;
        if (s === 0) ctx.moveTo(rx, ry);
        else ctx.lineTo(rx, ry);
      }
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    // Player Morphogen Guide
    ctx.save();
    if (c.pulseWaveTimer > 0) {
      ctx.strokeStyle = 'rgba(103, 232, 249, 0.72)';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.arc(c.guideX, c.guideY, 45 + (0.35 - c.pulseWaveTimer) * 280, 0, Math.PI * 2);
      ctx.stroke();
    }
    const pg = ctx.createRadialGradient(c.guideX, c.guideY, 3, c.guideX, c.guideY, 26);
    pg.addColorStop(0, '#FFFFFF');
    pg.addColorStop(0.5, '#67E8F9');
    pg.addColorStop(1, 'rgba(103, 232, 249, 0)');
    ctx.fillStyle = pg;
    ctx.beginPath();
    ctx.arc(c.guideX, c.guideY, 26, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    return;
  }

  // ============================================================================
  // CHAPTER 5 PART 2: DORSAL SOMITE SPINE ALIGNMENT & 4-CHAMBER CARDIAC IMPULSE
  // ============================================================================
  ctx.restore();
  const totalSomites = Math.max(2, c.somiteRequired);
  const heartOrgan = c.organs.find((o) => o.kind === 'heart') ?? { x: WORLD_W * 0.56, y: WORLD_H * 0.52 };
  const isPrep = c.somitePrepTimer > 0;

  // Completed organ buds glowing gently inside the embryo, with the 4-Chamber Heart pulsing on each lock
  const organColor: Record<string, string> = {
    brain: '#FCD34D',
    optic: '#67E8F9',
    heart: '#FB7185',
    limb: '#34D399',
  };
  for (let i = 0; i < c.organs.length; i++) {
    const o = c.organs[i];
    const col = organColor[o.kind];
    const isHeart = o.kind === 'heart';
    const r = (isHeart ? 48 : 30) + (isHeart ? c.somiteHeartPulse * 20 : 0);
    ctx.save();
    ctx.globalAlpha = isHeart ? 0.96 : 0.45;
    const g = ctx.createRadialGradient(o.x, o.y, 4, o.x, o.y, r * 1.45);
    g.addColorStop(0, col);
    g.addColorStop(0.55, `${col}55`);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(o.x, o.y, r * 1.45, 0, Math.PI * 2);
    ctx.fill();

    if (isHeart) {
      // 4-chamber septation cross-lines inside the glowing heart bud
      ctx.strokeStyle = 'rgba(255, 241, 242, 0.85)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(o.x, o.y, r * 0.72, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(o.x - r * 0.58, o.y);
      ctx.lineTo(o.x + r * 0.58, o.y);
      ctx.moveTo(o.x, o.y - r * 0.58);
      ctx.lineTo(o.x, o.y + r * 0.58);
      ctx.stroke();
    }
    ctx.restore();
  }
  drawLabelPill(ctx, '4-CHAMBER HEART', heartOrgan.x, heartOrgan.y + 62, '#FDA4AF');

  // Luminous Dorsal Notochord Conduit curve connecting all somite vertebrae pairs
  ctx.save();
  ctx.strokeStyle = 'rgba(251, 191, 36, 0.38)';
  ctx.lineWidth = 14;
  ctx.lineCap = 'round';
  ctx.beginPath();
  for (let i = 0; i < totalSomites; i++) {
    const p = getSomitePosition(i, totalSomites);
    if (i === 0) ctx.moveTo(p.x, p.y);
    else ctx.lineTo(p.x, p.y);
  }
  ctx.stroke();

  ctx.strokeStyle = 'rgba(254, 240, 138, 0.78)';
  ctx.lineWidth = 3.5;
  ctx.setLineDash([8, 6]);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.restore();

  // Render each Dorsal Somite Node
  for (let i = 0; i < totalSomites; i++) {
    const pos = getSomitePosition(i, totalSomites);
    const locked = c.somiteLocked[i];
    const isTarget = i === c.somiteTargetIndex && !locked;

    ctx.save();
    if (locked) {
      // Neural filament connecting locked somite to the 4-chamber heart
      ctx.strokeStyle = 'rgba(110, 231, 183, 0.42)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(pos.x, pos.y);
      ctx.lineTo(heartOrgan.x, heartOrgan.y);
      ctx.stroke();

      const lg = ctx.createRadialGradient(pos.x, pos.y, 2, pos.x, pos.y, 22);
      lg.addColorStop(0, '#ECFDF5');
      lg.addColorStop(0.5, '#34D399');
      lg.addColorStop(1, 'rgba(52, 211, 153, 0)');
      ctx.fillStyle = lg;
      ctx.beginPath();
      ctx.arc(pos.x, pos.y, 22, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#D1FAE5';
      ctx.beginPath();
      ctx.arc(pos.x, pos.y, 9, 0, Math.PI * 2);
      ctx.fill();
    } else if (isTarget) {
      const targetColor = c.somiteWindowOpen ? '#34D399' : '#FCD34D';
      const pulseR = 30 + Math.sin(t * 7) * 5;
      // Glowing target capture halo
      ctx.fillStyle = c.somiteWindowOpen ? 'rgba(52, 211, 153, 0.28)' : 'rgba(252, 211, 77, 0.16)';
      ctx.beginPath();
      ctx.arc(pos.x, pos.y, pulseR, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = targetColor;
      ctx.lineWidth = c.somiteWindowOpen ? 4.5 : 3;
      ctx.setLineDash([7, 5]);
      ctx.beginPath();
      ctx.arc(pos.x, pos.y, pulseR, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.fillStyle = c.somiteWindowOpen ? '#6EE7B7' : '#FEF08A';
      ctx.beginPath();
      ctx.arc(pos.x, pos.y, 14, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#1C090F';
      ctx.lineWidth = 2;
      ctx.stroke();

      // Target Somite Number Callout
      drawLabelPill(
        ctx,
        c.somiteWindowOpen ? `SOMITE #${i + 1} · LOCK!` : `TARGET #${i + 1}`,
        pos.x - 86,
        pos.y,
        c.somiteWindowOpen ? '#6EE7B7' : '#FEF08A'
      );
    } else {
      ctx.fillStyle = 'rgba(251, 146, 60, 0.35)';
      ctx.strokeStyle = 'rgba(253, 186, 116, 0.65)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(pos.x, pos.y, 11, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    ctx.restore();
  }

  // Gliding Golden Notochord Signal Wave Orb + Trailing Comet
  const clampedWave = Math.max(0, Math.min(totalSomites - 1, c.somiteWavePos));
  const waveBaseIdx = Math.min(totalSomites - 2, Math.floor(clampedWave));
  const waveFrac = clampedWave - waveBaseIdx;
  const pA = getSomitePosition(waveBaseIdx, totalSomites);
  const pB = getSomitePosition(waveBaseIdx + 1, totalSomites);
  const waveX = pA.x + (pB.x - pA.x) * waveFrac;
  const waveY = pA.y + (pB.y - pA.y) * waveFrac;

  ctx.save();
  // Trailing comet echo along the curve
  for (let tr = 1; tr <= 4; tr++) {
    const trPos = Math.max(0, Math.min(totalSomites - 1, clampedWave - c.somiteWaveDir * tr * 0.22));
    const ti = Math.min(totalSomites - 2, Math.floor(trPos));
    const tf = trPos - ti;
    const tA = getSomitePosition(ti, totalSomites);
    const tB = getSomitePosition(ti + 1, totalSomites);
    const tx = tA.x + (tB.x - tA.x) * tf;
    const ty = tA.y + (tB.y - tA.y) * tf;
    ctx.fillStyle = c.somiteWindowOpen
      ? `rgba(110, 231, 183, ${0.42 - tr * 0.08})`
      : `rgba(252, 211, 77, ${0.42 - tr * 0.08})`;
    ctx.beginPath();
    ctx.arc(tx, ty, 15 - tr * 2.2, 0, Math.PI * 2);
    ctx.fill();
  }

  const wg = ctx.createRadialGradient(waveX, waveY, 2, waveX, waveY, 34);
  wg.addColorStop(0, '#FFFFFF');
  wg.addColorStop(0.42, c.somiteWindowOpen ? '#6EE7B7' : '#FDE047');
  wg.addColorStop(1, 'rgba(252, 211, 77, 0)');
  ctx.fillStyle = wg;
  ctx.beginPath();
  ctx.arc(waveX, waveY, 34, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Top Instruction Banner + Bottom Live Action Cue + Somite Progress Pips
  drawLabelPill(
    ctx,
    'PART 2 · SOMITE SPINE: PRESS SPACE OR CLICK WHEN THE GOLD WAVE HITS THE TARGET SOMITE',
    WORLD_W * 0.5,
    102,
    '#FEF08A'
  );

  const cueLabel = isPrep
    ? `GET READY (${Math.ceil(c.somitePrepTimer)}s) — WATCH THE GOLD WAVE SWEEP THE SPINE`
    : c.somiteWindowOpen
      ? 'NOW! PRESS SPACE OR CLICK!'
      : 'WAIT FOR GOLD WAVE TO REACH THE TARGET SOMITE...';
  const cueColor = isPrep ? '#FDE68A' : c.somiteWindowOpen ? '#34D399' : '#FDA4AF';
  drawLabelPill(ctx, cueLabel, WORLD_W * 0.5, WORLD_H - 96, cueColor);

  const pipSpacing = 24;
  const pipStartX = WORLD_W * 0.5 - ((totalSomites - 1) * pipSpacing) * 0.5;
  for (let i = 0; i < totalSomites; i++) {
    const locked = c.somiteLocked[i];
    ctx.fillStyle = locked ? '#34D399' : i === c.somiteTargetIndex ? '#FCD34D' : 'rgba(255, 255, 255, 0.22)';
    ctx.beginPath();
    ctx.arc(pipStartX + i * pipSpacing, WORLD_H - 60, locked ? 7 : i === c.somiteTargetIndex ? 6.5 : 4.5, 0, Math.PI * 2);
    ctx.fill();
  }
}

// ============================================================================
// CHAPTER 6 RENDERER: APOPTOSIS HAND SCULPTING & FETAL AWAKENING (WEEKS 7–8+)
// ============================================================================
function renderChapter6(ctx: CanvasRenderingContext2D, state: SimulationState): void {
  const c = state.ch6;
  const t = state.chapterElapsed;

  if (c.phase === 'apoptosis') {
    drawMicroscopicBackdrop(ctx, t, '#24121B', '#401D2A', '#12060B');

    // Translucent forearm & embryonic hand plate silhouette (matching video 02:47–02:50!)
    ctx.save();
    const palmGrad = ctx.createRadialGradient(
      CH6_HAND_CENTER_X,
      CH6_HAND_CENTER_Y + 20,
      25,
      CH6_HAND_CENTER_X,
      CH6_HAND_CENTER_Y,
      260
    );
    palmGrad.addColorStop(0, 'rgba(247, 206, 186, 0.42)');
    palmGrad.addColorStop(0.7, 'rgba(217, 152, 134, 0.22)');
    palmGrad.addColorStop(1, 'rgba(217, 152, 134, 0.04)');
    ctx.fillStyle = palmGrad;
    ctx.beginPath();
    ctx.ellipse(CH6_HAND_CENTER_X, CH6_HAND_CENTER_Y + 40, 145, 118, 0, 0, Math.PI * 2);
    ctx.fill();

    // Forearm wrist stem
    ctx.fillRect(CH6_HAND_CENTER_X - 78, CH6_HAND_CENTER_Y + 95, 156, 220);

    // Draw remaining translucent interdigital webbing polygons between adjacent rays
    for (let slot = 0; slot < 4; slot++) {
      const remainingInSlot = c.webCells.filter((w) => w.slotIndex === slot && w.alive).length;
      if (remainingInSlot > 0) {
        const rA = CH6_FINGER_RAYS[slot];
        const rB = CH6_FINGER_RAYS[slot + 1];
        const reach = 0.42 + (remainingInSlot / 3) * 0.48;
        ctx.fillStyle = `rgba(245, 158, 11, ${0.14 + remainingInSlot * 0.06})`;
        ctx.beginPath();
        ctx.moveTo(rA.baseX, rA.baseY);
        ctx.lineTo(rA.baseX + (rA.tipX - rA.baseX) * reach, rA.baseY + (rA.tipY - rA.baseY) * reach);
        ctx.lineTo(rB.baseX + (rB.tipX - rB.baseX) * reach, rB.baseY + (rB.tipY - rB.baseY) * reach);
        ctx.lineTo(rB.baseX, rB.baseY);
        ctx.closePath();
        ctx.fill();
      }
    }

    // Pearl-white developing finger rays (bones & digits)
    for (let i = 0; i < CH6_FINGER_RAYS.length; i++) {
      const ray = CH6_FINGER_RAYS[i];
      // Outer soft embryonic digit tissue
      ctx.strokeStyle = c.boneWarningFlash > 0.1 ? 'rgba(251, 113, 133, 0.72)' : 'rgba(255, 225, 212, 0.5)';
      ctx.lineWidth = ray.width + 18;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(ray.baseX, ray.baseY);
      ctx.lineTo(ray.tipX, ray.tipY);
      ctx.stroke();

      // Inner pearl cartilage/bone ray
      ctx.strokeStyle = '#FFF5EE';
      ctx.lineWidth = ray.width * 0.56;
      ctx.beginPath();
      ctx.moveTo(ray.baseX, ray.baseY);
      ctx.lineTo(ray.tipX, ray.tipY);
      ctx.stroke();
    }

    // Targetable amber interdigital apoptosis cells
    for (let i = 0; i < c.webCells.length; i++) {
      const w = c.webCells[i];
      if (!w.alive && w.dissolveTimer <= 0) continue;
      ctx.save();
      const scale = w.alive ? 1 + Math.sin(w.pulsePhase) * 0.12 : w.dissolveTimer / 0.45;
      ctx.globalAlpha = w.alive ? 0.95 : w.dissolveTimer / 0.45;
      const wg = ctx.createRadialGradient(w.x, w.y, 2, w.x, w.y, w.radius * scale);
      wg.addColorStop(0, '#FEF3C7');
      wg.addColorStop(0.55, '#F59E0B');
      wg.addColorStop(1, 'rgba(180, 83, 9, 0.2)');
      ctx.fillStyle = wg;
      ctx.beginPath();
      ctx.arc(w.x, w.y, w.radius * scale, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#FDE68A';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.restore();
    }

    // Drifting purple inflammatory stress spores
    for (let i = 0; i < c.stressSpores.length; i++) {
      const sp = c.stressSpores[i];
      const sg = ctx.createRadialGradient(sp.x, sp.y, 2, sp.x, sp.y, sp.radius);
      sg.addColorStop(0, '#F0ABFC');
      sg.addColorStop(0.6, '#9333EA');
      sg.addColorStop(1, 'rgba(59, 7, 100, 0.15)');
      ctx.fillStyle = sg;
      ctx.beginPath();
      ctx.arc(sp.x, sp.y, sp.radius, 0, Math.PI * 2);
      ctx.fill();
    }

    // Apoptosis precision reticle
    ctx.strokeStyle = '#FCD34D';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(c.reticleX, c.reticleY, 22, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(c.reticleX - 10, c.reticleY);
    ctx.lineTo(c.reticleX + 10, c.reticleY);
    ctx.moveTo(c.reticleX, c.reticleY - 10);
    ctx.lineTo(c.reticleX, c.reticleY + 10);
    ctx.stroke();
    ctx.restore();

    drawLabelPill(ctx, 'INTERDIGITAL APOPTOSIS · WEEK 8', CH6_HAND_CENTER_X, 114, '#FDE68A');
  } else {
    // Phase B: Golden Amniotic Womb & Fetal Awakening (matching video 02:58–03:13!)
    drawMicroscopicBackdrop(ctx, t, '#3A1A1E', '#6B342C', '#1A0A0D');
    const cx = WORLD_W * 0.5;
    const cy = WORLD_H * 0.5;

    // Warm golden amniotic aura
    const aura = ctx.createRadialGradient(cx, cy, 40, cx, cy, 290);
    aura.addColorStop(0, `rgba(253, 211, 109, ${0.32 + c.fetalGlow * 0.25})`);
    aura.addColorStop(0.55, 'rgba(232, 134, 112, 0.16)');
    aura.addColorStop(1, 'rgba(24, 9, 14, 0)');
    ctx.fillStyle = aura;
    ctx.beginPath();
    ctx.arc(cx, cy, 290, 0, Math.PI * 2);
    ctx.fill();

    // Stylized luminous fetal silhouette floating gently
    const floatY = Math.sin(t * 1.8) * 10;
    ctx.save();
    ctx.translate(cx, cy + floatY);

    // Umbilical cord ribbon
    ctx.strokeStyle = 'rgba(244, 165, 152, 0.72)';
    ctx.lineWidth = 10;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(30, 35);
    ctx.bezierCurveTo(130, 65, 195, -20, 260, 10);
    ctx.stroke();

    // Head & curled torso
    const skin = ctx.createRadialGradient(-20, -68, 12, 0, -40, 125);
    skin.addColorStop(0, '#FFF2E8');
    skin.addColorStop(0.6, '#F2C0AE');
    skin.addColorStop(1, '#B86E62');
    ctx.fillStyle = skin;
    // Head
    ctx.beginPath();
    ctx.arc(-8, -74, 54, 0, Math.PI * 2);
    ctx.fill();
    // Torso
    ctx.beginPath();
    ctx.ellipse(4, 24, 52, 74, 0.16, 0, Math.PI * 2);
    ctx.fill();

    // Glowing four-chambered heart inside chest
    const hb = 1 + Math.sin(t * 7) * 0.12;
    ctx.fillStyle = '#FB7185';
    ctx.beginPath();
    ctx.arc(14, 4, 18 * hb, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#FEF08A';
    ctx.beginPath();
    ctx.arc(14, 4, 7 * hb, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Pacemaker sync band & rings (with full prep countdown and unmistakable green lock zone)
    const isPrep = c.prepTimer > 0;
    const windowOpen = Math.abs(c.awakeningRing - 92) <= 30;

    ctx.save();
    ctx.strokeStyle = windowOpen ? 'rgba(52, 211, 153, 0.4)' : 'rgba(52, 211, 153, 0.18)';
    ctx.lineWidth = 56;
    ctx.beginPath();
    ctx.arc(cx, cy, 92, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = windowOpen ? '#6EE7B7' : 'rgba(110, 231, 183, 0.55)';
    ctx.lineWidth = 2;
    ctx.setLineDash([7, 5]);
    ctx.beginPath();
    ctx.arc(cx, cy, 120, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(cx, cy, 64, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();

    ctx.strokeStyle = windowOpen ? '#34D399' : 'rgba(253, 224, 71, 0.65)';
    ctx.lineWidth = windowOpen ? 6 : 3;
    ctx.beginPath();
    ctx.arc(cx, cy, 92, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = windowOpen ? '#6EE7B7' : '#FEF08A';
    ctx.lineWidth = windowOpen ? 8 : 5;
    ctx.beginPath();
    ctx.arc(cx, cy, c.awakeningRing, 0, Math.PI * 2);
    ctx.stroke();

    drawLabelPill(
      ctx,
      'HOW TO PLAY: PRESS SPACE OR CLICK WHEN THE GOLD RING ENTERS THE GREEN BAND',
      cx,
      106,
      '#FEF08A'
    );

    const cueLabel = isPrep
      ? `LISTEN & GET READY (${Math.ceil(c.prepTimer)}s) — WATCH THE GOLDEN PULSE`
      : windowOpen
        ? 'NOW! PRESS SPACE OR CLICK!'
        : 'WAIT FOR GOLD RING TO ENTER GREEN BAND...';
    drawLabelPill(ctx, cueLabel, cx, cy + 165, isPrep ? '#FDE68A' : windowOpen ? '#34D399' : '#FDA4AF');

    const dotSpacing = 26;
    const startX = cx - ((c.awakeningRequired - 1) * dotSpacing) * 0.5;
    for (let i = 0; i < c.awakeningRequired; i++) {
      const synced = i < c.awakeningBeats;
      ctx.fillStyle = synced ? '#34D399' : 'rgba(255, 255, 255, 0.22)';
      ctx.beginPath();
      ctx.arc(startX + i * dotSpacing, cy + 200, synced ? 7 : 5, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}
