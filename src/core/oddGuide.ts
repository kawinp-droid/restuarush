import type { Plate, PizzaPrep } from './assembly';
import { itemsMatch } from './order';
import type { RoundState } from './round';
import type { TutAct, TutSpot, TutStep } from './tutorial';
import type { OrderItem, PizzaTopping, Topping } from './types';

/**
 * Hands-on guide for the odd mixed dishes (the secret critic's, and the rival boss's courses):
 * a burger carrying something from another station, or a pizza carrying grilled meat.
 * The step is read from the live kitchen and the actual order, so the hand always points at the
 * next thing this dish still needs, whatever the player already has cooking. Shown the first
 * time each of the five mixes is ordered (save.oddSeen); the round waits while it runs.
 */
export const ODD_IDS = ['burgerMushroom', 'burgerPepperoni', 'burgerCheese', 'burgerFries', 'pizzaMeat'] as const;
export type OddId = (typeof ODD_IDS)[number];
export type OddBurgerId = Exclude<OddId, 'pizzaMeat'>;

export const isOddId = (v: unknown): v is OddId => (ODD_IDS as readonly unknown[]).includes(v);

const BURGER_ODD: Record<string, OddId> = {
  mushroom: 'burgerMushroom', pepperoni: 'burgerPepperoni', cheese: 'burgerCheese', fries: 'burgerFries',
};

/** Which mixed dish this order item is, or null for an ordinary one. */
export function oddIdOf(item: OrderItem): OddId | null {
  if (item.kind === 'burger') {
    for (const t of item.toppings) if (BURGER_ODD[t]) return BURGER_ODD[t];
    return null;
  }
  if (item.kind === 'pizza' && item.toppings.includes('meat')) return 'pizzaMeat';
  return null;
}

export interface OddTarget { item: OrderItem; id: OddId; index: number }

/** The first unserved mixed item in this slot's order, if any. */
export function oddTarget(s: RoundState, slot: number): OddTarget | null {
  const c = s.slots[slot];
  if (!c) return null;
  for (let i = 0; i < c.order.items.length; i++) {
    if (c.order.served[i]) continue;
    const id = oddIdOf(c.order.items[i]);
    if (id) return { item: c.order.items[i], id, index: i };
  }
  return null;
}

const plateSpot = (i: number): TutSpot => (`plate${i}` as TutSpot);
const prepSpot = (i: number): TutSpot => (i === 0 ? 'prep' : 'prep1');
const customerSpot = (i: number): TutSpot => (`customer${i}` as TutSpot);
const ovenSpot = (i: number): TutSpot => (`oven${i}` as TutSpot);
const friesSpot = (i: number): TutSpot => (i === 0 ? 'fries' : 'fries1');
const fryerSpot = (i: number): TutSpot => (i === 0 ? 'fryer' : 'fryer1');

const anyPhase = (s: RoundState, ...phases: string[]) => s.grill.slots.some((g) => phases.includes(g.phase));

/** Getting a cooked patty onto `to`: take what is done, flip what waits, wait for the rest. */
function pattyStep(s: RoundState, to: TutSpot, allow: TutAct, takeText: string, startText: string): TutStep {
  if (s.grill.slots.some((g) => g.phase === 'done')) {
    return { text: takeText, at: 'grillPatty', to, allow };
  }
  if (anyPhase(s, 'needFlip')) {
    return { text: 'tut.burger.flip', waitText: 'tut.burger.wait', at: 'grillPatty', allow: 'grill', ready: (st) => anyPhase(st, 'needFlip', 'done') };
  }
  if (anyPhase(s, 'side1', 'side2')) {
    return { text: 'tut.burger.wait', at: 'grillPatty', allow: 'grill', ready: (st) => anyPhase(st, 'needFlip', 'done') };
  }
  if (!s.grill.slots.some((g) => g.phase === 'empty') && s.grill.slots.some((g) => g.phase === 'burnt')) {
    return { text: 'tut.odd.trashBurnt', at: 'grillPatty', to: 'trash', allow: 'grill' };
  }
  return { text: startText, at: 'pattyBox', to: 'grill0', allow: 'pattyBox' };
}

/** The plate this burger belongs on: the one holding a fitting part of it, else an empty one. */
function workPlate(s: RoundState, item: Extract<OrderItem, { kind: 'burger' }>): { i: number; fits: boolean } {
  const fits = (p: Plate) => p.toppings.every((t) => item.toppings.includes(t));
  const score = (p: Plate) => (p.bun ? 1 : 0) + (p.patty ? 1 : 0) + p.toppings.length;
  let best = -1;
  s.plates.forEach((p, i) => {
    if (fits(p) && (best < 0 || score(p) > score(s.plates[best]))) best = i;
  });
  return best >= 0 ? { i: best, fits: true } : { i: s.activePlate, fits: false };
}

const VEG_TEXT: Record<string, string> = { lettuce: 'tut.burger.lettuce', tomato: 'tut.odd.tomato', onion: 'tut.odd.onion' };
const ODD_TEXT: Record<string, string> = { mushroom: 'tut.odd.mushroom', pepperoni: 'tut.odd.pepperoni', cheese: 'tut.odd.cheese' };

function friesStep(s: RoundState, plate: TutSpot): TutStep {
  const ready = s.fryers.findIndex((f) => f.phase === 'ready' && f.food === 'fries' && f.portions > 0);
  if (ready >= 0) return { text: 'tut.odd.fries', at: friesSpot(ready), to: plate, allow: 'oddFries' };
  const frying = s.fryers.findIndex((f) => f.phase === 'frying' && f.food === 'fries');
  if (frying >= 0) {
    return {
      text: 'tut.odd.friesWait', at: friesSpot(frying), allow: 'oddFries',
      ready: (st) => st.fryers.some((f) => f.phase === 'ready' && f.food === 'fries'),
    };
  }
  const free = s.fryers.findIndex((f) => f.phase === 'empty');
  return { text: 'tut.odd.friesStart', at: 'potato', to: free >= 0 ? fryerSpot(free) : 'fryer', allow: 'potato' };
}

function burgerStep(s: RoundState, slot: number, item: Extract<OrderItem, { kind: 'burger' }> ): TutStep {
  const { i, fits } = workPlate(s, item);
  const plate = s.plates[i];
  const at = plateSpot(i);
  if (!fits) return { text: 'tut.odd.trashPlate', at, to: 'trash', allow: 'plate' };
  if (!plate.patty) return pattyStep(s, at, 'grill', 'tut.burger.take', 'tut.burger.patty');
  if (!plate.bun) return { text: 'tut.burger.bun', at: 'bun', to: at, allow: 'bun' };
  for (const t of item.toppings) {
    if (plate.toppings.includes(t)) continue;
    if (t === 'fries') return friesStep(s, at);
    const text = VEG_TEXT[t] ?? ODD_TEXT[t];
    return { text, at: t as TutSpot, to: at, allow: t as TutAct };
  }
  return { text: 'tut.burger.serve', at, to: customerSpot(slot), allow: 'plate' };
}

/** The board this pizza belongs on: the one holding a fitting part of it, else an empty one. */
function workPrep(s: RoundState, item: Extract<OrderItem, { kind: 'pizza' }>): { i: number; fits: boolean } {
  const fits = (p: PizzaPrep) => (!p.baked || sameToppings(p.toppings, item.toppings)) && p.toppings.every((t) => item.toppings.includes(t));
  const score = (p: PizzaPrep) => (p.hasBase ? 1 : 0) + (p.sauce ? 1 : 0) + (p.cheese ? 1 : 0) + p.toppings.length;
  let best = -1;
  s.pizzaPreps.forEach((p, i) => {
    if (fits(p) && (best < 0 || score(p) > score(s.pizzaPreps[best]))) best = i;
  });
  return best >= 0 ? { i: best, fits: true } : { i: 0, fits: false };
}

const beds = (a: readonly string[], b: readonly string[]) => [...a].sort().join() === [...b].sort().join();
const sameToppings = beds;

function pizzaStep(s: RoundState, slot: number, item: Extract<OrderItem, { kind: 'pizza' }>): TutStep {
  const { i, fits } = workPrep(s, item);
  const prep = s.pizzaPreps[i];
  const at = prepSpot(i);
  const customer = customerSpot(slot);
  if (!fits) return { text: 'tut.odd.trashPrep', at, to: 'trash', allow: 'prep' };
  if (prep.baked) return { text: 'tut.pizza.serve', at, to: customer, allow: 'prep' };
  const steps = s.spec.pizzaSteps;
  if (!prep.hasBase) return { text: 'tut.pizza.dough', at: 'dough', to: at, allow: 'dough' };
  if (steps.sauce && !prep.sauce) return { text: 'tut.sauce.sauce', at: 'sauce', to: at, allow: 'sauce' };
  if (steps.cheese && !prep.cheese) return { text: 'tut.sauce.cheese', at: 'cheese', to: at, allow: 'cheese' };
  for (const t of item.toppings as PizzaTopping[]) {
    if (prep.toppings.includes(t)) continue;
    if (t === 'meat') return pattyStep(s, at, 'meat', 'tut.odd.meat', 'tut.odd.meatStart');
    return { text: t === 'pepperoni' ? 'tut.pizza.topping' : 'tut.odd.mushroomPizza', at: t as TutSpot, to: at, allow: t as TutAct };
  }
  const done = s.ovens.findIndex((o) => o.phase === 'done' && sameToppings(o.toppings, item.toppings));
  if (done >= 0) return { text: 'tut.pizza.serve', at: ovenSpot(done), to: customer, allow: 'pizza' };
  const baking = s.ovens.findIndex((o) => o.phase === 'baking' && sameToppings(o.toppings, item.toppings));
  if (baking >= 0) {
    return {
      text: 'tut.pizza.wait', at: ovenSpot(baking), allow: 'pizza',
      ready: (st) => st.ovens.some((o) => o.phase === 'done' && sameToppings(o.toppings, item.toppings)),
    };
  }
  const burnt = s.ovens.findIndex((o) => o.phase === 'burnt' && sameToppings(o.toppings, item.toppings));
  if (burnt >= 0) return { text: 'tut.odd.trashOven', at: ovenSpot(burnt), to: 'trash', allow: 'pizza' };
  return { text: 'tut.pizza.oven', at, to: 'ovenFree', allow: 'prep' };
}

/** The next step for the mixed dish in this slot, or null once it has been served. */
export function oddGuideStep(s: RoundState, slot: number): TutStep | null {
  const target = oddTarget(s, slot);
  if (!target) return null;
  const { item } = target;
  if (item.kind === 'burger') return burgerStep(s, slot, item);
  if (item.kind === 'pizza') return pizzaStep(s, slot, item);
  return null;
}

/** True when `item` is exactly the mixed dish this guide is walking the player through. */
export const isGuideItem = (a: OrderItem, b: OrderItem): boolean => itemsMatch(a, b);

export type { Topping };
