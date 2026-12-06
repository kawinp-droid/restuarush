import { expect, test } from 'vitest';
import { createOrder, isComplete, itemsMatch, tryServe } from '../../src/core/order';

test('burger match ignores topping order', () => {
  expect(itemsMatch({ kind: 'burger', toppings: ['onion', 'lettuce'] }, { kind: 'burger', toppings: ['lettuce', 'onion'] })).toBe(true);
});

test('burger toppings must be exact', () => {
  expect(itemsMatch({ kind: 'burger', toppings: [] }, { kind: 'burger', toppings: ['onion'] })).toBe(false);
});

test('pizza topping and ice cream scoops must match', () => {
  expect(itemsMatch({ kind: 'pizza', toppings: [] }, { kind: 'pizza', toppings: ['mushroom'] })).toBe(false);
  expect(itemsMatch({ kind: 'pizza', toppings: ['mushroom', 'pepperoni'] }, { kind: 'pizza', toppings: ['mushroom', 'pepperoni'] })).toBe(true);
  expect(itemsMatch({ kind: 'pizza', toppings: ['mushroom', 'pepperoni'] }, { kind: 'pizza', toppings: ['pepperoni'] })).toBe(false);
  expect(itemsMatch({ kind: 'icecream', scoops: 2 }, { kind: 'icecream', scoops: 2 })).toBe(true);
  expect(itemsMatch({ kind: 'fries' }, { kind: 'soda' })).toBe(false);
});

test('serve marks only one of two identical items', () => {
  const o = createOrder([{ kind: 'fries' }, { kind: 'fries' }]);
  expect(tryServe(o, { kind: 'fries' })).toBe(true);
  expect(o.served).toEqual([true, false]);
  expect(isComplete(o)).toBe(false);
  expect(tryServe(o, { kind: 'fries' })).toBe(true);
  expect(isComplete(o)).toBe(true);
  expect(tryServe(o, { kind: 'fries' })).toBe(false);
});

test('serving an item not in the order changes nothing', () => {
  const o = createOrder([{ kind: 'soda' }]);
  expect(tryServe(o, { kind: 'fries' })).toBe(false);
  expect(o.served).toEqual([false]);
});
