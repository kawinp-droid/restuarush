import { describe, expect, it } from 'vitest';
import { COMPONENTS, DISHES } from '../../src/core/contest/menu';
import { CONTEST_ART_KEYS, artLabel, keepOnDrop } from '../../src/view/contestArtKeys';

describe('contest art', () => {
  it('every component and dish has an art key', () => {
    for (const c of COMPONENTS) expect(CONTEST_ART_KEYS).toContain(`comp_${c.id}`);
    for (const d of DISHES) expect(CONTEST_ART_KEYS).toContain(`dish_${d.id}`);
    for (const k of ['contest_bg', 'chef_fr_walk', 'chef_th_angry', 'tm4', 'station_pastry', 'hat', 'trophy']) expect(CONTEST_ART_KEYS).toContain(k);
  });

  it('trophy, frame and avatar are kept when contest art is dropped', () => {
    expect(keepOnDrop('trophy')).toBe(true);
    expect(keepOnDrop('champion_frame')).toBe(true);
    expect(keepOnDrop('avatar_contest_champion')).toBe(true);
    expect(keepOnDrop('comp_steak')).toBe(false);
    expect(keepOnDrop('contest_bg')).toBe(false);
  });

  it('every key has a readable placeholder label', () => {
    for (const k of CONTEST_ART_KEYS) {
      const label = artLabel(k);
      expect(label.length, k).toBeGreaterThan(0);
      expect(label, k).not.toMatch(/^contest\./);
    }
  });
});
