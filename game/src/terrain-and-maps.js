// Terrain rules and the three campaign maps. Terrain changes the plan:
// forest and ruins blunt hits, hills extend ranged fire, water blocks
// movement but punishes a pushed unit, ember coals burn whoever ends there.
export const TERRAIN = {
  '.': { name: 'Shore grass', moveCost: 1, def: 0, evade: 0 },
  f: { name: 'Pine forest', moveCost: 2, def: 2, evade: 15, note: '+2 DEF, +15 evade' },
  h: { name: 'Hill', moveCost: 2, def: 1, evade: 5, note: '+1 DEF, ranged +1 range & damage' },
  r: { name: 'Old ruin', moveCost: 1, def: 3, evade: 10, note: '+3 DEF, +10 evade' },
  w: { name: 'Deep water', moveCost: 99, def: 0, evade: 0, note: 'Impassable. Pushed units take 4.' },
  e: { name: 'Ember coals', moveCost: 1, def: 0, evade: 0, note: 'Burns for 3 at turn end.' },
  b: { name: 'Beacon stone', moveCost: 1, def: 1, evade: 0, note: '+1 DEF. The light must hold.' },
};

export const MAPS = [
  {
    name: 'Map 1 · Lantern Shore',
    objective: 'Defeat the raiders before they snuff the beacon.',
    rows: [
      '..f....f...',
      '.f..hh...r.',
      '....hh..f..',
      '..r..b...w.',
      '.f....e.ww.',
      '....f...w..',
      '.r....f....',
      '..f....r.f.',
    ],
    heroes: [[1, 3], [1, 4], [0, 2], [0, 5]],
    enemies: [
      ['husk', 8, 2], ['husk', 9, 4], ['spitter', 10, 1],
      ['shade', 8, 6], ['brute', 10, 5], ['spitter', 9, 7],
    ],
  },
  {
    name: 'Map 2 · The Drowned Causeway',
    objective: 'Cross the causeway. Push brutes into the deep water.',
    rows: [
      '..f.ww...f.',
      '.r..ww.h...',
      '....ww..r..',
      '..h....f...',
      '.f....e..h.',
      '....ww...r.',
      '.r..ww.f...',
      '..f.ww....f',
    ],
    heroes: [[1, 3], [1, 4], [0, 2], [0, 5]],
    enemies: [
      ['brute', 7, 3], ['husk', 8, 5], ['hexer', 10, 2],
      ['shade', 7, 6], ['spitter', 10, 6], ['husk', 9, 1], ['shade', 10, 4],
    ],
  },
  {
    name: 'Map 3 · Emberfall Steps',
    objective: 'Break the hexer circle on the burning steps.',
    rows: [
      '.f..e....r.',
      '...r..h.f..',
      '.h...ee....',
      '..f..b..r..',
      '....ee..f..',
      '.r...h...h.',
      '..f....r...',
      '.h..e...f..',
    ],
    heroes: [[1, 3], [1, 4], [0, 2], [0, 5]],
    enemies: [
      ['hexer', 9, 3], ['brute', 8, 4], ['shade', 8, 1],
      ['spitter', 10, 6], ['husk', 7, 6], ['hexer', 10, 0], ['brute', 9, 7],
    ],
  },
];

export function terrainAt(map, x, y) {
  return TERRAIN[map.rows[y][x]] || TERRAIN['.'];
}
export function terrainChar(map, x, y) {
  return map.rows[y][x];
}
