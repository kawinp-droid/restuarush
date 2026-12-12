import { describe, expect, test } from 'vitest';
import { branchStarsFor, comboMultiplier, customerPayout, itemPrice, starsFor, tipFor } from '../../src/core/economy';

describe('itemPrice', () => {
  test('burger is 10 plus 2 per topping', () => {
    expect(itemPrice({ kind: 'burger', toppings: [] })).toBe(10);
    expect(itemPrice({ kind: 'burger', toppings: ['lettuce', 'tomato'] })).toBe(14);
  });
  test('pizza with topping is 17', () => {
    expect(itemPrice({ kind: 'pizza', toppings: ['mushroom'] })).toBe(17);
    expect(itemPrice({ kind: 'pizza', toppings: [] })).toBe(14);
    expect(itemPrice({ kind: 'pizza', toppings: ['mushroom', 'pepperoni'] })).toBe(20);
  });
  test('ice cream is 4 per scoop', () => {
    expect(itemPrice({ kind: 'icecream', scoops: 3 })).toBe(12);
  });
  test('fries and soda', () => {
    expect(itemPrice({ kind: 'fries' })).toBe(6);
    expect(itemPrice({ kind: 'soda' })).toBe(5);
  });
});

test('tip scales with patience left', () => {
  expect(tipFor(20, 1, 1)).toBe(10);
  expect(tipFor(20, 0, 1)).toBe(0);
  expect(tipFor(20, 1, 2)).toBe(20);
});

test('combo multiplier grows 0.1 per streak step and caps at x2', () => {
  expect(comboMultiplier(0)).toBe(1);
  expect(comboMultiplier(1)).toBe(1);
  expect(comboMultiplier(3)).toBeCloseTo(1.2);
  expect(comboMultiplier(50)).toBeCloseTo(2);
});

test('customer payout = (price + tip) x combo', () => {
  expect(customerPayout([{ kind: 'burger', toppings: [] }], 1, 1, 1)).toBe(15);
  expect(customerPayout([{ kind: 'burger', toppings: [] }, { kind: 'fries' }], 0, 3, 1)).toBe(19);
});

test('one star at the target, two at 1.5x, three at 1.5x with no customer lost', () => {
  expect(starsFor(29, 30, 0)).toBe(0);
  expect(starsFor(30, 30, 0)).toBe(1);
  expect(starsFor(44, 30, 0)).toBe(1);
  expect(starsFor(45, 30, 1)).toBe(2);
  expect(starsFor(45, 30, 0)).toBe(3);
  expect(starsFor(9999, 30, 3)).toBe(2);
  // losing nobody alone is not enough
  expect(starsFor(30, 30, 0)).toBe(1);
});

test('branch stars: the target itself is worth two, three asks for nobody lost', () => {
  expect(branchStarsFor(29, 30, 0)).toBe(0);
  expect(branchStarsFor(30, 30, 1)).toBe(2);
  expect(branchStarsFor(30, 30, 0)).toBe(3);
  expect(branchStarsFor(9999, 30, 2)).toBe(2);
});

test('fried chicken sells for 12', () => {
  expect(itemPrice({ kind: 'chicken' })).toBe(12);
});
