// Hit sparks and screen shake. Particles are short bright streaks that
// fly out of the contact point; a ring flash marks the exact frame of
// the hit. The effect stream runs on a seeded generator, so a scene set
// up for a screenshot sprays exactly the same sparks every time.

import { createRng } from './rng.js';

export class Effects {
  constructor(seed = 987654321) {
    this.rng = createRng(seed);
    this.particles = [];
    this.rings = [];
    this.shakeFrames = 0;
    this.shakePower = 0;
    this.tick = 0;
  }

  burst(x, y, color, count = 12, power = 5) {
    for (let i = 0; i < count; i++) {
      const angle = this.rng() * Math.PI * 2;
      const speed = 1 + this.rng() * power;
      this.particles.push({
        x, y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 1,
        life: 0,
        maxLife: 12 + Math.floor(this.rng() * 12),
        color,
        size: 2 + this.rng() * 2.5,
      });
    }
    this.rings.push({ x, y, r: 6, life: 0, maxLife: 9, color });
  }

  blockBurst(x, y) {
    this.burst(x, y, '#cfe8ff', 7, 3);
  }

  addShake(power, frames) {
    this.shakePower = Math.max(this.shakePower, power);
    this.shakeFrames = Math.max(this.shakeFrames, frames);
  }

  shakeOffset() {
    if (this.shakeFrames <= 0) return { x: 0, y: 0 };
    const fade = this.shakeFrames / 8;
    const p = this.shakePower * Math.min(1, fade);
    return {
      x: Math.sin(this.tick * 34.3) * p,
      y: Math.cos(this.tick * 41.7) * p * 0.7,
    };
  }

  update() {
    this.tick++;
    if (this.shakeFrames > 0) {
      this.shakeFrames--;
      if (this.shakeFrames === 0) this.shakePower = 0;
    }
    for (const p of this.particles) {
      p.life++;
      p.x += p.vx;
      p.y += p.vy;
      p.vy += 0.22;
      p.vx *= 0.94;
    }
    this.particles = this.particles.filter((p) => p.life < p.maxLife);
    for (const r of this.rings) {
      r.life++;
      r.r += 3.4;
    }
    this.rings = this.rings.filter((r) => r.life < r.maxLife);
  }

  draw(ctx) {
    for (const r of this.rings) {
      const alpha = 1 - r.life / r.maxLife;
      ctx.save();
      ctx.globalAlpha = alpha * 0.8;
      ctx.strokeStyle = r.color;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(r.x, r.y, r.r, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
    ctx.save();
    ctx.lineCap = 'round';
    for (const p of this.particles) {
      const alpha = 1 - p.life / p.maxLife;
      ctx.globalAlpha = alpha;
      ctx.strokeStyle = p.color;
      ctx.lineWidth = p.size;
      ctx.beginPath();
      ctx.moveTo(p.x, p.y);
      ctx.lineTo(p.x - p.vx * 2.2, p.y - p.vy * 2.2);
      ctx.stroke();
    }
    ctx.restore();
  }
}
