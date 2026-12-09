import { describe, expect, it } from 'vitest';
import { createStage, tickStage } from '../../../src/core/contest/stage';
import { patienceRound, quotaFor } from '../../../src/core/contest/config';
import { playRoundLikeAHuman } from './contestHuman';

const SEEDS = 40;

function rate(round: number, speed: number): number {
  let ok = 0;
  for (let seed = 1; seed <= SEEDS; seed++) if (playRoundLikeAHuman(round, seed, speed, 'allStar').cleared) ok++;
  return ok / SEEDS;
}

describe('All Star difficulty', () => {
  it('uses the hard tables from before v0.6.1', () => {
    expect(quotaFor('allStar', 1, 'appetizer')).toBe(10);
    expect(quotaFor('allStar', 5, 'appetizer')).toBe(15);
    expect(quotaFor('allStar', 4, 'dessert')).toBe(12);
    expect(patienceRound('allStar', 4)).toBe(0.42);
    expect(patienceRound('allStar', 5)).toBe(0.38);
    // normal mode unchanged
    expect(quotaFor('normal', 5, 'appetizer')).toBe(8);
    expect(patienceRound('normal', 5)).toBe(0.5);
  });

  it('an All Star stage carries its mode, quota and patience', () => {
    const s = createStage(5, 'appetizer', ['fr', 'jp'], ['plate'], 1, 'allStar');
    expect(s.mode).toBe('allStar');
    expect(s.quota).toBe(15);
    tickStage(s, 0.6);
    expect(s.tickets[0].patienceMax).toBeCloseTo(40 * 0.38);
    expect(createStage(5, 'appetizer', ['fr', 'jp'], ['plate'], 1).mode).toBe('normal');
  });
});

describe('All Star balance (human-speed bot)', () => {
  it('a good player (1.5) clears rounds 1-4 almost always and round 5 often', () => {
    for (const round of [1, 2, 3, 4]) expect(rate(round, 1.5)).toBeGreaterThanOrEqual(0.9);
    expect(rate(5, 1.5)).toBeGreaterThanOrEqual(0.7);
  });

  it('an average player (1.2) clears rounds 1-3 but rarely round 5', () => {
    for (const round of [1, 2, 3]) expect(rate(round, 1.2)).toBeGreaterThanOrEqual(0.8);
    expect(rate(5, 1.2)).toBeLessThanOrEqual(0.4);
  });
});
