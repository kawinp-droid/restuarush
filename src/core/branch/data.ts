/**
 * The four branch shops (v0.6.0), from the user's docs in art-src/branches/*\/*_branch.md.
 *
 * A dish is 1–4 parts dropped on a plate in any order. A part comes from a station (cooked from an
 * input taken off a tray or out of a pot), straight off a tray, or out of a small pot on the counter.
 * Parts are listed in the order of the `*_ingredients` sheet (picture i = parts[i]); tray items that
 * are not parts (raw battered fish, raw noodles…) show with their tray's picture.
 */
export type BranchId = 'beach' | 'kyoto' | 'rooftop' | 'amphawa';
export const BRANCH_IDS: readonly BranchId[] = ['beach', 'kyoto', 'rooftop', 'amphawa'];

/** The main shop's ways to play: place–flip–take, load–wait–take portions, bake, fill a cup, hold, take from a case. */
export type StationKind = 'grill' | 'batch' | 'oven' | 'fill' | 'hold' | 'shelf';

export interface StationDef {
  id: string;
  kind: StationKind;
  /** Cook spots (grill/oven), pots (batch) or levers (fill/hold/shelf: one per thing it makes). */
  slots: number;
  /** Seconds to cook a side (grill), the whole part (oven/batch), fill a cup or hold the lever. */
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
  /** For a part a grill/oven/batch station cooks: the item loaded into it. */
  input?: string;
}

export interface DishDef { id: string; parts: readonly string[]; price: number; hot: boolean; quick: boolean }

export type Gimmick = 'wave' | 'hot' | 'vip' | 'drift';

export interface BranchDef {
  id: BranchId;
  unlockLevel: number;
  cost: number;
  gimmick: Gimmick;
  stations: readonly StationDef[];
  parts: readonly PartDef[];
  /** What each of the six trays gives, left to right (a part, or a raw item for a station). */
  trays: readonly string[];
  /** Raw items kept in a pot (not on a tray), each drawn with the picture of the part it becomes. */
  potRaws?: Readonly<Record<string, string>>;
  dishes: readonly DishDef[];
  /** The 9 dish ids in the order they open. */
  unlockOrder: readonly string[];
  /** The four customers' picture keys. */
  customers: readonly string[];
}

/** Coins a part is worth on a dish (the main menu's average per part). */
export const PART_PRICE = 8;

const GRILL = { cookSec: 4, burnSec: 5 } as const;
const OVEN = { cookSec: 6, burnSec: 5 } as const;
const BATCH = { cookSec: 5, burnSec: null } as const;
const FILL = { cookSec: 3, burnSec: null } as const;
const HOLD = { cookSec: 2, burnSec: null } as const;
const SHELF = { cookSec: 0, burnSec: null } as const;
/** Portions a batch load gives. */
export const BATCH_PORTIONS = 3;

const st = (id: string, kind: StationKind, pic: number, makes: string[], slots?: number): StationDef => {
  const t = { grill: GRILL, oven: OVEN, batch: BATCH, fill: FILL, hold: HOLD, shelf: SHELF }[kind];
  const n = slots ?? (kind === 'grill' || kind === 'oven' ? 2 : kind === 'batch' ? 1 : makes.length);
  return { id, kind, pic, makes, slots: n, cookSec: t.cookSec, burnSec: t.burnSec };
};
const p = (id: string, from: string, input?: string): PartDef => (input ? { id, from, input } : { id, from });
const dish = (id: string, parts: string[], flags: { hot?: boolean; quick?: boolean } = {}): DishDef => ({
  id, parts, price: PART_PRICE * parts.length, hot: !!flags.hot, quick: !!flags.quick,
});
const custs = (b: BranchId): string[] => [1, 2, 3, 4].map((n) => `br_${b}_cust_${n}`);

const beach: BranchDef = {
  id: 'beach', unlockLevel: 150, cost: 120000, gimmick: 'wave',
  // picture 0 of the sheet is the wooden counter: the plates sit on it, it is not a station
  stations: [
    st('grill', 'grill', 1, ['grilled_shrimp', 'grilled_squid']),
    st('fryer', 'batch', 2, ['fried_fish', 'fries'], 2),
    st('blender', 'fill', 3, ['cup'], 2),
    st('softserve', 'hold', 4, ['softserve_vanilla', 'softserve_thaitea']),
  ],
  parts: [
    p('shrimp_raw', 'tray'), p('grilled_shrimp', 'grill', 'shrimp_raw'), p('squid_raw', 'tray'), p('grilled_squid', 'grill', 'squid_raw'),
    p('seafood_sauce', 'pot'), p('fried_fish', 'fryer', 'fish_battered'), p('fries', 'fryer', 'fries_raw'), p('tartar_lemon', 'pot'),
    p('mango', 'tray'), p('strawberry', 'tray'), p('coconut', 'pot'), p('cup', 'blender'),
    p('waffle_cone', 'pot'), p('softserve_vanilla', 'softserve'), p('softserve_thaitea', 'softserve'), p('sprinkles_cherry', 'pot'),
  ],
  trays: ['shrimp_raw', 'squid_raw', 'fish_battered', 'fries_raw', 'mango', 'strawberry'],
  dishes: [
    dish('grilled_seafood', ['grilled_shrimp', 'grilled_squid', 'seafood_sauce']),
    dish('fish_chips', ['fried_fish', 'fries', 'tartar_lemon']),
    dish('seafood_platter', ['grilled_shrimp', 'grilled_squid', 'fried_fish', 'seafood_sauce']),
    dish('mango_smoothie', ['cup', 'mango'], { quick: true }),
    dish('strawberry_smoothie', ['cup', 'strawberry'], { quick: true }),
    dish('coconut_shake', ['cup', 'coconut'], { quick: true }),
    dish('vanilla_softserve', ['waffle_cone', 'softserve_vanilla', 'sprinkles_cherry'], { quick: true }),
    dish('thaitea_softserve', ['waffle_cone', 'softserve_thaitea'], { quick: true }),
    dish('tropical_sundae', ['softserve_vanilla', 'mango', 'strawberry', 'sprinkles_cherry']),
  ],
  unlockOrder: ['mango_smoothie', 'grilled_seafood', 'strawberry_smoothie', 'thaitea_softserve', 'fish_chips', 'coconut_shake', 'vanilla_softserve', 'seafood_platter', 'tropical_sundae'],
  customers: custs('beach'),
};

const kyoto: BranchDef = {
  id: 'kyoto', unlockLevel: 200, cost: 150000, gimmick: 'hot',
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
  dishes: [
    dish('tonkotsu_ramen', ['ramen_noodles', 'chashu', 'egg_half', 'nori_scallion'], { hot: true }),
    dish('shoyu_ramen', ['ramen_noodles', 'chashu', 'nori_scallion'], { hot: true }),
    dish('miso_ramen', ['ramen_noodles', 'egg_half', 'nori_scallion'], { hot: true }),
    dish('takoyaki', ['takoyaki_balls', 'takoyaki_sauce', 'katsuobushi'], { hot: true }),
    dish('unadon', ['rice', 'eel_grilled'], { hot: true }),
    dish('yakitori', ['yakitori_grilled', 'yakitori_grilled'], { hot: true }),
    dish('matcha', ['matcha_bowl'], { quick: true }),
    dish('hojicha_latte', ['tea_cup'], { quick: true }),
    dish('tricolor_dango', ['dango'], { quick: true }),
  ],
  unlockOrder: ['shoyu_ramen', 'matcha', 'tricolor_dango', 'yakitori', 'tonkotsu_ramen', 'hojicha_latte', 'takoyaki', 'miso_ramen', 'unadon'],
  customers: custs('kyoto'),
};

// the rooftop sheets came out a little different from its doc: the recipes follow the pictures
const rooftop: BranchDef = {
  id: 'rooftop', unlockLevel: 250, cost: 200000, gimmick: 'vip',
  stations: [
    st('steak_grill', 'grill', 0, ['wagyu_seared']),
    st('oven', 'oven', 1, ['lobster_baked', 'lava_cake']),
    st('pasta', 'batch', 2, ['pasta']),
    st('bar', 'fill', 3, ['cocktail_glass']),
  ],
  parts: [
    p('wagyu_raw', 'tray'), p('wagyu_seared', 'steak_grill', 'wagyu_raw'), p('rosemary_garlic', 'pot'), p('asparagus', 'tray'),
    p('lobster_raw', 'tray'), p('lobster_baked', 'oven', 'lobster_raw'), p('cheese_grated', 'pot'), p('lemon', 'pot'),
    p('pasta', 'pasta', 'pasta_raw'), p('truffle', 'tray'), p('cream_sauce', 'pot'), p('cocktail_glass', 'bar'),
    p('red_syrup', 'pot'), p('blue_syrup', 'pot'), p('lava_cake', 'oven', 'cake_mix'), p('gold_berry', 'tray'),
  ],
  trays: ['wagyu_raw', 'lobster_raw', 'pasta_raw', 'truffle', 'asparagus', 'gold_berry'],
  potRaws: { cake_mix: 'lava_cake' },
  dishes: [
    dish('wagyu_steak', ['wagyu_seared', 'asparagus', 'rosemary_garlic']),
    dish('fillet_mash', ['wagyu_seared', 'cream_sauce']),
    dish('surf_turf', ['wagyu_seared', 'lobster_baked', 'lemon']),
    dish('lobster_thermidor', ['lobster_baked', 'cheese_grated']),
    dish('truffle_pasta', ['pasta', 'truffle', 'cream_sauce', 'cheese_grated']),
    dish('caviar_scallops', ['truffle', 'lemon']),
    dish('rose_mocktail', ['cocktail_glass', 'red_syrup'], { quick: true }),
    dish('blue_mocktail', ['cocktail_glass', 'blue_syrup'], { quick: true }),
    dish('lava_cake', ['lava_cake', 'gold_berry']),
  ],
  unlockOrder: ['wagyu_steak', 'blue_mocktail', 'rose_mocktail', 'fillet_mash', 'caviar_scallops', 'lobster_thermidor', 'truffle_pasta', 'lava_cake', 'surf_turf'],
  customers: custs('rooftop'),
};

const amphawa: BranchDef = {
  id: 'amphawa', unlockLevel: 300, cost: 250000, gimmick: 'drift',
  // the sheet has two rows of three: boiler, gas grill (unused), charcoal / griddle, fryer, dessert
  // cabinet; the cabinet plays two ways (two stations, one picture)
  stations: [
    st('boiler', 'batch', 0, ['noodles', 'pork_meatball'], 2),
    st('griddle', 'grill', 3, ['oysters_mussels'], 1),
    st('fryer', 'batch', 4, ['pork_cracklings']),
    st('charcoal', 'grill', 2, ['blood_cockles', 'pork_skewers']),
    st('coconut_jar', 'fill', 5, ['coconut_milk']),
    st('dessert_case', 'shelf', 5, ['khanom_krok']),
  ],
  parts: [
    p('noodles', 'boiler', 'noodles_raw'), p('pork_meatball', 'boiler', 'pork_raw'), p('morning_glory', 'pot'), p('pork_cracklings', 'fryer', 'pork_raw'),
    p('oysters_mussels', 'griddle', 'oysters_raw'), p('blood_cockles', 'charcoal', 'cockles_raw'), p('shrimp', 'pot'), p('seafood_sauce', 'pot'),
    p('pork_skewers', 'charcoal', 'skewers_raw'), p('satay_sauce', 'pot'), p('thai_herbs', 'pot'), p('lod_chong', 'tray'),
    p('coconut_milk', 'coconut_jar'), p('scallion_corn', 'pot'), p('sticky_rice', 'pot'), p('khanom_krok', 'dessert_case'),
  ],
  trays: ['noodles_raw', 'pork_raw', 'oysters_raw', 'cockles_raw', 'skewers_raw', 'lod_chong'],
  dishes: [
    dish('boat_noodles', ['noodles', 'pork_meatball', 'morning_glory', 'pork_cracklings']),
    dish('hoi_tod', ['oysters_mussels', 'scallion_corn']),
    dish('pad_thai', ['noodles', 'shrimp', 'scallion_corn']),
    dish('moo_satay', ['pork_skewers', 'satay_sauce']),
    dish('hoi_klang_pao', ['blood_cockles', 'seafood_sauce']),
    dish('tom_yum_goong', ['shrimp', 'thai_herbs']),
    dish('lod_chong', ['lod_chong', 'coconut_milk'], { quick: true }),
    dish('khanom_krok', ['khanom_krok', 'scallion_corn'], { quick: true }),
    dish('coconut_dessert', ['sticky_rice', 'coconut_milk'], { quick: true }),
  ],
  unlockOrder: ['moo_satay', 'hoi_klang_pao', 'tom_yum_goong', 'lod_chong', 'khanom_krok', 'boat_noodles', 'hoi_tod', 'pad_thai', 'coconut_dessert'],
  customers: custs('amphawa'),
};

export const BRANCHES: Record<BranchId, BranchDef> = { beach, kyoto, rooftop, amphawa };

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

/** What the pots on the counter give: parts, then raw items for a station. */
export const potItems = (b: BranchId): string[] => [...BRANCHES[b].parts.filter((x) => x.from === 'pot').map((x) => x.id), ...Object.keys(BRANCHES[b].potRaws ?? {})];

/** The picture of anything the player can hold: a part's own, a tray item's tray, a pot raw's part. */
export function itemArt(b: BranchId, item: string): string {
  if (isPart(b, item)) return `br_${b}_part_${item}`;
  const tray = BRANCHES[b].trays.indexOf(item);
  if (tray >= 0) return `br_${b}_tray_${tray}`;
  const like = BRANCHES[b].potRaws?.[item];
  return like ? `br_${b}_part_${like}` : `br_${b}_part_${item}`;
}

/** The stations the dishes in `menu` need. */
export function stationsFor(b: BranchId, menu: readonly string[]): Set<string> {
  const out = new Set<string>();
  for (const id of menu) for (const part of branchDish(b, id).parts) {
    const s = stationOf(b, part);
    if (s) out.add(s);
  }
  return out;
}
