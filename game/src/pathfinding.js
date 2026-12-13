// Movement ranges (Dijkstra over terrain costs) and attack-range tiles.
// Allies can be passed through, enemies block, water is impassable.
import { COLS, ROWS, inBoard, key, manhattan } from './config.js';
import { terrainAt } from './terrain-and-maps.js';
import { CLASSES } from './unit-classes.js';

export function unitAt(units, x, y) {
  return units.find((u) => u.alive && u.x === x && u.y === y) || null;
}

export function movementRange(map, units, unit) {
  const budget = unit.pinned ? 0 : CLASSES[unit.kind].move;
  const cost = new Map([[key(unit.x, unit.y), 0]]);
  const from = new Map();
  const queue = [{ x: unit.x, y: unit.y, c: 0 }];
  while (queue.length) {
    queue.sort((a, b) => a.c - b.c);
    const cur = queue.shift();
    if (cur.c > cost.get(key(cur.x, cur.y))) continue;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = cur.x + dx, ny = cur.y + dy;
      if (!inBoard(nx, ny)) continue;
      const step = terrainAt(map, nx, ny).moveCost;
      if (step >= 99) continue;
      const blocker = unitAt(units, nx, ny);
      if (blocker && blocker.side !== unit.side) continue;
      const nc = cur.c + step;
      if (nc > budget) continue;
      if (nc < (cost.get(key(nx, ny)) ?? Infinity)) {
        cost.set(key(nx, ny), nc);
        from.set(key(nx, ny), key(cur.x, cur.y));
        queue.push({ x: nx, y: ny, c: nc });
      }
    }
  }
  // Tiles you may stop on: reachable and not occupied by anyone else.
  const stops = new Map();
  for (const [k, c] of cost) {
    const [x, y] = k.split(',').map(Number);
    const occ = unitAt(units, x, y);
    if (!occ || occ === unit) stops.set(k, { x, y, cost: c });
  }
  return { stops, from };
}

export function pathTo(range, unit, x, y) {
  const path = [];
  let k = key(x, y);
  while (k && k !== key(unit.x, unit.y)) {
    const [px, py] = k.split(',').map(Number);
    path.unshift({ x: px, y: py });
    k = range.from.get(k);
  }
  return path;
}

// Attack band, widened by a hill for ranged classes.
export function attackBand(map, unit) {
  const [lo, hi] = CLASSES[unit.kind].range;
  const onHill = map.rows[unit.y][unit.x] === 'h';
  return [lo, hi + (onHill && hi > 1 ? 1 : 0)];
}

export function attackTilesFrom(map, unit, x, y) {
  const [lo, hi] = attackBand(map, { ...unit, x, y });
  const tiles = [];
  for (let ty = 0; ty < ROWS; ty++) for (let tx = 0; tx < COLS; tx++) {
    const d = manhattan({ x, y }, { x: tx, y: ty });
    if (d >= lo && d <= hi) tiles.push({ x: tx, y: ty });
  }
  return tiles;
}

export function canAttackFrom(map, unit, x, y, target) {
  const [lo, hi] = attackBand(map, { ...unit, x, y });
  const d = manhattan({ x, y }, target);
  return d >= lo && d <= hi;
}

// Every tile the unit could threaten this turn: move, then attack.
export function threatTiles(map, units, unit) {
  const { stops } = movementRange(map, units, unit);
  const seen = new Set();
  for (const s of stops.values()) {
    for (const t of attackTilesFrom(map, unit, s.x, s.y)) seen.add(key(t.x, t.y));
  }
  return seen;
}
