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
      return b.kind === 'pizza' && a.topping === b.topping;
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
