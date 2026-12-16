import { describe, expect, it } from 'vitest';
import { playBranchLikeAHuman } from './branchHuman';

// named one by one, not through BRANCH_IDS: these four must play exactly as they did before isekai (2026-12-16)
const PINNED = ['beach', 'rooftop', 'kyoto', 'amphawa'] as const;

describe('the first four branches play exactly as before', () => {
  for (const b of PINNED) for (const level of [1, 8, 10, 25, 60]) {
    it(`${b} level ${level}`, () => {
      expect([1, 2, 3].map((seed) => playBranchLikeAHuman(b, level, seed, 1.2))).toMatchSnapshot();
    });
  }
});
