// Combat maths and resolution. The preview the player sees is computed by
// the same forecastAttack() that resolves the swing, so the numbers never
// lie; a miss always names its reason in the log (forest, ruin, shade...).
import { manhattan } from './config.js';
import { terrainAt, terrainChar } from './terrain-and-maps.js';
import { CLASSES } from './unit-classes.js';
import { unitAt } from './pathfinding.js';

export function adjacentAllies(units, unit) {
  return units.filter((u) => u.alive && u !== unit && u.side === unit.side &&
    manhattan(u, unit) === 1);
}

// A guarding Warden beside you soaks 3 damage from every hit.
export function guardBonus(units, defender) {
  return adjacentAllies(units, defender).some((u) => u.guarding) ? 3 : 0;
}

export function forecastAttack(state, attacker, defender) {
  const a = CLASSES[attacker.kind];
  const d = CLASSES[defender.kind];
  const ground = terrainAt(state.map, defender.x, defender.y);
  const hillBonus = terrainChar(state.map, attacker.x, attacker.y) === 'h' && a.range[1] > 1 ? 1 : 0;
  // Flanking: any ally of the attacker standing beside the defender.
  const support = state.units.filter((u) => u.alive && u !== attacker &&
    u.side === attacker.side && manhattan(u, defender) === 1).length;
  const flank = support > 0 ? 10 : 0;
  const hit = Math.max(35, Math.min(100,
    92 - ground.evade - (d.evade || 0) + flank));
  const raw = a.atk + hillBonus - d.def - ground.def - guardBonus(state.units, defender);
  const damage = Math.max(1, raw);
  const critChance = 10 + (support > 0 ? 10 : 0);
  const reasons = [];
  if (ground.evade) reasons.push(`${ground.name} -${ground.evade} hit`);
  if (d.evade) reasons.push(`${d.name} is slippery -${d.evade}`);
  if (flank) reasons.push('flanked +10 hit, +10 crit');
  if (hillBonus) reasons.push('high ground +1 damage');
  if (guardBonus(state.units, defender)) reasons.push('Shieldwall -3 damage');
  // Counterattack: only if the defender survives and can reach back.
  let counter = null;
  const dist = manhattan(attacker, defender);
  if (dist >= d.range[0] && dist <= d.range[1] && damage < defender.hp) {
    const cGround = terrainAt(state.map, attacker.x, attacker.y);
    counter = {
      hit: Math.max(35, Math.min(100, 92 - cGround.evade - (a.evade || 0))),
      damage: Math.max(1, d.atk - a.def - cGround.def - guardBonus(state.units, attacker)),
    };
  }
  return { hit, damage, critChance, counter, reasons, kills: damage >= defender.hp };
}

export function resolveAttack(state, attacker, defender, fx, log) {
  const f = forecastAttack(state, attacker, defender);
  attacker.lunge = 1;
  const roll = Math.random() * 100;
  if (roll > f.hit) {
    fx.float(defender, 'MISS', '#cfe8e4');
    const why = f.reasons[0] || 'a clean dodge';
    log(`${attacker.name} misses ${defender.name} (${f.hit}% — ${why}).`);
    return { hit: false };
  }
  const crit = Math.random() * 100 < f.critChance;
  const dmg = f.damage + (crit ? 4 : 0);
  hurt(state, defender, dmg, fx, crit ? 'CRIT ' : '');
  log(`${attacker.name} hits ${defender.name} for ${dmg}${crit ? ' (crit!)' : ''}.`);
  if (defender.alive && f.counter) {
    const cRoll = Math.random() * 100;
    if (cRoll <= f.counter.hit) {
      hurt(state, attacker, f.counter.damage, fx, '');
      log(`${defender.name} counters for ${f.counter.damage}.`);
    } else {
      fx.float(attacker, 'MISS', '#cfe8e4');
      log(`${defender.name}'s counter misses (${f.counter.hit}%).`);
    }
  }
  return { hit: true, crit, damage: dmg };
}

export function hurt(state, unit, dmg, fx, prefix = '') {
  unit.hp -= dmg;
  unit.flash = 1;
  fx.float(unit, `${prefix}-${dmg}`, prefix ? '#ffd34e' : '#ff9a8a');
  fx.burst(unit, '#ff7a66', 10);
  if (unit.hp <= 0 && unit.alive) {
    unit.hp = 0;
    unit.alive = false;
    fx.burst(unit, '#ffffff', 22);
    fx.float(unit, 'DOWN', '#ffffff');
    state.stats.kills += unit.side === 'enemy' ? 1 : 0;
    state.stats.losses += unit.side === 'hero' ? 1 : 0;
  }
}

export function healUnit(unit, amount, fx) {
  const healed = Math.min(amount, unit.maxHp - unit.hp);
  unit.hp += healed;
  fx.float(unit, `+${healed}`, '#6ee7a0');
  fx.burst(unit, '#6ee7a0', 12);
  return healed;
}

// Tidecaller Surge: shove one tile away; water and ember punish the landing.
export function pushUnit(state, pusher, target, fx, log) {
  const dx = Math.sign(target.x - pusher.x);
  const dy = dx === 0 ? Math.sign(target.y - pusher.y) : 0;
  const nx = target.x + dx, ny = target.y + dy;
  const dest = (nx < 0 || ny < 0 || nx > 10 || ny > 7) ? null : { x: nx, y: ny };
  if (!dest || unitAt(state.units, nx, ny)) {
    hurt(state, target, 3, fx);
    log(`${target.name} is slammed against the edge for 3.`);
    return;
  }
  const ground = terrainChar(state.map, nx, ny);
  target.x = nx; target.y = ny;
  fx.float(target, 'PUSHED', '#3fd0c9');
  if (ground === 'w') {
    hurt(state, target, 4, fx);
    log(`${target.name} is surged into deep water for 4!`);
    // Washed back to the nearest shore tile so the unit stays in play.
    const shore = [[1,0],[-1,0],[0,1],[0,-1]]
      .map(([ox, oy]) => ({ x: nx + ox, y: ny + oy }))
      .find((p) => p.x >= 0 && p.y >= 0 && p.x <= 10 && p.y <= 7 &&
        terrainChar(state.map, p.x, p.y) !== 'w' && !unitAt(state.units, p.x, p.y));
    if (shore && target.alive) { target.x = shore.x; target.y = shore.y; }
  } else if (ground === 'e') {
    hurt(state, target, 3, fx);
    log(`${target.name} lands in the ember coals for 3!`);
  } else {
    log(`${pusher.name} surges ${target.name} back a tile.`);
  }
}
