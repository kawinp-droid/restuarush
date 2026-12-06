import {
  MENU_ORDER, MENU_UNLOCK, PATIENCE_MIN, PATIENCE_START, PATIENCE_STEP, PRICES, ROUND_SECONDS,
  SPAWN_MIN, SPAWN_PER_EXTRA_ITEM, SPAWN_START, SPAWN_STEP, SPECIAL_CHANCE_MAX, SPECIAL_CHANCE_START, SPECIAL_CHANCE_STEP,
  PIZZA_CHEESE_FROM, PIZZA_SAUCE_FROM, SPECIAL_FROM_LEVEL, TARGET_RATIO,
} from './config';
import { pizzaExtra } from './economy';
import type { MenuId, PizzaSteps } from './types';

export interface LevelSpec {
  level: number;
  targetCoins: number;
  patienceSec: number;
  spawnIntervalSec: number;
  maxItemsPerOrder: number;
  maxToppings: number;
  menu: MenuId[];
  specialChance: number;
  /** Fresh-dough steps every pizza needs here. */
  pizzaSteps: PizzaSteps;
}

const round5 = (n: number) => Math.round(n / 5) * 5;
const round2 = (n: number) => Math.round(n * 100) / 100;

function maxItemsFor(level: number): number {
  if (level >= 25) return 4;
  if (level >= 13) return 3;
  if (level >= 7) return 2;
  return 1;
}

function maxToppingsFor(level: number): number {
  if (level >= 6) return 3;
  if (level >= 3) return 2;
  return 1;
}

function avgValue(id: MenuId, maxToppings: number, steps: PizzaSteps): number {
  switch (id) {
    case 'burger': return PRICES.burger + PRICES.burgerTopping * (maxToppings / 2);
    case 'fries': return PRICES.fries;
    case 'soda': return PRICES.soda;
    // sauce and cheese are on every pizza, so they count toward the target (secret recipes do not)
    case 'pizza': return PRICES.pizza + PRICES.pizzaTopping * 0.5 + pizzaExtra(steps);
    case 'icecream': return PRICES.icecreamPerScoop * 2;
    case 'chicken': return PRICES.chicken;
  }
}

function rawTarget(level: number): number {
  return computeSpec(level).targetCoins;
}

const targetCache: number[] = [];
/** Cheap new menu items lower the average order value; targets must still never go down. */
function monotonicTarget(level: number): number {
  for (let l = targetCache.length + 1; l <= level; l++) {
    targetCache[l - 1] = Math.max(rawTarget(l), l > 1 ? targetCache[l - 2] : 0);
  }
  return targetCache[level - 1];
}

export function getLevelSpec(level: number): LevelSpec {
  return { ...computeSpec(level), targetCoins: monotonicTarget(level) };
}

function computeSpec(level: number): LevelSpec {
  const patienceSec = round2(Math.max(PATIENCE_MIN, PATIENCE_START - PATIENCE_STEP * (level - 1)));
  const maxItemsPerOrder = maxItemsFor(level);
  const avgItems = (1 + maxItemsPerOrder) / 2;
  const spawnIntervalSec = round2(Math.max(SPAWN_MIN, SPAWN_START - SPAWN_STEP * (level - 1)) * (1 + SPAWN_PER_EXTRA_ITEM * (avgItems - 1)));
  const maxToppings = maxToppingsFor(level);
  const menu = MENU_ORDER.filter((id) => MENU_UNLOCK[id] <= level);
  const specialChance = level < SPECIAL_FROM_LEVEL
    ? 0
    : Math.min(SPECIAL_CHANCE_MAX, SPECIAL_CHANCE_START + SPECIAL_CHANCE_STEP * (level - SPECIAL_FROM_LEVEL));
  const pizzaSteps: PizzaSteps = { sauce: level >= PIZZA_SAUCE_FROM, cheese: level >= PIZZA_CHEESE_FROM };
  const avgItem = menu.reduce((s, id) => s + avgValue(id, maxToppings, pizzaSteps), 0) / menu.length;
  const avgOrder = avgItem * (1 + maxItemsPerOrder) / 2;
  const targetCoins = round5(TARGET_RATIO * (ROUND_SECONDS / spawnIntervalSec) * avgOrder);
  return { level, targetCoins, patienceSec, spawnIntervalSec, maxItemsPerOrder, maxToppings, menu, specialChance, pizzaSteps };
}
