// Board rendering: terrain tiles with readable icons, move/attack overlays
// that tint but never hide the ground, and the keyboard cursor.
import { BOARD_X, BOARD_Y, TILE, COLS, ROWS, COLORS, key } from './config.js';
import { terrainChar } from './terrain-and-maps.js';

const GROUND = {
  '.': ['#2e5d4c', '#2a5545'], f: ['#1f4a38', '#1c4232'], h: ['#6b6a4a', '#625f42'],
  r: ['#4a5560', '#424e58'], w: ['#155e7a', '#12536c'], e: ['#4a2c26', '#42261f'],
  b: ['#3d5a52', '#37524a'],
};

function tileRect(g, x, y, inset = 0) {
  g.fillRect(BOARD_X + x * TILE + inset, BOARD_Y + y * TILE + inset,
    TILE - inset * 2, TILE - inset * 2);
}

function drawPine(g, cx, cy, s) {
  g.fillStyle = '#5a4230';
  g.fillRect(cx - 2, cy + 8 * s, 4, 7 * s);
  g.fillStyle = '#2f7d55';
  for (let i = 0; i < 3; i++) {
    const w = (17 - i * 4) * s, top = cy - (16 - i * 8) * s;
    g.beginPath();
    g.moveTo(cx - w / 2, top + 13 * s); g.lineTo(cx + w / 2, top + 13 * s);
    g.lineTo(cx, top); g.closePath(); g.fill();
  }
  g.fillStyle = 'rgba(255,255,255,0.14)';
  g.beginPath(); g.moveTo(cx, cy - 16 * s); g.lineTo(cx + 5 * s, cy - 3 * s);
  g.lineTo(cx, cy - 3 * s); g.closePath(); g.fill();
}

function drawTerrainIcon(g, ch, x, y, time) {
  const cx = BOARD_X + x * TILE + TILE / 2;
  const cy = BOARD_Y + y * TILE + TILE / 2;
  if (ch === 'f') { drawPine(g, cx - 11, cy + 2, 0.95); drawPine(g, cx + 13, cy + 8, 0.7); }
  else if (ch === 'h') {
    g.strokeStyle = 'rgba(240,230,190,0.55)'; g.lineWidth = 2.5;
    g.beginPath();
    g.moveTo(cx - 20, cy + 12); g.lineTo(cx - 4, cy - 10); g.lineTo(cx + 6, cy + 2);
    g.lineTo(cx + 13, cy - 6); g.lineTo(cx + 21, cy + 12); g.stroke();
    g.fillStyle = '#f4ecd2';
    g.beginPath(); g.moveTo(cx - 8, cy - 5); g.lineTo(cx - 4, cy - 10);
    g.lineTo(cx, cy - 5); g.closePath(); g.fill();
  } else if (ch === 'r') {
    g.fillStyle = '#77828c';
    g.fillRect(cx - 18, cy - 4, 10, 18); g.fillRect(cx + 6, cy - 14, 9, 28);
    g.fillRect(cx - 4, cy + 6, 16, 8);
    g.fillStyle = '#98a4ae';
    g.fillRect(cx - 18, cy - 4, 10, 4); g.fillRect(cx + 6, cy - 14, 9, 4);
  } else if (ch === 'w') {
    g.strokeStyle = 'rgba(160,225,245,0.65)'; g.lineWidth = 2.5;
    for (let i = 0; i < 2; i++) {
      const wy = cy - 8 + i * 17, off = Math.sin(time * 1.6 + x + i * 2) * 3;
      g.beginPath();
      g.moveTo(cx - 20 + off, wy);
      g.quadraticCurveTo(cx - 10 + off, wy - 6, cx + off, wy);
      g.quadraticCurveTo(cx + 10 + off, wy + 6, cx + 20 + off, wy);
      g.stroke();
    }
  } else if (ch === 'e') {
    for (const [ox, oy, r] of [[-13, 8, 7], [2, -4, 9], [14, 10, 6], [-4, 14, 5]]) {
      const glow = 0.65 + 0.35 * Math.sin(time * 3 + ox);
      g.fillStyle = `rgba(255,${110 + glow * 60},40,${0.75})`;
      g.beginPath(); g.arc(cx + ox, cy + oy, r, 0, 6.29); g.fill();
      g.fillStyle = 'rgba(255,220,130,0.9)';
      g.beginPath(); g.arc(cx + ox, cy + oy - 2, r * 0.45, 0, 6.29); g.fill();
    }
  } else if (ch === 'b') {
    g.fillStyle = '#8a97a3'; g.fillRect(cx - 5, cy - 2, 10, 18);
    const glow = 0.7 + 0.3 * Math.sin(time * 2.4);
    g.fillStyle = `rgba(255,205,90,${glow})`;
    g.beginPath(); g.arc(cx, cy - 12, 8, 0, 6.29); g.fill();
    g.strokeStyle = `rgba(255,205,90,${glow * 0.5})`; g.lineWidth = 2;
    g.beginPath(); g.arc(cx, cy - 12, 15 + glow * 4, 0, 6.29); g.stroke();
  } else {
    g.strokeStyle = 'rgba(190,235,200,0.20)'; g.lineWidth = 2;
    const seed = (x * 7 + y * 13) % 5;
    for (let i = 0; i < 3; i++) {
      const gx = cx - 16 + ((seed + i * 11) % 30);
      g.beginPath(); g.moveTo(gx, cy + 14); g.lineTo(gx + 3, cy + 5); g.stroke();
    }
  }
}

export function drawBoard(g, state, time) {
  // Frame and drop shadow.
  g.fillStyle = 'rgba(0,0,0,0.45)';
  g.fillRect(BOARD_X - 6, BOARD_Y - 2, COLS * TILE + 12, ROWS * TILE + 14);
  g.strokeStyle = '#3d6a72'; g.lineWidth = 3;
  g.strokeRect(BOARD_X - 3, BOARD_Y - 3, COLS * TILE + 6, ROWS * TILE + 6);

  for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) {
    const ch = terrainChar(state.map, x, y);
    g.fillStyle = GROUND[ch][(x + y) % 2];
    tileRect(g, x, y);
  }
  // Threat zone of the hovered/selected enemy (faint red hatch dots).
  if (state.threat) {
    g.fillStyle = 'rgba(255,90,76,0.16)';
    for (const k of state.threat) {
      const [x, y] = k.split(',').map(Number);
      tileRect(g, x, y, 2);
    }
  }
  // Move range: teal wash with a bright rim on the edge tiles.
  if (state.moveTiles) {
    for (const t of state.moveTiles.values()) {
      g.fillStyle = COLORS.move;
      tileRect(g, t.x, t.y, 1);
    }
    g.strokeStyle = COLORS.moveEdge; g.lineWidth = 2;
    for (const t of state.moveTiles.values()) {
      g.strokeRect(BOARD_X + t.x * TILE + 2, BOARD_Y + t.y * TILE + 2, TILE - 4, TILE - 4);
    }
  }
  // Attack range: red corner brackets, ground stays visible.
  if (state.attackTiles) {
    for (const t of state.attackTiles) {
      g.fillStyle = COLORS.attack;
      tileRect(g, t.x, t.y, 1);
      g.strokeStyle = COLORS.attackEdge; g.lineWidth = 3;
      const px = BOARD_X + t.x * TILE, py = BOARD_Y + t.y * TILE, s = 13;
      g.beginPath();
      g.moveTo(px + 3, py + 3 + s); g.lineTo(px + 3, py + 3); g.lineTo(px + 3 + s, py + 3);
      g.moveTo(px + TILE - 3 - s, py + 3); g.lineTo(px + TILE - 3, py + 3);
      g.lineTo(px + TILE - 3, py + 3 + s);
      g.moveTo(px + TILE - 3, py + TILE - 3 - s); g.lineTo(px + TILE - 3, py + TILE - 3);
      g.lineTo(px + TILE - 3 - s, py + TILE - 3);
      g.moveTo(px + 3 + s, py + TILE - 3); g.lineTo(px + 3, py + TILE - 3);
      g.lineTo(px + 3, py + TILE - 3 - s);
      g.stroke();
    }
  }
  for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) {
    drawTerrainIcon(g, terrainChar(state.map, x, y), x, y, time);
  }
  // Grid lines last, light enough to read the ground through.
  g.strokeStyle = 'rgba(6,20,24,0.35)'; g.lineWidth = 1;
  g.beginPath();
  for (let x = 0; x <= COLS; x++) {
    g.moveTo(BOARD_X + x * TILE, BOARD_Y);
    g.lineTo(BOARD_X + x * TILE, BOARD_Y + ROWS * TILE);
  }
  for (let y = 0; y <= ROWS; y++) {
    g.moveTo(BOARD_X, BOARD_Y + y * TILE);
    g.lineTo(BOARD_X + COLS * TILE, BOARD_Y + y * TILE);
  }
  g.stroke();
  // Hover / keyboard cursor.
  const c = state.cursor;
  if (c && state.phase === 'player') {
    g.strokeStyle = '#ffffff'; g.lineWidth = 3;
    const px = BOARD_X + c.x * TILE, py = BOARD_Y + c.y * TILE;
    g.strokeRect(px + 3, py + 3, TILE - 6, TILE - 6);
    g.strokeStyle = 'rgba(242,193,78,0.9)'; g.lineWidth = 1.5;
    g.strokeRect(px + 7, py + 7, TILE - 14, TILE - 14);
  }
  void key;
}
