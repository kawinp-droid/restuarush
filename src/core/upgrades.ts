import {
  CUSTOMER_SLOTS, CHICKEN_SEC, MENU_ORDER, FRYER_PORTIONS, OPEN_SEC, OPEN_SEC_STEP, FRYER_SEC, GRILL_BURN_SEC, GRILL_COOK_SEC, GRILL_SLOTS, MENU_UNLOCK,
  OVEN_BAKE_SEC, OVEN_BURN_SEC, SODA_FILL_SEC, UPGRADE_COST_GROWTH,
} from './config';
import type { KitchenStats, MenuId } from './types';

export type UpgradeId =
  | 'grillSpeed' | 'grillSlots' | 'grillBurn' | 'fryerSpeed' | 'fryerPortions' | 'decor' | 'sign'
  | 'sodaSpeed' | 'ovenSpeed' | 'counter' | 'plate2' | 'soda2' | 'oven2' | 'pizza2' | 'ice2' | 'fryer2' | 'openHours'
  | 'recipeBurger' | 'recipeFries' | 'recipeSoda' | 'recipePizza' | 'recipeIcecream' | 'recipeChicken' | 'tipJar' | 'sofa';

export interface UpgradeDef {
  id: UpgradeId;
  maxLevel: number;
  baseCost: number;
  requires: MenuId | null;
  /** Cost growth per level; UPGRADE_COST_GROWTH when left out. */
  growth?: number;
  apply: (s: KitchenStats, level: number) => void;
}

export const UPGRADES: UpgradeDef[] = [
  { id: 'grillSpeed', maxLevel: 5, baseCost: 50, requires: null,
    apply: (s, l) => { s.grillCookSec *= 0.85 ** l; } },
  { id: 'grillSlots', maxLevel: 2, baseCost: 150, requires: null,
    apply: (s, l) => { s.grillSlots += l; } },
  { id: 'grillBurn', maxLevel: 3, baseCost: 60, requires: null,
    apply: (s, l) => { s.grillBurnSec += 1.5 * l; } },
  { id: 'fryerSpeed', maxLevel: 4, baseCost: 60, requires: 'fries',
    apply: (s, l) => { s.fryerSec *= 0.85 ** l; s.chickenSec *= 0.85 ** l; } },
  { id: 'fryerPortions', maxLevel: 3, baseCost: 120, requires: 'fries',
    apply: (s, l) => { s.fryerPortions += l; } },
  { id: 'decor', maxLevel: 5, baseCost: 70, requires: null,
    apply: (s, l) => { s.patienceMult += 0.1 * l; } },
  { id: 'sign', maxLevel: 5, baseCost: 70, requires: null,
    apply: (s, l) => { s.tipMult += 0.15 * l; } },
  { id: 'sodaSpeed', maxLevel: 3, baseCost: 80, requires: 'soda',
    apply: (s, l) => { s.sodaFillSec *= 0.8 ** l; } },
  { id: 'ovenSpeed', maxLevel: 3, baseCost: 120, requires: 'pizza',
    apply: (s, l) => { s.ovenBakeSec *= 0.85 ** l; } },
  { id: 'counter', maxLevel: 1, baseCost: 400, requires: 'soda',
    apply: (s, l) => { s.customerSlots += l; } },
  { id: 'plate2', maxLevel: 3, baseCost: 250, requires: null,
    apply: (s, l) => { s.plates += l; } },
  { id: 'soda2', maxLevel: 3, baseCost: 200, requires: 'soda',
    apply: (s, l) => { s.sodaCups += l; } },
  { id: 'oven2', maxLevel: 1, baseCost: 300, requires: 'pizza',
    apply: (s, l) => { s.ovens += l; } },
  { id: 'pizza2', maxLevel: 1, baseCost: 200, requires: 'pizza',
    apply: (s, l) => { s.pizzaBoards += l; } },
  { id: 'ice2', maxLevel: 3, baseCost: 300, requires: 'icecream',
    apply: (s, l) => { s.iceMachines += l; } },
  { id: 'fryer2', maxLevel: 1, baseCost: 250, requires: 'fries',
    apply: (s, l) => { s.fryers += l; } },
  { id: 'openHours', maxLevel: 3, baseCost: 150, requires: null,
    apply: (s, l) => { s.openSec += OPEN_SEC_STEP * l; } },
  // round 2, for players who maxed everything above: secret recipes sell each dish for more
  ...MENU_ORDER.map((menu): UpgradeDef => ({
    id: `recipe${menu[0].toUpperCase()}${menu.slice(1)}` as UpgradeId, maxLevel: 5, baseCost: 150, growth: 1.5, requires: menu,
    apply: (s, l) => { s.recipe = { ...s.recipe, [menu]: l }; },
  })),
  { id: 'tipJar', maxLevel: 3, baseCost: 300, requires: null,
    apply: (s, l) => { s.tipMult += 0.1 * l; } },
  { id: 'sofa', maxLevel: 3, baseCost: 300, requires: null,
    apply: (s, l) => { s.patienceMult += 0.06 * l; } },
];

export const UPGRADE_IDS = UPGRADES.map((u) => u.id);

const round5 = (n: number) => Math.round(n / 5) * 5;

export function upgradeCost(def: UpgradeDef, currentLevel: number): number | null {
  if (currentLevel >= def.maxLevel) return null;
  return round5(def.baseCost * (def.growth ?? UPGRADE_COST_GROWTH) ** currentLevel);
}

/** Coins paid for the levels of `def` above its max: a save from before the max was lowered gets them back. */
export function refundAboveMax(def: UpgradeDef, level: number): number {
  let coins = 0;
  for (let l = def.maxLevel; l < level; l++) coins += round5(def.baseCost * (def.growth ?? UPGRADE_COST_GROWTH) ** l);
  return coins;
}

export function isUpgradeVisible(def: UpgradeDef, highestUnlockedLevel: number): boolean {
  return def.requires === null || MENU_UNLOCK[def.requires] <= highestUnlockedLevel;
}

export function baseKitchenStats(): KitchenStats {
  return {
    grillCookSec: GRILL_COOK_SEC, grillSlots: GRILL_SLOTS, grillBurnSec: GRILL_BURN_SEC,
    fryerSec: FRYER_SEC, chickenSec: CHICKEN_SEC, fryerPortions: FRYER_PORTIONS, fryers: 1, sodaFillSec: SODA_FILL_SEC,
    ovenBakeSec: OVEN_BAKE_SEC, ovenBurnSec: OVEN_BURN_SEC, patienceMult: 1, tipMult: 1,
    customerSlots: CUSTOMER_SLOTS, plates: 1, sodaCups: 1, ovens: 1, pizzaBoards: 1, iceMachines: 1, openSec: OPEN_SEC,
    spawnMult: 1, vipBonus: 0, comboKeep: 0, recipe: {},
  };
}

export function kitchenStats(levels: Partial<Record<UpgradeId, number>>): KitchenStats {
  const s = baseKitchenStats();
  for (const u of UPGRADES) {
    const l = Math.min(levels[u.id] ?? 0, u.maxLevel);
    if (l > 0) u.apply(s, l);
  }
  return s;
}
