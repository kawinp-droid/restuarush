import { expect, test } from 'vitest';
import { createCustomer, generateOrderItems } from '../../src/core/customers';
import { orderSlots } from '../../src/core/order';
import type { OrderItem } from '../../src/core/types';
import { getLevelSpec } from '../../src/core/levels';
import { createRng } from '../../src/core/rng';

test('level 5 orders only burger/fries, one item, toppings ≤2 distinct and sorted', () => {
  const spec = getLevelSpec(5);
  const rng = createRng(3);
  for (let i = 0; i < 500; i++) {
    const items = generateOrderItems(spec, rng, 'normal');
    expect(items.length).toBe(1);
    const it = items[0];
    expect(['burger', 'fries']).toContain(it.kind);
    if (it.kind === 'burger') {
      expect(it.toppings.length).toBeLessThanOrEqual(2);
      expect(new Set(it.toppings).size).toBe(it.toppings.length);
      expect([...it.toppings].sort()).toEqual(it.toppings);
    }
  }
});

test('big orders have one more item than the level max', () => {
  const spec = getLevelSpec(8);
  const rng = createRng(4);
  const sizes = new Set<number>();
  for (let i = 0; i < 300; i++) sizes.add(generateOrderItems(spec, rng, 'bigOrder').length);
  expect(Math.max(...sizes)).toBe(3);
});

test('level 9 customers are all normal; level 30 has specials', () => {
  const rng = createRng(5);
  for (let i = 0; i < 500; i++) expect(createCustomer(i, getLevelSpec(9), rng, 1).type).toBe('normal');
  const types = new Set<string>();
  for (let i = 0; i < 500; i++) types.add(createCustomer(i, getLevelSpec(30), rng, 1).type);
  expect(types).toEqual(new Set(['normal', 'impatient', 'bigOrder']));
});

test('patience uses type multiplier and upgrade multiplier', () => {
  const rng = createRng(6);
  const c = createCustomer(1, getLevelSpec(1), rng, 1.5);
  expect(c.patienceMax).toBe(60);
  expect(c.patienceLeft).toBe(60);
  expect(c.tipMult).toBe(1);
  expect(c.order.served.every((s) => !s)).toBe(true);
});

test('level 20: 2000 customers include all types; big orders have max+1 items', () => {
  const spec = getLevelSpec(20);
  const rng = createRng(11);
  const types = new Set<string>();
  for (let i = 0; i < 2000; i++) {
    const c = createCustomer(i, spec, rng, 1);
    types.add(c.type);
    if (c.type === 'bigOrder') expect(c.order.items.length).toBe(spec.maxItemsPerOrder + 1);
  }
  expect(types.size).toBe(3);
});

test('patience grows with order size', () => {
  const spec = getLevelSpec(13);
  const rng = createRng(21);
  let seen = 0;
  for (let i = 0; i < 300; i++) {
    const c = createCustomer(i, spec, rng, 1);
    if (c.type !== 'normal') continue;
    const n = c.order.items.length;
    expect(c.patienceMax).toBeCloseTo(spec.patienceSec * (1 + 0.4 * (n - 1)));
    if (n === 3) seen++;
  }
  expect(seen).toBeGreaterThan(0);
});

test('every order fits the 2 x 2 bubble: at most 4 slots', () => {
  const rng = createRng(31);
  for (const level of [10, 16, 25, 40, 80]) {
    const spec = getLevelSpec(level);
    for (let i = 0; i < 300; i++) {
      const big = generateOrderItems(spec, rng, 'bigOrder');
      expect(big).toHaveLength(spec.maxItemsPerOrder + 1);
      expect(orderSlots(big).length).toBeLessThanOrEqual(4);
      expect(orderSlots(createCustomer(i, spec, rng, 1).order.items).length).toBeLessThanOrEqual(4);
    }
  }
});

test('the same drink, fries or ice cream stacks in one slot; everything else gets its own', () => {
  const items: OrderItem[] = [
    { kind: 'soda' }, { kind: 'icecream', scoops: 2 }, { kind: 'soda' }, { kind: 'icecream', scoops: 3 },
    { kind: 'icecream', scoops: 2 }, { kind: 'fries' }, { kind: 'fries' }, { kind: 'pizza', toppings: [] }, { kind: 'pizza', toppings: [] },
  ];
  expect(orderSlots(items)).toEqual([[0, 2], [1, 4], [3], [5, 6], [7], [8]]);
});

test('big orders are only drinks, fries and ice cream', () => {
  const rng = createRng(41);
  const kinds = new Set<string>();
  for (let i = 0; i < 300; i++) {
    for (const it of generateOrderItems(getLevelSpec(30), rng, 'bigOrder')) kinds.add(it.kind);
    // before ice cream unlocks (level 16) a big order is drinks and fries
    for (const it of generateOrderItems(getLevelSpec(12), rng, 'bigOrder')) expect(['soda', 'fries']).toContain(it.kind);
  }
  expect(kinds).toEqual(new Set(['soda', 'fries', 'icecream']));
});

test('fried chicken is on the menu from level 21, stacks like fries, and never comes in a big order', () => {
  expect(getLevelSpec(20).menu).not.toContain('chicken');
  expect(getLevelSpec(21).menu).toContain('chicken');
  expect(orderSlots([{ kind: 'chicken' }, { kind: 'fries' }, { kind: 'chicken' }])).toEqual([[0, 2], [1]]);
  const rng = createRng(51);
  let seen = false;
  for (let i = 0; i < 400; i++) {
    seen ||= generateOrderItems(getLevelSpec(25), rng, 'normal').some((it) => it.kind === 'chicken');
    for (const it of generateOrderItems(getLevelSpec(25), rng, 'bigOrder')) expect(it.kind).not.toBe('chicken');
  }
  expect(seen).toBe(true);
});

test("pizzas come plain, with one topping, or with both; both only when a level allows two toppings", () => {
  const kinds = (maxToppings: number) => {
    const rng = createRng(7);
    const spec = { ...getLevelSpec(20), menu: ['pizza' as const], maxItemsPerOrder: 1, maxToppings };
    const seen = new Set<string>();
    for (let i = 0; i < 500; i++) {
      const it = createCustomer(i, spec, rng, 1).order.items[0];
      if (it.kind === 'pizza') seen.add(it.toppings.join('+'));
    }
    return [...seen].sort();
  };
  expect(kinds(3)).toEqual(['', 'mushroom', 'mushroom+pepperoni', 'pepperoni']);
  expect(kinds(1)).toEqual(['', 'mushroom', 'pepperoni']);
});
