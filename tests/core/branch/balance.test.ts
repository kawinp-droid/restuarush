import { describe, expect, it } from 'vitest';
import { BRANCH_IDS } from '../../../src/core/branch/data';
import { branchLevelSpec } from '../../../src/core/branch/levels';
import { playBranchLikeAHuman } from './branchHuman';

const LEVELS = [1, 5, 10, 20, 30, 50, 80, 120];
const SEEDS = Array.from({ length: 10 }, (_, i) => i + 1);

/** Human-speed bot (one pair of hands): 1.5 = a good player, 1.2 = an average one. Base stats, no upgrades. */
describe.each(BRANCH_IDS)('%s balance', (b) => {
  it.each(LEVELS)('level %i: good player ≥ 2 stars, average ≥ 1, a boss filled 8 of 10 times', (level) => {
    const good = SEEDS.map((s) => playBranchLikeAHuman(b, level, s, 1.5));
    const avg = SEEDS.map((s) => playBranchLikeAHuman(b, level, s, 1.2));
    const mean = (r: { stars: number }[]) => r.reduce((a, x) => a + x.stars, 0) / r.length;
    expect(mean(good)).toBeGreaterThanOrEqual(2);
    expect(mean(avg)).toBeGreaterThanOrEqual(1);
    if (branchLevelSpec(b, level).boss) expect(good.filter((r) => r.full).length).toBeGreaterThanOrEqual(8);
  }, 60000);
});

/** Stars come from coins, so serving every boat at an easy pace must still pay for about two of them. */
describe('amphawa at a relaxed pace', () => {
  it.each([8, 12, 25, 45, 61])('level %i: about 2 stars on average', (level) => {
    const stars = Array.from({ length: 30 }, (_, i) => playBranchLikeAHuman('amphawa', level, i + 1, 1.0).stars as number);
    expect(stars.reduce((a, x) => a + x, 0) / stars.length).toBeGreaterThanOrEqual(1.6);
  }, 60000);
});

/** The quirks (wizard, demon lord, goddess) come in up to level 18; after that the pace tightens to its floor. */
describe('isekai up to level 290', () => {
  it.each([1, 3, 6, 9, 12, 15, 18, 25, 35, 40, 45, 51, 60, 90, 120, 160, 200, 250, 290])('level %i: 2 stars for a good player, 1 for an average one, 1.6 at a relaxed pace', (level) => {
    const mean = (speed: number) => SEEDS.reduce((a, s) => a + playBranchLikeAHuman('isekai', level, s, speed).stars, 0) / SEEDS.length;
    expect(mean(1.5)).toBeGreaterThanOrEqual(2);
    expect(mean(1.2)).toBeGreaterThanOrEqual(1);
    expect(mean(1.0)).toBeGreaterThanOrEqual(1.6);
  }, 60000);
});

/** Four bosses that play differently, each harder than the one before; none may turn into a wall later on. */
describe('amphawa bosses', () => {
  const full = (level: number) => Array.from({ length: 100 }, (_, i) => playBranchLikeAHuman('amphawa', level, i + 1, 1.2)).filter((r) => r.full).length;

  it.each([
    [10, 90, 100],
    [20, 78, 95],
    [30, 72, 90],
    [40, 62, 82],
  ])('level %i: an average player fills the boss %i to %i times in 100', (level, low, high) => {
    const n = full(level);
    expect(n).toBeGreaterThanOrEqual(low);
    expect(n).toBeLessThanOrEqual(high);
  }, 60000);

  it.each(Array.from({ length: 25 }, (_, i) => 50 + i * 10))('level %i: an average player fills the boss at least 60 times in 100', (level) => {
    expect(full(level)).toBeGreaterThanOrEqual(60);
  }, 60000);
});
