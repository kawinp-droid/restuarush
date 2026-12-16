/**
 * The branch shops (v0.6.0), from the user's docs in art-src/branches/*\/*_branch.md; isekai from
 * docs/superpowers/specs/2026-12-16-isekai-branch-design.md.
 *
 * A dish is 1–4 parts dropped on a plate in any order. A part comes from a station (cooked from an
 * input taken off a tray or out of a pot), straight off a tray, or out of a small pot on the counter.
 * Tray items that are not parts (raw battered fish, raw noodles…) show with their tray's picture.
 *
 * The ways to play copy the main shop so a player already knows them: a grill cooks and then burns
 * (no flipping), a fryer/boiler gives portions, an oven bakes, a drink machine is tapped and fills by
 * itself, a case is taken from, and a blender blends once ice and one flavour are both dropped in.
 */
export type BranchId = 'beach' | 'kyoto' | 'rooftop' | 'amphawa' | 'isekai';
export const BRANCH_IDS: readonly BranchId[] = ['beach', 'kyoto', 'rooftop', 'amphawa', 'isekai'];

/** Ways to play: put on–take, load–take portions, bake, tap to fill, take from a case, ice + flavour to blend. */
export type StationKind = 'grill' | 'batch' | 'oven' | 'fill' | 'shelf' | 'blend';

/** What a blender needs besides its flavour. */
export const ICE = 'ice';

export interface StationDef {
  id: string;
  kind: StationKind;
  /** Cook spots (grill/oven), machines (batch: one, a second is bought), jugs (blend) or taps (fill/shelf: one per thing it makes). */
  slots: number;
  /** Seconds to cook (grill/oven/batch), fill a cup or blend. */
  cookSec: number;
  /** Seconds a done part waits before it burns; null = never burns. */
  burnSec: number | null;
  /** The parts it outputs. */
  makes: readonly string[];
  /** Index of its picture in the `*_stations` sheet (two ways to play can share one picture). */
  pic: number;
}

export interface PartDef {
  id: string;
  /** A station id, `'tray'` (one of the six trays) or `'pot'` (a small pot on the counter). */
  from: string;
  /** For a part a grill/oven/batch/blend station makes: the item loaded into it (a blender's flavour). */
  input?: string;
  /** A whole drink (blended, or isekai's potions from the dispenser): drawn with its dish's picture. */
  dishPic?: boolean;
}

export interface DishDef { id: string; parts: readonly string[]; price: number; hot: boolean; quick: boolean }

/** Where things are kept: per station id the bins along its front, and 'plates' for the sauce box. */
export type Bins = Readonly<Record<string, readonly string[]>>;

export type Gimmick = 'wave' | 'hot' | 'vip' | 'drift' | 'guests';

export interface BranchDef {
  id: BranchId;
  unlockLevel: number;
  cost: number;
  gimmick: Gimmick;
  stations: readonly StationDef[];
  parts: readonly PartDef[];
  /** What each of the six trays gives, left to right (a part, or a raw item for a station). */
  trays: readonly string[];
  /** Raw items kept in a pot (not on a tray), each drawn with the picture `br_<b>_part_<value>`. */
  potRaws?: Readonly<Record<string, string>>;
  /** Every tray and pot item in exactly one bin: under the station it is for, or in the sauce box. */
  bins: Bins;
  dishes: readonly DishDef[];
  /** The 9 dish ids in the order they open. */
  unlockOrder: readonly string[];
  /** The customers' picture keys (four; isekai eight, in the order of its guests). */
  customers: readonly string[];
}

/** Coins a part is worth on a dish (the main menu's average per part). */
export const PART_PRICE = 8;

const GRILL = { cookSec: 4, burnSec: 5 } as const;
const OVEN = { cookSec: 6, burnSec: 5 } as const;
const BATCH = { cookSec: 5, burnSec: null } as const;
const FILL = { cookSec: 3, burnSec: null } as const;
const SHELF = { cookSec: 0, burnSec: null } as const;
const BLEND = { cookSec: 3, burnSec: null } as const;
/** Portions a batch load gives. */
export const BATCH_PORTIONS = 3;

const st = (id: string, kind: StationKind, pic: number, makes: string[], slots?: number): StationDef => {
  const t = { grill: GRILL, oven: OVEN, batch: BATCH, fill: FILL, shelf: SHELF, blend: BLEND }[kind];
  // like the main shop: a grill or oven has two spots, a blender two jugs on one machine, a fryer / boiler starts as one machine
  // (more are bought, or come with a dish that needs two of its things); a drink tap or case has one per drink
  const n = slots ?? (kind === 'grill' || kind === 'oven' || kind === 'blend' ? 2 : kind === 'batch' ? 1 : makes.length);
  return { id, kind, pic, makes, slots: n, cookSec: t.cookSec, burnSec: t.burnSec };
};
const p = (id: string, from: string, input?: string): PartDef => (input ? { id, from, input } : { id, from });
/** A drink the blender makes whole from `flavour` (and ice). */
const drink = (id: string, from: string, flavour: string): PartDef => ({ id, from, input: flavour, dishPic: true });
/** `work` = how many parts the dish is worth (a blended drink is two: the ice and the flavour). */
const dish = (id: string, parts: string[], flags: { hot?: boolean; quick?: boolean; work?: number } = {}): DishDef => ({
  id, parts, price: PART_PRICE * (flags.work ?? parts.length), hot: !!flags.hot, quick: !!flags.quick,
});
const custs = (b: BranchId, n = 4): string[] => Array.from({ length: n }, (_, i) => `br_${b}_cust_${i + 1}`);

const beach: BranchDef = {
  id: 'beach', unlockLevel: 50, cost: 120000, gimmick: 'wave',
  // picture 0 of the sheet is the wooden counter: the plates sit on it, it is not a station
  stations: [
    st('grill', 'grill', 1, ['grilled_shrimp', 'grilled_squid']),
    st('fryer', 'batch', 2, ['fried_fish', 'fries']),
    st('blender', 'blend', 3, ['mango_smoothie', 'strawberry_smoothie', 'coconut_shake']),
    st('softserve', 'fill', 4, ['softserve_vanilla', 'softserve_thaitea']),
  ],
  parts: [
    p('shrimp_raw', 'tray'), p('grilled_shrimp', 'grill', 'shrimp_raw'), p('squid_raw', 'tray'), p('grilled_squid', 'grill', 'squid_raw'),
    p('seafood_sauce', 'pot'), p('fried_fish', 'fryer', 'fish_battered'), p('fries', 'fryer', 'fries_raw'), p('tartar_lemon', 'pot'),
    p('mango', 'tray'), p('strawberry', 'tray'),
    drink('mango_smoothie', 'blender', 'mango'), drink('strawberry_smoothie', 'blender', 'strawberry'), drink('coconut_shake', 'blender', 'coconut'),
    p('softserve_vanilla', 'softserve'), p('softserve_thaitea', 'softserve'), p('sprinkles_cherry', 'pot'),
  ],
  trays: ['shrimp_raw', 'squid_raw', 'fish_battered', 'fries_raw', 'mango', 'strawberry'],
  potRaws: { coconut: 'coconut', [ICE]: ICE },
  bins: {
    grill: ['shrimp_raw', 'squid_raw'], fryer: ['fish_battered', 'fries_raw'], blender: [ICE, 'mango', 'strawberry', 'coconut'], softserve: [],
    plates: ['seafood_sauce', 'tartar_lemon', 'sprinkles_cherry'],
  },
  dishes: [
    dish('grilled_seafood', ['grilled_shrimp', 'grilled_squid', 'seafood_sauce']),
    dish('fish_chips', ['fried_fish', 'fries', 'tartar_lemon']),
    dish('seafood_platter', ['grilled_shrimp', 'grilled_squid', 'fried_fish', 'seafood_sauce']),
    dish('mango_smoothie', ['mango_smoothie'], { quick: true, work: 2 }),
    dish('strawberry_smoothie', ['strawberry_smoothie'], { quick: true, work: 2 }),
    dish('coconut_shake', ['coconut_shake'], { quick: true, work: 2 }),
    dish('vanilla_softserve', ['softserve_vanilla', 'sprinkles_cherry'], { quick: true }),
    dish('thaitea_softserve', ['softserve_thaitea'], { quick: true, work: 2 }),
    dish('tropical_sundae', ['softserve_vanilla', 'mango', 'strawberry', 'sprinkles_cherry']),
  ],
  unlockOrder: ['mango_smoothie', 'grilled_seafood', 'strawberry_smoothie', 'thaitea_softserve', 'fish_chips', 'coconut_shake', 'vanilla_softserve', 'seafood_platter', 'tropical_sundae'],
  customers: custs('beach'),
};

const kyoto: BranchDef = {
  id: 'kyoto', unlockLevel: 100, cost: 150000, gimmick: 'hot',
  stations: [
    st('boiler', 'batch', 0, ['ramen_noodles']),
    st('takoyaki_pan', 'grill', 1, ['takoyaki_balls']),
    st('charcoal', 'grill', 2, ['eel_grilled', 'yakitori_grilled']),
    st('tea', 'fill', 3, ['matcha_bowl', 'tea_cup']),
  ],
  parts: [
    p('ramen_noodles', 'boiler', 'noodles_raw'), p('chashu', 'tray'), p('egg_half', 'pot'), p('nori_scallion', 'pot'),
    p('octopus_diced', 'tray'), p('takoyaki_balls', 'takoyaki_pan', 'octopus_diced'), p('takoyaki_sauce', 'pot'), p('katsuobushi', 'pot'),
    p('eel_raw', 'tray'), p('eel_grilled', 'charcoal', 'eel_raw'), p('rice', 'pot'), p('chicken_skewer_raw', 'tray'),
    p('yakitori_grilled', 'charcoal', 'chicken_skewer_raw'), p('matcha_bowl', 'tea'), p('tea_cup', 'tea'), p('dango', 'tray'),
  ],
  trays: ['noodles_raw', 'chashu', 'octopus_diced', 'eel_raw', 'chicken_skewer_raw', 'dango'],
  bins: {
    tea: ['dango'], boiler: ['noodles_raw', 'chashu'], takoyaki_pan: ['octopus_diced'], charcoal: ['eel_raw', 'chicken_skewer_raw'],
    plates: ['egg_half', 'nori_scallion', 'takoyaki_sauce', 'katsuobushi', 'rice'],
  },
  dishes: [
    dish('tonkotsu_ramen', ['ramen_noodles', 'chashu', 'egg_half', 'nori_scallion'], { hot: true }),
    dish('shoyu_ramen', ['ramen_noodles', 'chashu', 'nori_scallion'], { hot: true }),
    dish('miso_ramen', ['ramen_noodles', 'egg_half', 'nori_scallion'], { hot: true }),
    dish('takoyaki', ['takoyaki_balls', 'takoyaki_sauce', 'katsuobushi'], { hot: true }),
    dish('unadon', ['rice', 'eel_grilled'], { hot: true }),
    dish('yakitori', ['yakitori_grilled', 'yakitori_grilled'], { hot: true }),
    dish('matcha', ['matcha_bowl'], { quick: true, work: 2 }),
    dish('hojicha_latte', ['tea_cup'], { quick: true, work: 2 }),
    dish('tricolor_dango', ['dango'], { quick: true }),
  ],
  unlockOrder: ['shoyu_ramen', 'matcha', 'tricolor_dango', 'yakitori', 'tonkotsu_ramen', 'hojicha_latte', 'takoyaki', 'miso_ramen', 'unadon'],
  customers: custs('kyoto'),
};

// the rooftop sheets came out a little different from its doc: the recipes follow the pictures
const rooftop: BranchDef = {
  id: 'rooftop', unlockLevel: 150, cost: 200000, gimmick: 'vip',
  stations: [
    st('steak_grill', 'grill', 0, ['wagyu_seared']),
    st('oven', 'oven', 1, ['lobster_baked', 'lava_cake']),
    st('pasta', 'batch', 2, ['pasta']),
    st('bar', 'blend', 3, ['rose_mocktail', 'blue_mocktail']),
  ],
  parts: [
    p('wagyu_raw', 'tray'), p('wagyu_seared', 'steak_grill', 'wagyu_raw'), p('rosemary_garlic', 'pot'), p('asparagus', 'tray'),
    p('lobster_raw', 'tray'), p('lobster_baked', 'oven', 'lobster_raw'), p('cheese_grated', 'pot'), p('lemon', 'pot'),
    p('pasta', 'pasta', 'pasta_raw'), p('truffle', 'tray'), p('cream_sauce', 'pot'),
    drink('rose_mocktail', 'bar', 'red_syrup'), drink('blue_mocktail', 'bar', 'blue_syrup'), p('lava_cake', 'oven', 'cake_mix'), p('gold_berry', 'tray'),
  ],
  trays: ['wagyu_raw', 'lobster_raw', 'pasta_raw', 'truffle', 'asparagus', 'gold_berry'],
  potRaws: { cake_mix: 'lava_cake', red_syrup: 'red_syrup', blue_syrup: 'blue_syrup', [ICE]: ICE },
  bins: {
    steak_grill: ['wagyu_raw', 'asparagus'], oven: ['lobster_raw', 'cake_mix', 'gold_berry'], pasta: ['pasta_raw', 'truffle'], bar: [ICE, 'red_syrup', 'blue_syrup'],
    plates: ['rosemary_garlic', 'cheese_grated', 'lemon', 'cream_sauce'],
  },
  dishes: [
    dish('wagyu_steak', ['wagyu_seared', 'asparagus', 'rosemary_garlic']),
    dish('fillet_mash', ['wagyu_seared', 'cream_sauce']),
    dish('surf_turf', ['wagyu_seared', 'lobster_baked', 'lemon']),
    dish('lobster_thermidor', ['lobster_baked', 'cheese_grated']),
    dish('truffle_pasta', ['pasta', 'truffle', 'cream_sauce', 'cheese_grated']),
    dish('caviar_scallops', ['truffle', 'lemon']),
    dish('rose_mocktail', ['rose_mocktail'], { quick: true, work: 2 }),
    dish('blue_mocktail', ['blue_mocktail'], { quick: true, work: 2 }),
    dish('lava_cake', ['lava_cake', 'gold_berry']),
  ],
  unlockOrder: ['wagyu_steak', 'blue_mocktail', 'rose_mocktail', 'fillet_mash', 'caviar_scallops', 'lobster_thermidor', 'truffle_pasta', 'lava_cake', 'surf_turf'],
  customers: custs('rooftop'),
};

const amphawa: BranchDef = {
  id: 'amphawa', unlockLevel: 200, cost: 250000, gimmick: 'drift',
  // station pictures are the vintage set (docs/art-request-18): blanching pot, iron pans,
  // charcoal grill, coconut jar and dessert cabinet, one picture each. The fryer's cracklings are
  // pan-fried on the griddle instead, beside the oysters: one pan station, no separate fryer.
  stations: [
    st('boiler', 'batch', 0, ['noodles', 'pork_meatball']),
    st('griddle', 'grill', 3, ['oysters_mussels', 'pork_cracklings']),
    st('charcoal', 'grill', 2, ['blood_cockles', 'pork_skewers']),
    // the dessert corner: the jar pours coconut milk only; lod chong noodles and khanom krok wait ready in the case
    st('coconut_jar', 'fill', 1, ['coconut_milk']),
    st('dessert_case', 'shelf', 5, ['lod_chong', 'khanom_krok']),
  ],
  parts: [
    p('noodles', 'boiler', 'noodles_raw'), p('pork_meatball', 'boiler', 'pork_raw'), p('morning_glory', 'pot'), p('pork_cracklings', 'griddle', 'pork_raw'),
    p('oysters_mussels', 'griddle', 'oysters_raw'), p('blood_cockles', 'charcoal', 'cockles_raw'), p('seafood_sauce', 'pot'),
    p('pork_skewers', 'charcoal', 'skewers_raw'), p('satay_sauce', 'pot'),
    p('lod_chong', 'dessert_case'), p('coconut_milk', 'coconut_jar'), p('scallion_corn', 'pot'), p('sticky_rice', 'pot'), p('khanom_krok', 'dessert_case'),
  ],
  trays: ['noodles_raw', 'pork_raw', 'oysters_raw', 'cockles_raw', 'skewers_raw'],
  bins: {
    // pork_raw keeps its tray under the boiler (meatballs; cracklings take from the same tray, one stand over);
    // scallion_corn stands under the griddle (hoi tod and khanom krok take from there).
    boiler: ['noodles_raw', 'pork_raw'], griddle: ['scallion_corn', 'oysters_raw'], charcoal: ['cockles_raw', 'skewers_raw'], coconut_jar: [], dessert_case: [],
    plates: ['morning_glory', 'seafood_sauce', 'satay_sauce', 'sticky_rice'],
  },
  dishes: [
    dish('boat_noodles', ['noodles', 'pork_meatball', 'morning_glory', 'pork_cracklings']),
    dish('hoi_tod', ['oysters_mussels', 'scallion_corn']),
    dish('pad_thai', ['noodles', 'pork_skewers', 'scallion_corn']),
    dish('moo_satay', ['pork_skewers', 'satay_sauce']),
    dish('hoi_klang_pao', ['blood_cockles', 'seafood_sauce']),
    dish('lod_chong', ['lod_chong', 'coconut_milk'], { quick: true }),
    dish('khanom_krok', ['khanom_krok', 'scallion_corn'], { quick: true }),
    dish('coconut_dessert', ['sticky_rice', 'coconut_milk'], { quick: true }),
  ],
  unlockOrder: ['moo_satay', 'hoi_klang_pao', 'lod_chong', 'khanom_krok', 'boat_noodles', 'hoi_tod', 'pad_thai', 'coconut_dessert'],
  customers: custs('amphawa'),
};

const isekai: BranchDef = {
  id: 'isekai', unlockLevel: 250, cost: 300000, gimmick: 'guests',
  stations: [
    st('cauldron', 'batch', 0, ['isk_noodles']),
    st('dragon', 'grill', 1, ['roast_meat', 'fried_egg', 'toast']),
    st('mimic', 'oven', 2, ['bun']),
    st('potion', 'fill', 3, ['red_potion', 'blue_potion']),
  ],
  parts: [
    p('isk_noodles', 'cauldron', 'raw_noodles'), p('roast_meat', 'dragon', 'raw_meat'), p('fried_egg', 'dragon', 'dragon_egg'),
    p('bun', 'mimic', 'raw_dough'), p('toast', 'dragon', 'raw_bread'), p('rice', 'tray'),
    { id: 'red_potion', from: 'potion', dishPic: true }, { id: 'blue_potion', from: 'potion', dishPic: true },
    p('curry_sauce', 'pot'), p('tomato_sauce', 'pot'), p('fish_cake', 'pot'), p('herb', 'pot'), p('honey_butter', 'pot'), p('sprinkles', 'pot'), p('jelly', 'pot'),
  ],
  trays: ['raw_noodles', 'raw_meat', 'dragon_egg', 'raw_dough', 'raw_bread', 'rice'],
  bins: {
    // the rice is ready to serve; its tray only stands beside the noodles
    cauldron: ['raw_noodles', 'rice'], dragon: ['raw_meat', 'dragon_egg', 'raw_bread'], mimic: ['raw_dough'], potion: [],
    plates: ['curry_sauce', 'tomato_sauce', 'fish_cake', 'herb', 'honey_butter', 'sprinkles', 'jelly'],
  },
  dishes: [
    dish('red_potion', ['red_potion'], { quick: true, work: 2 }),
    dish('bone_meat', ['roast_meat', 'herb']),
    dish('honey_toast', ['toast', 'honey_butter']),
    dish('slime_bun', ['bun', 'sprinkles']),
    dish('guild_ramen', ['isk_noodles', 'fish_cake', 'fried_egg', 'herb'], { hot: true }),
    dish('blue_potion', ['blue_potion'], { quick: true, work: 2 }),
    dish('slime_jelly', ['jelly', 'sprinkles'], { quick: true }),
    dish('hero_curry', ['rice', 'curry_sauce', 'roast_meat'], { hot: true }),
    dish('dragon_omurice', ['rice', 'fried_egg', 'tomato_sauce']),
  ],
  unlockOrder: ['red_potion', 'bone_meat', 'honey_toast', 'slime_bun', 'guild_ramen', 'blue_potion', 'slime_jelly', 'hero_curry', 'dragon_omurice'],
  customers: custs('isekai', 8),
};

/**
 * Dish prices per branch (the star targets follow, so stars stay as hard; only the coins grow).
 * Amphawa (boats drift past) pays three quarters again; isekai, the last and dearest branch, double.
 */
export const BRANCH_PRICE_MULT: Record<BranchId, number> = { beach: 1, kyoto: 1, rooftop: 1, amphawa: 1.75, isekai: 2 };
const priced = (b: BranchDef): BranchDef => ({ ...b, dishes: b.dishes.map((d) => ({ ...d, price: d.price * BRANCH_PRICE_MULT[b.id] })) });

export const BRANCHES: Record<BranchId, BranchDef> = { beach: priced(beach), kyoto: priced(kyoto), rooftop: priced(rooftop), amphawa: priced(amphawa), isekai: priced(isekai) };

export const isBranchId = (v: unknown): v is BranchId => (BRANCH_IDS as readonly unknown[]).includes(v);

export function branchDish(b: BranchId, id: string): DishDef {
  const d = BRANCHES[b].dishes.find((x) => x.id === id);
  if (!d) throw new Error(`unknown dish ${b}/${id}`);
  return d;
}

export function branchPart(b: BranchId, id: string): PartDef {
  const d = BRANCHES[b].parts.find((x) => x.id === id);
  if (!d) throw new Error(`unknown part ${b}/${id}`);
  return d;
}

export const isPart = (b: BranchId, id: string): boolean => BRANCHES[b].parts.some((x) => x.id === id);

export function branchStation(b: BranchId, id: string): StationDef {
  const s = BRANCHES[b].stations.find((x) => x.id === id);
  if (!s) throw new Error(`unknown station ${b}/${id}`);
  return s;
}

/** The station a part is made at, or null for one taken off a tray or out of a pot. */
export function stationOf(b: BranchId, part: string): string | null {
  const from = branchPart(b, part).from;
  return from === 'tray' || from === 'pot' ? null : from;
}

/** The items the six trays give. */
export const trayItems = (b: BranchId): readonly string[] => BRANCHES[b].trays;

/** What the pots give: parts, then raw items for a station (ice too). */
export const potItems = (b: BranchId): string[] => [...BRANCHES[b].parts.filter((x) => x.from === 'pot').map((x) => x.id), ...Object.keys(BRANCHES[b].potRaws ?? {})];

/** The bins along a station's front, or the sauce box's ('plates'). */
export const binsOf = (b: BranchId, at: string): readonly string[] => BRANCHES[b].bins[at] ?? [];

/**
 * What goes into a dish, for the recipe list on the pause screen (v0.7.0): its parts, except that a
 * drink blended whole shows the ice and its flavour (what the player actually puts in).
 */
export function branchRecipe(b: BranchId, dish: string): string[] {
  const parts = branchDish(b, dish).parts;
  if (parts.length === 1) {
    const p = branchPart(b, parts[0]);
    if (p.dishPic && p.input) return [ICE, p.input];
  }
  return [...parts];
}

/** The ice bucket and a scoop of ice (every branch with a blender shares them). */
export const ICE_ART = { bucket: 'br_ice_bucket', scoop: 'br_ice' } as const;

/** The picture of anything the player can hold: a part's own (a drink's dish), a tray item's tray, a pot raw's part. */
export function itemArt(b: BranchId, item: string): string {
  if (item === ICE) return ICE_ART.scoop;
  if (isPart(b, item)) return branchPart(b, item).dishPic ? `br_${b}_dish_${item}` : `br_${b}_part_${item}`;
  const tray = BRANCHES[b].trays.indexOf(item);
  // isekai's raw food has a picture of its own; the other branches show the whole tray
  if (tray >= 0) return b === 'isekai' ? `br_${b}_raw_${item}` : `br_${b}_tray_${tray}`;
  const like = BRANCHES[b].potRaws?.[item];
  return like ? `br_${b}_part_${like}` : `br_${b}_part_${item}`;
}

/** The picture of an item's bin in the kitchen: its tray from the `*_trays` sheet when it has one. */
export function binArt(b: BranchId, item: string): string {
  if (item === ICE) return ICE_ART.bucket;
  const tray = BRANCHES[b].trays.indexOf(item);
  // the rest have their own tray picture (docs/art-request-15)
  return tray >= 0 ? `br_${b}_tray_${tray}` : `br_${b}_bin_${item}`;
}

/** A station's machine picture: short and wide, made to sit on its counter (docs/art-request-15). */
export const machineArt = (b: BranchId, station: string): string => `br_${b}_machine_${station}`;

/** The stations the dishes in `menu` need. */
export function stationsFor(b: BranchId, menu: readonly string[]): Set<string> {
  const out = new Set<string>();
  for (const id of menu) for (const part of branchDish(b, id).parts) {
    const s = stationOf(b, part);
    if (s) out.add(s);
  }
  return out;
}

/**
 * Whether the bin of `item` under station `at` ('plates' = the sauce box) gives anything on this menu:
 * it opens with its station, and also by itself when a dish takes the item straight off it (Amphawa's
 * scallion-corn stands under the griddle, and khanom krok needs it levels before the griddle opens).
 */
export function binOpen(b: BranchId, at: string, item: string, menu: readonly string[]): boolean {
  return at === 'plates' || stationsFor(b, menu).has(at) || menu.some((id) => branchDish(b, id).parts.includes(item));
}

/**
 * A fryer or boiler that one dish on `menu` needs two different things from gets its second machine
 * free (with one, the first thing's leftover portions block the second).
 */
export function needsTwoMachines(b: BranchId, station: string, menu: readonly string[]): boolean {
  const s = BRANCHES[b].stations.find((x) => x.id === station);
  if (!s || s.kind !== 'batch') return false;
  return menu.some((id) => new Set(branchDish(b, id).parts.filter((q) => BRANCHES[b].parts.find((x) => x.id === q)?.from === station)).size > 1);
}
