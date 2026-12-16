import { describe, expect, it } from 'vitest';
import { bossKind } from '../../../src/core/boss';
import { BRANCHES, BRANCH_IDS } from '../../../src/core/branch/data';
import { BRANCH_SPAWN_MULT, BRANCH_START_EQUIV, BRANCH_TARGET_MULT, branchLevelSpec } from '../../../src/core/branch/levels';
import { getLevelSpec } from '../../../src/core/levels';

const LEVELS = Array.from({ length: 300 }, (_, i) => i + 1);

describe('branch level specs', () => {
  it.each(BRANCH_IDS)('%s menu: 3 at level 1, one more every 3 levels, up to 9, in unlock order', (b) => {
    expect(branchLevelSpec(b, 1).menu).toEqual(BRANCHES[b].unlockOrder.slice(0, 3));
    expect(branchLevelSpec(b, 3).menu).toHaveLength(3);
    expect(branchLevelSpec(b, 4).menu).toHaveLength(4);
    expect(branchLevelSpec(b, 19).menu).toEqual(BRANCHES[b].unlockOrder);
    expect(branchLevelSpec(b, 200).menu).toHaveLength(b === 'amphawa' ? 8 : 9);
  });

  it.each(BRANCH_IDS)('%s dishes per order: 1 below level 8, then 2', (b) => {
    expect(branchLevelSpec(b, 7).maxDishes).toBe(1);
    expect(branchLevelSpec(b, 8).maxDishes).toBe(2);
  });

  it.each(BRANCH_IDS)('%s level 1 copies the main shop at its start level; patience and pace never go up', (b) => {
    const main = getLevelSpec(BRANCH_START_EQUIV[b]);
    const one = branchLevelSpec(b, 1);
    expect(one.patienceSec).toBe(main.patienceSec);
    // Amphawa's boats come oftener; the others keep the main shop's pace
    expect(one.spawnSec).toBe(Math.round(main.spawnIntervalSec * BRANCH_SPAWN_MULT[b] * 100) / 100);
    for (const l of LEVELS.slice(1)) {
      const a = branchLevelSpec(b, l - 1), c = branchLevelSpec(b, l);
      expect(c.patienceSec).toBeLessThanOrEqual(a.patienceSec);
      expect(c.spawnSec).toBeLessThanOrEqual(a.spawnSec);
      expect(c.targetCoins).toBeGreaterThanOrEqual(a.targetCoins);
    }
  });

  it('later branches start a little harder', () => {
    expect(BRANCH_START_EQUIV).toEqual({ beach: 30, kyoto: 34, rooftop: 37, amphawa: 40, isekai: 44 });
  });

  it('Amphawa: boats come oftener, and its star target multiplier is below the beach\'s', () => {
    expect(BRANCH_SPAWN_MULT).toEqual({ beach: 1, kyoto: 1, rooftop: 1, amphawa: 0.85, isekai: 1 });
    expect(BRANCH_TARGET_MULT.amphawa).toBeLessThan(BRANCH_TARGET_MULT.beach);
  });

  it.each(BRANCH_IDS.filter((b) => b !== 'isekai'))('%s boss every 10 levels like the main shop', (b) => {
    for (const l of [1, 9, 10, 20, 30, 40, 50, 55]) expect(branchLevelSpec(b, l).boss).toBe(bossKind(l));
    expect(branchLevelSpec(b, 10).seconds).toBeGreaterThan(branchLevelSpec(b, 9).seconds);
  });

  it('isekai: ordinary rounds until its own bosses come', () => {
    for (const l of [10, 20, 30, 40, 50]) expect(branchLevelSpec('isekai', l)).toMatchObject({ boss: null, seconds: branchLevelSpec('isekai', 9).seconds });
  });
});
