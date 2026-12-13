// Unit classes: four heroes whose abilities combine, five enemy kinds.
// Each class has a distinct silhouette (drawn in render-units.js), a move,
// an attack range band, and one named ability on Q.
export const CLASSES = {
  warden: {
    name: 'Warden', hero: true, hp: 30, move: 4, range: [1, 1], atk: 9, def: 4, spd: 5,
    weapon: 'Beacon maul', color: '#f2c14e', dark: '#8a6420',
    ability: 'Shieldwall', abilityText: 'Guard: adjacent allies take -3 damage until your next turn.',
    blurb: 'Armoured anchor. Holds the beacon line.',
  },
  lancer: {
    name: 'Lancer', hero: true, hp: 24, move: 5, range: [1, 2], atk: 8, def: 2, spd: 8,
    weapon: 'Tide lance', color: '#3fd0c9', dark: '#176a66',
    ability: 'Piercing Line', abilityText: 'Strike through: hit the target and the foe directly behind it.',
    blurb: 'Fast spear. Punishes enemies standing in a line.',
  },
  arbalist: {
    name: 'Arbalist', hero: true, hp: 20, move: 4, range: [2, 4], atk: 9, def: 1, spd: 6,
    weapon: 'Glass arbalest', color: '#b49af2', dark: '#5b4396',
    ability: 'Pinning Shot', abilityText: 'A bolt through the boot: damage and the target cannot move next turn.',
    blurb: 'Long range. Hills stretch her shots even further.',
  },
  tidecaller: {
    name: 'Tidecaller', hero: true, hp: 21, move: 4, range: [1, 2], atk: 6, def: 2, spd: 7,
    weapon: 'Surge staff', color: '#6ee7a0', dark: '#2c7a4b',
    ability: 'Surge / Mend', abilityText: 'Push a foe 1 tile (water hurts!), or mend an ally for 10.',
    blurb: 'Healer and shover. Water is her second weapon.',
  },
  husk: {
    name: 'Husk Raider', hp: 20, move: 4, range: [1, 1], atk: 8, def: 2, spd: 4,
    weapon: 'Rust hook', color: '#ff7a66', dark: '#8f3527', blurb: 'Plain raider, rusty hook.',
  },
  spitter: {
    name: 'Spitter', hp: 16, move: 4, range: [2, 3], atk: 7, def: 1, spd: 5,
    weapon: 'Bile spit', color: '#e2a63d', dark: '#7d5714', blurb: 'Spits from behind the line.',
  },
  brute: {
    name: 'Reef Brute', hp: 36, move: 3, range: [1, 1], atk: 11, def: 4, spd: 3,
    weapon: 'Anchor club', color: '#e05252', dark: '#7c2424', blurb: 'Huge. Shove him into deep water.',
  },
  shade: {
    name: 'Shade', hp: 17, move: 6, range: [1, 1], atk: 8, def: 1, spd: 9, evade: 15,
    weapon: 'Glass knife', color: '#8f7bd8', dark: '#463a75', blurb: 'Quick and hard to hit (+15 evade).',
  },
  hexer: {
    name: 'Hexer', hp: 18, move: 4, range: [2, 3], atk: 9, def: 1, spd: 6,
    weapon: 'Ember hex', color: '#ff5d8f', dark: '#8f2a4e', blurb: 'Long hexes from the back rank.',
  },
};

let nextId = 1;
export function makeUnit(kind, x, y, side) {
  const c = CLASSES[kind];
  return {
    id: nextId++, kind, side, x, y,
    name: c.name, hp: c.hp, maxHp: c.hp,
    moved: false, acted: false, alive: true,
    guarding: false, pinned: false,
    px: 0, py: 0, lunge: 0, flash: 0, bobSeed: Math.random() * 6.28,
  };
}
export const HERO_ORDER = ['warden', 'lancer', 'arbalist', 'tidecaller'];
