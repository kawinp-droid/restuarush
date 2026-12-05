import { createPizzaPrep, createPlate, type PizzaPrep, type Plate } from './assembly';
import { EPS, MAX_DT, ROUND_SECONDS } from './config';
import { createCustomer, type Customer } from './customers';
import { customerPayout, starsFor } from './economy';
import { getLevelSpec, type LevelSpec } from './levels';
import { isComplete, tryServe } from './order';
import { createRng, type Rng } from './rng';
import {
  createFryer, createGrill, createIceCream, createOven, createSoda, fryerTick, grillTick, iceTick, ovenTick, sodaTick,
  type Fryer, type Grill, type IceCream, type Oven, type Soda,
} from './stations';
import type { KitchenStats, OrderItem, Stars } from './types';

export type RoundEvent =
  | { type: 'arrive'; slot: number; customer: Customer }
  | { type: 'leave'; slot: number; customerId: number }
  | { type: 'paid'; slot: number; customerId: number; coins: number; combo: number }
  | { type: 'end'; coins: number; stars: Stars };

export interface RoundState {
  spec: LevelSpec;
  stats: KitchenStats;
  rng: Rng;
  timeLeft: number;
  nextSpawnIn: number;
  nextCustomerId: number;
  slots: (Customer | null)[];
  coins: number;
  combo: number;
  ended: boolean;
  grill: Grill;
  fryer: Fryer;
  plate: Plate;
  soda: Soda;
  pizzaPrep: PizzaPrep;
  oven: Oven;
  icecream: IceCream;
}

export const FIRST_SPAWN_SEC = 1;

export function createRound(level: number, stats: KitchenStats, seed: number): RoundState {
  return {
    spec: getLevelSpec(level),
    stats,
    rng: createRng(seed),
    timeLeft: ROUND_SECONDS,
    nextSpawnIn: FIRST_SPAWN_SEC,
    nextCustomerId: 1,
    slots: Array.from({ length: stats.customerSlots }, () => null),
    coins: 0,
    combo: 0,
    ended: false,
    grill: createGrill(stats.grillSlots),
    fryer: createFryer(),
    plate: createPlate(),
    soda: createSoda(),
    pizzaPrep: createPizzaPrep(),
    oven: createOven(),
    icecream: createIceCream(),
  };
}

function trySpawn(s: RoundState, events: RoundEvent[]): void {
  if (s.nextSpawnIn > EPS) return;
  const slot = s.slots.indexOf(null);
  if (slot < 0) return; // wait until someone leaves
  const customer = createCustomer(s.nextCustomerId++, s.spec, s.rng, s.stats.patienceMult);
  s.slots[slot] = customer;
  s.nextSpawnIn = s.spec.spawnIntervalSec * (0.75 + 0.5 * s.rng());
  events.push({ type: 'arrive', slot, customer });
}

export function tick(s: RoundState, rawDt: number): RoundEvent[] {
  if (s.ended) return [];
  const dt = Math.min(Math.max(rawDt, 0), MAX_DT);
  const events: RoundEvent[] = [];
  s.timeLeft = Math.max(0, s.timeLeft - dt);
  grillTick(s.grill, dt, s.stats);
  fryerTick(s.fryer, dt, s.stats);
  sodaTick(s.soda, dt, s.stats);
  ovenTick(s.oven, dt, s.stats);
  iceTick(s.icecream, dt);
  s.slots.forEach((c, slot) => {
    if (!c) return;
    c.patienceLeft = Math.max(0, c.patienceLeft - dt);
    if (c.patienceLeft <= EPS) {
      s.slots[slot] = null;
      s.combo = 0;
      events.push({ type: 'leave', slot, customerId: c.id });
    }
  });
  s.nextSpawnIn -= dt;
  trySpawn(s, events);
  if (s.timeLeft <= EPS) {
    s.ended = true;
    events.push({ type: 'end', coins: s.coins, stars: starsFor(s.coins, s.spec.targetCoins) });
  }
  return events;
}

export type ServeResult = 'rejected' | 'accepted' | 'completed';

export function serve(s: RoundState, slot: number, item: OrderItem): { result: ServeResult; events: RoundEvent[] } {
  const c = s.slots[slot];
  if (s.ended || !c || !tryServe(c.order, item)) return { result: 'rejected', events: [] };
  if (!isComplete(c.order)) return { result: 'accepted', events: [] };
  s.combo += 1;
  const coins = customerPayout(c.order.items, c.patienceLeft / c.patienceMax, s.combo, s.stats.tipMult * c.tipMult);
  s.coins += coins;
  s.slots[slot] = null;
  return { result: 'completed', events: [{ type: 'paid', slot, customerId: c.id, coins, combo: s.combo }] };
}
