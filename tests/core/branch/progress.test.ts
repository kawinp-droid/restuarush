import { describe, expect, it } from 'vitest';
import { BRANCH_IDS } from '../../../src/core/branch/data';
import { branchListOrder, buyBranch, parseBranches, seeIntro, setBranchStars, touchBranch } from '../../../src/core/branch/progress';
import { contestUnlocked } from '../../../src/core/contest/progress';
import { defaultSave, loadSave, SAVE_KEY } from '../../../src/core/save';
import type { Stars } from '../../../src/core/types';
import { totalStars } from '../../../src/net/rankingRows';

describe('branch progress', () => {
  it('old save without branches loads with all locked', () => {
    const s = loadSave({ getItem: (k) => (k === SAVE_KEY ? JSON.stringify({ version: 2, coins: 5 }) : null) });
    expect(BRANCH_IDS.every((b) => !s.branches[b].unlocked)).toBe(true);
  });

  it('a saved branch survives a reload', () => {
    const s = { ...defaultSave(), coins: 1 };
    s.branches.kyoto = { ...s.branches.kyoto, unlocked: true, stars: { 1: 3 }, upgrades: { plates: 1 } };
    const back = loadSave({ getItem: () => JSON.stringify(s) });
    expect(back.branches.kyoto).toMatchObject({ unlocked: true, stars: { 1: 3 }, upgrades: { plates: 1 } });
  });

  it('parseBranches ignores junk', () => {
    expect(parseBranches({ beach: { unlocked: 'yes', stars: { 1: 9, x: 2 } } }).beach)
      .toMatchObject({ unlocked: false, stars: {} });
    expect(parseBranches(null).amphawa.unlocked).toBe(false);
    expect(parseBranches([1, 2]).beach.unlocked).toBe(false);
  });

  it('buyBranch: gate, price, once', () => {
    const rich = { ...defaultSave(), coins: 130000, stars: { 150: 1 } as Record<number, Stars> };
    const after = buyBranch(rich, 'beach')!;
    expect(after.coins).toBe(10000);
    expect(after.branches.beach.unlocked).toBe(true);
    expect(rich.branches.beach.unlocked).toBe(false);
    expect(buyBranch(after, 'beach')).toBeNull();
    expect(buyBranch({ ...rich, stars: { 149: 3 } }, 'beach')).toBeNull();
    expect(buyBranch({ ...rich, coins: 119999 }, 'beach')).toBeNull();
    expect(buyBranch(rich, 'kyoto')).toBeNull();
  });

  it('no order between branches', () => {
    const s = { ...defaultSave(), coins: 300000, stars: { 300: 1 } as Record<number, Stars> };
    expect(buyBranch(s, 'amphawa')?.branches.amphawa.unlocked).toBe(true);
  });

  it('total stars add every branch', () => {
    const s = defaultSave(); s.stars = { 1: 3 }; s.branches.kyoto.stars = { 1: 2, 2: 1 };
    expect(totalStars(s)).toBe(6);
  });

  it('contest gate counts branch stars', () => {
    const s = defaultSave(); s.stars = { 1: 3 }; s.branches.beach.stars = Object.fromEntries(Array.from({ length: 166 }, (_, i) => [i + 1, 3]));
    expect(contestUnlocked(s)).toBe(true);
    s.branches.beach.stars = { 1: 3 };
    expect(contestUnlocked(s)).toBe(false);
  });

  it('setBranchStars keeps the best', () => {
    let s = setBranchStars(defaultSave(), 'beach', 3, 2);
    s = setBranchStars(s, 'beach', 3, 1);
    expect(s.branches.beach.stars[3]).toBe(2);
  });

  it('seeIntro and the list order', () => {
    const s = seeIntro(defaultSave(), 'rooftop');
    expect(s.branches.rooftop.introSeen).toBe(true);
    expect(branchListOrder(s)).toEqual(['beach', 'kyoto', 'rooftop', 'amphawa']);
    expect(branchListOrder(touchBranch(s, 'amphawa', 99))).toEqual(['amphawa', 'beach', 'kyoto', 'rooftop']);
  });
});
