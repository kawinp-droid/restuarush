import { expect, test } from 'vitest';
import { endlessSpec } from '../../src/core/endless';
import { getLevelSpec } from '../../src/core/levels';

test('difficulty starts at level 1 with every menu item unlocked so far', () => {
  const s = endlessSpec(0, 20);
  expect(s.level).toBe(1);
  expect(s.menu).toEqual(getLevelSpec(20).menu);
  expect(s.patienceSec).toBe(getLevelSpec(1).patienceSec);
  expect(s.targetCoins).toBe(0);
});

test('one difficulty step every 3 rounds', () => {
  expect(endlessSpec(2, 20).level).toBe(1);
  expect(endlessSpec(3, 20).level).toBe(2);
  expect(endlessSpec(9, 20).level).toBe(4);
});

test('never harder than the highest unlocked challenge level', () => {
  expect(endlessSpec(100, 7).level).toBe(7);
  expect(endlessSpec(1000, 1).level).toBe(1);
});
