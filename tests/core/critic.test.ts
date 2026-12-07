import { expect, test } from 'vitest';
import { createPlate, createPizzaPrep, plateAdd, plateToItem, prepAddBase, prepAddTopping } from '../../src/core/assembly';
import { createCritic, oddDishes } from '../../src/core/customers';
import { customerPayout, itemPrice } from '../../src/core/economy';
import { getLevelSpec } from '../../src/core/levels';
import { createRng } from '../../src/core/rng';
import { createRound, serve, tick, CRITIC_FINE, CRITIC_FROM_LEVEL, CRITIC_PAY, type RoundState } from '../../src/core/round';
import type { OrderItem } from '../../src/core/types';
import { baseStats } from './helpers';

const label = (it: OrderItem) => `${it.kind}:${'toppings' in it ? it.toppings.join('+') : ''}`;

test('odd dishes mix the shop\'s ingredients across stations, only what the level has', () => {
  const at15 = oddDishes(getLevelSpec(15)).map(label);
  expect(at15).toEqual(expect.arrayContaining(['burger:mushroom', 'burger:pepperoni', 'burger:fries', 'pizza:meat']));
  expect(at15).not.toContain('burger:cheese'); // no cheese tray before level 35
  expect(oddDishes(getLevelSpec(36)).map(label)).toContain('burger:cheese');
});

test('a critic orders one odd dish, maybe with a vegetable or a second topping, and is a little impatient', () => {
  const spec = getLevelSpec(20);
  for (let seed = 1; seed < 40; seed++) {
    const c = createCritic(seed, spec, createRng(seed), 1);
    expect(c.type).toBe('critic');
    expect(c.order.items).toHaveLength(1);
    const it = c.order.items[0];
    const odd = it.kind === 'burger' ? it.toppings.filter((t) => ['cheese', 'mushroom', 'pepperoni', 'fries'].includes(t)) : it.kind === 'pizza' ? it.toppings.filter((t) => t === 'meat') : [];
    expect(odd).toHaveLength(1);
    expect(c.patienceMax).toBeLessThan(spec.patienceSec);
  }
});

test('a burger plate takes odd toppings and a pizza takes grilled meat', () => {
  const p = createPlate();
  for (const part of ['bun', 'patty', 'mushroom', 'lettuce'] as const) expect(plateAdd(p, part)).toBe(true);
  expect(plateToItem(p)).toEqual({ kind: 'burger', toppings: ['lettuce', 'mushroom'] });
  const pz = createPizzaPrep();
  prepAddBase(pz);
  expect(prepAddTopping(pz, 'meat')).toBe(true);
  expect(pz.toppings).toEqual(['meat']);
});

test('odd toppings are priced like the station they come from', () => {
  expect(itemPrice({ kind: 'burger', toppings: ['fries', 'mushroom'] })).toBe(10 + 2 * 2);
  expect(itemPrice({ kind: 'pizza', toppings: ['meat'] })).toBe(14 + 3);
});

test('the critic comes in about a third of rounds from level 15, once at most', () => {
  expect(CRITIC_FROM_LEVEL).toBe(15);
  const critics = (level: number) => Array.from({ length: 150 }, (_, seed) => {
    const s = createRound(level, baseStats, seed);
    let n = 0;
    while (!s.ended) for (const e of tick(s, 0.1)) {
      if (e.type === 'arrive') { if (e.customer.type === 'critic') n++; s.slots[e.slot] = null; }
    }
    return n;
  });
  expect(critics(14).every((n) => n === 0)).toBe(true);
  const late = critics(18);
  expect(Math.max(...late)).toBe(1);
  const rounds = late.filter((n) => n === 1).length;
  expect(rounds).toBeGreaterThan(30);
  expect(rounds).toBeLessThan(75);
});

function criticRound(): { s: RoundState; slot: number } {
  const s = createRound(20, baseStats, 3, { seconds: 120 });
  s.nextSpawnIn = 999;
  s.rush = null;
  s.slots[0] = createCritic(9, s.spec, createRng(5), 1);
  return { s, slot: 0 };
}

test('a critic served pays three times', () => {
  const { s } = criticRound();
  const c = s.slots[0]!;
  const expected = Math.round(customerPayout(c.order.items, 1, 1, c.tipMult) * CRITIC_PAY);
  const r = serve(s, 0, c.order.items[0]);
  expect(r.events[0]).toMatchObject({ type: 'paid', coins: expected });
});

test('a critic who walks out costs the dish\'s price and counts as lost', () => {
  const { s } = criticRound();
  s.coins = 200;
  const price = itemPrice(s.slots[0]!.order.items[0]);
  let left;
  for (let i = 0; i < 1000 && !left; i++) left = tick(s, 0.1).find((e) => e.type === 'leave');
  expect(left).toMatchObject({ type: 'leave', fine: Math.round(price * CRITIC_FINE) });
  expect(s.coins).toBe(200 - Math.round(price * CRITIC_FINE));
  expect(s.lost).toBe(1);
});
