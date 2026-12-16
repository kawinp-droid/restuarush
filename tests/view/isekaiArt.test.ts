import { describe, it, expect } from 'vitest';
import art from '../../src/rasterArt.json';

const ART = art as Record<string, { w: number; h: number }>;
const MOODS = ['happy', 'wait1', 'wait2', 'angry'];
const DISHES = ['red_potion', 'bone_meat', 'honey_toast', 'slime_bun', 'guild_ramen', 'blue_potion', 'slime_jelly', 'hero_curry', 'dragon_omurice'];
const RAWS = ['raw_noodles', 'raw_meat', 'dragon_egg', 'raw_dough', 'raw_bread'];
const COOKED = ['isk_noodles', 'roast_meat', 'fried_egg', 'bun', 'toast', 'rice'];
const SAUCES = ['curry_sauce', 'tomato_sauce', 'fish_cake', 'herb', 'honey_butter', 'sprinkles', 'jelly'];
const STATIONS = ['cauldron', 'dragon', 'mimic', 'potion'];

const KEYS = [
  'br_isekai_bg', 'cut_ext_isekai', 'cut_arrive_isekai',
  ...DISHES.map((d) => `br_isekai_dish_${d}`),
  ...RAWS.map((r) => `br_isekai_raw_${r}`),
  ...[...COOKED, ...SAUCES].map((p) => `br_isekai_part_${p}`),
  ...[0, 1, 2, 3, 4, 5].map((i) => `br_isekai_tray_${i}`),
  ...SAUCES.map((s) => `br_isekai_bin_${s}`),
  ...STATIONS.map((s) => `br_isekai_machine_${s}`),
];

describe('isekai art', () => {
  it.each(KEYS)('%s is cut', (key) => expect(ART[key]).toBeDefined());

  it.each([1, 2, 3, 4, 5, 6, 7, 8])('customer %i keeps one size through every mood', (n) => {
    const moods = MOODS.map((m) => ART[`br_isekai_cust_${n}_${m}`]);
    for (const m of moods) expect(m).toBeDefined();
    expect(new Set(moods.map((m) => `${m.w}x${m.h}`)).size).toBe(1);
  });
});
