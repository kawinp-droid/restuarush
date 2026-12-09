import { pick, type Rng } from '../rng';
import type { ContestMode } from './progress';

/**
 * The chef contest's kitchen: three head chefs, each with a fine-dining appetizer (3 parts),
 * main (5) and dessert (4). A recipe lists its parts in plating order.
 */
export type ChefId = 'fr' | 'jp' | 'th';
export type Course = 'appetizer' | 'main' | 'dessert';
export const COURSES: readonly Course[] = ['appetizer', 'main', 'dessert'];

export type CookStation = 'protein' | 'sauce' | 'veg' | 'pastry';
export type Station = CookStation | 'plate';
export const COOK_STATIONS: readonly CookStation[] = ['protein', 'sauce', 'veg', 'pastry'];

export interface ComponentDef { id: string; station: Station; cookSec: number; burnSec: number | null }
export interface DishDef { id: string; chef: ChefId; course: Course; recipe: readonly string[] }

/** Seconds each station takes to cook one part, and how long a done part waits before it burns. */
const COOK: Record<CookStation, number> = { protein: 6, sauce: 5, veg: 3, pastry: 5 };
const BURN_SEC = 5;

const BURNS = new Set(['crouton', 'steak', 'caramel_top', 'salmon', 'toasted_coconut', 'lamb',
  // All Star
  'puff_lid', 'beef_fillet', 'tuile', 'wagyu_a5', 'khao_tang', 'river_prawn']);

const PARTS: [string, Station][] = [
  ['pumpkin_puree', 'veg'], ['cream', 'sauce'], ['crouton', 'pastry'],
  ['mash', 'veg'], ['steak', 'protein'], ['wine_sauce', 'sauce'], ['asparagus', 'veg'], ['microgreens', 'plate'],
  ['custard', 'pastry'], ['caramel_top', 'pastry'], ['berries', 'veg'], ['mint', 'plate'],
  ['tuna', 'protein'], ['avocado', 'veg'], ['ponzu', 'sauce'],
  ['rice', 'veg'], ['salmon', 'protein'], ['miso_glaze', 'sauce'], ['pickles', 'veg'], ['shiso', 'plate'],
  ['pannacotta', 'pastry'], ['matcha_sauce', 'sauce'], ['red_bean', 'pastry'], ['gold_leaf', 'plate'],
  ['betel_leaf', 'veg'], ['toasted_coconut', 'pastry'], ['miang_sauce', 'sauce'],
  ['potato', 'veg'], ['lamb', 'protein'], ['massaman', 'sauce'], ['shallots', 'veg'], ['peanuts', 'plate'],
  ['sticky_rice', 'pastry'], ['mango', 'veg'], ['coconut_cream', 'sauce'], ['mung_bean', 'plate'],
];

/**
 * All Star's own menu (all new dishes, docs/art-request-16-allstar.md sets I and J). Each dish uses
 * the same stations in the same order as the normal dish of its chef and course, so the two menus
 * play the same and only All Star's numbers make it harder.
 */
const AS_PARTS: [string, Station][] = [
  ['bisque', 'veg'], ['cognac_cream', 'sauce'], ['puff_lid', 'pastry'],
  ['duxelles', 'veg'], ['beef_fillet', 'protein'], ['truffle_jus', 'sauce'], ['glazed_carrot', 'veg'], ['chervil', 'plate'],
  ['fondant_cake', 'pastry'], ['tuile', 'pastry'], ['raspberries', 'veg'], ['edible_flower', 'plate'],
  ['otoro', 'protein'], ['yuzu_daikon', 'veg'], ['yuzu_soy', 'sauce'],
  ['garlic_rice', 'veg'], ['wagyu_a5', 'protein'], ['wasabi_butter', 'sauce'], ['shishito', 'veg'], ['kinome', 'plate'],
  ['mochi', 'pastry'], ['kuromitsu', 'sauce'], ['kinako_crumble', 'pastry'], ['sakura_petal', 'plate'],
  ['cucumber_flower', 'veg'], ['khao_tang', 'pastry'], ['na_tang', 'sauce'],
  ['riceberry', 'veg'], ['river_prawn', 'protein'], ['tamarind_glaze', 'sauce'], ['grilled_lime', 'veg'], ['thai_basil', 'plate'],
  ['bua_loy', 'pastry'], ['young_coconut', 'veg'], ['pandan_coconut_milk', 'sauce'], ['jasmine_flower', 'plate'],
];

const toComponent = ([id, station]: [string, Station]): ComponentDef => ({
  id,
  station,
  cookSec: station === 'plate' ? 0 : COOK[station],
  burnSec: BURNS.has(id) ? BURN_SEC : null,
});

export const COMPONENTS: readonly ComponentDef[] = PARTS.map(toComponent);
export const AS_COMPONENTS: readonly ComponentDef[] = AS_PARTS.map(toComponent);

export const DISHES: readonly DishDef[] = [
  { id: 'pumpkin_soup', chef: 'fr', course: 'appetizer', recipe: ['pumpkin_puree', 'cream', 'crouton'] },
  { id: 'wine_steak', chef: 'fr', course: 'main', recipe: ['mash', 'steak', 'wine_sauce', 'asparagus', 'microgreens'] },
  { id: 'creme_brulee', chef: 'fr', course: 'dessert', recipe: ['custard', 'caramel_top', 'berries', 'mint'] },
  { id: 'tuna_tartare', chef: 'jp', course: 'appetizer', recipe: ['tuna', 'avocado', 'ponzu'] },
  { id: 'miso_salmon', chef: 'jp', course: 'main', recipe: ['rice', 'salmon', 'miso_glaze', 'pickles', 'shiso'] },
  { id: 'matcha_pannacotta', chef: 'jp', course: 'dessert', recipe: ['pannacotta', 'matcha_sauce', 'red_bean', 'gold_leaf'] },
  { id: 'miang_kham', chef: 'th', course: 'appetizer', recipe: ['betel_leaf', 'toasted_coconut', 'miang_sauce'] },
  { id: 'lamb_massaman', chef: 'th', course: 'main', recipe: ['potato', 'lamb', 'massaman', 'shallots', 'peanuts'] },
  { id: 'mango_sticky_rice', chef: 'th', course: 'dessert', recipe: ['sticky_rice', 'mango', 'coconut_cream', 'mung_bean'] },
];

export const AS_DISHES: readonly DishDef[] = [
  { id: 'lobster_bisque', chef: 'fr', course: 'appetizer', recipe: ['bisque', 'cognac_cream', 'puff_lid'] },
  { id: 'beef_wellington', chef: 'fr', course: 'main', recipe: ['duxelles', 'beef_fillet', 'truffle_jus', 'glazed_carrot', 'chervil'] },
  { id: 'chocolate_fondant', chef: 'fr', course: 'dessert', recipe: ['fondant_cake', 'tuile', 'raspberries', 'edible_flower'] },
  { id: 'otoro_carpaccio', chef: 'jp', course: 'appetizer', recipe: ['otoro', 'yuzu_daikon', 'yuzu_soy'] },
  { id: 'wagyu_garlic_rice', chef: 'jp', course: 'main', recipe: ['garlic_rice', 'wagyu_a5', 'wasabi_butter', 'shishito', 'kinome'] },
  { id: 'kinako_mochi', chef: 'jp', course: 'dessert', recipe: ['mochi', 'kuromitsu', 'kinako_crumble', 'sakura_petal'] },
  { id: 'khao_tang_na_tang', chef: 'th', course: 'appetizer', recipe: ['cucumber_flower', 'khao_tang', 'na_tang'] },
  { id: 'river_prawn_tamarind', chef: 'th', course: 'main', recipe: ['riceberry', 'river_prawn', 'tamarind_glaze', 'grilled_lime', 'thai_basil'] },
  { id: 'bua_loy_coconut', chef: 'th', course: 'dessert', recipe: ['bua_loy', 'young_coconut', 'pandan_coconut_milk', 'jasmine_flower'] },
];

const byId = new Map([...COMPONENTS, ...AS_COMPONENTS].map((c) => [c.id, c]));

export function component(id: string): ComponentDef {
  const c = byId.get(id);
  if (!c) throw new Error(`unknown component ${id}`);
  return c;
}

export function dishFor(chef: ChefId, course: Course, mode: ContestMode = 'normal'): DishDef {
  return (mode === 'allStar' ? AS_DISHES : DISHES).find((d) => d.chef === chef && d.course === course)!;
}

const PAIRS: readonly [ChefId, ChefId][] = [['fr', 'jp'], ['jp', 'th'], ['fr', 'th']];

/** The two head chefs running round `round`: fixed for rounds 1-3, drawn for 4 and 5. */
export function roundChefs(round: number, rng: Rng): [ChefId, ChefId] {
  const p = round >= 1 && round <= 3 ? PAIRS[round - 1] : pick(rng, PAIRS);
  return [p[0], p[1]];
}
