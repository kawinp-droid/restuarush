import { BIG_ORDER_PATIENCE, IMPATIENT_PATIENCE, IMPATIENT_TIP, PATIENCE_PER_EXTRA_ITEM } from './config';
import type { LevelSpec } from './levels';
import { BIG_ORDER_MENU, createOrder, MAX_SLOTS, orderSlots, type Order } from './order';
import { pick, randInt, type Rng } from './rng';
import type { CustomerType, MenuId, OrderItem, PizzaTopping, Topping } from './types';

export interface Customer {
  id: number;
  type: CustomerType;
  order: Order;
  patienceMax: number;
  patienceLeft: number;
  tipMult: number;
}

const TOPPINGS: Topping[] = ['lettuce', 'onion', 'tomato'];
const PIZZA_TOPPINGS: (PizzaTopping | null)[] = [null, 'pepperoni', 'mushroom'];

function makeItem(kind: MenuId, spec: LevelSpec, rng: Rng): OrderItem {
  switch (kind) {
    case 'burger': {
      const count = randInt(rng, 0, Math.min(spec.maxToppings, TOPPINGS.length));
      const pool = [...TOPPINGS];
      const chosen: Topping[] = [];
      for (let i = 0; i < count; i++) chosen.push(pool.splice(Math.floor(rng() * pool.length), 1)[0]);
      return { kind: 'burger', toppings: chosen.sort() };
    }
    case 'fries': return { kind: 'fries' };
    case 'soda': return { kind: 'soda' };
    case 'pizza': return { kind: 'pizza', topping: pick(rng, PIZZA_TOPPINGS) };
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
