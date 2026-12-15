import { H, W } from './layout';

/**
 * The level-map grid shared by the main shop and the branches, and the maths for only keeping
 * the tiles near the viewport alive: past a few hundred levels, drawing (and hit-testing) every
 * unlocked tile is what makes the map scroll stutter on a phone.
 */
export const COLS = 7;
export const CELL = 160;
/** Row pitch in the list's own coordinates. */
export const ROW_H = CELL + 20;
/** Centre of the first row, in list coordinates. */
export const TILE_Y0 = 80 + 90;

/** Centre of a level's tile in list coordinates. */
export function tileXY(level: number): { x: number; y: number } {
  return {
    x: W / 2 + ((level - 1) % COLS - (COLS - 1) / 2) * CELL,
    y: TILE_Y0 + Math.floor((level - 1) / COLS) * ROW_H,
  };
}

/** How far the list can scroll up, and where it starts (latest unlocked level centred). */
export function scrollBounds(shown: number, unlocked: number): { minY: number; startY: number } {
  const rows = Math.ceil(shown / COLS);
  const contentBottom = TILE_Y0 + rows * ROW_H;
  const minY = Math.min(0, H - 60 - contentBottom);
  const centred = H / 2 - (TILE_Y0 + Math.floor((Math.max(1, unlocked) - 1) / COLS) * ROW_H);
  return { minY, startY: Math.max(minY, Math.min(0, centred)) };
}

/**
 * The level numbers whose rows are worth drawing: every row touching the visible span
 * `[viewTop, viewBottom]` (world coordinates), plus one row of margin each side so tiles are
 * already there when a drag brings them in. `listY` is the list container's y.
 */
export function levelWindow(shown: number, listY: number, viewTop: number, viewBottom: number): { first: number; last: number } {
  const totalRows = Math.max(1, Math.ceil(shown / COLS));
  const firstRow = Math.max(0, Math.floor((viewTop - ROW_H - TILE_Y0 - listY) / ROW_H));
  const lastRow = Math.min(totalRows - 1, Math.floor((viewBottom + ROW_H - TILE_Y0 - listY) / ROW_H));
  return { first: firstRow * COLS + 1, last: Math.min(shown, (lastRow + 1) * COLS) };
}
