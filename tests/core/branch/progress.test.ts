import { describe, expect, it } from 'vitest';
import { BRANCH_IDS } from '../../../src/core/branch/data';
import { branchListOrder, buyBranch, defaultBranch, parseBranches, seeIntro, setBranchStars, touchBranch } from '../../../src/core/branch/progress';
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

  // the cloud save goes through the same loader (src/net/account.ts wraps its JSON in the same getItem)
  it.each(['local', 'cloud'])('a save from before isekai (%s) opens with it locked and the rest unchanged', (from) => {
    const s = defaultSave();
    s.branches.beach = { ...s.branches.beach, unlocked: true, introSeen: true, stars: { 1: 3, 2: 2 }, upgrades: { plates: 1 }, tips: ['grill'] };
    s.branches.amphawa = { ...s.branches.amphawa, unlocked: true, lastPlayedAt: 99 };
    const old = JSON.parse(JSON.stringify(s)) as { branches: Record<string, unknown> };
    delete old.branches.isekai;
    const text = JSON.stringify(old);
    const back = loadSave({ getItem: from === 'cloud' ? () => text : (k) => (k === SAVE_KEY ? text : null) });
    expect(back.branches.isekai).toEqual(defaultBranch());
    const { isekai: _new, ...rest } = back.branches;
    expect(rest).toEqual(old.branches);
  });

  it('parseBranches ignores junk', () => {
    expect(parseBranches({ beach: { unlocked: 'yes', stars: { 1: 9, x: 2 } } }).beach)
      .toMatchObject({ unlocked: false, stars: {} });
    expect(parseBranches(null).amphawa.unlocked).toBe(false);
    expect(parseBranches([1, 2]).beach.unlocked).toBe(false);
  });

  it('buyBranch: gate, price, once', () => {
    const rich = { ...defaultSave(), coins: 130000, stars: { 50: 1 } as Record<number, Stars> };
    const after = buyBranch(rich, 'beach')!;
    expect(after.coins).toBe(10000);
    expect(after.branches.beach.unlocked).toBe(true);
    expect(rich.branches.beach.unlocked).toBe(false);
    expect(buyBranch(after, 'beach')).toBeNull();
    expect(buyBranch({ ...rich, stars: { 49: 3 } }, 'beach')).toBeNull();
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
    expect(branchListOrder(s)).toEqual(['beach', 'kyoto', 'rooftop', 'amphawa', 'isekai']);
    expect(branchListOrder(touchBranch(s, 'amphawa', 99))).toEqual(['amphawa', 'beach', 'kyoto', 'rooftop', 'isekai']);
  });
});
