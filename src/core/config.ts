import type { MenuId } from './types';

// ---- Round & scoring ----
export const ROUND_SECONDS = 45;
export const STAR_RATIOS = [1, 1.5, 2] as const;
export const MAX_DT = 0.1;

// ---- Menu unlocks (by level, never bought) ----
export const MENU_UNLOCK: Record<MenuId, number> = { burger: 1, fries: 4, soda: 7, pizza: 11, icecream: 16 };
export const MENU_ORDER: MenuId[] = ['burger', 'fries', 'soda', 'pizza', 'icecream'];
export const SPECIAL_FROM_LEVEL = 10;
/** Highest playable level; null = endless. */
export const LEVEL_CAP: number | null = 10;

// ---- Economy ----
export const PRICES = { burger: 10, burgerTopping: 2, fries: 6, soda: 5, pizza: 14, pizzaTopping: 3, icecreamPerScoop: 4 };
export const TIP_RATE = 0.5;
export const COMBO_STEP = 0.1;
export const COMBO_MAX_BONUS_STEPS = 10;
