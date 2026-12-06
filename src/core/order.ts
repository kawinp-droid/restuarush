import type { OrderItem } from './types';

export interface Order {
  items: OrderItem[];
  served: boolean[];
}

export function itemsMatch(a: OrderItem, b: OrderItem): boolean {
  switch (a.kind) {
    case 'burger':
      return b.kind === 'burger' && [...a.toppings].sort().join() === [...b.toppings].sort().join();
    case 'pizza':
      return b.kind === 'pizza' && [...a.toppings].sort().join() === [...b.toppings].sort().join();
    case 'icecream':
      return b.kind === 'icecream' && a.scoops === b.scoops;
    default:
      return a.kind === b.kind;
  }
}

export function createOrder(items: OrderItem[]): Order {
  return { items, served: items.map(() => false) };
}

export function tryServe(order: Order, item: OrderItem): boolean {
  const i = order.items.findIndex((it, idx) => !order.served[idx] && itemsMatch(it, item));
  if (i < 0) return false;
  order.served[i] = true;
  return true;
}

export function isComplete(order: Order): boolean {
  return order.served.every(Boolean);
}

/**
 * How an order is laid out in the bubble: one slot per item, except that the same drink or the same
 * ice cream or the same fries stack in one slot (a big order still fits the 2 x 2 grid).
 */
/** Items that stack in the bubble when ordered more than once. */
export const STACKS: OrderItem['kind'][] = ['soda', 'fries', 'icecream', 'chicken'];
/** What a big order is made of. */
export const BIG_ORDER_MENU: OrderItem['kind'][] = ['soda', 'fries', 'icecream'];
/** The bubble's 2 x 2 grid. */
export const MAX_SLOTS = 4;

export function orderSlots(items: OrderItem[]): number[][] {
  const slots: number[][] = [];
  items.forEach((it, i) => {
    const stacks = STACKS.includes(it.kind);
    const slot = stacks ? slots.find((s) => itemsMatch(items[s[0]], it)) : undefined;
    if (slot) slot.push(i);
    else slots.push([i]);
  });
  return slots;
}
