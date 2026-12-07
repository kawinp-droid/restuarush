import type { MenuId } from './types';

// ---- Round & scoring ----
export const ROUND_SECONDS = 45;
/** One star at the target, two at 1.5x; the third is two stars with no customer lost (see starsFor). */
export const STAR_RATIOS = [1, 1.5] as const;
export const MAX_DT = 0.1;

// ---- Menu unlocks (by level, never bought) ----
export const MENU_UNLOCK: Record<MenuId, number> = { burger: 1, fries: 4, soda: 7, pizza: 11, icecream: 16, chicken: 21 };
export const MENU_ORDER: MenuId[] = ['burger', 'fries', 'soda', 'pizza', 'icecream', 'chicken'];
export const SPECIAL_FROM_LEVEL = 10;
/** Highest playable level; null = endless. */
export const LEVEL_CAP: number | null = null;

// ---- Economy ----
export const PRICES = { burger: 10, burgerTopping: 2, fries: 6, soda: 5, pizza: 14, pizzaTopping: 3, icecreamPerScoop: 4, chicken: 12, pizzaSauce: 3, pizzaCheese: 3 };
/** Fresh-dough pizza: levels from which the player spreads sauce, then cheese, on every pizza. */
export const PIZZA_SAUCE_FROM = 30;
export const PIZZA_CHEESE_FROM = 35;
export const TIP_RATE = 0.5;
export const COMBO_STEP = 0.1;
export const COMBO_MAX_BONUS_STEPS = 10;

// ---- Level curve ----
export const PATIENCE_START = 40;
export const PATIENCE_STEP = 1.2;
export const PATIENCE_MIN = 12;
export const SPAWN_START = 9;
export const SPAWN_STEP = 0.25;
export const SPAWN_MIN = 3.5;
/** Spawn interval multiplier per extra average item in an order (bigger orders arrive less often). */
export const SPAWN_PER_EXTRA_ITEM = 0.5;
/** Share of a level's possible takings that earns one star. Was 0.55 until v0.2.13, when twice that
 * (the old three stars) became one star: upgraded kitchens made three stars too easy. */
export const TARGET_RATIO = 1.1;
export const SPECIAL_CHANCE_START = 0.15;
export const SPECIAL_CHANCE_STEP = 0.01;
export const SPECIAL_CHANCE_MAX = 0.35;

// ---- Customers ----
export const IMPATIENT_PATIENCE = 0.6;
export const IMPATIENT_TIP = 2;
export const BIG_ORDER_PATIENCE = 1.3;
/** The secret critic waits a little less than most. */
export const CRITIC_PATIENCE = 0.85;

// ---- Stations (base values before upgrades) ----
export const GRILL_COOK_SEC = 4;
export const GRILL_BURN_SEC = 5;
export const GRILL_SLOTS = 2;
export const FRYER_SEC = 5;
export const CHICKEN_SEC = 8;
export const FRYER_PORTIONS = 2;
export const SODA_FILL_SEC = 3;
export const OVEN_BAKE_SEC = 6;
export const OVEN_BURN_SEC = 6;
export const CUSTOMER_SLOTS = 3;
export const OPEN_SEC = 30;
export const OPEN_SEC_STEP = 10;
export const EPS = 1e-9;

// ---- Upgrades ----
export const UPGRADE_COST_GROWTH = 1.6;
export const ICE_SCOOP_SEC = 0.6;
/** Each item beyond the first adds this fraction of base patience. */
export const PATIENCE_PER_EXTRA_ITEM = 0.4;
