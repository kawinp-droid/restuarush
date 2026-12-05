import { expect, test } from 'vitest';
import { isUpgradeVisible, kitchenStats, UPGRADES, upgradeCost } from '../../src/core/upgrades';
import { baseStats } from './helpers';

const def = (id: string) => UPGRADES.find((u) => u.id === id)!;

test('no upgrades gives base stats', () => {
  expect(kitchenStats({})).toEqual(baseStats);
});

test('upgrade effects', () => {
  expect(kitchenStats({ grillSlots: 2 }).grillSlots).toBe(4);
  expect(kitchenStats({ grillSpeed: 2 }).grillCookSec).toBeCloseTo(4 * 0.85 * 0.85);
  expect(kitchenStats({ grillBurn: 3 }).grillBurnSec).toBeCloseTo(9.5);
  expect(kitchenStats({ fryerPortions: 2 }).fryerPortions).toBe(4);
  expect(kitchenStats({ decor: 5 }).patienceMult).toBeCloseTo(1.5);
  expect(kitchenStats({ sign: 2 }).tipMult).toBeCloseTo(1.3);
  expect(kitchenStats({ counter: 1 }).customerSlots).toBe(4);
  expect(kitchenStats({ sodaSpeed: 1 }).sodaFillSec).toBeCloseTo(2.4);
  expect(kitchenStats({ ovenSpeed: 1 }).ovenBakeSec).toBeCloseTo(5.1);
});

test('levels above max are clamped', () => {
  expect(kitchenStats({ grillSlots: 9 }).grillSlots).toBe(4);
});

test('cost grows x1.6 rounded to 5, null when maxed', () => {
  expect(upgradeCost(def('grillSpeed'), 0)).toBe(50);
  expect(upgradeCost(def('grillSpeed'), 1)).toBe(80);
  expect(upgradeCost(def('grillSpeed'), 5)).toBeNull();
});

test('station upgrades hidden until the menu unlocks', () => {
  expect(isUpgradeVisible(def('fryerSpeed'), 3)).toBe(false);
  expect(isUpgradeVisible(def('fryerSpeed'), 4)).toBe(true);
  expect(isUpgradeVisible(def('grillSpeed'), 1)).toBe(true);
  expect(isUpgradeVisible(def('counter'), 6)).toBe(false);
});

test('every upgrade has a Thai name', () => {
  for (const u of UPGRADES) expect(u.nameTh.length).toBeGreaterThan(0);
});
