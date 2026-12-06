import { expect, test } from 'vitest';
import { HELPER_DELAY, HELPER_SPOTS, HELPER_WAGE, hireHelper, hiredToday, parseHelpers } from '../../src/core/helpers';
import { createOrder } from '../../src/core/order';
import { createRound, tick } from '../../src/core/round';
import { defaultSave } from '../../src/core/save';
import type { Customer } from '../../src/core/customers';
import type { OrderItem } from '../../src/core/types';
import { baseStats } from './helpers';

const DAY = '2026-12-06';

test('three small stations can have a helper, each with its own daily wage', () => {
  expect(HELPER_SPOTS).toEqual(['soda', 'fries', 'icecream']);
  expect(HELPER_WAGE.soda).toBeLessThan(HELPER_WAGE.icecream);
});

test('hiring pays the wage once and lasts until the day changes', () => {
  const rich = { ...defaultSave(), coins: 500 };
  const a = hireHelper(rich, 'soda', DAY, 20)!;
  expect(a.coins).toBe(500 - HELPER_WAGE.soda);
  expect(hiredToday(a.helpers, DAY)).toEqual(['soda']);
  expect(hireHelper(a, 'soda', DAY, 20)).toBeNull(); // already working today
  const b = hireHelper(a, 'icecream', DAY, 20)!;
  expect(hiredToday(b.helpers, DAY)).toEqual(['soda', 'icecream']);
  expect(hiredToday(b.helpers, '2026-12-07')).toEqual([]); // a new day: hire again
  const c = hireHelper(b, 'fries', '2026-12-07', 20)!;
  expect(hiredToday(c.helpers, '2026-12-07')).toEqual(['fries']);
});

test('no helper for a station not unlocked yet, or without the coins', () => {
  expect(hireHelper({ ...defaultSave(), coins: 500 }, 'icecream', DAY, 10)).toBeNull(); // ice cream comes at level 16
  expect(hireHelper({ ...defaultSave(), coins: 10 }, 'soda', DAY, 20)).toBeNull();
  expect(defaultSave().helpers).toBeNull();
  expect(parseHelpers({ day: DAY, spots: ['soda', 'grill', 'soda'] })).toEqual({ day: DAY, spots: ['soda'] });
  expect(parseHelpers('x')).toBeNull();
});

/** A round at `level` with no new arrivals and the given waiting orders. */
function round(level: number, helpers: ('soda' | 'fries' | 'icecream')[], orders: OrderItem[][] = []) {
  const s = createRound(level, { ...baseStats, iceMachines: 2, fryers: 2 }, 1, { helpers });
  s.nextSpawnIn = 999;
  orders.forEach((items, i) => {
    const c: Customer = { id: 100 + i, type: 'normal', order: createOrder(items), patienceMax: 999, patienceLeft: 999, tipMult: 1 };
    s.slots[i] = c;
  });
  return s;
}
const run = (s: ReturnType<typeof createRound>, sec: number) => { for (let t = 0; t < sec - 1e-9; t += 0.05) tick(s, 0.05); };

test('the soda helper refills an empty cup after a short delay', () => {
  const s = round(10, ['soda']);
  run(s, HELPER_DELAY - 0.2);
  expect(s.sodas[0].phase).toBe('empty');
  run(s, 0.4);
  expect(s.sodas[0].phase).toBe('filling');
  const none = round(10, []);
  run(none, 5);
  expect(none.sodas[0].phase).toBe('empty');
});

test('a helper never works a station that is not on the menu yet', () => {
  const s = round(5, ['soda']);
  run(s, 5);
  expect(s.sodas[0].phase).toBe('empty');
});

test('the fryer helper fries what customers are waiting for', () => {
  const s = round(22, ['fries'], [[{ kind: 'chicken' }], [{ kind: 'fries' }]]);
  run(s, HELPER_DELAY + 0.1);
  expect(s.fryers.map((f) => [f.phase, f.food])).toEqual([['frying', 'chicken'], ['frying', 'fries']]);
});

test('with nothing fried on order the fryers stay free (no fries blocking a later chicken)', () => {
  const s = round(22, ['fries'], [[{ kind: 'chicken' }]]);
  run(s, HELPER_DELAY + 0.1);
  expect(s.fryers.map((f) => f.phase)).toEqual(['frying', 'empty']); // one batch covers the one chicken
  const idle = round(22, ['fries'], [[{ kind: 'soda' }]]);
  run(idle, 5);
  expect(idle.fryers.map((f) => f.phase)).toEqual(['empty', 'empty']);
});

test('the ice cream helper makes the cones customers are waiting for, once each', () => {
  const s = round(20, ['icecream'], [[{ kind: 'icecream', scoops: 2 }]]);
  run(s, 6);
  expect(s.ices.map((m) => m.cone).sort()).toEqual([0, 2]); // one cone of 2, not two
  const idle = round(20, ['icecream'], [[{ kind: 'fries' }]]);
  run(idle, 6);
  expect(idle.ices.map((m) => m.cone)).toEqual([0, 0]); // nobody wants ice cream
});

test('a bigger cone takes the helper longer', () => {
  const one = round(20, ['icecream'], [[{ kind: 'icecream', scoops: 1 }]]);
  const three = round(20, ['icecream'], [[{ kind: 'icecream', scoops: 3 }]]);
  run(one, HELPER_DELAY + 0.1);
  run(three, HELPER_DELAY + 0.1);
  expect(one.ices.some((m) => m.cone === 1)).toBe(true);
  expect(three.ices.every((m) => m.cone === 0)).toBe(true);
  run(three, 2);
  expect(three.ices.some((m) => m.cone === 3)).toBe(true);
});
