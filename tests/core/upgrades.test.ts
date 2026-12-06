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


test('grill grows to 4 slots over 2 levels', () => {
  expect(kitchenStats({ grillSlots: 2 }).grillSlots).toBe(4);
  expect(kitchenStats({ grillSlots: 4 }).grillSlots).toBe(4);
  expect(def('grillSlots').maxLevel).toBe(2);
  expect([0, 1, 2].map((l) => upgradeCost(def('grillSlots'), l))).toEqual([150, 240, null]);
});

test('second stations double the station count', () => {
  const s = kitchenStats({ plate2: 1, soda2: 1, oven2: 1, ice2: 1 });
  expect([s.plates, s.sodaCups, s.ovens, s.iceMachines]).toEqual([2, 2, 2, 2]);
  const b = kitchenStats({});
  expect([b.plates, b.sodaCups, b.ovens, b.iceMachines]).toEqual([1, 1, 1, 1]);
});

test('open hours add 10 s per level up to 60 s', () => {
  expect(kitchenStats({}).openSec).toBe(30);
  expect(kitchenStats({ openHours: 3 }).openSec).toBe(60);
  expect(def('openHours').maxLevel).toBe(3);
});

test('second stations show once their menu unlocks', () => {
  expect(isUpgradeVisible(def('oven2'), 10)).toBe(false);
  expect(isUpgradeVisible(def('oven2'), 11)).toBe(true);
  expect(isUpgradeVisible(def('ice2'), 15)).toBe(false);
  expect(isUpgradeVisible(def('ice2'), 16)).toBe(true);
  expect(isUpgradeVisible(def('soda2'), 7)).toBe(true);
  expect(isUpgradeVisible(def('plate2'), 1)).toBe(true);
  expect(isUpgradeVisible(def('openHours'), 1)).toBe(true);
});

test('new upgrade base costs', () => {
  const cost = (id: string) => upgradeCost(def(id), 0);
  expect([cost('plate2'), cost('soda2'), cost('oven2'), cost('ice2'), cost('openHours')]).toEqual([250, 200, 300, 300, 150]);
});

test('plates grow to 4 over 3 levels: 250, 400, 640 coins', () => {
  expect(def('plate2').maxLevel).toBe(3);
  expect(kitchenStats({ plate2: 3 }).plates).toBe(4);
  expect([0, 1, 2, 3].map((l) => upgradeCost(def('plate2'), l))).toEqual([250, 400, 640, null]);
});

test('a second fryer, and portions grow over 3 levels', () => {
  expect(kitchenStats({}).fryers).toBe(1);
  expect(kitchenStats({ fryer2: 1 }).fryers).toBe(2);
  expect(def('fryerPortions').maxLevel).toBe(3);
  expect(kitchenStats({ fryerPortions: 3 }).fryerPortions).toBe(5);
  expect(upgradeCost(def('fryer2'), 0)).toBe(250);
  expect(isUpgradeVisible(def('fryer2'), 3)).toBe(false);
  expect(isUpgradeVisible(def('fryer2'), 4)).toBe(true);
});

test('fryer speed shortens fries and chicken alike', () => {
  const s = kitchenStats({ fryerSpeed: 1 });
  expect(s.fryerSec).toBeCloseTo(5 * 0.85);
  expect(s.chickenSec).toBeCloseTo(8 * 0.85);
});

test('a second pizza board once pizza is unlocked', () => {
  expect(kitchenStats({}).pizzaBoards).toBe(1);
  expect(kitchenStats({ pizza2: 1 }).pizzaBoards).toBe(2);
  expect(kitchenStats({ pizza2: 5 }).pizzaBoards).toBe(2);
  expect(upgradeCost(def('pizza2'), 0)).toBe(200);
  expect(isUpgradeVisible(def('pizza2'), 10)).toBe(false);
  expect(isUpgradeVisible(def('pizza2'), 11)).toBe(true);
});
