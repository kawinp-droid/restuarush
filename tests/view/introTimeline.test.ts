import { describe, expect, it } from 'vitest';
import { introFrame } from '../../src/view/introTimeline';
import { branchEn, branchTh } from '../../src/i18nBranch';
import { bossTipId, seeBranchTip } from '../../src/core/branch/progress';
import { defaultSave } from '../../src/core/save';

describe('boss intro', () => {
  it('sails in, moors and zooms, shows the card, then gives the kitchen back', () => {
    expect(introFrame(0, false)).toMatchObject({ boat: 0, bars: 0, zoom: 0, card: 0, done: false });
    expect(introFrame(1.6, false)).toMatchObject({ boat: 1, bars: 0, zoom: 0, card: 0, done: false });
    expect(introFrame(2.6, false)).toMatchObject({ boat: 1, bars: 1, zoom: 1, card: 0, done: false });
    expect(introFrame(3.5, false)).toMatchObject({ boat: 1, bars: 1, card: 1, done: false });
    expect(introFrame(4.9, false).done).toBe(false);
    expect(introFrame(5, false)).toEqual({ boat: 1, dim: 0, bars: 0, zoom: 0, card: 0, done: true });
  });

  it('a level seen before: two seconds, only the boat and the card', () => {
    for (let t = 0; t <= 2; t += 0.05) expect(introFrame(t, true)).toMatchObject({ bars: 0, zoom: 0 });
    expect(introFrame(1.2, true)).toMatchObject({ boat: 1, card: 1, done: false });
    expect(introFrame(2, true)).toEqual({ boat: 1, dim: 0, bars: 0, zoom: 0, card: 0, done: true });
  });

  it('never leaves 0..1, and a long hang of the phone ends it', () => {
    for (const short of [false, true]) {
      for (let t = 0; t < 6; t += 0.01) {
        const { done, ...f } = introFrame(t, short);
        for (const v of Object.values(f)) { expect(v).toBeGreaterThanOrEqual(0); expect(v).toBeLessThanOrEqual(1); }
        if (t > 5.01) expect(done).toBe(true);
      }
      expect(introFrame(600, short).done).toBe(true);
    }
  });

  it('remembers the level once seen; an old save has seen none', () => {
    const save = defaultSave();
    expect(save.branches.amphawa.tips.some((x) => x.startsWith('boss:'))).toBe(false);
    const seen = seeBranchTip(save, 'amphawa', bossTipId(20));
    expect(seen.branches.amphawa.tips).toContain('boss:20');
    expect(seen.branches.amphawa.tips).not.toContain(bossTipId(60));
  });

  it('has every boss text in both languages', () => {
    const keys = ['tycoon', 'lady', 'tour', 'chef'].flatMap((n) => ['name', 'title', 'quote', 'hint'].map((k) => `branch.boss.${n}.${k}`)).concat(['skip', 'goal', 'hungry', 'full'].map((k) => `branch.boss.${k}`));
    for (const k of keys) {
      expect((branchTh as Record<string, string>)[k], k).toBeTruthy();
      expect((branchEn as Record<string, string>)[k], k).toBeTruthy();
    }
  });
});
