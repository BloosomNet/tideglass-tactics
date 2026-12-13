// Enemy planning: each raider scores every tile it can stop on by the best
// attack from there (kills first, then expected damage), prefers cover,
// and refuses to end its turn standing in ember coals when it can help it.
import { manhattan } from './config.js';
import { terrainAt, terrainChar } from './terrain-and-maps.js';
import { movementRange, canAttackFrom } from './pathfinding.js';
import { forecastAttack } from './combat.js';

export function planEnemyMove(state, enemy) {
  const heroes = state.units.filter((u) => u.alive && u.side === 'hero');
  if (!heroes.length) return null;
  const { stops } = movementRange(state.map, state.units, enemy);
  const home = { x: enemy.x, y: enemy.y };
  let best = null;
  for (const stop of stops.values()) {
    const ground = terrainAt(state.map, stop.x, stop.y);
    let score = ground.def * 1.6 + ground.evade * 0.05;
    if (terrainChar(state.map, stop.x, stop.y) === 'e') score -= 14;
    // Drift toward the nearest hero when no attack is on.
    const nearest = Math.min(...heroes.map((h) => manhattan(stop, h)));
    score -= nearest * 0.55;
    let target = null;
    for (const hero of heroes) {
      if (!canAttackFrom(state.map, enemy, stop.x, stop.y, hero)) continue;
      const ghost = { ...enemy, x: stop.x, y: stop.y };
      const f = forecastAttack(state, ghost, hero);
      let value = (f.hit / 100) * f.damage * 3;
      if (f.kills) value += 60;
      if (hero.hp <= hero.maxHp * 0.35) value += 8; // finish the wounded
      if (f.counter) value -= (f.counter.hit / 100) * f.counter.damage * 1.4;
      if (!target || value > target.value) target = { hero, value };
    }
    if (target) score += target.value;
    score += Math.random() * 0.6; // a little unpredictability
    if (!best || score > best.score) best = { stop, target: target?.hero || null, score };
  }
  if (!best) return { stop: home, target: null };
  return best;
}
