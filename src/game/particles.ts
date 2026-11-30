import type { ParticleSpawn } from './types';

export const MAX_PARTICLES = 240;

interface PooledParticle {
  active: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  life: number;
  maxLife: number;
  color: string;
  kind: ParticleSpawn['kind'];
}

export class ParticlePool {
  private readonly items: PooledParticle[];
  private cursor = 0;

  constructor() {
    this.items = new Array<PooledParticle>(MAX_PARTICLES);
    for (let i = 0; i < MAX_PARTICLES; i++) {
      this.items[i] = {
        active: false,
        x: 0,
        y: 0,
        vx: 0,
        vy: 0,
        size: 4,
        life: 0,
        maxLife: 1,
        color: '#FFF2EC',
        kind: 'mote',
      };
    }
  }

  clear(): void {
    for (let i = 0; i < MAX_PARTICLES; i++) {
      this.items[i].active = false;
    }
    this.cursor = 0;
  }

  spawn(spec: ParticleSpawn): void {
    const p = this.items[this.cursor];
    this.cursor = (this.cursor + 1) % MAX_PARTICLES;
    p.active = true;
    p.x = spec.x;
    p.y = spec.y;
    p.vx = spec.vx;
    p.vy = spec.vy;
    p.size = spec.size;
    p.life = spec.life;
    p.maxLife = spec.life > 0 ? spec.life : 0.01;
    p.color = spec.color;
    p.kind = spec.kind;
  }

  spawnBatch(specs: ParticleSpawn[]): void {
    for (let i = 0; i < specs.length; i++) {
      this.spawn(specs[i]);
    }
  }

  update(dt: number): void {
    const drag = Math.pow(0.18, dt);
    for (let i = 0; i < MAX_PARTICLES; i++) {
      const p = this.items[i];
      if (!p.active) continue;
      p.life -= dt;
      if (p.life <= 0) {
        p.active = false;
        continue;
      }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      if (p.kind !== 'ring') {
        p.vx *= drag;
        p.vy *= drag;
      }
    }
  }

  render(ctx: CanvasRenderingContext2D): void {
    ctx.save();
    for (let i = 0; i < MAX_PARTICLES; i++) {
      const p = this.items[i];
      if (!p.active) continue;
      const t = Math.max(0, p.life / p.maxLife);
      ctx.globalAlpha = t * 0.9;

      if (p.kind === 'ring') {
        const radius = p.size * (1.8 - t * 0.9);
        ctx.strokeStyle = p.color;
        ctx.lineWidth = Math.max(1.2, 4 * t);
        ctx.beginPath();
        ctx.arc(p.x, p.y, radius, 0, Math.PI * 2);
        ctx.stroke();
      } else if (p.kind === 'spark') {
        ctx.strokeStyle = p.color;
        ctx.lineWidth = Math.max(1.2, p.size * 0.45 * t);
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(p.x, p.y);
        ctx.lineTo(p.x - p.vx * 0.045, p.y - p.vy * 0.045);
        ctx.stroke();
      } else if (p.kind === 'cell') {
        const r = Math.max(1.5, p.size * (0.55 + 0.45 * t));
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,0.65)';
        ctx.beginPath();
        ctx.arc(p.x - r * 0.25, p.y - r * 0.25, r * 0.32, 0, Math.PI * 2);
        ctx.fill();
      } else {
        const r = Math.max(1, p.size * (p.kind === 'orb' ? 0.65 + 0.35 * t : t));
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
  }
}
