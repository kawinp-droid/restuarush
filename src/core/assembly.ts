import { NO_PIZZA_STEPS, type OrderItem, type PizzaSteps, type PizzaTopping, type Topping } from './types';

export interface Plate { bun: boolean; patty: boolean; toppings: Topping[] }

export function createPlate(): Plate {
  return { bun: false, patty: false, toppings: [] };
}

export function plateAdd(p: Plate, part: 'bun' | 'patty' | Topping): boolean {
  if (part === 'bun' || part === 'patty') {
    if (p[part]) return false;
    p[part] = true;
    return true;
  }
  if (p.toppings.includes(part)) return false;
  p.toppings.push(part);
  return true;
}

export function plateToItem(p: Plate): OrderItem | null {
  if (!p.bun || !p.patty) return null;
  return { kind: 'burger', toppings: [...p.toppings].sort() };
}

export function plateIsEmpty(p: Plate): boolean {
  return !p.bun && !p.patty && p.toppings.length === 0;
}

/**
 * A pizza on a board: being made (dough, then sauce and cheese where the level needs them, then
 * toppings, each once, sorted), or `baked` and resting out of the oven.
 */
export interface PizzaPrep { hasBase: boolean; sauce: boolean; cheese: boolean; toppings: PizzaTopping[]; baked: boolean }
export const createPizzaPrep = (): PizzaPrep => ({ hasBase: false, sauce: false, cheese: false, toppings: [], baked: false });

/** Every step `steps` asks for is on: ready for toppings and the oven. */
export function prepReady(p: PizzaPrep, steps: PizzaSteps): boolean {
  return p.hasBase && (!steps.sauce || p.sauce) && (!steps.cheese || p.cheese);
}

/** Sauce: on dough, before cheese and toppings. */
export function prepAddSauce(p: PizzaPrep, steps: PizzaSteps): boolean {
  if (!steps.sauce || !p.hasBase || p.baked || p.sauce || p.cheese || p.toppings.length) return false;
  p.sauce = true;
  return true;
}

/** Cheese: after the sauce, before toppings. */
export function prepAddCheese(p: PizzaPrep, steps: PizzaSteps): boolean {
  if (!steps.cheese || !p.hasBase || p.baked || p.cheese || p.toppings.length || (steps.sauce && !p.sauce)) return false;
  p.cheese = true;
  return true;
}

export function prepAddBase(p: PizzaPrep): boolean {
  if (p.hasBase) return false;
  p.hasBase = true;
  return true;
}

export function prepAddTopping(p: PizzaPrep, t: PizzaTopping, steps: PizzaSteps = NO_PIZZA_STEPS): boolean {
  if (!prepReady(p, steps) || p.baked || p.toppings.includes(t)) return false;
  p.toppings = [...p.toppings, t].sort();
  return true;
}
