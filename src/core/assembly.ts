import type { OrderItem, PizzaTopping, Topping } from './types';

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

/** A pizza on a board: being made (dough, then toppings, each once, sorted), or `baked` and resting out of the oven. */
export interface PizzaPrep { hasBase: boolean; toppings: PizzaTopping[]; baked: boolean }
export const createPizzaPrep = (): PizzaPrep => ({ hasBase: false, toppings: [], baked: false });

export function prepAddBase(p: PizzaPrep): boolean {
  if (p.hasBase) return false;
  p.hasBase = true;
  return true;
}

export function prepAddTopping(p: PizzaPrep, t: PizzaTopping): boolean {
  if (!p.hasBase || p.baked || p.toppings.includes(t)) return false;
  p.toppings = [...p.toppings, t].sort();
  return true;
}
