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
  expect(shopRow(s)).toEqual({ name: 'ร้านเรา', stars: 6, best_level: 5, endless_total: 420, avatar: null, contest_ms: null });
  expect(shopRow({ ...s, shopName: null })).toBeNull();
});

test('shopRow always satisfies the server check stars <= 3 * best_level', () => {
  const r = shopRow({ ...save(), shopName: 'x' })!;
  expect(r.stars).toBeLessThanOrEqual(3 * r.best_level);
});

test('myRankFilter counts the shops strictly ahead', () => {
  expect(myRankFilter('challenge', { stars: 6, best_level: 5, endless_total: 0, contest_ms: null })).toBe('stars.gt.6,and(stars.eq.6,best_level.gt.5)');
  expect(myRankFilter('endless', { stars: 6, best_level: 5, endless_total: 420, contest_ms: null })).toBe('endless_total.gt.420');
});

test('shopRow sends the best All Star time in ms (null before a win)', () => {
  const s = { ...save(), shopName: 'x' };
  expect(shopRow(s)!.contest_ms).toBeNull();
  expect(shopRow({ ...s, contest: { ...s.contest, allStar: { ...s.contest.allStar, wins: 1, bestMs: 1234567.8 } } })!.contest_ms).toBe(1234568);
});

test('myRankFilter(contest) counts shops with a lower time', () => {
  expect(myRankFilter('contest', { stars: 0, best_level: 0, endless_total: 0, contest_ms: 900000 })).toBe('contest_ms.lt.900000');
});

test('the contest board counts only All Star: a normal win alone is never uploaded', () => {
  const base = { ...defaultSave(), shopName: 'ร้านเรา' };
  const normalWin = { ...base, contest: { ...base.contest, wins: 3, bestMs: 400_000 } };
  expect(shopRow(normalWin)?.contest_ms).toBe(null);
  const allStarWin = { ...base, contest: { ...normalWin.contest, allStar: { ...base.contest.allStar, wins: 1, bestMs: 812_345 } } };
  expect(shopRow(allStarWin)?.contest_ms).toBe(812_345);
});
