import { expect, test } from 'vitest';
import { isOutdated } from '../../src/core/version';

test('a game older than the version in Supabase must update', () => {
  expect(isOutdated('0.2.0', '0.2.1')).toBe(true);
  expect(isOutdated('0.1.7', '0.2.0')).toBe(true);
  expect(isOutdated('0.9.9', '1.0.0')).toBe(true);
  expect(isOutdated('0.2.10', '0.2.9')).toBe(false); // numbers, not text
});

test('the same version, or a newer game (site deployed before the row was changed), plays on', () => {
  expect(isOutdated('0.2.0', '0.2.0')).toBe(false);
  expect(isOutdated('0.2.1', '0.2.0')).toBe(false);
  expect(isOutdated('0.2.0', ' 0.2.0 ')).toBe(false);
});

test('no answer or a broken value never locks anyone out', () => {
  expect(isOutdated('0.2.0', null)).toBe(false);
  expect(isOutdated('0.2.0', '')).toBe(false);
  expect(isOutdated('0.2.0', 'abc')).toBe(false);
  expect(isOutdated('0.2.0', '0.3')).toBe(false);
});
