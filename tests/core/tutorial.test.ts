import { expect, test } from 'vitest';
import { getLevelSpec } from '../../src/core/levels';
import { createRound, tick } from '../../src/core/round';
import { defaultSave, loadSave, SAVE_KEY } from '../../src/core/save';
import { grillPlace } from '../../src/core/stations';
import {
  currentStep, pendingTutorials, practiceTick, seenFromProgress, TUTORIAL_IDS, tutorialRound, TUTORIALS, tutorialsLearned,
} from '../../src/core/tutorial';
import { baseKitchenStats, kitchenStats } from '../../src/core/upgrades';

const store = (v: unknown) => ({ getItem: (k: string) => (k === SAVE_KEY ? JSON.stringify(v) : null) });

test('a new player gets the burger tutorial on level 1', () => {
  expect(pendingTutorials([], getLevelSpec(1), baseKitchenStats())).toEqual(['burger']);
});

test('a new menu item gets its tutorial once', () => {
  expect(pendingTutorials(['burger'], getLevelSpec(4), baseKitchenStats())).toEqual(['fries']);
  expect(pendingTutorials(['burger', 'fries'], getLevelSpec(4), baseKitchenStats())).toEqual([]);
});

test('food comes before new equipment, and special customers once they appear', () => {
  const stats = kitchenStats({ plate2: 1, counter: 1 });
  const seen = ['burger', 'fries', 'soda'];
  expect(pendingTutorials(seen, getLevelSpec(10), stats)).toEqual(['special', 'plate2', 'counter']);
});

test('equipment tutorials only for what was bought', () => {
  const seen = ['burger', 'fries', 'soda', 'pizza', 'icecream', 'special'];
  expect(pendingTutorials(seen, getLevelSpec(20), baseKitchenStats())).toEqual([]);
  const all = kitchenStats({ grillSlots: 1, plate2: 1, soda2: 1, oven2: 1, ice2: 1, counter: 1 });
  expect(pendingTutorials(seen, getLevelSpec(20), all)).toEqual(['grill', 'plate2', 'soda2', 'oven2', 'ice2', 'counter']);
});

test('players who already got past an unlock are not shown it again', () => {
  const seen = seenFromProgress({ stars: { 1: 3, 2: 2, 3: 1, 4: 1 }, upgrades: { plate2: 1 } });
  expect(seen).toEqual(expect.arrayContaining(['burger', 'fries', 'plate2']));
  expect(seen).not.toContain('soda');
  expect(seen).not.toContain('special');
});

test('an old save without the field is migrated; a new one starts empty', () => {
  const old = loadSave(store({ version: 2, coins: 5, stars: { 1: 3, 2: 3, 3: 3, 4: 1 }, upgrades: {} }));
  expect(old.tutorials).toEqual(expect.arrayContaining(['burger', 'fries']));
  expect(defaultSave().tutorials).toEqual([]);
  const kept = loadSave(store({ version: 2, stars: { 4: 1 }, tutorials: ['soda', 'bogus', 7] }));
  expect(kept.tutorials).toEqual(['soda']);
});

test('every tutorial has steps and a known id', () => {
  for (const id of TUTORIAL_IDS) expect(TUTORIALS[id].steps.length).toBeGreaterThan(0);
});

test('burger steps follow the kitchen state', () => {
  const s = tutorialRound('burger', 1, baseKitchenStats(), 1);
  const at = () => currentStep(TUTORIALS.burger, s)?.allow;
  expect(s.slots[0]?.order.items).toEqual([{ kind: 'burger', toppings: ['lettuce'] }]);
  expect(at()).toBe('pattyBox');
  grillPlace(s.grill);
  expect(at()).toBe('grill');
  // cooking in practice never burns, however long the player waits
  practiceTick(s, 999);
  expect(s.grill.slots[0].phase).toBe('needFlip');
});

test('practice keeps the clock, patience and spawns still', () => {
  const s = tutorialRound('fries', 4, baseKitchenStats(), 1);
  const time = s.timeLeft;
  const patience = s.slots[0]!.patienceLeft;
  practiceTick(s, 30);
  expect(s.timeLeft).toBe(time);
  expect(s.slots[0]!.patienceLeft).toBe(patience);
  expect(s.slots.filter(Boolean)).toHaveLength(1);
  // the real tick still runs the clock (sanity check that practice is different)
  tick(s, 1);
  expect(s.timeLeft).toBeLessThan(time);
});

test('the special tutorial shows one impatient and one big-order customer', () => {
  const s = tutorialRound('special', 10, baseKitchenStats(), 1);
  expect(s.slots.map((c) => c?.type ?? null)).toEqual(['impatient', 'bigOrder', null]);
});

test('createRound is unchanged by the tutorial module', () => {
  expect(createRound(1, baseKitchenStats(), 1).slots.every((c) => c === null)).toBe(true);
});

test('fried chicken gets a tutorial at level 21, the second fryer once bought', () => {
  const seen = ['burger', 'fries', 'soda', 'pizza', 'icecream', 'special'];
  expect(pendingTutorials(seen, getLevelSpec(21), kitchenStats({ fryer2: 1 }))).toEqual(['chicken', 'fryer2']);
});

test('the fries tutorial drags potatoes into the fryer; the chicken one drags chicken', () => {
  const fries = TUTORIALS.fries.steps[0];
  expect([fries.at, fries.to, fries.allow]).toEqual(['potato', 'fryer', 'potato']);
  const chicken = TUTORIALS.chicken.steps[0];
  expect([chicken.at, chicken.to, chicken.allow]).toEqual(['chickenTray', 'fryer', 'chickenTray']);
  const s = tutorialRound('chicken', 21, baseKitchenStats(), 1);
  expect(currentStep(TUTORIALS.chicken, s)).toBe(chicken);
  s.fryers[0].phase = 'frying';
  s.fryers[0].food = 'chicken';
  expect(currentStep(TUTORIALS.chicken, s)?.at).toBe('fries');
});

test('the second pizza board gets its own short tutorial', () => {
  const seen = ['burger', 'fries', 'soda', 'pizza', 'icecream', 'special'];
  expect(pendingTutorials(seen, getLevelSpec(16), kitchenStats({ pizza2: 1 }))).toEqual(['pizza2']);
  expect(TUTORIALS.pizza2.steps[0].at).toBe('prep1');
});

test('the sauce tutorial comes before the first fresh-dough level, once, and covers cheese when cheese is there too', () => {
  const before = pendingTutorials(['burger', 'fries', 'soda', 'pizza', 'icecream', 'chicken', 'special'], getLevelSpec(29), baseKitchenStats());
  expect(before).toEqual([]);
  const seen = ['burger', 'fries', 'soda', 'pizza', 'icecream', 'chicken', 'special'];
  expect(pendingTutorials(seen, getLevelSpec(30), baseKitchenStats())).toEqual(['sauce']);
  expect(pendingTutorials([...seen, 'sauce'], getLevelSpec(30), baseKitchenStats())).toEqual([]);
  expect(pendingTutorials([...seen, 'sauce'], getLevelSpec(35), baseKitchenStats())).toEqual(['cheese']);
  expect(tutorialsLearned('sauce', getLevelSpec(30))).toEqual(['sauce']);
  expect(tutorialsLearned('sauce', getLevelSpec(36))).toEqual(['sauce', 'cheese']);
  expect(tutorialsLearned('fries', getLevelSpec(36))).toEqual(['fries']);
});

test('the sauce practice round walks dough, sauce, topping, oven, serve', () => {
  const s = tutorialRound('sauce', 30, baseKitchenStats(), 1, getLevelSpec(30));
  const steps = TUTORIALS.sauce.steps.map((x) => x.allow);
  expect(steps).toEqual(['dough', 'sauce', 'cheese', 'pepperoni', 'prep', 'pizza']);
  expect(currentStep(TUTORIALS.sauce, s)?.allow).toBe('dough');
  s.pizzaPreps[0].hasBase = true;
  expect(currentStep(TUTORIALS.sauce, s)?.allow).toBe('sauce');
  s.pizzaPreps[0].sauce = true;
  expect(currentStep(TUTORIALS.sauce, s)?.allow).toBe('pepperoni'); // no cheese at level 30
});
