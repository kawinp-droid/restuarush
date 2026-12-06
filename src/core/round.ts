import { createPizzaPrep, createPlate, type PizzaPrep, type Plate } from './assembly';
import { EPS, MAX_DT, ROUND_SECONDS } from './config';
import { createCustomer, type Customer } from './customers';
import { customerPayout, starsFor } from './economy';
import { getLevelSpec, type LevelSpec } from './levels';
import type { RoundTally } from './missions';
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
  fryers: Fryer[];
  plates: Plate[];
  /** Plate that ingredient taps and grill patties go to. */
  activePlate: number;
  sodas: Soda[];
  /** One prep per pizza board. */
  pizzaPreps: PizzaPrep[];
  ovens: Oven[];
  ices: IceCream[];
  /** Length of this round in seconds. */
  roundSec: number;
  /** Challenge rounds earn stars; open-shop rounds do not. */
  scored: boolean;
  /** Customers served and what they ate, for the daily missions. */
  tally: RoundTally;
}

export interface RoundOptions { spec?: LevelSpec; seconds?: number; scored?: boolean }

const many = <T>(n: number, make: () => T): T[] => Array.from({ length: Math.max(1, n) }, make);

export const FIRST_SPAWN_SEC = 1;

export function createRound(level: number, stats: KitchenStats, seed: number, opts: RoundOptions = {}): RoundState {
  const seconds = opts.seconds ?? ROUND_SECONDS;
  return {
    spec: opts.spec ?? getLevelSpec(level),
    stats,
    rng: createRng(seed),
    timeLeft: seconds,
    nextSpawnIn: FIRST_SPAWN_SEC,
    nextCustomerId: 1,
    slots: Array.from({ length: stats.customerSlots }, () => null),
    coins: 0,
    combo: 0,
    ended: false,
    grill: createGrill(stats.grillSlots),
    fryers: many(stats.fryers, createFryer),
    plates: many(stats.plates, createPlate),
    activePlate: 0,
    sodas: many(stats.sodaCups, createSoda),
    pizzaPreps: many(stats.pizzaBoards, createPizzaPrep),
    ovens: many(stats.ovens, createOven),
    ices: many(stats.iceMachines, createIceCream),
    roundSec: seconds,
    scored: opts.scored ?? true,
    tally: { customers: 0, coins: 0, items: {} },
  };
}

/** Plate a grilled patty should go to: the selected one, else another without a patty, else -1. */
export function plateForPatty(s: RoundState): number {
  if (!s.plates[s.activePlate].patty) return s.activePlate;
  return s.plates.findIndex((p) => !p.patty);
}

export function selectPlate(s: RoundState, i: number): boolean {
  if (!Number.isInteger(i) || i < 0 || i >= s.plates.length) return false;
  s.activePlate = i;
  return true;
}

function trySpawn(s: RoundState, events: RoundEvent[]): void {
  if (s.nextSpawnIn > EPS) return;
  const slot = s.slots.indexOf(null);
  if (slot < 0) return; // wait until someone leaves
  const customer = createCustomer(s.nextCustomerId++, s.spec, s.rng, s.stats.patienceMult, s.stats.vipBonus);
  s.slots[slot] = customer;
  s.nextSpawnIn = s.spec.spawnIntervalSec * s.stats.spawnMult * (0.75 + 0.5 * s.rng());
  events.push({ type: 'arrive', slot, customer });
}

export function tick(s: RoundState, rawDt: number): RoundEvent[] {
  if (s.ended) return [];
  const dt = Math.min(Math.max(rawDt, 0), MAX_DT);
  const events: RoundEvent[] = [];
  s.timeLeft = Math.max(0, s.timeLeft - dt);
  grillTick(s.grill, dt, s.stats);
  for (const f of s.fryers) fryerTick(f, dt, s.stats);
  for (const x of s.sodas) sodaTick(x, dt, s.stats);
  for (const o of s.ovens) ovenTick(o, dt, s.stats);
  for (const m of s.ices) iceTick(m, dt);
  s.slots.forEach((c, slot) => {
    if (!c) return;
    c.patienceLeft = Math.max(0, c.patienceLeft - dt);
    if (c.patienceLeft <= EPS) {
      s.slots[slot] = null;
      s.combo = Math.floor(s.combo * s.stats.comboKeep);
      events.push({ type: 'leave', slot, customerId: c.id });
    }
  });
  s.nextSpawnIn -= dt;
  trySpawn(s, events);
  if (s.timeLeft <= EPS) {
    s.ended = true;
    events.push({ type: 'end', coins: s.coins, stars: s.scored ? starsFor(s.coins, s.spec.targetCoins) : 0 });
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
  s.tally.customers += 1;
  s.tally.coins = s.coins;
  for (const it of c.order.items) s.tally.items[it.kind] = (s.tally.items[it.kind] ?? 0) + 1;
  s.slots[slot] = null;
  return { result: 'completed', events: [{ type: 'paid', slot, customerId: c.id, coins, combo: s.combo }] };
}
