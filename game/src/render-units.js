// Unit sprites: every class is a distinct silhouette drawn in code —
// tower shield, long lance, crossbow, wave staff; hook, spit sac, anchor
// club, hood, hex orb. Heroes get a teal ring, enemies a coral one.
import { TILE, tileCenter } from './config.js';
import { CLASSES } from './unit-classes.js';

function body(g, cx, cy, c, scale = 1) {
  g.fillStyle = c.dark;
  g.beginPath();
  g.moveTo(cx - 13 * scale, cy + 20 * scale);
  g.quadraticCurveTo(cx - 14 * scale, cy - 6 * scale, cx, cy - 10 * scale);
  g.quadraticCurveTo(cx + 14 * scale, cy - 6 * scale, cx + 13 * scale, cy + 20 * scale);
  g.closePath(); g.fill();
  g.fillStyle = c.color;
  g.beginPath(); g.arc(cx, cy - 16 * scale, 9 * scale, 0, 6.29); g.fill();
  g.fillStyle = '#f6e3c8';
  g.beginPath(); g.arc(cx, cy - 14 * scale, 6.5 * scale, 0, 6.29); g.fill();
  g.fillStyle = '#20303a';
  g.beginPath(); g.arc(cx - 2.5, cy - 14 * scale, 1.3, 0, 6.29);
  g.arc(cx + 2.5, cy - 14 * scale, 1.3, 0, 6.29); g.fill();
}

function drawClassGear(g, unit, cx, cy) {
  const c = CLASSES[unit.kind];
  g.lineCap = 'round';
  if (unit.kind === 'warden') {
    g.fillStyle = '#d9dee6';
    g.beginPath();
    g.moveTo(cx - 4, cy - 12); g.lineTo(cx + 16, cy - 12); g.lineTo(cx + 16, cy + 8);
    g.quadraticCurveTo(cx + 16, cy + 20, cx + 6, cy + 24);
    g.quadraticCurveTo(cx - 4, cy + 20, cx - 4, cy + 8);
    g.closePath(); g.fill();
    g.strokeStyle = c.dark; g.lineWidth = 2.5; g.stroke();
    g.fillStyle = c.color;
    g.beginPath(); g.arc(cx + 6, cy + 2, 5, 0, 6.29); g.fill();
    g.strokeStyle = '#8a6420'; g.lineWidth = 4;
    g.beginPath(); g.moveTo(cx - 14, cy + 14); g.lineTo(cx - 18, cy - 12); g.stroke();
    g.fillStyle = '#d9dee6'; g.fillRect(cx - 24, cy - 20, 13, 10);
  } else if (unit.kind === 'lancer') {
    g.strokeStyle = '#e8eef2'; g.lineWidth = 3.5;
    g.beginPath(); g.moveTo(cx - 16, cy + 20); g.lineTo(cx + 22, cy - 24); g.stroke();
    g.fillStyle = c.color;
    g.beginPath(); g.moveTo(cx + 22, cy - 24); g.lineTo(cx + 13, cy - 20);
    g.lineTo(cx + 19, cy - 13); g.closePath(); g.fill();
    g.fillStyle = c.color;
    g.beginPath(); g.moveTo(cx + 4, cy - 18); g.lineTo(cx + 20, cy - 12);
    g.lineTo(cx + 5, cy - 8); g.closePath(); g.fill();
  } else if (unit.kind === 'arbalist') {
    g.strokeStyle = '#6b4a2f'; g.lineWidth = 4;
    g.beginPath(); g.moveTo(cx - 2, cy + 2); g.lineTo(cx + 20, cy - 8); g.stroke();
    g.strokeStyle = c.color; g.lineWidth = 3;
    g.beginPath(); g.moveTo(cx + 12, cy - 20);
    g.quadraticCurveTo(cx + 24, cy - 8, cx + 12, cy + 4); g.stroke();
    g.strokeStyle = '#e8eef2'; g.lineWidth = 1.5;
    g.beginPath(); g.moveTo(cx + 12, cy - 20); g.lineTo(cx + 12, cy + 4); g.stroke();
    g.fillStyle = c.color;
    g.beginPath(); g.moveTo(cx - 9, cy - 24); g.lineTo(cx + 9, cy - 24);
    g.lineTo(cx, cy - 32); g.closePath(); g.fill();
  } else if (unit.kind === 'tidecaller') {
    g.strokeStyle = '#6b4a2f'; g.lineWidth = 3.5;
    g.beginPath(); g.moveTo(cx + 14, cy + 20); g.lineTo(cx + 16, cy - 22); g.stroke();
    g.strokeStyle = c.color; g.lineWidth = 3.5;
    g.beginPath(); g.arc(cx + 16, cy - 26, 7, 0.4, 5.6); g.stroke();
    g.fillStyle = '#bff3ff';
    g.beginPath(); g.arc(cx + 16, cy - 26, 3.5, 0, 6.29); g.fill();
    g.strokeStyle = 'rgba(110,231,160,0.8)'; g.lineWidth = 2.5;
    g.beginPath(); g.moveTo(cx - 16, cy + 16);
    g.quadraticCurveTo(cx - 8, cy + 8, cx, cy + 16);
    g.quadraticCurveTo(cx + 8, cy + 24, cx + 16, cy + 16); g.stroke();
  } else if (unit.kind === 'husk') {
    g.strokeStyle = '#c8ccd2'; g.lineWidth = 3.5;
    g.beginPath(); g.moveTo(cx + 12, cy + 14); g.lineTo(cx + 20, cy - 10);
    g.quadraticCurveTo(cx + 26, cy - 16, cx + 19, cy - 19); g.stroke();
    g.fillStyle = c.dark;
    g.beginPath(); g.moveTo(cx - 10, cy - 20); g.lineTo(cx + 10, cy - 20);
    g.lineTo(cx + 6, cy - 28); g.lineTo(cx - 6, cy - 28); g.closePath(); g.fill();
  } else if (unit.kind === 'spitter') {
    g.fillStyle = c.color;
    g.beginPath(); g.arc(cx + 13, cy + 6, 9, 0, 6.29); g.fill();
    g.fillStyle = '#b7e26b';
    g.beginPath(); g.arc(cx + 13, cy + 6, 5, 0, 6.29); g.fill();
    g.beginPath(); g.arc(cx + 22, cy - 12, 3, 0, 6.29); g.fill();
    g.beginPath(); g.arc(cx + 27, cy - 18, 2.2, 0, 6.29); g.fill();
  } else if (unit.kind === 'brute') {
    g.strokeStyle = '#5a4632'; g.lineWidth = 5;
    g.beginPath(); g.moveTo(cx + 10, cy + 16); g.lineTo(cx + 22, cy - 14); g.stroke();
    g.strokeStyle = '#9aa4ae'; g.lineWidth = 4;
    g.beginPath(); g.arc(cx + 22, cy - 18, 8, 0.2, 3.4); g.stroke();
    g.beginPath(); g.moveTo(cx + 14, cy - 20); g.lineTo(cx + 30, cy - 20); g.stroke();
    g.fillStyle = c.color;
    g.beginPath(); g.moveTo(cx - 12, cy - 22); g.lineTo(cx - 18, cy - 32);
    g.lineTo(cx - 5, cy - 27); g.closePath(); g.fill();
    g.beginPath(); g.moveTo(cx + 12, cy - 22); g.lineTo(cx + 18, cy - 32);
    g.lineTo(cx + 5, cy - 27); g.closePath(); g.fill();
  } else if (unit.kind === 'shade') {
    g.fillStyle = c.dark;
    g.beginPath(); g.moveTo(cx - 11, cy - 12);
    g.quadraticCurveTo(cx, cy - 34, cx + 11, cy - 12);
    g.quadraticCurveTo(cx, cy - 4, cx - 11, cy - 12); g.fill();
    g.fillStyle = '#bff3ff';
    g.beginPath(); g.arc(cx - 3, cy - 15, 1.8, 0, 6.29);
    g.arc(cx + 3, cy - 15, 1.8, 0, 6.29); g.fill();
    g.strokeStyle = '#e8eef2'; g.lineWidth = 3;
    g.beginPath(); g.moveTo(cx + 12, cy + 10); g.lineTo(cx + 22, cy - 2); g.stroke();
  } else if (unit.kind === 'hexer') {
    g.strokeStyle = '#4a2c3a'; g.lineWidth = 3.5;
    g.beginPath(); g.moveTo(cx + 14, cy + 20); g.lineTo(cx + 15, cy - 16); g.stroke();
    g.fillStyle = c.color;
    g.beginPath(); g.arc(cx + 15, cy - 23, 7, 0, 6.29); g.fill();
    g.fillStyle = '#ffd34e';
    g.beginPath(); g.arc(cx + 15, cy - 23, 3, 0, 6.29); g.fill();
    g.fillStyle = c.dark;
    g.beginPath(); g.moveTo(cx - 10, cy - 22); g.lineTo(cx + 10, cy - 22);
    g.lineTo(cx + 2, cy - 38); g.closePath(); g.fill();
  }
}

export function drawUnit(g, unit, state, time) {
  if (!unit.alive) return;
  const c = CLASSES[unit.kind];
  const { px, py } = tileCenter(unit.x, unit.y);
  const bob = Math.sin(time * 2.2 + unit.bobSeed) * 1.6;
  const done = unit.side === 'hero' && unit.acted && state.phase === 'player';
  const cx = px + (unit.px || 0);
  const cy = py + (unit.py || 0) + bob;
  // Ground ring: side colour, pulsing for the selected unit.
  const selected = state.selected === unit;
  g.strokeStyle = unit.side === 'hero' ? '#3fd0c9' : '#ff7a66';
  g.lineWidth = selected ? 4 : 2.5;
  g.globalAlpha = done ? 0.35 : 0.95;
  g.beginPath();
  g.ellipse(px, py + TILE / 2 - 9, 21 + (selected ? Math.sin(time * 5) * 2 : 0), 8, 0, 0, 6.29);
  g.stroke();
  g.fillStyle = 'rgba(0,0,0,0.35)';
  g.beginPath(); g.ellipse(px, py + TILE / 2 - 9, 18, 6.5, 0, 0, 6.29); g.fill();
  g.globalAlpha = done ? 0.55 : 1;
  const scale = unit.kind === 'brute' ? 1.22 : 1;
  body(g, cx, cy, c, scale);
  drawClassGear(g, unit, cx, cy);
  if (unit.flash > 0) {
    g.globalAlpha = unit.flash * 0.55;
    g.fillStyle = '#ffffff';
    g.beginPath(); g.arc(cx, cy - 4, 22, 0, 6.29); g.fill();
    g.globalAlpha = 1;
  }
  if (unit.guarding) {
    g.strokeStyle = 'rgba(242,193,78,0.9)'; g.lineWidth = 2.5;
    g.beginPath(); g.arc(cx, cy - 4, 26, -0.4, 3.6); g.stroke();
  }
  if (unit.pinned) {
    g.strokeStyle = '#e8eef2'; g.lineWidth = 3;
    g.beginPath(); g.moveTo(cx - 8, cy + 22); g.lineTo(cx + 4, cy + 8); g.stroke();
    g.fillStyle = '#b49af2';
    g.beginPath(); g.moveTo(cx + 4, cy + 8); g.lineTo(cx - 2, cy + 8);
    g.lineTo(cx + 4, cy + 14); g.closePath(); g.fill();
  }
  g.globalAlpha = 1;
  // HP bar with numbers, readable at thumbnail size.
  const w = 46, hx = px - w / 2, hy = py - TILE / 2 + 3;
  g.fillStyle = 'rgba(4,14,18,0.8)';
  g.fillRect(hx - 1, hy - 1, w + 2, 9);
  const frac = Math.max(0, unit.hp / unit.maxHp);
  g.fillStyle = frac > 0.5 ? '#6ee7a0' : frac > 0.25 ? '#f2c14e' : '#ff6a58';
  g.fillRect(hx, hy, w * frac, 7);
  g.fillStyle = '#ffffff';
  g.font = '800 10px system-ui, sans-serif';
  g.textAlign = 'center';
  g.fillText(`${unit.hp}`, px, hy + 7.5);
}

export function drawAllUnits(g, state, time) {
  const sorted = [...state.units].filter((u) => u.alive).sort((a, b) => a.y - b.y);
  for (const u of sorted) drawUnit(g, u, state, time);
}
