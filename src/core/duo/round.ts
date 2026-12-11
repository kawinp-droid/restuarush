import { createRng, pick, type Rng } from '../rng';
import { DUO_PATIENCE_SEC, MAX_ORDERS, ORDER_GAP_SEC, PENALTY, POINTS_PER_PART, ROUND_SEC, SPEED_BONUS, TRAY_SLOTS } from './config';
import { duoDishes, type DuoRound } from './menu';

/**
 * What both phones share in one duo round, owned by the host: the order queue, the 3-slot pass tray,
 * the team score and the clock. Pure game logic, no Phaser and no network.
 */
export interface DuoOrder { id: number; dish: string; patience: number; patienceMax: number }

export interface SharedState {
  round: DuoRound;
  orders: DuoOrder[];
  /** The pass tray: a part id per slot, or null. Only role A puts in, only role B takes out. */
  tray: (string | null)[];
  score: number;
  served: number;
  timeLeft: number;
  nextOrderIn: number;
  nextId: number;
  ended: boolean;
  rng: Rng;
}

export type SharedEvent = { type: 'order'; order: DuoOrder } | { type: 'expired'; orderId: number } | { type: 'end' };

export function createShared(round: DuoRound, seed: number): SharedState {
  return {
    round, orders: [], tray: Array.from({ length: TRAY_SLOTS }, () => null), score: 0, served: 0,
    timeLeft: ROUND_SEC, nextOrderIn: 0.5, nextId: 1, ended: false, rng: createRng(seed),
  };
}

export const pointsFor = (parts: number, patience: number, patienceMax: number): number =>
  Math.round(parts * POINTS_PER_PART * (1 + SPEED_BONUS * Math.max(0, patience) / patienceMax));

/** A new order, drawn from the dishes open least often right now. */
function spawnOrder(s: SharedState): DuoOrder {
  const ids = duoDishes(s.round).map((d) => d.id);
  const open = (id: string) => s.orders.filter((o) => o.dish === id).length;
  const least = Math.min(...ids.map(open));
  const p = DUO_PATIENCE_SEC[s.round];
  const o: DuoOrder = { id: s.nextId++, dish: pick(s.rng, ids.filter((id) => open(id) === least)), patience: p, patienceMax: p };
  s.orders.push(o);
  return o;
}

export function tickShared(s: SharedState, dt: number): SharedEvent[] {
  if (s.ended) return [];
  const ev: SharedEvent[] = [];
  s.timeLeft = Math.max(0, s.timeLeft - dt);
  for (const o of [...s.orders]) {
    o.patience -= dt;
    if (o.patience <= 0) {
      s.orders = s.orders.filter((x) => x !== o);
      s.score -= PENALTY;
      ev.push({ type: 'expired', orderId: o.id });
    }
  }
  if (s.timeLeft <= 0) {
    s.ended = true;
    ev.push({ type: 'end' });
    return ev;
  }
  s.nextOrderIn -= dt;
  if (s.nextOrderIn <= 0 && s.orders.length < MAX_ORDERS) {
    ev.push({ type: 'order', order: spawnOrder(s) });
    s.nextOrderIn = ORDER_GAP_SEC;
  }
  return ev;
}

/** Put a part on the first free tray slot: the slot used, or -1 when the tray is full. */
export function trayPush(s: SharedState, part: string): number {
  const i = s.tray.indexOf(null);
  if (i >= 0) s.tray[i] = part;
  return i;
}

export function trayPop(s: SharedState, slot: number): string | null {
  const part = s.tray[slot] ?? null;
  if (part !== null) s.tray[slot] = null;
  return part;
}

/**
 * Score a plate role B served for order `orderId`. When that order has gone meanwhile, the open order
 * for the same dish with the least patience takes it; with none, the plate is wasted at no cost.
 */
export function serveOrder(s: SharedState, orderId: number, dishId: string): { points: number; orderId: number | null } {
  if (s.ended) return { points: 0, orderId: null };
  let o = s.orders.find((x) => x.id === orderId);
  if (o && o.dish !== dishId) {
    s.score -= PENALTY;
    return { points: -PENALTY, orderId: null };
  }
  if (!o) o = s.orders.filter((x) => x.dish === dishId).sort((a, b) => a.patience - b.patience)[0];
  if (!o) return { points: 0, orderId: null };
  const parts = duoDishes(s.round).find((d) => d.id === dishId)!.recipe.length;
  const points = pointsFor(parts, o.patience, o.patienceMax);
  s.orders = s.orders.filter((x) => x !== o);
  s.score += points;
  s.served += 1;
  return { points, orderId: o.id };
}
