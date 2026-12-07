import { expect, test } from 'vitest';
import {
  HELPER_DELAY, HELPER_SPOTS, HELPER_WAGE, helperDelay, helperUpgradeCost, hireHelper, hiredToday, parseHelperLevels, parseHelpers,
  SERVER_WALK_SEC, serverWalkSec, togglePause, upgradeHelper, workingToday,
  energyLeft, onLeave, parseHelperEnergy, spendEnergy, staminaMax, STAMINA_BASE, TIRED_SLOW,
} from '../../src/core/helpers';
import { createOrder } from '../../src/core/order';
import { createRound, tick, type RoundEvent } from '../../src/core/round';
import { defaultSave } from '../../src/core/save';
import type { Customer } from '../../src/core/customers';
import type { OrderItem } from '../../src/core/types';
import { baseStats } from './helpers';

const DAY = '2026-12-06';
type Spot = (typeof HELPER_SPOTS)[number];

test('three helpers: drinks and ice cream, the fryer, and a server; the server costs most, the fryer more than drinks', () => {
  expect(HELPER_SPOTS).toEqual(['drinks', 'fries', 'server']);
  expect(HELPER_WAGE.fries).toBeGreaterThan(HELPER_WAGE.drinks);
  expect(HELPER_WAGE.server).toBeGreaterThan(HELPER_WAGE.fries);
});

test('hiring pays the wage once and lasts until the day changes', () => {
  const rich = { ...defaultSave(), coins: 1000 };
  const a = hireHelper(rich, 'drinks', DAY, 20)!;
  expect(a.coins).toBe(1000 - HELPER_WAGE.drinks);
  expect(hiredToday(a.helpers, DAY)).toEqual(['drinks']);
  expect(hireHelper(a, 'drinks', DAY, 20)).toBeNull(); // already working today
  const b = hireHelper(a, 'server', DAY, 20)!;
  expect(hiredToday(b.helpers, DAY)).toEqual(['drinks', 'server']);
  expect(hiredToday(b.helpers, '2026-12-07')).toEqual([]); // a new day: hire again
});

test('no helper before its station opens, or without the coins', () => {
  expect(hireHelper({ ...defaultSave(), coins: 1000 }, 'drinks', DAY, 6)).toBeNull(); // drinks come at level 7
  expect(hireHelper({ ...defaultSave(), coins: 10 }, 'fries', DAY, 20)).toBeNull();
  expect(defaultSave().helpers).toBeNull();
  expect(parseHelpers({ day: DAY, spots: ['drinks', 'soda', 'drinks'] })).toEqual({ day: DAY, spots: ['drinks'], paused: [] });
  expect(parseHelpers('x')).toBeNull();
});

/** A round at `level` with no new arrivals and the given waiting orders. */
function round(level: number, helpers: Spot[], orders: OrderItem[][] = []) {
  const s = createRound(level, { ...baseStats, iceMachines: 2, fryers: 2 }, 1, { helpers: helpers.map((spot) => ({ spot, level: 0 })) });
  s.nextSpawnIn = 999;
  orders.forEach((items, i) => {
    const c: Customer = { id: 100 + i, type: 'normal', order: createOrder(items), patienceMax: 999, patienceLeft: 999, tipMult: 1 };
    s.slots[i] = c;
  });
  return s;
}
const run = (s: ReturnType<typeof createRound>, sec: number): RoundEvent[] => {
  const out: RoundEvent[] = [];
  for (let t = 0; t < sec - 1e-9; t += 0.05) out.push(...tick(s, 0.05));
  return out;
};

test('the drinks helper refills an empty cup after a short delay', () => {
  const s = round(10, ['drinks']);
  run(s, HELPER_DELAY - 0.2);
  expect(s.sodas[0].phase).toBe('empty');
  run(s, 0.4);
  expect(s.sodas[0].phase).toBe('filling');
  const none = round(10, []);
  run(none, 5);
  expect(none.sodas[0].phase).toBe('empty');
});

test('the drinks helper also makes the cones customers are waiting for, once each', () => {
  const s = round(20, ['drinks'], [[{ kind: 'icecream', scoops: 2 }]]);
  run(s, 8);
  expect(s.ices.map((m) => m.cone).sort()).toEqual([0, 2]);
  const idle = round(20, ['drinks'], [[{ kind: 'fries' }]]);
  run(idle, 8);
  expect(idle.ices.map((m) => m.cone)).toEqual([0, 0]);
});

test('a helper never works a station that is not on the menu yet', () => {
  const s = round(5, ['drinks']);
  run(s, 5);
  expect(s.sodas[0].phase).toBe('empty');
});

test('the fryer helper fries what customers are waiting for', () => {
  const s = round(22, ['fries'], [[{ kind: 'chicken' }], [{ kind: 'fries' }]]);
  run(s, HELPER_DELAY + 0.1);
  expect(s.fryers.map((f) => [f.phase, f.food])).toEqual([['frying', 'chicken'], ['frying', 'fries']]);
  const idle = round(22, ['fries'], [[{ kind: 'soda' }]]);
  run(idle, 5);
  expect(idle.fryers.map((f) => f.phase)).toEqual(['empty', 'empty']);
});

test('the server carries a ready drink to the customer who wants it', () => {
  const s = round(10, ['server'], [[{ kind: 'soda' }, { kind: 'fries' }]]);
  s.sodas[0].phase = 'full';
  run(s, HELPER_DELAY + 0.1);
  expect(s.sodas[0].phase).toBe('empty'); // picked up
  expect(s.helpers[0].carry).toMatchObject({ item: { kind: 'soda' }, slot: 0, from: 'soda' });
  run(s, SERVER_WALK_SEC);
  expect(s.slots[0]!.order.served).toEqual([true, false]);
  expect(s.helpers[0].carry).toBeNull();
});

test('a delivery by the server can finish an order and get it paid', () => {
  const s = round(10, ['server'], [[{ kind: 'fries' }]]);
  s.fryers[0].phase = 'ready';
  s.fryers[0].portions = 2;
  s.fryers[0].food = 'fries';
  const events = run(s, HELPER_DELAY + SERVER_WALK_SEC + 0.2);
  expect(events.some((e) => e.type === 'paid' && e.slot === 0)).toBe(true);
  expect(events.some((e) => e.type === 'served' && e.slot === 0)).toBe(true);
  expect(s.coins).toBeGreaterThan(0);
  expect(s.fryers[0].portions).toBe(1); // only what was needed
});

test('the server goes to the customer closest to walking out first', () => {
  const s = round(10, ['server'], [[{ kind: 'soda' }], [{ kind: 'soda' }]]);
  s.slots[1]!.patienceLeft = 100;
  s.sodas[0].phase = 'full';
  run(s, HELPER_DELAY + 0.1);
  expect(s.helpers[0].carry?.slot).toBe(1);
});

test('the server carries a pizza resting on a board', () => {
  const s = round(20, ['server'], [[{ kind: 'pizza', toppings: ['pepperoni'] }]]);
  Object.assign(s.pizzaPreps[0], { hasBase: true, baked: true, toppings: ['pepperoni'] });
  const events = run(s, HELPER_DELAY + SERVER_WALK_SEC + 0.2);
  expect(events.some((e) => e.type === 'paid' && e.slot === 0)).toBe(true);
  expect(s.pizzaPreps[0].hasBase).toBe(false);
});

test('the server leaves burgers, and anything nobody ordered, where they are', () => {
  const s = round(20, ['server'], [[{ kind: 'burger', toppings: [] }]]);
  s.plates[0].bun = true;
  s.plates[0].patty = true; // a finished plain burger the customer wants
  s.sodas[0].phase = 'full'; // nobody wants a drink
  run(s, 5);
  expect(s.sodas[0].phase).toBe('full');
  expect(s.helpers[0].carry).toBeNull();
  expect(s.slots[0]!.order.served).toEqual([false]);
});

test('if the customer left on the way, the server gives it to someone else who wants it', () => {
  const s = round(10, ['server'], [[{ kind: 'soda' }], [{ kind: 'soda' }]]);
  s.slots[0]!.patienceLeft = 50;
  s.sodas[0].phase = 'full';
  run(s, HELPER_DELAY + 0.1);
  expect(s.helpers[0].carry?.slot).toBe(0);
  const other = s.slots[1]!;
  s.slots[0] = null; // walked out
  const events = run(s, SERVER_WALK_SEC);
  expect(other.order.served).toEqual([true]);
  expect(events).toContainEqual({ type: 'served', slot: 1 });
});

test('each helper counts the work it did this round, for the result screen', () => {
  const s = round(22, ['drinks', 'fries', 'server'], [[{ kind: 'soda' }], [{ kind: 'chicken' }]]);
  expect(s.helpers.map((h) => h.done)).toEqual([0, 0, 0]);
  run(s, 25);
  const done = Object.fromEntries(s.helpers.map((h) => [h.spot, h.done]));
  expect(done.drinks).toBeGreaterThanOrEqual(1); // cups filled
  expect(done.fries).toBe(1); // the one chicken asked for
  expect(done.server).toBe(2); // the drink and the chicken, carried out
});

test('paused helpers stay hired but do not work today', () => {
  const hired = hireHelper({ ...defaultSave(), coins: 1000 }, 'drinks', DAY, 20)!;
  const paused = togglePause(hired, 'drinks', DAY);
  expect(workingToday(paused.helpers, DAY)).toEqual([]);
  expect(hiredToday(paused.helpers, DAY)).toEqual(['drinks']);
  expect(workingToday(togglePause(paused, 'drinks', DAY).helpers, DAY)).toEqual(['drinks']);
  expect(togglePause(hired, 'server', DAY)).toBe(hired); // not hired: nothing to pause
  expect(workingToday(paused.helpers, '2026-12-07')).toEqual([]);
  // hiring someone else keeps the pause; a new day starts with nobody paused
  const more = hireHelper(paused, 'fries', DAY, 20)!;
  expect(workingToday(more.helpers, DAY)).toEqual(['fries']);
  const tomorrow = hireHelper(more, 'drinks', '2026-12-07', 20)!;
  expect(tomorrow.helpers).toEqual({ day: '2026-12-07', spots: ['drinks'], paused: [] });
});

test('helper levels speed the work up and cost more each level', () => {
  expect(helperDelay(0)).toBe(1.5);
  expect(helperDelay(10)).toBeCloseTo(0.3);
  expect(serverWalkSec(0)).toBe(SERVER_WALK_SEC);
  expect(serverWalkSec(10)).toBeCloseTo(0.6);
  expect(helperUpgradeCost(0)).toBe(150);
  expect(helperUpgradeCost(9)).toBe(1590);
  expect(helperUpgradeCost(10)).toBeNull();
  const save = { ...defaultSave(), coins: 1000 };
  const up = upgradeHelper(save, 'server', 20)!;
  expect(up.coins).toBe(850);
  expect(up.helperLevels.server).toBe(1);
  expect(upgradeHelper({ ...save, coins: 100 }, 'server', 20)).toBeNull();
  expect(upgradeHelper({ ...save, helperLevels: { server: 10 } }, 'server', 20)).toBeNull();
  expect(upgradeHelper(save, 'server', 9)).toBeNull(); // the server comes at level 10
});

test('a levelled helper starts sooner', () => {
  const s = createRound(10, baseStats, 1, { helpers: [{ spot: 'drinks', level: 10 }] });
  s.nextSpawnIn = 999;
  run(s, 0.4);
  expect(s.sodas[0].phase).toBe('filling');
});

test('parseHelpers keeps paused spots only among the hired ones, and old saves load with none paused', () => {
  expect(parseHelpers({ day: DAY, spots: ['drinks'], paused: ['drinks', 'server', 'x'] })).toEqual({ day: DAY, spots: ['drinks'], paused: ['drinks'] });
  expect(parseHelpers({ day: DAY, spots: ['fries'] })).toEqual({ day: DAY, spots: ['fries'], paused: [] });
  expect(parseHelperLevels({ drinks: 3, server: 99, fries: -2, x: 4 })).toEqual({ drinks: 3, server: 10, fries: 0 });
  expect(parseHelperLevels(null)).toEqual({});
  expect(defaultSave().helperLevels).toEqual({});
});

test('the fryer helper does not fry again while what is ready or frying covers the orders', () => {
  // two customers want fries; one batch is ready with enough portions
  const ready = round(22, ['fries'], [[{ kind: 'fries' }], [{ kind: 'fries' }]]);
  Object.assign(ready.fryers[0], { phase: 'ready', food: 'fries', portions: 2, t: 0 });
  run(ready, 6);
  expect(ready.fryers[1].phase).toBe('empty');
  // one customer wants fries; the player already put a batch in
  const frying = round(22, ['fries'], [[{ kind: 'fries' }]]);
  Object.assign(frying.fryers[0], { phase: 'frying', food: 'fries', portions: 0, t: 0 });
  run(frying, HELPER_DELAY + 0.5);
  expect(frying.fryers[1].phase).toBe('empty');
  // a customer wants fries and chicken; fries are ready: only the chicken goes in
  const mixed = round(22, ['fries'], [[{ kind: 'fries' }, { kind: 'chicken' }]]);
  Object.assign(mixed.fryers[0], { phase: 'ready', food: 'fries', portions: 1, t: 0 });
  run(mixed, HELPER_DELAY + 0.5);
  expect(mixed.fryers[1].phase).toBe('frying');
  expect(mixed.fryers[1].food).toBe('chicken');
});

test('fries the server is already carrying out count as covered', () => {
  const s = round(22, ['fries', 'server'], [[{ kind: 'fries' }]]);
  Object.assign(s.fryers[0], { phase: 'ready', food: 'fries', portions: 1, t: 0 });
  // long enough for the server to pick the fries up and for the fryer helper to look again
  run(s, HELPER_DELAY * 2 + 0.5);
  expect(s.fryers.map((f) => f.phase)).toEqual(['empty', 'empty']);
});

test('stamina: about two rounds of work, more for each helper level', () => {
  expect(STAMINA_BASE).toEqual({ drinks: 18, fries: 10, server: 24 });
  expect(staminaMax('drinks', 0)).toBe(18);
  expect(staminaMax('drinks', 10)).toBe(36);
  expect(staminaMax('fries', 5)).toBe(15);
});

test('each job a helper does uses stamina; running out means a round off next time', () => {
  const after1 = spendEnergy({}, [{ spot: 'fries', done: 6 }], {});
  expect(energyLeft(after1, 'fries', 0)).toBe(4);
  expect(onLeave(after1, 'fries')).toBe(false);
  const after2 = spendEnergy(after1, [{ spot: 'fries', done: 5 }], {});
  expect(energyLeft(after2, 'fries', 0)).toBe(0);
  expect(onLeave(after2, 'fries')).toBe(true);
});

test('a round a helper does not work (on leave, told to rest or not hired) brings them back full', () => {
  const tired = spendEnergy({}, [{ spot: 'server', done: 30 }, { spot: 'drinks', done: 5 }], {});
  expect(onLeave(tired, 'server')).toBe(true);
  const rested = spendEnergy(tired, [{ spot: 'drinks', done: 1 }], {});
  expect(onLeave(rested, 'server')).toBe(false);
  expect(energyLeft(rested, 'server', 0)).toBe(24);
  expect(energyLeft(rested, 'drinks', 0)).toBe(12);
});

test('a levelled helper has more stamina left from the same work', () => {
  const e = spendEnergy({}, [{ spot: 'fries', done: 10 }], { fries: 5 });
  expect(onLeave(e, 'fries')).toBe(false);
  expect(energyLeft(e, 'fries', 5)).toBe(5);
});

test('a helper out of stamina keeps working, only slower', () => {
  const s = createRound(10, baseStats, 1, { helpers: [{ spot: 'drinks', level: 0, energy: 0 }] });
  s.nextSpawnIn = 999;
  run(s, HELPER_DELAY + 0.2);
  expect(s.sodas[0].phase).toBe('empty'); // a fresh helper would have filled it by now
  run(s, HELPER_DELAY * (TIRED_SLOW - 1));
  expect(s.sodas[0].phase).not.toBe('empty');
  expect(TIRED_SLOW).toBe(2.5);
});

test('a tired server walks slower too', () => {
  const s = createRound(10, baseStats, 1, { helpers: [{ spot: 'server', level: 0, energy: 0 }] });
  run(s, 0.1);
  expect(s.helpers[0].walkSec).toBeCloseTo(SERVER_WALK_SEC * TIRED_SLOW);
});

test('parseHelperEnergy keeps known helpers with sane numbers; old saves start everyone full', () => {
  expect(parseHelperEnergy({ fries: { used: 4, leave: false }, cook: { used: 1 }, server: { used: -3, leave: 'x' } })).toEqual({ fries: { used: 4, leave: false }, server: { used: 0, leave: false } });
  expect(parseHelperEnergy(undefined)).toEqual({});
  expect(defaultSave().helperEnergy).toEqual({});
});
