import { expect, test } from 'vitest';
import { defaultSave } from '../../src/core/save';
import { bestLevel, myRankFilter, shopRow, totalStars } from '../../src/net/rankingRows';

const save = () => ({ ...defaultSave(), stars: { 1: 3, 2: 2, 3: 0, 5: 1 } as Record<number, 0 | 1 | 2 | 3> });

test('totalStars sums every level', () => {
  expect(totalStars(save())).toBe(6);
  expect(totalStars(defaultSave())).toBe(0);
});

test('bestLevel is the highest level with at least one star', () => {
  expect(bestLevel(save())).toBe(5);
  expect(bestLevel({ ...defaultSave(), stars: { 4: 0 } })).toBe(0);
  expect(bestLevel(defaultSave())).toBe(0);
});

test('shopRow sends name, stars, best level and endless total; no name, no row', () => {
  const s = { ...save(), shopName: 'ร้านเรา', endless: { rounds: 3, totalEarned: 420, bestRound: 200 } };
  expect(shopRow(s)).toEqual({ name: 'ร้านเรา', stars: 6, best_level: 5, endless_total: 420, avatar: null });
  expect(shopRow({ ...s, shopName: null })).toBeNull();
});

test('shopRow always satisfies the server check stars <= 3 * best_level', () => {
  const r = shopRow({ ...save(), shopName: 'x' })!;
  expect(r.stars).toBeLessThanOrEqual(3 * r.best_level);
});

test('myRankFilter counts the shops strictly ahead', () => {
  expect(myRankFilter('challenge', { stars: 6, best_level: 5, endless_total: 0 })).toBe('stars.gt.6,and(stars.eq.6,best_level.gt.5)');
  expect(myRankFilter('endless', { stars: 6, best_level: 5, endless_total: 420 })).toBe('endless_total.gt.420');
});
