import { expect, test } from 'vitest';
import {
  addProgress, claimable, claimReward, createDailyMissions, dayKey, parseDaily, refreshDaily, type DailyMissions,
} from '../../src/core/missions';
import { createRound, serve } from '../../src/core/round';
import { createCustomer } from '../../src/core/customers';
import { getLevelSpec } from '../../src/core/levels';
import { createRng } from '../../src/core/rng';
import { loadSave, SAVE_KEY } from '../../src/core/save';
import { baseStats } from './helpers';

const FOODS = ['burger', 'fries', 'soda', 'pizza', 'icecream', 'chicken'];

test('the day key is the local calendar date', () => {
  expect(dayKey(new Date(2026, 11, 6, 23, 59))).toBe('2026-12-06');
  expect(dayKey(new Date(2027, 0, 2, 0, 1))).toBe('2027-01-02');
});

test('three different missions a day, the same all day', () => {
  const a = createDailyMissions('2026-12-06', 26);
  expect(a.missions).toHaveLength(3);
  expect(new Set(a.missions.map((m) => m.kind)).size).toBe(3);
  expect(createDailyMissions('2026-12-06', 26)).toEqual(a);
  const days = ['2026-12-07', '2026-12-08', '2026-12-09', '2026-12-10'].map((d) => JSON.stringify(createDailyMissions(d, 26).missions));
  expect(new Set(days).size).toBeGreaterThan(1);
  for (const m of a.missions) {
    expect(m.progress).toBe(0);
    expect(m.claimed).toBe(false);
    expect(m.target).toBeGreaterThanOrEqual(3);
    expect(m.reward).toBeGreaterThan(0);
  }
});

test('food missions only ask for food the player has unlocked', () => {
  for (let d = 1; d <= 28; d++) {
    const day = `2026-02-${String(d).padStart(2, '0')}`;
    const foods = createDailyMissions(day, 3).missions.map((m) => m.kind).filter((k) => FOODS.includes(k));
    expect(foods.every((k) => k === 'burger')).toBe(true);
    const later = createDailyMissions(day, 12).missions.map((m) => m.kind).filter((k) => FOODS.includes(k));
    expect(later.every((k) => ['burger', 'fries', 'soda', 'pizza'].includes(k))).toBe(true);
  }
});

const fixed = (): DailyMissions => ({
  day: '2026-12-06',
  missions: [
    { kind: 'customers', target: 20, reward: 100, progress: 0, claimed: false },
    { kind: 'burger', target: 12, reward: 80, progress: 0, claimed: false },
    { kind: 'rounds', target: 3, reward: 60, progress: 0, claimed: false },
  ],
});

test('a round adds its customers, food and itself, never past the target', () => {
  let d = addProgress(fixed(), { customers: 7, coins: 150, items: { burger: 9, fries: 2 } });
  expect(d.missions.map((m) => m.progress)).toEqual([7, 9, 1]);
  d = addProgress(d, { customers: 30, coins: 0, items: { burger: 9 } });
  expect(d.missions.map((m) => m.progress)).toEqual([20, 12, 2]);
  expect(claimable(d)).toBe(2);
});

test('a finished mission pays once', () => {
  const d = addProgress(fixed(), { customers: 25, coins: 0, items: {} });
  expect(claimReward(d, 1)).toBeNull();
  const got = claimReward(d, 0)!;
  expect(got.coins).toBe(100);
  expect(got.daily.missions[0].claimed).toBe(true);
  expect(claimReward(got.daily, 0)).toBeNull();
  expect(claimable(got.daily)).toBe(0);
});

test('missions keep their progress through the day and start over the next', () => {
  const d = addProgress(fixed(), { customers: 5, coins: 0, items: {} });
  expect(refreshDaily(d, '2026-12-06', 26)).toBe(d);
  const next = refreshDaily(d, '2026-12-07', 26);
  expect(next.day).toBe('2026-12-07');
  expect(next.missions.every((m) => m.progress === 0)).toBe(true);
  expect(refreshDaily(null, '2026-12-07', 26)).toEqual(next);
});

test('a broken saved mission list is dropped', () => {
  expect(parseDaily(fixed())).toEqual(fixed());
  expect(parseDaily(null)).toBeNull();
  expect(parseDaily({ day: '2026-12-06', missions: [{ kind: 'dance', target: 3, reward: 5, progress: 0, claimed: false }] })).toBeNull();
  expect(parseDaily({ day: 7, missions: [] })).toBeNull();
  const over = fixed();
  over.missions[0].progress = 99;
  expect(parseDaily(over)!.missions[0].progress).toBe(20);
});

test('the save keeps the daily missions', () => {
  const raw = JSON.stringify({ version: 2, coins: 5, daily: fixed() });
  expect(loadSave({ getItem: (k) => (k === SAVE_KEY ? raw : null) }).daily).toEqual(fixed());
  expect(loadSave({ getItem: () => null }).daily).toBeNull();
});

test('a round counts the customers it served and what they ate', () => {
  const s = createRound(26, baseStats, 1);
  expect(s.tally).toEqual({ customers: 0, coins: 0, items: {}, regulars: {} });
  const c = createCustomer(99, getLevelSpec(26), createRng(3), 1);
  c.order = { items: [{ kind: 'fries' }, { kind: 'fries' }, { kind: 'soda' }], served: [false, false, false] } as typeof c.order;
  s.slots[0] = c;
  serve(s, 0, { kind: 'fries' });
  expect(s.tally.customers).toBe(0);
  serve(s, 0, { kind: 'fries' });
  serve(s, 0, { kind: 'soda' });
  expect(s.tally.customers).toBe(1);
  expect(s.tally.items).toEqual({ fries: 2, soda: 1 });
  expect(s.tally.coins).toBe(s.coins);
});
