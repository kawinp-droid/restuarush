import { describe, expect, it } from 'vitest';
import { playRoundLikeAHuman } from './contestHuman';

const SEEDS = 40;

function rate(round: number, speed: number): { cleared: number; avgStage: number } {
  let ok = 0;
  const times: number[] = [];
  for (let seed = 1; seed <= SEEDS; seed++) {
    const r = playRoundLikeAHuman(round, seed, speed);
    if (r.cleared) ok++;
    times.push(...r.elapsed);
  }
  return { cleared: ok / SEEDS, avgStage: times.reduce((a, b) => a + b, 0) / Math.max(1, times.length) };
}

describe('contest balance (human-speed bot)', () => {
  it('a good player (1.5) clears every round almost always', () => {
    for (const round of [1, 2, 3, 4, 5]) expect(rate(round, 1.5).cleared).toBeGreaterThanOrEqual(0.9);
  });

  it('an average player (1.2) clears every round almost always', () => {
    for (const round of [1, 2, 3, 4, 5]) expect(rate(round, 1.2).cleared).toBeGreaterThanOrEqual(0.9);
  });

  it('a relaxed player (1.0) gets through round 4 almost always and round 5 most of the time', () => {
    expect(rate(4, 1.0).cleared).toBeGreaterThanOrEqual(0.9);
    expect(rate(5, 1.0).cleared).toBeGreaterThanOrEqual(0.7);
  });

  it('a course takes about a minute for an average player (a set number of plates, no clock)', () => {
    for (const round of [1, 2, 3]) {
      const t = rate(round, 1.2).avgStage;
      expect(t).toBeGreaterThanOrEqual(35);
      expect(t).toBeLessThanOrEqual(90);
    }
  });
});
