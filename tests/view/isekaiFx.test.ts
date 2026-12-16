import { expect, it } from 'vitest';
import { createBudget, MAX_PARTICLES } from '../../src/view/isekaiFx';

it('hands out no more particles than the screen may hold', () => {
  expect(MAX_PARTICLES).toBe(80);
  const b = createBudget();
  expect([b.take(50), b.take(50), b.take(1)]).toEqual([50, 30, 0]);
  b.give(50);
  expect(b.take(50)).toBe(50);
});

it('never holds more than its size, however much comes back', () => {
  const b = createBudget(10);
  b.give(5);
  expect(b.take(20)).toBe(10);
});
