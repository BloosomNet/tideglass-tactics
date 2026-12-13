// Tiny WebAudio bleeps (no files, no network) and floating combat text.
import { tileCenter } from './config.js';

let ctx = null;
let muted = false;
export function toggleMute() { muted = !muted; return muted; }

export function bleep(kind) {
  if (muted) return;
  try {
    ctx = ctx || new (window.AudioContext || window.webkitAudioContext)();
    const notes = {
      select: [660, 0.05], move: [440, 0.06], hit: [180, 0.12],
      miss: [900, 0.07], heal: [880, 0.14], win: [784, 0.3],
      lose: [196, 0.4], turn: [523, 0.09], push: [330, 0.1],
    }[kind] || [440, 0.06];
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = kind === 'hit' ? 'square' : 'sine';
    osc.frequency.value = notes[0];
    gain.gain.setValueAtTime(0.06, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + notes[1]);
    osc.connect(gain).connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + notes[1]);
  } catch { /* audio is decoration; never break the game for it */ }
}

export class Fx {
  constructor() { this.floaters = []; this.particles = []; }
  float(unit, text, color) {
    const { px, py } = tileCenter(unit.x, unit.y);
    this.floaters.push({ px, py: py - 26, text, color, t: 0 });
  }
  burst(unit, color, count) {
    const { px, py } = tileCenter(unit.x, unit.y);
    for (let i = 0; i < count; i++) {
      const a = Math.random() * 6.28, sp = 30 + Math.random() * 90;
      this.particles.push({
        px, py, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 40,
        color, t: 0, life: 0.45 + Math.random() * 0.4,
      });
    }
  }
  update(dt) {
    for (const f of this.floaters) { f.t += dt; f.py -= dt * 34; }
    this.floaters = this.floaters.filter((f) => f.t < 1.25);
    for (const p of this.particles) {
      p.t += dt; p.px += p.vx * dt; p.py += p.vy * dt; p.vy += 260 * dt;
    }
    this.particles = this.particles.filter((p) => p.t < p.life);
  }
  draw(g) {
    for (const p of this.particles) {
      g.globalAlpha = 1 - p.t / p.life;
      g.fillStyle = p.color;
      g.beginPath(); g.arc(p.px, p.py, 3, 0, 6.29); g.fill();
    }
    g.globalAlpha = 1;
    g.textAlign = 'center';
    g.font = '800 19px system-ui, sans-serif';
    for (const f of this.floaters) {
      g.globalAlpha = Math.min(1, 1.6 - f.t);
      g.lineWidth = 4; g.strokeStyle = 'rgba(4,14,18,0.85)';
      g.strokeText(f.text, f.px, f.py);
      g.fillStyle = f.color;
      g.fillText(f.text, f.px, f.py);
    }
    g.globalAlpha = 1;
  }
}
