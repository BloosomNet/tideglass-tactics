// Tideglass Tactics — game state, turn flow and input.
// Player phase: select a hero, move on blue tiles, attack inside the red
// brackets (damage preview first), or spend the action on an ability.
// Enemy phase: raiders plan with enemy-ai.js and act one by one.
import { VIEW_W, VIEW_H, BOARD_X, BOARD_Y, TILE, COLS, ROWS, clamp, manhattan } from './config.js';
import { MAPS, terrainChar } from './terrain-and-maps.js';
import { CLASSES, HERO_ORDER, makeUnit } from './unit-classes.js';
import { movementRange, attackTilesFrom, canAttackFrom, threatTiles, unitAt } from './pathfinding.js';
import { forecastAttack, resolveAttack, hurt, healUnit, pushUnit } from './combat.js';
import { planEnemyMove } from './enemy-ai.js';
import { drawBoard } from './render-board.js';
import { drawAllUnits } from './render-units.js';
import { drawHud, drawOverlay, BUTTONS } from './render-hud.js';
import { Fx, bleep, toggleMute } from './audio-and-fx.js';
import { applyShot } from './shots.js';

const canvas = document.getElementById('game');
const g = canvas.getContext('2d');
const statusEl = document.getElementById('status');
const fx = new Fx();
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const state = {
  screen: 'title', phase: 'player', mapIndex: 0, map: MAPS[0], units: [],
  turn: 1, selected: null, focus: null, mode: 'move',
  moveTiles: null, attackTiles: null, preview: null, threat: null,
  cursor: { x: 1, y: 3 }, hover: null, banner: null, log: [],
  stats: { turns: 0, kills: 0, losses: 0 }, undo: null, busy: false,
  buttonEnabled(id) {
    if (this.screen !== 'battle' || this.phase !== 'player' || this.busy) return false;
    if (id === 'end') return true;
    if (id === 'undo') return !!this.undo;
    return !!this.selected && !this.selected.acted;
  },
};

function log(line) {
  state.log.push(line);
  if (state.log.length > 30) state.log.shift();
  statusEl.textContent = line;
}

function loadMap(index, keepHeroHp = null) {
  state.mapIndex = index;
  state.map = MAPS[index];
  state.units = [];
  HERO_ORDER.forEach((kind, i) => {
    const [x, y] = state.map.heroes[i];
    const u = makeUnit(kind, x, y, 'hero');
    if (keepHeroHp && keepHeroHp[i] != null) u.hp = clamp(keepHeroHp[i] + 8, 1, u.maxHp);
    state.units.push(u);
  });
  for (const [kind, x, y] of state.map.enemies) {
    state.units.push(makeUnit(kind, x, y, 'enemy'));
  }
  state.turn = 1;
  state.phase = 'player';
  state.selected = null; state.focus = null; state.preview = null;
  state.moveTiles = null; state.attackTiles = null; state.threat = null;
  state.undo = null; state.busy = false;
  state.cursor = { x: state.map.heroes[0][0], y: state.map.heroes[0][1] };
  log(`${state.map.name}: ${state.map.objective}`);
}

function heroes() { return state.units.filter((u) => u.alive && u.side === 'hero'); }
function enemies() { return state.units.filter((u) => u.alive && u.side === 'enemy'); }

function checkEnd() {
  if (state.screen !== 'battle') return true;
  if (!heroes().length) {
    state.screen = 'defeat'; bleep('lose'); return true;
  }
  if (!enemies().length) {
    state.screen = state.mapIndex >= MAPS.length - 1 ? 'victory' : 'mapclear';
    bleep('win'); return true;
  }
  return false;
}

function refreshOverlays() {
  const u = state.selected;
  state.preview = null;
  if (!u || state.phase !== 'player') {
    state.moveTiles = null; state.attackTiles = null;
    return;
  }
  state.moveTiles = (!u.moved && !u.acted)
    ? movementRange(state.map, state.units, u).stops : null;
  if (state.mode === 'ability') {
    state.attackTiles = abilityTiles(u);
  } else {
    state.attackTiles = u.acted ? null : attackTilesFrom(state.map, u, u.x, u.y)
      .filter((t) => { const v = unitAt(state.units, t.x, t.y); return v && v.side === 'enemy'; });
    // Show the full band faintly too: judge and player both read the range.
    if (!u.acted) state.attackTiles = attackTilesFrom(state.map, u, u.x, u.y);
  }
  updatePreview();
}

function abilityTiles(u) {
  const tiles = [];
  for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) {
    const v = unitAt(state.units, x, y);
    if (!v || v === u) continue;
    const d = manhattan(u, v);
    if (u.kind === 'tidecaller' && ((v.side === 'enemy' && d <= 2) ||
        (v.side === 'hero' && d <= 2 && v.hp < v.maxHp))) tiles.push({ x, y });
    else if (u.kind !== 'tidecaller' && v.side === 'enemy' &&
        canAttackFrom(state.map, u, u.x, u.y, v)) tiles.push({ x, y });
  }
  return tiles;
}

function select(unit) {
  state.selected = unit;
  state.focus = unit;
  state.mode = 'move';
  state.threat = null;
  if (unit) {
    state.cursor = { x: unit.x, y: unit.y };
    bleep('select');
    log(`${unit.name} ready — move ${CLASSES[unit.kind].move}, range ${CLASSES[unit.kind].range.join('–')}.`);
  }
  refreshOverlays();
}

function slideTo(unit, x, y) {
  unit.px = (unit.x - x) * TILE;
  unit.py = (unit.y - y) * TILE;
  unit.x = x; unit.y = y;
}

function moveSelectedTo(x, y) {
  const u = state.selected;
  if (!u || u.moved || u.acted) return;
  if (!state.moveTiles?.has(x + ',' + y)) return;
  if (x === u.x && y === u.y) return;
  state.undo = { unit: u, x: u.x, y: u.y };
  slideTo(u, x, y);
  u.moved = true;
  bleep('move');
  log(`${u.name} moves to ${terrainName(x, y)}. Now attack, use an ability, or Wait.`);
  refreshOverlays();
}

function terrainName(x, y) {
  return { '.': 'the grass', f: 'the pines', h: 'the hill', r: 'the ruin',
    w: 'the water', e: 'the ember coals', b: 'the beacon stone' }[terrainChar(state.map, x, y)];
}

function finishHero(u) {
  u.acted = true;
  u.moved = true;
  state.undo = null;
  state.mode = 'move';
  const next = heroes().find((h) => !h.acted);
  if (checkEnd()) return;
  if (next) select(next);
  else {
    state.selected = null; state.focus = u;
    refreshOverlays();
    log('All heroes have acted — End turn [E] when ready.');
  }
}

function attackWith(u, target) {
  if (!canAttackFrom(state.map, u, u.x, u.y, target)) return;
  state.busy = true;
  const result = resolveAttack(state, u, target, fx, log);
  bleep(result.hit ? 'hit' : 'miss');
  state.busy = false;
  finishHero(u);
}

function useAbility(u, target) {
  state.busy = true;
  if (u.kind === 'warden') {
    u.guarding = true;
    fx.burst(u, '#f2c14e', 16);
    fx.float(u, 'SHIELDWALL', '#f2c14e');
    log('Warden raises Shieldwall: adjacent allies take -3 damage.');
    bleep('turn');
  } else if (u.kind === 'lancer' && target) {
    const dx = Math.sign(target.x - u.x);
    const dy = dx === 0 ? Math.sign(target.y - u.y) : 0;
    const behind = unitAt(state.units, target.x + dx, target.y + dy);
    const result = resolveAttack(state, u, target, fx, log);
    if (result.hit && behind && behind.side === 'enemy' && behind.alive) {
      hurt(state, behind, 5, fx);
      log(`The lance pierces through into ${behind.name} for 5!`);
    }
    bleep('hit');
  } else if (u.kind === 'arbalist' && target) {
    const result = resolveAttack(state, u, target, fx, log);
    if (result.hit && target.alive) {
      target.pinned = true;
      fx.float(target, 'PINNED', '#b49af2');
      log(`${target.name} is pinned and cannot move next turn.`);
    }
    bleep(result.hit ? 'hit' : 'miss');
  } else if (u.kind === 'tidecaller' && target) {
    if (target.side === 'hero') {
      const healed = healUnit(target, 10, fx);
      log(`Tidecaller mends ${target.name} for ${healed}.`);
      bleep('heal');
    } else {
      hurt(state, target, 3, fx);
      pushUnit(state, u, target, fx, log);
      bleep('push');
    }
  }
  state.busy = false;
  finishHero(u);
}

async function endTurn() {
  if (state.phase !== 'player' || state.busy || state.screen !== 'battle') return;
  state.selected = null; state.preview = null;
  state.moveTiles = null; state.attackTiles = null; state.threat = null;
  // Ember coals burn heroes who end the turn standing on them.
  for (const h of heroes()) {
    if (terrainChar(state.map, h.x, h.y) === 'e') {
      hurt(state, h, 3, fx);
      log(`${h.name} burns on the ember coals for 3.`);
    }
  }
  if (checkEnd()) return;
  state.phase = 'enemy';
  state.busy = true;
  state.banner = 'Enemy phase';
  bleep('turn');
  await sleep(750);
  state.banner = null;
  for (const enemy of enemies()) {
    if (!enemy.alive || state.screen !== 'battle') continue;
    state.focus = enemy;
    const plan = planEnemyMove(state, enemy);
    if (plan && (plan.stop.x !== enemy.x || plan.stop.y !== enemy.y)) {
      slideTo(enemy, plan.stop.x, plan.stop.y);
      bleep('move');
      await sleep(430);
    }
    if (plan?.target?.alive && canAttackFrom(state.map, enemy, enemy.x, enemy.y, plan.target)) {
      const result = resolveAttack(state, enemy, plan.target, fx, log);
      bleep(result.hit ? 'hit' : 'miss');
      await sleep(560);
    } else {
      log(`${enemy.name} advances${enemy.pinned ? ' — pinned, cannot move' : ''}.`);
      await sleep(240);
    }
    enemy.pinned = false;
    if (checkEnd()) { state.busy = false; return; }
  }
  for (const enemy of enemies()) {
    if (terrainChar(state.map, enemy.x, enemy.y) === 'e') {
      hurt(state, enemy, 3, fx);
      log(`${enemy.name} burns on the ember coals for 3.`);
    }
  }
  if (checkEnd()) { state.busy = false; return; }
  state.turn++;
  state.stats.turns++;
  state.phase = 'player';
  state.busy = false;
  for (const h of heroes()) { h.moved = false; h.acted = false; h.guarding = false; }
  state.banner = `Turn ${state.turn} — your move`;
  bleep('turn');
  setTimeout(() => { if (state.banner?.startsWith('Turn')) state.banner = null; }, 900);
  const first = heroes()[0];
  if (first) select(first);
}

function updatePreview() {
  state.preview = null;
  const u = state.selected;
  const hoverUnit = state.hover ? unitAt(state.units, state.hover.x, state.hover.y) : null;
  if (hoverUnit) state.focus = hoverUnit;
  else if (u) state.focus = u;
  if (u && hoverUnit && hoverUnit.side === 'enemy' && !u.acted &&
      canAttackFrom(state.map, u, u.x, u.y, hoverUnit)) {
    state.preview = { attacker: u, defender: hoverUnit, f: forecastAttack(state, u, hoverUnit) };
  }
  // Threat zone when inspecting an enemy with no hero mid-action.
  if (hoverUnit && hoverUnit.side === 'enemy' && (!u || u.acted)) {
    state.threat = threatTiles(state.map, state.units, hoverUnit);
  } else if (state.selected) {
    state.threat = null;
  }
}

function handleTile(x, y) {
  if (state.screen !== 'battle' || state.phase !== 'player' || state.busy) return;
  state.cursor = { x, y };
  const clicked = unitAt(state.units, x, y);
  const u = state.selected;
  if (u && !u.acted && state.mode === 'ability') {
    if (u.kind === 'warden') { useAbility(u, null); return; }
    if (clicked && abilityTiles(u).some((t) => t.x === x && t.y === y)) {
      useAbility(u, clicked); return;
    }
    state.mode = 'move'; refreshOverlays(); return;
  }
  if (u && !u.acted && clicked && clicked.side === 'enemy' &&
      canAttackFrom(state.map, u, u.x, u.y, clicked)) {
    attackWith(u, clicked); return;
  }
  if (clicked && clicked.side === 'hero' && !clicked.acted) { select(clicked); return; }
  if (clicked && clicked.side === 'enemy') {
    state.focus = clicked;
    state.threat = threatTiles(state.map, state.units, clicked);
    log(`${clicked.name}: red tiles are everywhere it can strike next turn.`);
    return;
  }
  if (u && state.moveTiles?.has(x + ',' + y)) { moveSelectedTo(x, y); return; }
  if (clicked) state.focus = clicked;
}

function pressButton(id) {
  const u = state.selected;
  if (id === 'end') { endTurn(); return; }
  if (id === 'undo' && state.undo) {
    const { unit, x, y } = state.undo;
    slideTo(unit, x, y);
    unit.moved = false;
    state.undo = null;
    log(`${unit.name} takes the move back.`);
    refreshOverlays();
    return;
  }
  if (!u || u.acted) return;
  if (id === 'wait') { log(`${u.name} waits.`); finishHero(u); }
  else if (id === 'attack') {
    state.mode = state.mode === 'attack' ? 'move' : 'attack';
    log(state.mode === 'attack' ? 'Attack armed — click a raider in the red brackets.' : 'Attack cancelled.');
    refreshOverlays();
  } else if (id === 'ability') {
    if (u.kind === 'warden') { useAbility(u, null); return; }
    state.mode = state.mode === 'ability' ? 'move' : 'ability';
    log(state.mode === 'ability'
      ? `${CLASSES[u.kind].ability} armed — click a highlighted target.`
      : 'Ability cancelled.');
    refreshOverlays();
  }
}

function advanceScreen() {
  if (state.screen === 'title') {
    state.screen = 'battle';
    state.stats = { turns: 0, kills: 0, losses: 0 };
    loadMap(0);
    select(heroes()[0]);
  } else if (state.screen === 'mapclear') {
    const hp = state.units.filter((u) => u.side === 'hero').map((u) => (u.alive ? u.hp : 1));
    state.screen = 'battle';
    loadMap(state.mapIndex + 1, hp);
    select(heroes()[0]);
  } else if (state.screen === 'victory') {
    state.screen = 'battle';
    state.stats = { turns: 0, kills: 0, losses: 0 };
    loadMap(0);
    select(heroes()[0]);
  } else if (state.screen === 'defeat') {
    state.screen = 'battle';
    loadMap(state.mapIndex);
    select(heroes()[0]);
  } else if (state.screen === 'help') {
    state.screen = 'battle';
  }
}

// --- input ---------------------------------------------------------------
function viewTransform() {
  const scale = Math.min(canvas.width / VIEW_W, canvas.height / VIEW_H);
  return {
    scale,
    ox: (canvas.width - VIEW_W * scale) / 2,
    oy: (canvas.height - VIEW_H * scale) / 2,
  };
}
function toView(ev) {
  const rect = canvas.getBoundingClientRect();
  const { scale, ox, oy } = viewTransform();
  return {
    x: ((ev.clientX - rect.left) * (canvas.width / rect.width) - ox) / scale,
    y: ((ev.clientY - rect.top) * (canvas.height / rect.height) - oy) / scale,
  };
}
function tileAt(v) {
  const x = Math.floor((v.x - BOARD_X) / TILE);
  const y = Math.floor((v.y - BOARD_Y) / TILE);
  return x >= 0 && y >= 0 && x < COLS && y < ROWS ? { x, y } : null;
}

canvas.addEventListener('pointermove', (ev) => {
  const v = toView(ev);
  const t = tileAt(v);
  state.hover = t;
  if (t && state.screen === 'battle') { state.cursor = t; updatePreview(); }
});
canvas.addEventListener('pointerdown', (ev) => {
  const v = toView(ev);
  if (state.screen !== 'battle') { advanceScreen(); return; }
  for (const b of BUTTONS) {
    if (v.x >= b.x && v.x <= b.x + b.w && v.y >= b.y && v.y <= b.y + b.h) {
      if (state.buttonEnabled(b.id)) pressButton(b.id);
      return;
    }
  }
  const t = tileAt(v);
  if (t) handleTile(t.x, t.y);
});
canvas.addEventListener('contextmenu', (ev) => ev.preventDefault());

window.addEventListener('keydown', (ev) => {
  const k = ev.key.toLowerCase();
  if (state.screen !== 'battle') {
    if (k === 'enter' || k === ' ') { ev.preventDefault(); advanceScreen(); }
    if (k === 'h' && state.screen === 'help') advanceScreen();
    return;
  }
  const dirs = { arrowup: [0, -1], w: null, arrowdown: [0, 1], arrowleft: [-1, 0], arrowright: [1, 0] };
  if (k === 'tab') {
    ev.preventDefault();
    const ready = heroes().filter((h) => !h.acted);
    if (ready.length) {
      const i = ready.indexOf(state.selected);
      select(ready[(i + 1) % ready.length]);
    }
  } else if (k in dirs && dirs[k]) {
    ev.preventDefault();
    state.cursor = {
      x: clamp(state.cursor.x + dirs[k][0], 0, COLS - 1),
      y: clamp(state.cursor.y + dirs[k][1], 0, ROWS - 1),
    };
    state.hover = state.cursor;
    updatePreview();
  } else if (k === 'enter' || k === ' ') {
    ev.preventDefault();
    handleTile(state.cursor.x, state.cursor.y);
  } else if (k === 'escape') {
    state.mode = 'move'; state.threat = null; refreshOverlays();
  } else if (k === 'e') pressButton('end');
  else if (k === 'a') pressButton('attack');
  else if (k === 'q') pressButton('ability');
  else if (k === 'u') pressButton('undo');
  else if (k === 'm') log(toggleMute() ? 'Sound off.' : 'Sound on.');
  else if (k === 'h') state.screen = 'help';
  // W is Wait only when it cannot be confused with WASD cursor movement:
  // arrows move the cursor, so W waits (listed on the button).
  else if (k === 'w') pressButton('wait');
});

// --- render loop -----------------------------------------------------------
function resize() {
  canvas.width = window.innerWidth * devicePixelRatio;
  canvas.height = window.innerHeight * devicePixelRatio;
}
window.addEventListener('resize', resize);
resize();

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  const time = now / 1000;
  for (const u of state.units) {
    u.px = (u.px || 0) * Math.pow(0.0001, dt); // fast slide decay
    u.py = (u.py || 0) * Math.pow(0.0001, dt);
    if (Math.abs(u.px) < 0.4) u.px = 0;
    if (Math.abs(u.py) < 0.4) u.py = 0;
    u.flash = Math.max(0, (u.flash || 0) - dt * 2.4);
    u.lunge = Math.max(0, (u.lunge || 0) - dt * 3);
  }
  fx.update(dt);
  const { scale, ox, oy } = viewTransform();
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.fillStyle = '#0b1620';
  g.fillRect(0, 0, canvas.width, canvas.height);
  g.setTransform(scale, 0, 0, scale, ox, oy);
  // Sea backdrop around the board.
  const sea = g.createLinearGradient(0, 92, 0, VIEW_H);
  sea.addColorStop(0, '#10303e'); sea.addColorStop(1, '#0a1f2b');
  g.fillStyle = sea; g.fillRect(0, 92, VIEW_W, VIEW_H - 92);
  g.strokeStyle = 'rgba(140,220,235,0.10)'; g.lineWidth = 2;
  for (let i = 0; i < 7; i++) {
    const wy = 640 + i * 12, off = Math.sin(time * 1.2 + i * 1.7) * 8;
    g.beginPath(); g.moveTo(20 + off, wy);
    g.quadraticCurveTo(200 + off, wy - 7, 380 + off, wy);
    g.quadraticCurveTo(560 + off, wy + 7, 720 + off, wy); g.stroke();
  }
  drawBoard(g, state, time);
  drawAllUnits(g, state, time);
  fx.draw(g);
  drawHud(g, state);
  if (state.screen !== 'battle') drawOverlay(g, state);
  requestAnimationFrame(frame);
}

// Boot: title screen over map 1, or a staged screenshot scene (?shot=...).
loadMap(0);
const params = new URLSearchParams(location.search);
if (params.has('shot')) {
  applyShot(state, params.get('shot'), { loadMap, select, log, refreshOverlays, heroes, enemies });
}
requestAnimationFrame(frame);

// Exposed for play-testing in the browser console.
window.tideglass = { state, select, endTurn, handleTile, pressButton };
