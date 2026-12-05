import { expect, test } from 'vitest';
import { createRng, pick, randInt } from '../../src/core/rng';

test('same seed gives same sequence', () => {
  const a = createRng(1);
  const b = createRng(1);
  for (let i = 0; i < 10; i++) expect(a()).toBe(b());
});

test('values are in [0,1)', () => {
  const r = createRng(42);
  for (let i = 0; i < 1000; i++) {
    const v = r();
    expect(v).toBeGreaterThanOrEqual(0);
    expect(v).toBeLessThan(1);
  }
});

test('randInt is inclusive and pick returns members', () => {
  const r = createRng(7);
  const seen = new Set<number>();
  for (let i = 0; i < 500; i++) seen.add(randInt(r, 1, 3));
  expect([...seen].sort()).toEqual([1, 2, 3]);
  expect(['a', 'b']).toContain(pick(r, ['a', 'b']));
});
