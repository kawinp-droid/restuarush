import { expect, test } from 'vitest';
import { COLS, levelWindow, ROW_H, scrollBounds, TILE_Y0, tileXY } from '../../src/view/levelGrid';

test('tiles sit on the seven-column grid', () => {
  expect(tileXY(1)).toEqual({ x: 160, y: TILE_Y0 });
  expect(tileXY(7).x).toBe(1120);
  expect(tileXY(8)).toEqual({ x: 160, y: TILE_Y0 + ROW_H });
  expect(tileXY(COLS + 1).y).toBe(TILE_Y0 + ROW_H);
});

test('the window at the top of a 500-level save is only the first rows, not 501 levels', () => {
  const w = levelWindow(501, 0, 0, 720);
  expect(w.first).toBe(1);
  expect(w.last).toBeLessThanOrEqual(42);
  expect(w.last - w.first + 1).toBeLessThanOrEqual(COLS * 6);
});

test('the window follows the scroll offset to the unlocked level, within bounds', () => {
  const { minY, startY } = scrollBounds(501, 171);
  expect(startY).toBeGreaterThanOrEqual(minY);
  expect(startY).toBeLessThanOrEqual(0);
  const w = levelWindow(501, startY, 0, 720);
  expect(w.first).toBeLessThanOrEqual(171);
  expect(w.last).toBeGreaterThanOrEqual(171);
  const bottom = levelWindow(501, minY, 0, 720);
  expect(bottom.last).toBe(501);
  const top = levelWindow(501, 0, 0, 720);
  expect(top.first).toBe(1);
});

test('a short save windows everything and cannot scroll', () => {
  const { minY, startY } = scrollBounds(5, 4);
  expect(levelWindow(5, startY, 0, 720)).toEqual({ first: 1, last: 5 });
  expect(minY).toBeLessThanOrEqual(0);
});
