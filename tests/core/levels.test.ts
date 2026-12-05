import { expect, test } from 'vitest';
import { getLevelSpec } from '../../src/core/levels';

test('level 1 values', () => {
  expect(getLevelSpec(1)).toMatchObject({
    level: 1, patienceSec: 40, spawnIntervalSec: 9, maxItemsPerOrder: 1, maxToppings: 1,
    menu: ['burger'], specialChance: 0, targetCoins: 30,
  });
});

test('menu unlocks at 4, 7, 11, 16', () => {
  expect(getLevelSpec(3).menu).toEqual(['burger']);
  expect(getLevelSpec(4).menu).toEqual(['burger', 'fries']);
  expect(getLevelSpec(7).menu).toContain('soda');
  expect(getLevelSpec(11).menu).toContain('pizza');
  expect(getLevelSpec(16).menu).toEqual(['burger', 'fries', 'soda', 'pizza', 'icecream']);
});

test('order size and topping steps', () => {
  expect(getLevelSpec(6).maxItemsPerOrder).toBe(1);
  expect(getLevelSpec(7).maxItemsPerOrder).toBe(2);
  expect(getLevelSpec(13).maxItemsPerOrder).toBe(3);
  expect(getLevelSpec(25).maxItemsPerOrder).toBe(4);
  expect(getLevelSpec(3).maxToppings).toBe(2);
  expect(getLevelSpec(6).maxToppings).toBe(3);
});

test('floors on patience and spawn interval', () => {
  expect(getLevelSpec(100).patienceSec).toBe(12);
  // floor 3.5s, x1.75 because level-25+ orders average 2.5 items
  expect(getLevelSpec(100).spawnIntervalSec).toBe(6.13);
});

test('special chance starts at level 10 and caps at 0.35', () => {
  expect(getLevelSpec(9).specialChance).toBe(0);
  expect(getLevelSpec(10).specialChance).toBeCloseTo(0.15);
  expect(getLevelSpec(80).specialChance).toBeCloseTo(0.35);
});

test('target never decreases', () => {
  for (let l = 1; l < 60; l++) expect(getLevelSpec(l + 1).targetCoins).toBeGreaterThanOrEqual(getLevelSpec(l).targetCoins);
});
