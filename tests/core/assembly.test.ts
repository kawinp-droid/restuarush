import { expect, test } from 'vitest';
import { createPlate, plateAdd, plateToItem } from '../../src/core/assembly';

test('patty and bun in any order make a burger with sorted toppings', () => {
  const p = createPlate();
  expect(plateAdd(p, 'tomato')).toBe(true);
  expect(plateAdd(p, 'patty')).toBe(true);
  expect(plateAdd(p, 'lettuce')).toBe(true);
  expect(plateAdd(p, 'bun')).toBe(true);
  expect(plateToItem(p)).toEqual({ kind: 'burger', toppings: ['lettuce', 'tomato'] });
});

test('duplicate parts are rejected', () => {
  const p = createPlate();
  plateAdd(p, 'lettuce');
  expect(plateAdd(p, 'lettuce')).toBe(false);
  plateAdd(p, 'patty');
  expect(plateAdd(p, 'patty')).toBe(false);
});

test('no burger without patty or bun', () => {
  const p = createPlate();
  plateAdd(p, 'bun');
  expect(plateToItem(p)).toBeNull();
  const q = createPlate();
  plateAdd(q, 'patty');
  expect(plateToItem(q)).toBeNull();
});
