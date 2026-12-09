import { pick, type Rng } from '../rng';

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

const BURNS = new Set(['crouton', 'steak', 'caramel_top', 'salmon', 'toasted_coconut', 'lamb']);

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

export const COMPONENTS: readonly ComponentDef[] = PARTS.map(([id, station]) => ({
  id,
  station,
  cookSec: station === 'plate' ? 0 : COOK[station],
  burnSec: BURNS.has(id) ? BURN_SEC : null,
}));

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

const byId = new Map(COMPONENTS.map((c) => [c.id, c]));

export function component(id: string): ComponentDef {
  const c = byId.get(id);
  if (!c) throw new Error(`unknown component ${id}`);
  return c;
}

export function dishFor(chef: ChefId, course: Course): DishDef {
  return DISHES.find((d) => d.chef === chef && d.course === course)!;
}

const PAIRS: readonly [ChefId, ChefId][] = [['fr', 'jp'], ['jp', 'th'], ['fr', 'th']];

/** The two head chefs running round `round`: fixed for rounds 1-3, drawn for 4 and 5. */
export function roundChefs(round: number, rng: Rng): [ChefId, ChefId] {
  const p = round >= 1 && round <= 3 ? PAIRS[round - 1] : pick(rng, PAIRS);
  return [p[0], p[1]];
}
