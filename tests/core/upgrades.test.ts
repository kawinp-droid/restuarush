import { expect, test } from 'vitest';
import { isUpgradeVisible, kitchenStats, UPGRADES, upgradeCost } from '../../src/core/upgrades';
import { baseStats } from './helpers';
import { customerPayout } from '../../src/core/economy';
import { getLevelSpec } from '../../src/core/levels';
import { createOrder } from '../../src/core/order';
import { createRound, serve } from '../../src/core/round';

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

test('recipe upgrades add a coin per level to that menu only, before the tip', () => {
  expect(kitchenStats({ recipeBurger: 3 }).recipe).toEqual({ burger: 3 });
  const burger = [{ kind: 'burger' as const, toppings: [] }];
  const plain = customerPayout(burger, 1, 1, 1);
  const bonus = (it: { kind: string }) => (it.kind === 'burger' ? 3 : 0);
  expect(customerPayout(burger, 1, 1, 1, bonus)).toBeGreaterThanOrEqual(plain + 3);
  expect(customerPayout([{ kind: 'fries' }], 1, 1, 1, bonus)).toBe(customerPayout([{ kind: 'fries' }], 1, 1, 1));
});

test('recipe, tip jar and sofa costs', () => {
  const costs = (id: string, n: number) => Array.from({ length: n }, (_, l) => upgradeCost(def(id), l));
  for (const id of ['recipeBurger', 'recipeFries', 'recipeSoda', 'recipePizza', 'recipeIcecream', 'recipeChicken']) {
    expect(costs(id, 5)).toEqual([150, 225, 340, 505, 760]);
    expect(upgradeCost(def(id), 5)).toBeNull();
  }
  expect(costs('tipJar', 3)).toEqual([300, 480, 770]);
  expect(costs('sofa', 3)).toEqual([300, 480, 770]);
  expect(def('recipePizza').requires).toBe('pizza');
  expect(def('recipeBurger').requires).toBe('burger');
});

test('upgrades never move a level target', () => {
  const before = [10, 30, 40].map((l) => getLevelSpec(l).targetCoins);
  kitchenStats({ recipeBurger: 5, recipePizza: 5, tipJar: 3, sofa: 3 });
  expect([10, 30, 40].map((l) => getLevelSpec(l).targetCoins)).toEqual(before);
});

test('the sofa lengthens patience and the tip jar raises tips', () => {
  const base = kitchenStats({});
  expect(kitchenStats({ sofa: 2 }).patienceMult).toBeCloseTo(base.patienceMult + 0.12);
  expect(kitchenStats({ tipJar: 3 }).tipMult).toBeCloseTo(base.tipMult + 0.3);
});

test('a recipe level makes a round customer pay more', () => {
  const run = (levels: Parameters<typeof kitchenStats>[0]) => {
    const s = createRound(5, kitchenStats(levels), 1);
    s.nextSpawnIn = 999;
    s.slots[0] = { id: 1, type: 'normal', order: createOrder([{ kind: 'fries' }]), patienceMax: 10, patienceLeft: 10, tipMult: 1 };
    s.fryers[0].phase = 'ready'; s.fryers[0].food = 'fries'; s.fryers[0].portions = 1;
    serve(s, 0, { kind: 'fries' });
    return s.coins;
  };
  expect(run({ recipeFries: 4 }) - run({})).toBeGreaterThanOrEqual(4);
});

test('soda taps and ice cream taps upgrade up to four at once', () => {
  expect(def('soda2').maxLevel).toBe(3);
  expect(def('ice2').maxLevel).toBe(3);
  const s = kitchenStats({ soda2: 3, ice2: 3 });
  expect(s.sodaCups).toBe(4);
  expect(s.iceMachines).toBe(4);
  expect(createRound(20, s, 1).sodas).toHaveLength(4);
});
