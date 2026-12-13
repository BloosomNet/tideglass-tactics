// Staged screenshot scenes (?shot=cover|ability|ember|victory). Each one
// arranges a real mid-game position of the actual game — units moved,
// wounded and selected exactly as play would leave them — so the maker
// can photograph the game at its most complete.
import { forecastAttack } from './combat.js';

function place(state, kind, x, y, hp) {
  const u = state.units.find((v) => v.kind === kind && v.alive);
  if (u) { u.x = x; u.y = y; if (hp != null) u.hp = hp; }
  return u;
}
function placeEnemy(state, index, x, y, hp) {
  const u = state.units.filter((v) => v.side === 'enemy')[index];
  if (u) { u.x = x; u.y = y; if (hp != null) u.hp = hp; }
  return u;
}

export function applyShot(state, name, api) {
  state.screen = 'battle';
  if (name === 'cover') {
    // Lantern Shore, turn 3: Lancer selected beside a flanked Husk, blue
    // move tiles and red attack brackets up, damage preview showing.
    api.loadMap(0);
    state.turn = 3;
    place(state, 'warden', 7, 4, 26).guarding = true;
    const lancer = place(state, 'lancer', 6, 3, 21);
    place(state, 'arbalist', 3, 2, 20);
    place(state, 'tidecaller', 4, 5, 18);
    const husk = placeEnemy(state, 0, 7, 3, 14);
    placeEnemy(state, 1, 8, 5, 20);
    placeEnemy(state, 2, 9, 1, 16);
    placeEnemy(state, 3, 8, 7, 17);
    placeEnemy(state, 4, 10, 4, 36);
    placeEnemy(state, 5, 9, 6, 12);
    state.log = [
      'Warden raises Shieldwall: adjacent allies take -3 damage.',
      'Arbalist hits Spitter for 8 from the hill.',
      'Husk Raider is flanked — Lancer to strike.',
    ];
    api.select(lancer);
    state.hover = { x: husk.x, y: husk.y };
    state.cursor = { x: husk.x, y: husk.y };
    state.preview = { attacker: lancer, defender: husk, f: forecastAttack(state, lancer, husk) };
    state.focus = husk;
  } else if (name === 'ability') {
    // Drowned Causeway: Tidecaller armed with Surge beside deep water,
    // a Reef Brute about to learn to swim.
    api.loadMap(1);
    state.turn = 4;
    place(state, 'warden', 3, 3, 22);
    place(state, 'lancer', 3, 5, 17);
    place(state, 'arbalist', 2, 1, 20);
    const tide = place(state, 'tidecaller', 5, 4, 19);
    const brute = placeEnemy(state, 0, 5, 3, 29);
    placeEnemy(state, 1, 8, 5, 15);
    placeEnemy(state, 2, 10, 2, 18);
    placeEnemy(state, 3, 7, 6, 17);
    placeEnemy(state, 4, 10, 6, 9);
    placeEnemy(state, 5, 9, 1, 20);
    placeEnemy(state, 6, 10, 4, 17);
    state.log = [
      'Reef Brute counters Lancer for 6.',
      'Tidecaller mends Warden for 8.',
      'Surge armed — deep water waits behind the Brute.',
    ];
    api.select(tide);
    state.mode = 'ability';
    api.refreshOverlays();
    state.hover = { x: brute.x, y: brute.y };
    state.cursor = { x: brute.x, y: brute.y };
    state.preview = { attacker: tide, defender: brute, f: forecastAttack(state, tide, brute) };
    state.focus = brute;
  } else if (name === 'ember') {
    // Emberfall Steps: Arbalist on a hill with her stretched range band
    // over the coals, Warden guarding the beacon, hexers in the back.
    api.loadMap(2);
    state.turn = 5;
    place(state, 'warden', 5, 3, 19).guarding = true;
    place(state, 'lancer', 4, 5, 13);
    const arb = place(state, 'arbalist', 1, 2, 16);
    place(state, 'tidecaller', 3, 4, 21);
    const hexer = placeEnemy(state, 0, 7, 3, 11);
    placeEnemy(state, 1, 7, 4, 24);
    placeEnemy(state, 2, 8, 1, 17);
    placeEnemy(state, 3, 10, 6, 16);
    placeEnemy(state, 4, 7, 6, 8);
    placeEnemy(state, 5, 10, 0, 18);
    placeEnemy(state, 6, 9, 7, 36);
    state.log = [
      'Shade burns on the ember coals for 3.',
      'Warden raises Shieldwall beside the beacon.',
      'Arbalist on high ground: range 2–5, +1 damage.',
    ];
    api.select(arb);
    state.hover = { x: hexer.x, y: hexer.y };
    state.cursor = { x: hexer.x, y: hexer.y };
    state.preview = { attacker: arb, defender: hexer, f: forecastAttack(state, arb, hexer) };
    state.focus = hexer;
  } else if (name === 'victory') {
    api.loadMap(2);
    state.turn = 9;
    state.stats = { turns: 21, kills: 20, losses: 0 };
    place(state, 'warden', 6, 3, 14);
    place(state, 'lancer', 7, 4, 9);
    place(state, 'arbalist', 5, 2, 16);
    place(state, 'tidecaller', 6, 5, 12);
    for (const e of state.units.filter((u) => u.side === 'enemy')) e.alive = false;
    state.screen = 'victory';
  } else if (name === 'title') {
    api.loadMap(0);
    state.screen = 'title';
  }
}
