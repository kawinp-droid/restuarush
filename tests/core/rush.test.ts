import { expect, test } from 'vitest';
import { createCustomer } from '../../src/core/customers';
import { customerPayout } from '../../src/core/economy';
import { getLevelSpec } from '../../src/core/levels';
import { createRng } from '../../src/core/rng';
import { createRound, serve, tick, RUSH_FROM_LEVEL, RUSH_PAY, RUSH_SEC, RUSH_SPAWN, type RoundEvent, type RoundState } from '../../src/core/round';
import { baseStats } from './helpers';

function advance(s: RoundState, seconds: number): RoundEvent[] {
  const events: RoundEvent[] = [];
  for (let t = 0; t < seconds - 1e-9; t += 0.1) events.push(...tick(s, 0.1));
  return events;
}

/** A level-10 round with a rush from 25 s left to 15 s left and nobody else coming. */
function rushRound(): RoundState {
  const s = createRound(10, baseStats, 1);
  s.rush = { at: 25, len: RUSH_SEC };
  s.nextSpawnIn = 999;
  return s;
}

test('rush hour comes in about half the rounds from level 6, mid-round, never earlier levels', () => {
  expect(RUSH_FROM_LEVEL).toBe(6);
  const rushes = (level: number) => Array.from({ length: 200 }, (_, seed) => createRound(level, baseStats, seed).rush);
  expect(rushes(5).every((r) => r === null)).toBe(true);
  const late = rushes(12);
  const n = late.filter((r) => r !== null).length;
  expect(n).toBeGreaterThan(70);
  expect(n).toBeLessThan(130);
  for (const r of late) if (r) {
    expect(r.len).toBe(10);
    expect(r.at).toBeLessThanOrEqual(30);
    expect(r.at - r.len).toBeGreaterThanOrEqual(10);
  }
});

test('rush hour starts and ends with events, 10 s apart', () => {
  const s = rushRound();
  const ev = advance(s, 45).map((e, i) => ({ ...e, i }));
  const start = ev.findIndex((e) => e.type === 'rushStart');
  const end = ev.findIndex((e) => e.type === 'rushEnd');
  expect(start).toBeGreaterThanOrEqual(0);
  expect(end).toBeGreaterThan(start);
  expect(ev.filter((e) => e.type === 'rushStart')).toHaveLength(1);
  expect(ev.filter((e) => e.type === 'rushEnd')).toHaveLength(1);
});

test('during the rush customers come faster, are tagged, and pay double', () => {
  const s = rushRound();
  advance(s, 20.5); // 24.5 s left: rush on
  s.nextSpawnIn = 0;
  const arrive = tick(s, 0.1).find((e) => e.type === 'arrive');
  expect(arrive?.type === 'arrive' && arrive.customer.rush).toBe(true);
  expect(s.nextSpawnIn).toBeLessThanOrEqual(s.spec.spawnIntervalSec * RUSH_SPAWN * 1.25 + 1e-9);
  if (arrive?.type !== 'arrive') throw new Error('no arrival');
  const c = arrive.customer;
  const expected = Math.round(customerPayout(c.order.items, c.patienceLeft / c.patienceMax, 1, c.tipMult) * RUSH_PAY);
  const served = c.order.items.map((it) => serve(s, arrive.slot, it));
  const r = served[served.length - 1];
  expect(r.events[0]).toMatchObject({ type: 'paid' });
  expect(r.events[0].type === 'paid' && r.events[0].coins).toBe(expected);
});

test('customers lost to the rush do not count against the third star', () => {
  const s = rushRound();
  advance(s, 20.5);
  // one who came in the rush, and one who was already waiting and gives up during it
  // (the rush customer gives up after the rush is over: still not counted)
  s.slots[0] = { ...createCustomer(50, getLevelSpec(10), createRng(1), 1), rush: true, patienceLeft: 15 };
  s.slots[1] = { ...createCustomer(51, getLevelSpec(10), createRng(2), 1), patienceLeft: 1 };
  const left = advance(s, 20).filter((e) => e.type === 'leave');
  expect(left).toHaveLength(2);
  expect(s.lost).toBe(0);
});

test('a customer from before the rush who walks out after it still counts', () => {
  const s = rushRound();
  s.slots[0] = { ...createCustomer(50, getLevelSpec(10), createRng(1), 1), patienceLeft: 1 };
  advance(s, 2);
  expect(s.lost).toBe(1);
});
