import { describe, expect, it } from 'vitest';
import { branchEn, branchTh } from '../../src/i18nBranch';
import raster from '../../src/rasterArt.json';
import { branchArtKeys } from '../../src/view/branchArtKeys';
import { actAt, introFrame } from '../../src/view/introTimeline';
import { dragonFrame, ninjaFrame, pirateFrame, slimeFrame } from '../../src/view/isekai/act';
import { dragonSlots, place, pose, restless, showBar, showCenterY, type Seen } from '../../src/view/isekai/showView';

const R = raster as Record<string, { w: number; h: number }>;
const guest = (over: Partial<Seen> & { role?: string; full?: boolean } = {}): Seen => ({
  dishes: ['guild_ramen'], patience: 10, patienceMax: 10, ...over, cast: { role: over.role ?? 'boss', full: over.full ?? false },
});
const show = (name: 'ninja' | 'slime' | 'dragon' | 'pirates', over = {}) => ({ name, phase: 1, pause: 0, ending: false, ...over });

describe('the inn\'s boss levels on screen', () => {
  it('five ninjas stand side by side, the real one in the middle of the screen', () => {
    const at = [0, 1, 2, 3, 4].map((s) => place('ninja', s, s === 2 ? 'boss' : 'clone'));
    expect(at[2].x).toBe(640);
    for (let i = 1; i < 5; i++) expect(at[i].x - at[i - 1].x).toBeGreaterThanOrEqual((at[i].h * 640) / 597);
    expect(at[0].x - 110).toBeGreaterThan(0);
    expect(at[4].x + 110).toBeLessThan(1280);
    expect(at[2].h).toBeGreaterThan(at[1].h);
  });

  it('the captain sits left of his three crew seats, and the dragon alone in the middle', () => {
    const at = [0, 1, 2, 3].map((s) => place('pirates', s, s === 0 ? 'boss' : 'crew').x);
    expect([...at].sort((a, b) => a - b)).toEqual(at);
    expect(place('dragon', 2, 'boss').x).toBe(640);
  });

  it('the ninja looks the way he feels', () => {
    expect(pose(show('ninja'), guest(), null)).toBe('ok');
    expect(pose(show('ninja'), guest({ patience: 5 }), null)).toBe('wait');
    expect(pose(show('ninja'), guest({ patience: 2 }), null)).toBe('angry');
    expect(pose(show('ninja'), guest(), 'eat')).toBe('eat');
    expect(pose(show('ninja'), guest({ dishes: [], full: true }), null)).toBe('full');
    // between two phases the real one makes the hand sign
    expect(pose(show('ninja', { phase: 2, pause: 1 }), guest({ dishes: [], full: true }), null)).toBe('seal');
    expect(pose(show('ninja', { phase: 2, pause: 1 }), guest({ dishes: [], full: true }), 'eat')).toBe('seal');
    expect(pose(show('ninja', { phase: 3, pause: 1, ending: true }), guest({ dishes: [], full: true }), null)).toBe('full');
  });

  it('whoever has only one picture keeps it, and shakes when their patience is nearly gone', () => {
    expect(pose(show('slime', { phase: 2 }), guest({ role: 'crew', patience: 1 }), 'eat')).toBeNull();
    expect(restless(guest({ role: 'crew', patience: 2 }))).toBe(true);
    expect(restless(guest({ role: 'crew', patience: 6 }))).toBe(false);
    expect(restless(guest({ role: 'crew', patience: 2, dishes: [] }))).toBe(false);
  });

  it('every pose of every boss is a picture the branch loads', () => {
    const keys = branchArtKeys('isekai');
    for (const who of [
      'ninja_seal', 'slime_human', 'dragon_fall', 'captain_in', 'crew_8', 'crew_mage', 'boat_crewed',
      'slime_bounce', 'slime_order', 'crew_goblin', 'crew_elder', 'crew_ogre', 'crew_pink', 'crew_shade',
      'dragon_menu', 'dragon_eat', 'dragon_wrong', 'dragon_right', 'dragon_sulk',
    ]) expect(keys).toContain(`br_isekai_boss_${who}`);
    for (const k of keys.filter((x) => x.startsWith('br_isekai_boss_'))) expect(R[k], k).toBeTruthy();
  });

  it('an entrance is over before the card comes up', () => {
    for (const short of [false, true]) {
      const t = short ? 0.95 : 2.5;
      expect(actAt(t, short)).toBe(1);
      expect(introFrame(t, short).card).toBeLessThan(1);
    }
    expect(actAt(0, false)).toBe(0);
  });

  it('the ninja entrance: a hand sign in smoke, then himself', () => {
    expect(ninjaFrame(0)).toMatchObject({ alpha: 0, seal: true, puff: false });
    expect(ninjaFrame(0.3).puff).toBe(true);
    expect(ninjaFrame(0.3).seal).toBe(true);
    expect(ninjaFrame(0.6)).toMatchObject({ alpha: 1, seal: false });
    expect(ninjaFrame(1).alpha).toBe(1);
  });

  it('the slime entrance: hops in from the left and squashes on the ground', () => {
    expect(slimeFrame(0)).toMatchObject({ alpha: 0, travel: 0, lift: 0 });
    const air = slimeFrame(0.5 / 3);
    expect(air.lift).toBeGreaterThan(50);
    expect(air.scaleX).toBeLessThan(1);
    expect(air.scaleY).toBeGreaterThan(1);
    const land = slimeFrame(0.34);
    expect(land.lift).toBeLessThan(10);
    expect(land.scaleX).toBeGreaterThan(1);
    expect(land.scaleY).toBeLessThan(1);
    expect(slimeFrame(1)).toEqual({ alpha: 1, travel: 1, lift: 0, scaleX: 1, scaleY: 1, hop: 3 });
  });

  it('the slime king sits in the middle and his friends fill the five seats', () => {
    const at = [0, 1, 2, 3, 4].map((s) => place('slime', s, s === 2 ? 'boss' : 'crew'));
    expect(at[2].x).toBe(640);
    for (let i = 1; i < 5; i++) expect(at[i].x - at[i - 1].x).toBeGreaterThanOrEqual(at[i].w);
    expect(at[0].x - at[0].w / 2).toBeGreaterThan(0);
    expect(at[4].x + at[4].w / 2).toBeLessThan(1280);
  });

  it('the slime looks the way it feels, and stands as a man from the last phase', () => {
    expect(pose(show('slime'), guest(), null)).toBe('ok');
    expect(pose(show('slime'), guest({ patience: 2 }), null)).toBe('angry');
    expect(pose(show('slime'), guest(), 'eat')).toBe('eat');
    expect(pose(show('slime'), guest(), 'order')).toBe('order');
    // still a slime while the smoke of the change hangs over the counter
    expect(pose(show('slime', { phase: 3, pause: 1 }), guest(), null)).toBe('ok');
    expect(pose(show('slime', { phase: 3 }), guest(), null)).toBe('human');
    expect(pose(show('slime', { phase: 3, ending: true }), guest({ dishes: [], full: true }), null)).toBe('human');
  });

  it('the dragon entrance: a giant shadow sweeps to and fro, falters, and he drops face first', () => {
    const start = dragonFrame(0);
    expect(start).toMatchObject({ alpha: 0, fall: false, land: false });
    expect(start.shadowAlpha).toBeGreaterThan(0);
    // off to the right, then back past the middle to the left, then home above himself
    expect(dragonFrame(0.55 / 6).shadowX).toBeGreaterThan(300);
    expect(dragonFrame(0.55 / 2).shadowX).toBeLessThan(-300);
    expect(Math.abs(dragonFrame(0.55 - 1e-9).shadowX)).toBeLessThan(1);
    // loses his balance above the middle: still only a shadow, wobbling
    const falter = dragonFrame(0.63);
    expect(Math.abs(falter.shadowX)).toBeLessThan(100);
    expect(Math.abs(falter.shadowAngle)).toBeGreaterThan(0);
    expect(falter.alpha).toBe(0);
    // falls face first: himself, dropping faster and faster, the shadow fading
    const high = dragonFrame(0.71);
    const low = dragonFrame(0.8);
    expect(low).toMatchObject({ alpha: 1, fall: true, land: false });
    expect(high.fall).toBe(true);
    expect(high.lift).toBeGreaterThan(low.lift);
    expect(low.lift).toBeGreaterThan(10);
    expect(low.shadowAlpha).toBeLessThan(dragonFrame(0.6).shadowAlpha);
    // flat on the floor
    expect(dragonFrame(1)).toMatchObject({ alpha: 1, lift: 0, fall: true, land: true, shadowAlpha: 0 });
  });

  it('the pirate entrance: the room quakes, she grinds into the right wall, and only smoke is left to see', () => {
    expect(pirateFrame(0)).toMatchObject({ sail: 0, hits: 0, rumble: 0, smoke: 0, empty: false, walk: 0, shade: 0, light: 0, out: false });
    const all = Array.from({ length: 201 }, (_, i) => ({ p: i / 200, ...pirateFrame(i / 200) }));
    for (let i = 1; i < all.length; i++) {
      expect(all[i].sail).toBeGreaterThanOrEqual(all[i - 1].sail);
      expect(all[i].hits).toBeGreaterThanOrEqual(all[i - 1].hits);
    }
    const first = all.find((f) => f.hits === 1)!;
    const moored = all.find((f) => f.sail === 1)!;
    // the floor trembles before she is there, she strikes short of her mooring and takes several blows to get in
    expect(pirateFrame(first.p - 0.05).rumble).toBeGreaterThan(0.2);
    expect(first.sail).toBeLessThan(0.95);
    expect(moored.hits).toBeGreaterThanOrEqual(4);
    expect(moored.p - first.p).toBeGreaterThan(0.2);
    // the smoke starts at the first blow, only ever thickens, and hides her by the time she stops
    for (const f of all) {
      if (f.p < first.p) expect(f.smoke).toBe(0);
      if (f.p >= moored.p && f.p < 0.8) expect(f.smoke).toBe(1);
      if (f.empty && f.p < 0.8) expect(f.smoke).toBe(1);
    }
    expect(pirateFrame((first.p + moored.p) / 2).smoke).toBeGreaterThan(0.2);
    expect(pirateFrame((first.p + moored.p) / 2).smoke).toBeLessThan(0.8);
  });

  it('she rams the left wall from outside before anybody sees her, and the last blow lets her in', () => {
    const all = Array.from({ length: 401 }, (_, i) => ({ p: i / 400, ...pirateFrame(i / 400) }));
    expect(all[0].rams).toBe(0);
    const last = all.find((f) => f.rams === 3)!;
    for (const f of all) if (f.rams < 3) expect(f.sail).toBe(0);
    // each blow is felt harder than the shaking before it
    for (let n = 1; n <= 3; n++) {
      const i = all.findIndex((f) => f.rams === n);
      expect(all[i].rumble).toBeGreaterThan(all[i - 1].rumble + 0.2);
    }
    // she bursts in, and has the whole shop to cross before the right wall
    expect(pirateFrame(last.p + 0.03).sail).toBeGreaterThan(0.12);
    expect(all.find((f) => f.hits === 1)!.p - last.p).toBeGreaterThan(0.15);
  });

  it('then the captain walks out of the smoke, a shadow first', () => {
    for (let p = 0; p <= 1; p += 0.005) {
      const f = pirateFrame(p);
      if (!f.empty) expect(f.shade).toBe(0);
      if (f.walk > 0) expect(f.rumble).toBeLessThan(0.3);
      if (f.walk < 0.7) expect(f.light).toBe(0);
      if (f.out) expect(f.walk).toBe(1);
    }
    expect(pirateFrame(1)).toMatchObject({ sail: 1, rumble: 0, smoke: 0, empty: true, walk: 1, shade: 1, light: 1, out: true });
  });

  it('the captain looks the way he feels, and his crew keep their one picture', () => {
    expect(pose(show('pirates'), guest(), null)).toBe('ok');
    expect(pose(show('pirates'), guest({ patience: 5 }), null)).toBe('wait');
    expect(pose(show('pirates'), guest({ patience: 2 }), null)).toBe('angry');
    expect(pose(show('pirates'), guest(), 'eat')).toBe('eat');
    // fed his four, he sits full and waits for the crew
    expect(pose(show('pirates'), guest({ dishes: [], full: true }), null)).toBe('full');
    expect(pose(show('pirates'), guest({ role: 'crew', patience: 1 }), 'eat')).toBeNull();
  });

  it('the dragon looks at his menu, sulks when kept waiting, and shows his guess', () => {
    const two = ['red_potion', 'bone_meat'];
    expect(pose(show('dragon'), guest({ dishes: two }), null)).toBe('menu');
    expect(pose(show('dragon'), guest({ dishes: two, patience: 2 }), null)).toBe('sulk');
    expect(pose(show('dragon'), guest({ dishes: two }), 'eat')).toBe('eat');
    expect(pose(show('dragon'), guest({ dishes: two }), 'wrong')).toBe('wrong');
    expect(pose(show('dragon'), guest({ dishes: two }), 'right')).toBe('right');
    expect(pose(show('dragon'), guest({ dishes: [], full: true }), null)).toBe('right');
    expect(pose(show('dragon'), guest({ dishes: two, patience: 2 }), 'angry')).toBe('sulk');
  });

  it('the dragon row: nine dishes in a line, crossed out one by one, the secret lit only once it is found', () => {
    const menu = ['red_potion', 'bone_meat', 'honey_toast', 'slime_bun', 'guild_ramen', 'blue_potion', 'slime_jelly', 'hero_curry', 'dragon_omurice'];
    const row = dragonSlots(menu, ['bone_meat', 'hero_curry'], null);
    expect(row.map((s) => s.dish)).toEqual(menu);
    expect(row.map((s) => s.crossed)).toEqual([false, true, false, false, false, false, false, true, false]);
    expect(row.every((s) => !s.lit)).toBe(true);
    expect(row[4].x).toBe(640);
    for (let i = 1; i < row.length; i++) expect(row[i].x - row[i - 1].x).toBe(76);
    expect(row[0].x - 34).toBeGreaterThan(0);
    expect(row[8].x + 34).toBeLessThan(1280);
    const found = dragonSlots(menu, ['bone_meat'], 'slime_bun');
    expect(found.filter((s) => s.lit).map((s) => s.dish)).toEqual(['slime_bun']);
    expect(found[3]).toMatchObject({ crossed: false, lit: true });
    expect(found[1]).toMatchObject({ crossed: true, lit: false });
  });

  it('the bar sits under the menu, and the picture ends at the counter', () => {
    expect(showBar(place('dragon', 2, 'boss'))).toEqual({ x: 136, y: 266 });
    expect(showBar(place('ninja', 0, 'clone'))).toEqual({ x: -60, y: 205 });
    expect(showCenterY(404, 196)).toBe(404 + 14 - 98);
  });

  it('has every text in both languages', () => {
    for (const n of ['ninja', 'slime', 'dragon', 'pirates']) {
      for (const k of ['name', 'title', 'quote', 'hint', 'goal', 'hungry']) {
        expect((branchTh as Record<string, string>)[`branch.boss.${n}.${k}`], `${n}.${k}`).toBeTruthy();
        expect((branchEn as Record<string, string>)[`branch.boss.${n}.${k}`], `${n}.${k}`).toBeTruthy();
      }
    }
  });
});
