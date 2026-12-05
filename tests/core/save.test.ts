import { expect, test } from 'vitest';
import { buyUpgrade, defaultSave, highestUnlockedLevel, loadSave, recordRound, SAVE_KEY, writeSave } from '../../src/core/save';

const store = (v: string | null) => ({ getItem: (k: string) => (k === SAVE_KEY ? v : null) });

test('loadSave returns defaults on garbage', () => {
  expect(loadSave(store('{not json'))).toEqual(defaultSave());
  expect(loadSave(store(null))).toEqual(defaultSave());
  expect(loadSave(store('{"version":99}'))).toEqual(defaultSave());
  expect(loadSave(store('42'))).toEqual(defaultSave());
});

test('bad fields fall back individually', () => {
  const s = loadSave(store(JSON.stringify({ version: 1, coins: 'lots', upgrades: { grillSpeed: 2, bogus: 3 }, stars: { 1: 2, x: 9 }, muted: true })));
  expect(s.coins).toBe(0);
  expect(s.upgrades).toEqual({ grillSpeed: 2 });
  expect(s.stars).toEqual({ 1: 2 });
  expect(s.muted).toBe(true);
});

test('round-trip', () => {
  let saved = '';
  const data = { ...defaultSave(), coins: 123, upgrades: { decor: 1 }, stars: { 1: 3 as const } };
  writeSave({ setItem: (_k, v) => { saved = v; } }, data);
  expect(loadSave(store(saved))).toEqual(data);
});

test('recordRound adds coins and keeps best stars', () => {
  let s = recordRound(defaultSave(), 1, 40, 2);
  s = recordRound(s, 1, 10, 0);
  expect(s.coins).toBe(50);
  expect(s.stars[1]).toBe(2);
});

test('failed round still records coins without stars entry', () => {
  const s = recordRound(defaultSave(), 1, 20, 0);
  expect(s.coins).toBe(20);
  expect(s.stars[1] ?? 0).toBe(0);
});

test('highest unlocked level', () => {
  expect(highestUnlockedLevel(defaultSave())).toBe(1);
  expect(highestUnlockedLevel({ ...defaultSave(), stars: { 1: 2, 2: 1 } })).toBe(3);
  const stars: Record<number, 1> = {};
  for (let l = 1; l <= 15; l++) stars[l] = 1;
  expect(highestUnlockedLevel({ ...defaultSave(), stars }, 10)).toBe(10);
  expect(highestUnlockedLevel({ ...defaultSave(), stars }, null)).toBe(16);
});

test('buyUpgrade spends coins, refuses when poor or maxed', () => {
  expect(buyUpgrade({ ...defaultSave(), coins: 49 }, 'grillSpeed')).toBeNull();
  const s = buyUpgrade({ ...defaultSave(), coins: 60 }, 'grillSpeed')!;
  expect(s.coins).toBe(10);
  expect(s.upgrades.grillSpeed).toBe(1);
  expect(buyUpgrade({ ...defaultSave(), coins: 9999, upgrades: { counter: 1 } }, 'counter')).toBeNull();
});

test('endless mode: level 10 stars unlock level 11', () => {
  expect(highestUnlockedLevel({ ...defaultSave(), stars: { 10: 1 } }, null)).toBe(11);
});
