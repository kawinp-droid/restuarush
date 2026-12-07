import { expect, test } from 'vitest';
import { getLevelSpec } from '../../src/core/levels';
import { answerCall, createRound, plateForPatty, selectPlate, serve, tick, type RoundEvent, type RoundState } from '../../src/core/round';
import { comboMultiplier } from '../../src/core/economy';
import type { OrderItem } from '../../src/core/types';
import { baseStats } from './helpers';

function advance(s: RoundState, seconds: number): RoundEvent[] {
  const events: RoundEvent[] = [];
  for (let t = 0; t < seconds - 1e-9; t += 0.1) events.push(...tick(s, 0.1));
  return events;
}

const firstItem = (s: RoundState, slot: number): OrderItem => s.slots[slot]!.order.items[0];

test('tick clamps dt to 0.1s', () => {
  const s = createRound(1, baseStats, 1);
  tick(s, 30);
  expect(s.timeLeft).toBeCloseTo(44.9);
});

test('first customer arrives after 1 second', () => {
  const s = createRound(1, baseStats, 1);
  expect(advance(s, 0.9).some((e) => e.type === 'arrive')).toBe(false);
  const ev = advance(s, 0.2);
  expect(ev.filter((e) => e.type === 'arrive')).toHaveLength(1);
  expect(s.slots.filter(Boolean)).toHaveLength(1);
});

test('slot count follows stats.customerSlots', () => {
  expect(createRound(1, baseStats, 1).slots).toHaveLength(3);
  expect(createRound(1, { ...baseStats, customerSlots: 4 }, 1).slots).toHaveLength(4);
});

test('customer leaves when patience runs out and combo resets', () => {
  const s = createRound(1, baseStats, 1);
  advance(s, 1.1);
  const slot = s.slots.findIndex(Boolean);
  s.combo = 3;
  s.slots[slot]!.patienceLeft = 0.15;
  const ev = advance(s, 0.2);
  expect(ev).toContainEqual(expect.objectContaining({ type: 'leave', slot }));
  expect(s.slots[slot]).toBeNull();
  expect(s.combo).toBe(0);
});

test('correct serve completes one-item order and pays', () => {
  const s = createRound(1, baseStats, 1);
  advance(s, 1.1);
  const slot = s.slots.findIndex(Boolean);
  const r = serve(s, slot, firstItem(s, slot));
  expect(r.result).toBe('completed');
  expect(r.events[0]).toMatchObject({ type: 'paid', slot, combo: 1 });
  expect(s.slots[slot]).toBeNull();
  expect(s.combo).toBe(1);
  expect(s.coins).toBeGreaterThan(0);
});

test('multi-item order: partial serve is accepted', () => {
  const s = createRound(1, baseStats, 1);
  advance(s, 1.1);
  const slot = s.slots.findIndex(Boolean);
  s.slots[slot]!.order = { items: [{ kind: 'fries' }, { kind: 'soda' }], served: [false, false] };
  expect(serve(s, slot, { kind: 'soda' }).result).toBe('accepted');
  expect(serve(s, slot, { kind: 'fries' }).result).toBe('completed');
});

test('wrong item or empty slot is rejected without changes', () => {
  const s = createRound(1, baseStats, 1);
  advance(s, 1.1);
  const slot = s.slots.findIndex(Boolean);
  const before = JSON.stringify({ slots: s.slots, coins: s.coins, combo: s.combo });
  expect(serve(s, slot, { kind: 'pizza', toppings: ['mushroom'] }).result).toBe('rejected');
  expect(serve(s, 2, firstItem(s, slot)).result).toBe('rejected');
  expect(serve(s, 99, firstItem(s, slot)).result).toBe('rejected');
  expect(JSON.stringify({ slots: s.slots, coins: s.coins, combo: s.combo })).toBe(before);
});

test('third completion in a row uses x1.2 combo', () => {
  const s = createRound(1, baseStats, 1);
  const pays: number[] = [];
  for (let i = 0; i < 3; i++) {
    s.nextSpawnIn = 0;
    advance(s, 0.1);
    const slot = s.slots.findIndex(Boolean);
    s.slots[slot]!.order = { items: [{ kind: 'burger', toppings: [] }], served: [false] };
    s.slots[slot]!.patienceLeft = 1e-6; // no tip; isolates combo
    const r = serve(s, slot, { kind: 'burger', toppings: [] });
    pays.push((r.events[0] as { coins: number }).coins);
  }
  expect(s.combo).toBe(3);
  expect(pays).toEqual([10, Math.round(10 * comboMultiplier(2)), Math.round(10 * comboMultiplier(3))]);
});

test('round ends exactly once after 45 seconds', () => {
  const s = createRound(1, baseStats, 1);
  const ends = advance(s, 46).filter((e) => e.type === 'end');
  expect(ends).toHaveLength(1);
  expect(ends[0]).toMatchObject({ coins: s.coins, stars: 0 });
  expect(s.ended).toBe(true);
  expect(tick(s, 0.1)).toEqual([]);
});

test('serve after end is rejected', () => {
  const s = createRound(1, baseStats, 1);
  advance(s, 44);
  const slot = s.slots.findIndex(Boolean);
  const item = firstItem(s, slot);
  advance(s, 2);
  expect(serve(s, slot, item).result).toBe('rejected');
});

test('spawn waits for a free slot', () => {
  const s = createRound(30, baseStats, 2);
  for (let i = 0; i < 3; i++) { s.nextSpawnIn = 0; advance(s, 0.1); }
  expect(s.slots.every(Boolean)).toBe(true);
  for (const c of s.slots) c!.patienceLeft = 1000;
  s.nextSpawnIn = 0;
  expect(advance(s, 0.5).some((e) => e.type === 'arrive')).toBe(false);
  s.slots[1] = null;
  expect(advance(s, 0.1).some((e) => e.type === 'arrive')).toBe(true);
});

test('stations tick inside round tick', () => {
  const s = createRound(1, baseStats, 1);
  s.grill.slots[0] = { phase: 'side1', t: 0 };
  advance(s, 4.05);
  expect(s.grill.slots[0].phase).toBe('needFlip');
});

test('same seed gives identical event log', () => {
  const log = (seed: number) => JSON.stringify(advance(createRound(12, baseStats, seed), 45));
  expect(log(9)).toBe(log(9));
});

test('level spec is attached', () => {
  expect(createRound(4, baseStats, 1).spec).toEqual(getLevelSpec(4));
});

test('round has phase 2 stations', () => {
  const s = createRound(16, baseStats, 1);
  expect(s.sodas[0].phase).toBe('empty');
  expect(s.ovens[0].phase).toBe('empty');
  expect(s.ices[0].cone).toBe(0);
  expect(s.pizzaPreps[0].hasBase).toBe(false);
  s.sodas[0].phase = 'filling';
  s.sodas[0].t = 0;
  advance(s, 3.05);
  expect(s.sodas[0].phase).toBe('full');
});

test('doubled stations each get their own state and all tick', () => {
  const s = createRound(16, { ...baseStats, plates: 2, sodaCups: 2, ovens: 2, iceMachines: 2 }, 1);
  expect([s.plates.length, s.sodas.length, s.ovens.length, s.ices.length]).toEqual([2, 2, 2, 2]);
  expect(s.activePlate).toBe(0);
  s.sodas[1].phase = 'filling';
  advance(s, 3.05);
  expect(s.sodas[1].phase).toBe('full');
  expect(s.sodas[0].phase).toBe('empty');
});

test('selectPlate only accepts existing plates', () => {
  const s = createRound(1, { ...baseStats, plates: 2 }, 1);
  expect(selectPlate(s, 1)).toBe(true);
  expect(s.activePlate).toBe(1);
  expect(selectPlate(s, 2)).toBe(false);
  expect(selectPlate(s, -1)).toBe(false);
  expect(s.activePlate).toBe(1);
});

test('custom length, unscored round ends with 0 stars', () => {
  const s = createRound(1, baseStats, 1, { seconds: 30, scored: false });
  expect(s.roundSec).toBe(30);
  s.coins = 99999;
  const ends = advance(s, 31).filter((e) => e.type === 'end');
  expect(ends).toHaveLength(1);
  expect(ends[0]).toMatchObject({ stars: 0 });
});

test('a customer walking out is counted as lost, and costs the third star', () => {
  const s = createRound(1, baseStats, 1, { seconds: 120 });
  s.nextSpawnIn = 0;
  const left = advance(s, 119.9).filter((e) => e.type === 'leave');
  expect(left.length).toBeGreaterThan(0);
  expect(s.lost).toBe(left.length);
  s.coins = s.spec.targetCoins * 2;
  expect(advance(s, 0.2).find((e) => e.type === 'end')).toMatchObject({ stars: 2 });
});

test('with no one lost and 1.5x the target, the round ends with three stars', () => {
  const s = createRound(1, baseStats, 1, { seconds: 1 });
  s.nextSpawnIn = 999;
  s.coins = Math.ceil(s.spec.targetCoins * 1.5);
  expect(advance(s, 1.1).find((e) => e.type === 'end')).toMatchObject({ stars: 3 });
});

test('a custom spec replaces the level spec', () => {
  const spec = { ...getLevelSpec(5), targetCoins: 0 };
  expect(createRound(1, baseStats, 1, { spec }).spec).toEqual(spec);
});

test('a grilled patty goes to the selected plate, else the other free one', () => {
  const s = createRound(1, { ...baseStats, plates: 2 }, 1);
  expect(plateForPatty(s)).toBe(0);
  s.plates[0].patty = true;
  expect(plateForPatty(s)).toBe(1);
  s.plates[1].patty = true;
  expect(plateForPatty(s)).toBe(-1);
  s.plates[0].patty = false;
  selectPlate(s, 1);
  expect(plateForPatty(s)).toBe(0);
});

test('a round has one fryer per owned fryer', () => {
  expect(createRound(21, { ...baseStats, fryers: 2 }, 1).fryers).toHaveLength(2);
  expect(createRound(1, baseStats, 1).fryers).toHaveLength(1);
});

test('each pizza board has its own prep', () => {
  const s = createRound(16, { ...baseStats, pizzaBoards: 2 }, 1);
  expect(s.pizzaPreps.length).toBe(2);
  s.pizzaPreps[1].hasBase = true;
  expect(s.pizzaPreps[0].hasBase).toBe(false);
  expect(createRound(16, baseStats, 1).pizzaPreps.length).toBe(1);
});

test('balance: with no upgrades, serving every order the moment it comes reaches two stars', () => {
  for (const level of [5, 12, 25, 45]) { // boss levels: tests/core/boss.test.ts
    let total = 0;
    for (let seed = 1; seed <= 10; seed++) {
      const s = createRound(level, baseStats, seed);
      while (!s.ended) {
        const events = tick(s, 0.1);
        if (events.some((e) => e.type === 'call')) events.push(...answerCall(s));
        for (const e of events) if (e.type === 'arrive') for (const it of [...e.customer.order.items]) serve(s, e.slot, it);
      }
      total += s.coins / s.spec.targetCoins;
    }
    expect(total / 10, `level ${level}`).toBeGreaterThanOrEqual(1.5);
  }
});
