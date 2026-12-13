// HUD: title bar with the turn-order strip, right-hand unit card, damage
// preview panel, action buttons, combat log, and title/end overlays.
import { VIEW_W, PANEL_X, COLORS } from './config.js';
import { CLASSES } from './unit-classes.js';
import { terrainAt } from './terrain-and-maps.js';

export const BUTTONS = [
  { id: 'attack', label: 'Attack  [A]', x: PANEL_X + 14, y: 470, w: 150, h: 40 },
  { id: 'ability', label: 'Ability  [Q]', x: PANEL_X + 176, y: 470, w: 150, h: 40 },
  { id: 'wait', label: 'Wait  [W]', x: PANEL_X + 338, y: 470, w: 150, h: 40 },
  { id: 'undo', label: 'Undo move  [U]', x: PANEL_X + 14, y: 518, w: 238, h: 36 },
  { id: 'end', label: 'End turn  [E] >', x: PANEL_X + 264, y: 518, w: 224, h: 36 },
];

function roundRect(g, x, y, w, h, r) {
  g.beginPath();
  g.moveTo(x + r, y);
  g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r);
  g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r);
  g.closePath();
}

function panel(g, x, y, w, h) {
  g.fillStyle = COLORS.panel;
  roundRect(g, x, y, w, h, 12); g.fill();
  g.strokeStyle = COLORS.panelEdge; g.lineWidth = 1.5; g.stroke();
}

function wrap(g, text, x, y, maxW, lineH, maxLines = 3) {
  const words = text.split(' ');
  let line = '', lines = 0;
  for (const word of words) {
    if (g.measureText(line + word).width > maxW && line) {
      g.fillText(line.trim(), x, y + lines * lineH);
      line = ''; lines++;
      if (lines >= maxLines) return y + lines * lineH;
    }
    line += word + ' ';
  }
  if (line.trim()) { g.fillText(line.trim(), x, y + lines * lineH); lines++; }
  return y + lines * lineH;
}

export function drawTopBar(g, state) {
  const grad = g.createLinearGradient(0, 0, 0, 92);
  grad.addColorStop(0, '#122b36'); grad.addColorStop(1, '#0b1c26');
  g.fillStyle = grad; g.fillRect(0, 0, VIEW_W, 92);
  g.fillStyle = COLORS.gold;
  g.font = '900 27px Georgia, serif'; g.textAlign = 'left';
  g.fillText('Tideglass Tactics', 26, 36);
  g.fillStyle = COLORS.dim; g.font = '600 14px system-ui, sans-serif';
  g.fillText(state.map.name + '  ·  ' + state.map.objective, 26, 60);
  g.fillStyle = state.phase === 'player' ? COLORS.teal : COLORS.coral;
  g.font = '800 16px system-ui, sans-serif';
  const phaseText = state.phase === 'player'
    ? `Turn ${state.turn} — YOUR MOVE` : `Turn ${state.turn} — ENEMY PHASE`;
  g.fillText(phaseText, 26, 82);
  // Turn order strip: heroes then enemies by speed, acted units dimmed.
  g.fillStyle = COLORS.faint; g.font = '700 11px system-ui, sans-serif';
  g.textAlign = 'right';
  g.fillText('TURN ORDER →', VIEW_W - 26, 22);
  const order = [...state.units].filter((u) => u.alive)
    .sort((a, b) => (a.side === b.side
      ? CLASSES[b.kind].spd - CLASSES[a.kind].spd
      : a.side === 'hero' ? -1 : 1));
  let ox = VIEW_W - 26 - order.length * 46;
  for (const u of order) {
    const c = CLASSES[u.kind];
    const acted = u.side === 'hero' && u.acted;
    g.globalAlpha = acted ? 0.38 : 1;
    g.fillStyle = c.dark;
    roundRect(g, ox, 28, 40, 44, 8); g.fill();
    g.strokeStyle = u.side === 'hero' ? COLORS.teal : COLORS.coral;
    g.lineWidth = state.selected === u ? 3.5 : 1.8; g.stroke();
    g.fillStyle = c.color;
    g.beginPath(); g.arc(ox + 20, 44, 10, 0, 6.29); g.fill();
    g.fillStyle = '#fff'; g.font = '800 11px system-ui, sans-serif';
    g.textAlign = 'center';
    g.fillText(c.name.slice(0, 4).toUpperCase(), ox + 20, 66);
    g.globalAlpha = 1;
    ox += 46;
  }
  g.textAlign = 'left';
}

function drawUnitCard(g, state) {
  const u = state.focus;
  panel(g, PANEL_X, 104, 512, 196);
  if (!u) {
    g.fillStyle = COLORS.ink; g.font = '800 19px system-ui, sans-serif';
    g.fillText('Select a hero', PANEL_X + 16, 136);
    g.fillStyle = COLORS.dim; g.font = '500 15px system-ui, sans-serif';
    wrap(g, 'Click a teal-ringed hero (or press Tab). Blue tiles are moves, red brackets are attack range. Hover a raider to preview damage before you commit.',
      PANEL_X + 16, 164, 478, 21, 4);
    return;
  }
  const c = CLASSES[u.kind];
  g.fillStyle = c.color;
  g.beginPath(); g.arc(PANEL_X + 34, 140, 19, 0, 6.29); g.fill();
  g.fillStyle = '#12222b'; g.font = '900 17px system-ui, sans-serif';
  g.textAlign = 'center'; g.fillText(c.name[0], PANEL_X + 34, 146);
  g.textAlign = 'left';
  g.fillStyle = COLORS.ink; g.font = '900 23px system-ui, sans-serif';
  g.fillText(c.name + (u.side === 'enemy' ? '  ·  enemy' : ''), PANEL_X + 64, 140);
  g.fillStyle = COLORS.dim; g.font = '600 14px system-ui, sans-serif';
  g.fillText(c.blurb, PANEL_X + 64, 161);
  // Stat chips.
  const chips = [
    ['HP', `${u.hp}/${u.maxHp}`], ['MOVE', u.pinned ? '0 pinned' : c.move],
    ['RANGE', c.range[0] === c.range[1] ? c.range[0] : `${c.range[0]}–${c.range[1]}`],
    ['ATK', c.atk], ['DEF', c.def], ['SPD', c.spd],
  ];
  let cx = PANEL_X + 16;
  for (const [label, value] of chips) {
    g.fillStyle = 'rgba(63,208,201,0.13)';
    roundRect(g, cx, 176, 76, 42, 8); g.fill();
    g.fillStyle = COLORS.faint; g.font = '700 10px system-ui, sans-serif';
    g.fillText(label, cx + 8, 191);
    g.fillStyle = COLORS.ink; g.font = '800 17px system-ui, sans-serif';
    g.fillText(String(value), cx + 8, 211);
    cx += 82;
  }
  const ground = terrainAt(state.map, u.x, u.y);
  g.fillStyle = COLORS.gold; g.font = '700 14px system-ui, sans-serif';
  g.fillText(`${c.weapon}    ${ground.name}${ground.note ? ' — ' + ground.note : ''}`,
    PANEL_X + 16, 242);
  if (c.ability) {
    g.fillStyle = COLORS.teal; g.font = '800 15px system-ui, sans-serif';
    g.fillText(`${c.ability}:`, PANEL_X + 16, 266);
    g.fillStyle = COLORS.dim; g.font = '500 14px system-ui, sans-serif';
    wrap(g, c.abilityText, PANEL_X + 16 + g.measureText(`${c.ability}: `).width,
      266, 478 - g.measureText(`${c.ability}: `).width, 19, 2);
  }
  if (u.guarding) {
    g.fillStyle = COLORS.gold; g.font = '700 13px system-ui, sans-serif';
    g.fillText('Shieldwall up: adjacent allies take -3 damage.', PANEL_X + 16, 292);
  }
}

function drawPreview(g, state) {
  panel(g, PANEL_X, 310, 512, 148);
  const p = state.preview;
  g.fillStyle = COLORS.faint; g.font = '800 12px system-ui, sans-serif';
  g.fillText('DAMAGE PREVIEW', PANEL_X + 16, 334);
  if (!p) {
    g.fillStyle = COLORS.dim; g.font = '500 15px system-ui, sans-serif';
    wrap(g, state.mode === 'ability'
      ? 'Ability armed — click a highlighted target. Esc cancels.'
      : 'Move a hero next to a raider, then hover the raider: hit chance, damage, crit and the counterattack all show here first.',
      PANEL_X + 16, 362, 478, 21, 3);
    const alive = state.units.filter((u) => u.alive);
    g.fillStyle = COLORS.ink; g.font = '800 16px system-ui, sans-serif';
    g.fillText(`Heroes ${alive.filter((u) => u.side === 'hero').length}/4    Raiders left ${alive.filter((u) => u.side === 'enemy').length}`,
      PANEL_X + 16, 436);
    return;
  }
  const { attacker, defender, f } = p;
  g.fillStyle = COLORS.ink; g.font = '900 20px system-ui, sans-serif';
  g.fillText(`${attacker.name}  →  ${defender.name}`, PANEL_X + 16, 362);
  g.font = '800 30px system-ui, sans-serif';
  g.fillStyle = f.hit >= 80 ? COLORS.good : f.hit >= 60 ? COLORS.gold : COLORS.bad;
  g.fillText(`${f.hit}%`, PANEL_X + 16, 402);
  g.fillStyle = COLORS.dim; g.font = '600 13px system-ui, sans-serif';
  g.fillText('to hit', PANEL_X + 16, 420);
  g.fillStyle = COLORS.ink; g.font = '800 30px system-ui, sans-serif';
  g.fillText(`${f.damage}`, PANEL_X + 140, 402);
  g.fillStyle = COLORS.dim; g.font = '600 13px system-ui, sans-serif';
  g.fillText(f.kills ? 'damage — KILLS!' : `damage (foe at ${defender.hp} HP)`, PANEL_X + 140, 420);
  g.fillStyle = COLORS.gold; g.font = '800 30px system-ui, sans-serif';
  g.fillText(`${f.critChance}%`, PANEL_X + 300, 402);
  g.fillStyle = COLORS.dim; g.font = '600 13px system-ui, sans-serif';
  g.fillText('crit (+4)', PANEL_X + 300, 420);
  g.fillStyle = f.counter ? COLORS.bad : COLORS.good;
  g.font = '800 17px system-ui, sans-serif';
  g.fillText(f.counter
    ? `Counter: ${f.counter.hit}% for ${f.counter.damage}`
    : 'No counterattack', PANEL_X + 16, 446);
  if (f.reasons.length) {
    g.fillStyle = COLORS.dim; g.font = '500 13px system-ui, sans-serif';
    g.fillText(f.reasons.join(' · '), PANEL_X + 270, 446);
  }
}

function drawButtons(g, state) {
  for (const b of BUTTONS) {
    const enabled = state.buttonEnabled(b.id);
    const active = (b.id === 'attack' && state.mode === 'attack') ||
      (b.id === 'ability' && state.mode === 'ability');
    g.fillStyle = active ? '#7a4a16' : enabled ? '#17414d' : 'rgba(23,45,54,0.55)';
    roundRect(g, b.x, b.y, b.w, b.h, 10); g.fill();
    g.strokeStyle = active ? COLORS.gold : enabled ? COLORS.teal : COLORS.panelEdge;
    g.lineWidth = active ? 2.5 : 1.5; g.stroke();
    g.fillStyle = enabled || active ? COLORS.ink : COLORS.faint;
    g.font = '800 15px system-ui, sans-serif';
    g.textAlign = 'center';
    g.fillText(b.label, b.x + b.w / 2, b.y + b.h / 2 + 5);
    g.textAlign = 'left';
  }
}

function drawLog(g, state) {
  panel(g, PANEL_X, 566, 512, 138);
  g.fillStyle = COLORS.faint; g.font = '800 12px system-ui, sans-serif';
  g.fillText('BATTLE LOG', PANEL_X + 16, 590);
  g.font = '500 14px system-ui, sans-serif';
  const lines = state.log.slice(-5);
  lines.forEach((line, i) => {
    g.fillStyle = i === lines.length - 1 ? COLORS.ink : COLORS.dim;
    g.fillText(line, PANEL_X + 16, 614 + i * 19);
  });
  g.fillStyle = COLORS.faint; g.font = '500 12px system-ui, sans-serif';
  g.fillText('Mouse: select · move · attack    Keys: Tab hero · Arrows cursor · Enter confirm · Esc cancel · H help · M mute',
    26, 712);
}

export function drawHud(g, state) {
  drawTopBar(g, state);
  drawUnitCard(g, state);
  drawPreview(g, state);
  drawButtons(g, state);
  drawLog(g, state);
  if (state.banner) {
    g.fillStyle = 'rgba(6,18,24,0.72)';
    g.fillRect(0, 300, 720, 92);
    g.fillStyle = COLORS.gold;
    g.font = '900 40px Georgia, serif'; g.textAlign = 'center';
    g.fillText(state.banner, 360, 358);
    g.textAlign = 'left';
  }
}

export function drawOverlay(g, state) {
  g.fillStyle = 'rgba(5,16,22,0.82)';
  g.fillRect(0, 0, VIEW_W, 720);
  g.textAlign = 'center';
  if (state.screen === 'title') {
    g.fillStyle = COLORS.gold; g.font = '900 72px Georgia, serif';
    g.fillText('Tideglass Tactics', VIEW_W / 2, 190);
    g.fillStyle = COLORS.ink; g.font = '600 21px system-ui, sans-serif';
    g.fillText('Four beacon-keepers. Three shores. Raiders in the dark.', VIEW_W / 2, 238);
    g.fillStyle = COLORS.dim; g.font = '500 17px system-ui, sans-serif';
    const lines = [
      'Move on the blue tiles, strike inside the red brackets — every swing previews',
      'its hit chance, damage, crit and counterattack before you commit.',
      'Forest and ruins blunt hits · hills stretch ranged fire · deep water punishes',
      'a pushed brute · ember coals burn whoever ends a turn on them.',
      '',
      'Warden guards · Lancer pierces lines · Arbalist pins · Tidecaller surges & mends',
    ];
    lines.forEach((l, i) => g.fillText(l, VIEW_W / 2, 300 + i * 28));
    g.fillStyle = '#17414d';
    roundRect(g, VIEW_W / 2 - 170, 520, 340, 58, 14); g.fill();
    g.strokeStyle = COLORS.teal; g.lineWidth = 2.5; g.stroke();
    g.fillStyle = COLORS.ink; g.font = '900 24px system-ui, sans-serif';
    g.fillText('>  Begin the defence', VIEW_W / 2, 558);
    g.fillStyle = COLORS.faint; g.font = '500 14px system-ui, sans-serif';
    g.fillText('Click or press Enter · keyboard + mouse · works fully offline', VIEW_W / 2, 612);
  } else if (state.screen === 'victory' || state.screen === 'defeat' || state.screen === 'mapclear') {
    const win = state.screen !== 'defeat';
    g.fillStyle = win ? COLORS.gold : COLORS.coral;
    g.font = '900 64px Georgia, serif';
    g.fillText(state.screen === 'victory' ? 'The beacon holds!'
      : state.screen === 'mapclear' ? 'Shore cleared!' : 'The light goes out',
      VIEW_W / 2, 220);
    g.fillStyle = COLORS.ink; g.font = '600 20px system-ui, sans-serif';
    g.fillText(state.screen === 'victory'
      ? 'All three shores are safe. The tideglass lanterns burn till dawn.'
      : state.screen === 'mapclear'
        ? `${state.map.name} is safe. Heroes mend 8 HP and sail on.`
        : 'The raiders snuff the beacon. Regroup and try the shore again.',
      VIEW_W / 2, 272);
    g.fillStyle = COLORS.dim; g.font = '600 18px system-ui, sans-serif';
    g.fillText(`Turns taken ${state.stats.turns}   ·   Raiders defeated ${state.stats.kills}   ·   Heroes down ${state.stats.losses}`,
      VIEW_W / 2, 330);
    const heroes = state.units.filter((u) => u.side === 'hero');
    heroes.forEach((u, i) => {
      const x = VIEW_W / 2 - 330 + i * 175;
      g.fillStyle = CLASSES[u.kind].dark;
      roundRect(g, x, 370, 150, 92, 12); g.fill();
      g.strokeStyle = u.alive ? COLORS.teal : COLORS.coral; g.lineWidth = 2; g.stroke();
      g.fillStyle = COLORS.ink; g.font = '800 17px system-ui, sans-serif';
      g.fillText(u.name, x + 75, 404);
      g.fillStyle = u.alive ? COLORS.good : COLORS.bad;
      g.font = '700 15px system-ui, sans-serif';
      g.fillText(u.alive ? `${u.hp}/${u.maxHp} HP` : 'DOWN', x + 75, 432);
    });
    g.fillStyle = '#17414d';
    roundRect(g, VIEW_W / 2 - 190, 510, 380, 58, 14); g.fill();
    g.strokeStyle = COLORS.teal; g.lineWidth = 2.5; g.stroke();
    g.fillStyle = COLORS.ink; g.font = '900 23px system-ui, sans-serif';
    g.fillText(state.screen === 'mapclear' ? '>  Sail to the next shore'
      : state.screen === 'victory' ? '>  Play again' : '>  Retry this shore',
      VIEW_W / 2, 548);
  } else if (state.screen === 'help') {
    g.fillStyle = COLORS.gold; g.font = '900 44px Georgia, serif';
    g.fillText('How to play', VIEW_W / 2, 130);
    g.fillStyle = COLORS.ink; g.font = '500 18px system-ui, sans-serif';
    const lines = [
      'Each hero may move once and act once per turn, in any order you like.',
      'Blue tiles: where the selected hero can stop. Red brackets: attack range.',
      'Hover a raider for the full damage preview — hit %, damage, crit, counter.',
      'Flanking (an ally beside your target) adds +10 hit and +10 crit.',
      'Abilities [Q]: Shieldwall guard · Piercing Line · Pinning Shot · Surge/Mend.',
      'Undo [U] takes back a move before the hero acts. End turn [E] passes play.',
      'Hover an enemy with nothing selected to see every tile it threatens.',
      'Win by defeating every raider on all three shores. Lose if all heroes fall.',
      '',
      'Keys: Tab next hero · Arrows/WASD cursor · Enter confirm · A attack · Q ability',
      'W wait · U undo · E end turn · Esc cancel · H help · M mute',
    ];
    lines.forEach((l, i) => g.fillText(l, VIEW_W / 2, 196 + i * 34));
    g.fillStyle = COLORS.teal; g.font = '800 20px system-ui, sans-serif';
    g.fillText('Press H or click to return', VIEW_W / 2, 620);
  }
  g.textAlign = 'left';
}
