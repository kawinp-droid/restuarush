import { expect, test } from 'vitest';
import { BOSS_PAY, BOSS_SECONDS, bossCourses, bossKind } from '../../src/core/boss';
import { createOrder } from '../../src/core/order';
import { answerCall, createRound, rushOn, serve, tick, type RoundEvent, type RoundState } from '../../src/core/round';
import { getLevelSpec } from '../../src/core/levels';
import type { Customer } from '../../src/core/customers';
import { baseStats } from './helpers';
import { playLikeAHuman } from './bossHuman';

const run = (s: RoundState, sec: number): RoundEvent[] => {
  const out: RoundEvent[] = [];
  for (let t = 0; t < sec - 1e-9; t += 0.05) out.push(...tick(s, 0.05));
  return out;
};
const bossOf = (s: RoundState) => s.slots[s.boss!.slot]!;
const feed = (s: RoundState) => {
  const c = bossOf(s);
  const out: RoundEvent[] = [];
  for (const it of [...c.order.items]) out.push(...serve(s, s.boss!.slot, it).events);
  return out;
};

test('a boss every ten levels, four of them in turn', () => {
  expect([10, 20, 30, 40, 50, 80, 90].map(bossKind)).toEqual(['sumo', 'eater', 'influencer', 'rival', 'sumo', 'rival', 'sumo']);
  expect([1, 9, 15, 25].map(bossKind)).toEqual([null, null, null, null]);
  expect(bossCourses('sumo', 50)).toBe(bossCourses('sumo', 10) + 1); // harder the second time round
});

test('a boss level is a longer round with the boss and no rush hour or critic; open-shop rounds have no boss', () => {
  for (let seed = 1; seed <= 20; seed++) {
    const s = createRound(40, baseStats, seed);
    expect(s.timeLeft).toBe(BOSS_SECONDS);
    expect(s.boss?.kind).toBe('rival');
    expect(s.rush).toBeNull();
    expect(s.critic).toBeNull();
  }
  expect(createRound(20, baseStats, 1, { scored: false }).boss).toBeNull();
});

test('the boss walks in first, to the middle of the counter; the sumo orders two burgers (up to two veg each) at a time', () => {
  const s = createRound(10, baseStats, 3);
  const ev = run(s, 1.1);
  const arrive = ev.find((e) => e.type === 'arrive');
  expect(arrive && arrive.type === 'arrive' && arrive.customer.type).toBe('boss');
  expect(s.boss!.slot).toBe(Math.floor(s.slots.length / 2));
  const c = bossOf(s);
  expect(c.order.items).toHaveLength(2);
  for (const it of c.order.items) expect(it.kind === 'burger' && it.toppings.length).toBe(Math.min(2, getLevelSpec(10).maxToppings));
});

test('a finished course pays double and fills the boss up; the next course comes with fresh patience', () => {
  const s = createRound(10, baseStats, 3);
  run(s, 1.1);
  const c = bossOf(s);
  run(s, 3);
  const before = s.boss!.left;
  const ev = feed(s);
  const course = ev.find((e) => e.type === 'bossCourse');
  expect(course).toBeDefined();
  expect(course && course.type === 'bossCourse' && course.coins).toBeGreaterThan(0);
  expect(s.coins).toBe(course && course.type === 'bossCourse' ? course.coins : -1);
  expect(s.boss!.left).toBe(before - 1);
  expect(bossOf(s)).toBe(c); // still at the counter
  expect(c.order.served.some(Boolean)).toBe(false);
  expect(c.patienceLeft).toBe(c.patienceMax);
  expect(BOSS_PAY).toBe(2);
});

test('the last course makes the boss full: a bonus, and the spot opens up', () => {
  const s = createRound(10, baseStats, 3);
  run(s, 1.1);
  const slot = s.boss!.slot;
  let ev: RoundEvent[] = [];
  while (s.boss!.phase === 'here') ev = feed(s);
  expect(s.boss!.phase).toBe('full');
  expect(ev.some((e) => e.type === 'bossFull')).toBe(true);
  expect(s.slots[slot]).toBeNull();
});

test('a course that takes too long makes the boss hungrier again (never past where it started); he stays', () => {
  const s = createRound(10, baseStats, 3);
  run(s, 1.1);
  feed(s);
  const c = bossOf(s);
  const left = s.boss!.left;
  const ev = run(s, c.patienceMax + 0.2);
  expect(ev.some((e) => e.type === 'bossHungry')).toBe(true);
  expect(s.boss!.left).toBe(left + 1);
  expect(bossOf(s)).toBe(c);
  expect(s.lost).toBe(0);
  const fresh = createRound(10, baseStats, 3);
  run(fresh, 1.1);
  run(fresh, bossOf(fresh).patienceMax + 0.2);
  expect(fresh.boss!.left).toBe(fresh.boss!.total);
});

test('the eater orders one dish at a time and wants it quickly', () => {
  const s = createRound(20, baseStats, 5);
  run(s, 1.1);
  const c = bossOf(s);
  expect(c.order.items).toHaveLength(1);
  expect(c.patienceMax).toBeLessThan(getLevelSpec(20).patienceSec);
});

test('the rival chef takes a customer away when his dish is late', () => {
  const s = createRound(40, baseStats, 7);
  run(s, 1.1);
  s.nextSpawnIn = 999;
  const other = s.slots.findIndex((x) => x === null);
  const guest: Customer = { id: 500, type: 'normal', order: createOrder([{ kind: 'soda' }]), patienceMax: 999, patienceLeft: 999, tipMult: 1 };
  s.slots[other] = guest;
  const ev = run(s, bossOf(s).patienceMax + 0.2);
  expect(ev.some((e) => e.type === 'leave' && e.customerId === 500)).toBe(true);
  expect(s.lost).toBe(1);
  expect(s.boss!.left).toBe(s.boss!.total); // he just takes the customer
});

test('each course the influencer eats brings a short rush of fans', () => {
  const s = createRound(30, baseStats, 2);
  run(s, 1.1);
  expect(rushOn(s)).toBe(false);
  const ev = feed(s);
  run(s, 0.1);
  expect(rushOn(s)).toBe(true);
  expect(ev.some((e) => e.type === 'rushStart' && e.fans)).toBe(true);
  run(s, 6);
  expect(rushOn(s)).toBe(false);
});

test('no stars while the boss is still hungry, at least one once he is full', () => {
  const s = createRound(10, baseStats, 3);
  run(s, 1.1);
  s.coins = 10_000;
  const ev = run(s, BOSS_SECONDS);
  const end = ev.find((e) => e.type === 'end');
  expect(end && end.type === 'end' && end.stars).toBe(0);
  const t = createRound(10, baseStats, 3);
  run(t, 1.1);
  while (t.boss!.phase === 'here') feed(t);
  t.coins = 0;
  const end2 = run(t, BOSS_SECONDS).find((e) => e.type === 'end');
  expect(end2 && end2.type === 'end' && end2.stars).toBe(1);
});

test('balance: serving every order the moment it comes fills each boss and reaches two stars', () => {
  for (const level of [10, 20, 30, 40, 50, 60]) {
    let total = 0;
    for (let seed = 1; seed <= 10; seed++) {
      const s = createRound(level, baseStats, seed);
      let stars = 0;
      while (!s.ended) {
        const events = tick(s, 0.1);
        if (events.some((e) => e.type === 'call')) events.push(...answerCall(s));
        for (const e of events) {
          if (e.type === 'end') stars = e.stars;
          if (e.type === 'arrive' && e.customer.type !== 'boss') for (const it of [...e.customer.order.items]) serve(s, e.slot, it);
        }
        // the boss's course: a few seconds of cooking each time
        const b = s.boss;
        if (b?.phase === 'here') { const c = s.slots[b.slot]!; if (c.patienceMax - c.patienceLeft >= 3) feed(s); }
      }
      expect(s.boss!.phase, `level ${level} seed ${seed}`).toBe('full');
      total += stars;
    }
    expect(total / 10, `level ${level}`).toBeGreaterThanOrEqual(2);
  }
});

test('a boss never wants more than his cap of courses: the sumo stops at five', () => {
  expect(bossCourses('sumo', 250)).toBe(5);
  expect(bossCourses('sumo', 290)).toBe(5);
  expect(bossCourses('eater', 20)).toBe(10);
});

test('balance: a quick human player (one dish at a time) fills every boss on every loop', () => {
  for (let level = 10; level <= 290; level += 10) {
    let full = 0;
    let stars = 0;
    for (let seed = 1; seed <= 10; seed++) {
      const r = playLikeAHuman(level, seed, 1.5);
      full += r.full ? 1 : 0;
      stars += r.stars;
    }
    expect(full, `level ${level} (${bossKind(level)}) filled`).toBeGreaterThanOrEqual(8);
    expect(stars / 10, `level ${level} (${bossKind(level)}) stars`).toBeGreaterThanOrEqual(2);
  }
}, 60000);
