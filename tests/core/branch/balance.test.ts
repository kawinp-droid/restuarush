import { describe, expect, it } from 'vitest';
import { BRANCH_IDS } from '../../../src/core/branch/data';
import { createKitchen, defaultBranchStats, moorBoss, type Kitchen } from '../../../src/core/branch/kitchen';
import { branchLevelSpec } from '../../../src/core/branch/levels';
import { playBranch, playBranchLikeAHuman } from './branchHuman';

const LEVELS = [1, 5, 10, 20, 30, 50, 80, 120];
const SEEDS = Array.from({ length: 10 }, (_, i) => i + 1);

/** Human-speed bot (one pair of hands): 1.5 = a good player, 1.2 = an average one. Base stats, no upgrades. */
describe.each(BRANCH_IDS)('%s balance', (b) => {
  // the inn's bosses have odds of their own, below; its ordinary levels around them stand in here
  it.each(b === 'isekai' ? LEVELS.map((l) => (l % 10 === 0 ? l + 1 : l)) : LEVELS)('level %i: good player ≥ 2 stars, average ≥ 1, a boss filled 8 of 10 times', (level) => {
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

/** Ordinary levels only. The quirks (wizard, demon lord, goddess) come in up to level 18; after that the pace tightens to its floor. */
describe('isekai up to level 290', () => {
  it.each([1, 3, 6, 9, 12, 15, 18, 25, 35, 41, 45, 51, 61, 91, 121, 161, 201, 251, 289])('level %i: 2 stars for a good player, 1 for an average one, 1.6 at a relaxed pace', (level) => {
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

/**
 * The inn's bosses. The same dishes take the same bot the same time, so its hands are spread 15% either way
 * of `speed`, or a level would be all or nothing. The dragon is measured at his worst: the craving is
 * always the ninth dish sent.
 */
describe('isekai bosses', () => {
  const ROUNDS = 200;
  const opened = (level: number, seed: number): Kitchen => {
    const k = createKitchen(branchLevelSpec('isekai', level), defaultBranchStats(), seed);
    moorBoss(k);
    return k;
  };
  const play = (level: number, seed: number, speed: number) => {
    const k = opened(level, seed);
    if (k.show!.name === 'dragon') {
      const blind = opened(level, seed);
      blind.show!.secret = 'nothing';
      blind.seconds = 60;
      playBranch(blind, speed);
      k.show!.secret = blind.show!.wrong![8];
    }
    return { ...playBranch(k, speed), served: k.show!.served };
  };
  const rounds = (level: number, speed: number) =>
    Array.from({ length: ROUNDS }, (_, s) => play(level, s + 1, speed * (0.85 + 0.3 * (((s + 1) * 0.618034) % 1))));
  const fed = (rs: { full: boolean }[]) => (100 * rs.filter((r) => r.full).length) / rs.length;

  it.each([
    [10, 85, 95],
    [20, 80, 90],
    [30, 75, 85],
    [40, 65, 75],
  ])('level %i: an average player feeds everybody %i to %i times in 100', (level, low, high) => {
    const odds = fed(rounds(level, 1.2));
    expect(odds).toBeGreaterThanOrEqual(low);
    expect(odds).toBeLessThanOrEqual(high);
  }, 60000);

  it.each(Array.from({ length: 29 }, (_, i) => 10 + i * 10))('level %i: 60 in 100 for an average player, and three stars for half of a good one\'s wins but never all for an average one', (level) => {
    const avg = rounds(level, 1.2);
    const good = rounds(level, 1.5);
    expect(fed(avg)).toBeGreaterThanOrEqual(60);
    expect(fed(good)).toBeGreaterThanOrEqual(fed(avg));
    const three = (rs: typeof avg) => rs.filter((r) => r.stars === 3).length / rs.filter((r) => r.full).length;
    expect(three(good)).toBeGreaterThanOrEqual(0.5);
    if (level > 80) expect(three(avg)).toBeLessThan(0.9);
  }, 60000);
});
