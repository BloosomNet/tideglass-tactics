// Tideglass Tactics — board geometry, palette and tuning constants.
export const VIEW_W = 1280;
export const VIEW_H = 720;
export const COLS = 11;
export const ROWS = 8;
export const TILE = 63;
export const BOARD_X = 26;
export const BOARD_Y = 104;
export const PANEL_X = 742;

export const COLORS = {
  ink: '#eaf4f2', dim: '#9db8b4', faint: '#6d8a86',
  panel: 'rgba(13,30,38,0.92)', panelEdge: '#2b4a52',
  gold: '#f2c14e', teal: '#3fd0c9', coral: '#ff7a66',
  move: 'rgba(63,208,201,0.34)', moveEdge: '#3fd0c9',
  attack: 'rgba(255,90,76,0.36)', attackEdge: '#ff6a58',
  heal: 'rgba(110,231,160,0.36)', good: '#6ee7a0', bad: '#ff7a66',
};

export const tileCenter = (x, y) => ({
  px: BOARD_X + x * TILE + TILE / 2,
  py: BOARD_Y + y * TILE + TILE / 2,
});
export const inBoard = (x, y) => x >= 0 && y >= 0 && x < COLS && y < ROWS;
export const key = (x, y) => x + ',' + y;
export const manhattan = (a, b) => Math.abs(a.x - b.x) + Math.abs(a.y - b.y);
export const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
