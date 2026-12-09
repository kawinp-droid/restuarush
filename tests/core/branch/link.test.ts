import { describe, expect, it } from 'vitest';
import { applyBranchLink, branchOpenLevel, parseBranches } from '../../../src/core/branch/progress';
import { defaultSave } from '../../../src/core/save';

const link = (q: string) => new URLSearchParams(q);

describe('branch test link', () => {
  it('?branch=kyoto opens kyoto on this device without coins, stars or the intro', () => {
    const s = { ...defaultSave(), coins: 7 };
    const out = applyBranchLink(s, link('branch=kyoto'));
    expect(out.branches.kyoto.unlocked).toBe(true);
    expect(out.branches.kyoto.introSeen).toBe(false);
    expect(out.branches.kyoto.stars).toEqual({});
    expect(out.coins).toBe(7);
    expect(out.branches.beach.unlocked).toBe(false);
  });

  it('&level=N lets the map open up to level N, and never lowers it', () => {
    const s = applyBranchLink(defaultSave(), link('branch=beach&level=40'));
    expect(branchOpenLevel(s.branches.beach)).toBe(40);
    expect(s.branches.beach.stars).toEqual({});
    const again = applyBranchLink(s, link('branch=beach&level=5'));
    expect(branchOpenLevel(again.branches.beach)).toBe(40);
  });

  it('played stars still open further than the link', () => {
    const s = applyBranchLink(defaultSave(), link('branch=beach&level=3'));
    const played = { ...s.branches.beach, stars: { 1: 3, 2: 2, 3: 1, 4: 1, 5: 2 } as const };
    expect(branchOpenLevel(played)).toBe(6);
  });

  it('ignores other links and bad values', () => {
    const s = defaultSave();
    expect(applyBranchLink(s, link('contest=1'))).toBe(s);
    expect(applyBranchLink(s, link('branch=mars'))).toBe(s);
    const bad = applyBranchLink(s, link('branch=rooftop&level=-3'));
    expect(branchOpenLevel(bad.branches.rooftop)).toBe(1);
  });

  it('the link level survives a save round trip', () => {
    const s = applyBranchLink(defaultSave(), link('branch=amphawa&level=12'));
    expect(branchOpenLevel(parseBranches(JSON.parse(JSON.stringify(s.branches))).amphawa)).toBe(12);
  });
});

describe('the menu button', () => {
  it('opens at the first branch level, or once any branch is open', async () => {
    const { branchesOpen } = await import('../../../src/core/branch/progress');
    const { BRANCHES } = await import('../../../src/core/branch/data');
    const s = defaultSave();
    expect(branchesOpen(s)).toBe(false);
    expect(branchesOpen({ ...s, stars: { [BRANCHES.beach.unlockLevel]: 1 } })).toBe(true);
    expect(branchesOpen(applyBranchLink(s, link('branch=kyoto')))).toBe(true);
  });
});
