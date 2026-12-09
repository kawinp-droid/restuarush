import { describe, expect, it } from 'vitest';
import { bossKind } from '../../../src/core/boss';
import { BRANCH_IDS } from '../../../src/core/branch/data';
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
    if (bossKind(level)) expect(good.filter((r) => r.full).length).toBeGreaterThanOrEqual(8);
  }, 60000);
});
