import { BIG_ORDER_PATIENCE, CRITIC_PATIENCE, IMPATIENT_PATIENCE, IMPATIENT_TIP, PATIENCE_PER_EXTRA_ITEM } from './config';
import type { LevelSpec } from './levels';
import { friendTip, regularDef, RIDER_ARRIVE_SEC, type RegularId } from './regulars';
import { BIG_ORDER_MENU, createOrder, MAX_SLOTS, orderSlots, type Order } from './order';
import { pick, randInt, type Rng } from './rng';
import type { CustomerType, MenuId, OrderItem, PizzaTopping, VegTopping } from './types';

export interface Customer {
  id: number;
  type: CustomerType;
  order: Order;
  patienceMax: number;
  patienceLeft: number;
  tipMult: number;
  /** Set for a regular customer (and for a delivery: the rider). */
  regular?: RegularId;
  /** Delivery order (taken on the phone): a ticket and a bag until the rider arrives; patience only runs once he is here. */
  delivery?: { arriveIn: number };
  /** Came during rush hour: pays double, and walking out does not cost the third star. */
  rush?: boolean;
}

const TOPPINGS: VegTopping[] = ['lettuce', 'onion', 'tomato'];
/** The pizzas customers order; both toppings only where a level allows two toppings. */
const PIZZAS: PizzaTopping[][] = [[], ['pepperoni'], ['mushroom']];
const PIZZA_BOTH: PizzaTopping[] = ['mushroom', 'pepperoni'];

function makeItem(kind: MenuId, spec: LevelSpec, rng: Rng): OrderItem {
  switch (kind) {
    case 'burger': {
      const count = randInt(rng, 0, Math.min(spec.maxToppings, TOPPINGS.length));
      const pool = [...TOPPINGS];
      const chosen: VegTopping[] = [];
      for (let i = 0; i < count; i++) chosen.push(pool.splice(Math.floor(rng() * pool.length), 1)[0]);
      return { kind: 'burger', toppings: chosen.sort() };
    }
    case 'fries': return { kind: 'fries' };
    case 'soda': return { kind: 'soda' };
    case 'pizza': return { kind: 'pizza', toppings: [...pick(rng, spec.maxToppings >= 2 ? [...PIZZAS, PIZZA_BOTH] : PIZZAS)] };
    case 'icecream': return { kind: 'icecream', scoops: randInt(rng, 1, 3) as 1 | 2 | 3 };
    case 'chicken': return { kind: 'chicken' };
  }
}

export function generateOrderItems(spec: LevelSpec, rng: Rng, type: CustomerType): OrderItem[] {
  const count = type === 'bigOrder' ? spec.maxItemsPerOrder + 1 : randInt(rng, 1, spec.maxItemsPerOrder);
  // a big order is drinks, fries and ice cream: the same ones stack in one slot of the bubble
  const light = spec.menu.filter((k) => BIG_ORDER_MENU.includes(k));
  const menu = type === 'bigOrder' && light.length > 0 ? light : spec.menu;
  const items: OrderItem[] = [];
  for (let i = 0; i < count; i++) {
    const it = makeItem(pick(rng, menu), spec, rng);
    // never a fifth slot: order one more of something already in the bubble instead
    items.push(orderSlots([...items, it]).length > MAX_SLOTS ? { ...pick(rng, items) } : it);
  }
  return items;
}

export function createCustomer(id: number, spec: LevelSpec, rng: Rng, patienceMult: number, vipBonus = 0): Customer {
  let type: CustomerType = 'normal';
  if (spec.specialChance > 0 && rng() < spec.specialChance) type = rng() < 0.5 ? 'impatient' : 'bigOrder';
  // neon signs: more VIPs (the impatient, double-tipping customer), once the level has them at all
  else if (spec.specialChance > 0 && vipBonus > 0 && rng() < vipBonus) type = 'impatient';
  const typeMult = type === 'impatient' ? IMPATIENT_PATIENCE : type === 'bigOrder' ? BIG_ORDER_PATIENCE : 1;
  const items = generateOrderItems(spec, rng, type);
  const sizeMult = 1 + PATIENCE_PER_EXTRA_ITEM * (items.length - 1);
  const patienceMax = spec.patienceSec * typeMult * patienceMult * sizeMult;
  return {
    id,
    type,
    order: createOrder(items),
    patienceMax,
    patienceLeft: patienceMax,
    tipMult: type === 'impatient' ? IMPATIENT_TIP : 1,
  };
}

/** A regular walks in: their favourite comes first in the order, and closer friends tip more. */
export function createRegular(id: number, who: RegularId, spec: LevelSpec, rng: Rng, patienceMult: number, level: number): Customer {
  const c = createCustomer(id, spec, rng, patienceMult);
  const fav = regularDef(who).favorite;
  const items = [...c.order.items];
  if (fav) items[0] = makeItem(fav, spec, rng);
  return { ...c, type: 'normal', order: createOrder(items), regular: who, tipMult: friendTip(level) };
}

/** A delivery order: the ticket shows once the phone is answered, the rider comes 5 s later and then waits like anyone. */
export function createDelivery(id: number, spec: LevelSpec, rng: Rng, patienceMult: number, level: number): Customer {
  const items = generateOrderItems(spec, rng, 'normal');
  const patienceMax = spec.patienceSec * patienceMult * (1 + PATIENCE_PER_EXTRA_ITEM * (items.length - 1));
  return {
    id, type: 'normal', order: createOrder(items), patienceMax, patienceLeft: patienceMax, tipMult: friendTip(level),
    regular: 'rider', delivery: { arriveIn: RIDER_ARRIVE_SEC },
  };
}

/**
 * The secret critic's odd dishes: a burger with something from another station on it, or a
 * pizza with grilled meat. Only what this level's kitchen has (cheese from the fresh-dough levels).
 */
export function oddDishes(spec: LevelSpec): OrderItem[] {
  const has = (m: MenuId) => spec.menu.includes(m);
  const out: OrderItem[] = [];
  if (has('pizza')) {
    out.push({ kind: 'burger', toppings: ['mushroom'] }, { kind: 'burger', toppings: ['pepperoni'] }, { kind: 'pizza', toppings: ['meat'] });
    if (spec.pizzaSteps.cheese) out.push({ kind: 'burger', toppings: ['cheese'] });
  }
  if (has('fries')) out.push({ kind: 'burger', toppings: ['fries'] });
  return out;
}

/** The secret critic in dark glasses: one odd dish, sometimes mixed with an ordinary topping. */
export function createCritic(id: number, spec: LevelSpec, rng: Rng, patienceMult: number): Customer {
  const base = pick(rng, oddDishes(spec));
  let item: OrderItem = base;
  if (base.kind === 'burger' && rng() < 0.5) item = { kind: 'burger', toppings: [...base.toppings, pick(rng, TOPPINGS)].sort() };
  if (base.kind === 'pizza' && rng() < 0.5) {
    const other: PizzaTopping = rng() < 0.5 ? 'pepperoni' : 'mushroom';
    item = { kind: 'pizza', toppings: [...base.toppings, other].sort() };
  }
  const patienceMax = spec.patienceSec * CRITIC_PATIENCE * patienceMult;
  return { id, type: 'critic', order: createOrder([item]), patienceMax, patienceLeft: patienceMax, tipMult: 1 };
}
