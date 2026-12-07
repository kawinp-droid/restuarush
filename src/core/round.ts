import { createPizzaPrep, createPlate, type PizzaPrep, type Plate } from './assembly';
import { EPS, MAX_DT, ROUND_SECONDS } from './config';
import { createCustomer, createDelivery, createRegular, type Customer } from './customers';
import { customerPayout, itemPrice, pizzaExtra, starsFor } from './economy';
import { helperWork, helpersTick, type HelperSpot, type HelperWork } from './helpers';
import { getLevelSpec, type LevelSpec } from './levels';
import type { RoundTally } from './missions';
import { isComplete, tryServe } from './order';
import { CALL_RING_SEC, DELIVERY_CHANCE, DELIVERY_FINE, DELIVERY_FROM_LEVEL, friendLevel, pickRegular, type Friends, type RegularId } from './regulars';
import { createRng, type Rng } from './rng';
import {
  createFryer, createGrill, createIceCream, createOven, createSoda, fryerTick, grillTick, iceTick, ovenTick, sodaTick,
  type Fryer, type Grill, type IceCream, type Oven, type Soda,
} from './stations';
import type { KitchenStats, OrderItem, Stars } from './types';

export type RoundEvent =
  | { type: 'arrive'; slot: number; customer: Customer }
  /** `fine`: what a rider leaving without his bag cost the shop. */
  | { type: 'leave'; slot: number; customerId: number; fine?: number }
  /** The phone rings with a delivery order (answer with answerCall); `callMissed`: it rang out. */
  | { type: 'call' }
  | { type: 'callMissed' }
  /** The rider for the delivery ticket in this slot has arrived. */
  | { type: 'rider'; slot: number }
  /** The server helper handed a dish to the customer in this slot. */
  | { type: 'served'; slot: number }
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
  /** Friendship points with each regular (closer friends tip more). */
  friends: Friends;
  /** Helpers working this round (hired for the day). */
  helpers: HelperWork[];
  /** Customers who walked out (riders included); any at all costs the third star. */
  lost: number;
  /** A delivery on the phone, not answered yet; `slot` is kept free for its ticket. */
  call: { slot: number; customer: Customer; ringLeft: number } | null;
}

export interface RoundOptions { spec?: LevelSpec; seconds?: number; scored?: boolean; friends?: Friends; helpers?: { spot: HelperSpot; level: number }[] }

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
    tally: { customers: 0, coins: 0, items: {}, regulars: {} },
    friends: opts.friends ?? {},
    helpers: (opts.helpers ?? []).map((h) => helperWork(h.spot, h.level)),
    lost: 0,
    call: null,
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

/** Who comes next: sometimes a delivery ticket (one at a time), sometimes a regular, else a new face. */
function newArrival(s: RoundState): Customer {
  const id = s.nextCustomerId++;
  const here = s.slots.filter((c): c is Customer => c !== null);
  const level = (r: RegularId) => friendLevel(s.friends[r] ?? 0);
  const pm = s.stats.patienceMult;
  if (s.spec.level >= DELIVERY_FROM_LEVEL && !s.call && !here.some((c) => c.delivery) && s.rng() < DELIVERY_CHANCE) {
    return createDelivery(id, s.spec, s.rng, pm, level('rider'));
  }
  const who = pickRegular(s.spec, s.rng, here.flatMap((c) => (c.regular ? [c.regular] : [])));
  if (who) return createRegular(id, who, s.spec, s.rng, pm, level(who));
  return createCustomer(id, s.spec, s.rng, pm, s.stats.vipBonus);
}

function trySpawn(s: RoundState, events: RoundEvent[]): void {
  if (s.nextSpawnIn > EPS) return;
  const slot = s.slots.findIndex((c, i) => c === null && i !== s.call?.slot);
  if (slot < 0) return; // wait until someone leaves
  const customer = newArrival(s);
  s.nextSpawnIn = s.spec.spawnIntervalSec * s.stats.spawnMult * (0.75 + 0.5 * s.rng());
  if (customer.delivery) {
    s.call = { slot, customer, ringLeft: CALL_RING_SEC };
    events.push({ type: 'call' });
    return;
  }
  s.slots[slot] = customer;
  events.push({ type: 'arrive', slot, customer });
}

/** Pick up the ringing phone: the delivery ticket goes up and the rider sets off. */
export function answerCall(s: RoundState): RoundEvent[] {
  const c = s.call;
  if (!c || s.ended) return [];
  s.call = null;
  s.slots[c.slot] = c.customer;
  return [{ type: 'arrive', slot: c.slot, customer: c.customer }];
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
  helpersTick(s, dt, (slot, item) => {
    const r = serve(s, slot, item);
    if (r.result === 'rejected') return false;
    events.push({ type: 'served', slot }, ...r.events);
    return true;
  });
  s.slots.forEach((c, slot) => {
    if (!c) return;
    if (c.delivery && c.delivery.arriveIn > 0) {
      c.delivery.arriveIn = Math.max(0, c.delivery.arriveIn - dt);
      if (c.delivery.arriveIn > EPS) return;
      c.delivery.arriveIn = 0;
      events.push({ type: 'rider', slot });
      // a bag packed in time goes straight out, with the full tip
      if (isComplete(c.order)) events.push(pay(s, slot, c, 1));
      return;
    }
    c.patienceLeft = Math.max(0, c.patienceLeft - dt);
    if (c.patienceLeft <= EPS) {
      s.slots[slot] = null;
      s.lost += 1;
      s.combo = Math.floor(s.combo * s.stats.comboKeep);
      if (c.delivery) {
        const fine = Math.round(c.order.items.reduce((n, it) => n + itemPrice(it), 0) * DELIVERY_FINE);
        s.coins = Math.max(0, s.coins - fine);
        events.push({ type: 'leave', slot, customerId: c.id, fine });
      } else events.push({ type: 'leave', slot, customerId: c.id });
    }
  });
  if (s.call) {
    s.call.ringLeft -= dt;
    if (s.call.ringLeft <= EPS) {
      s.call = null;
      events.push({ type: 'callMissed' });
    }
  }
  s.nextSpawnIn -= dt;
  trySpawn(s, events);
  if (s.timeLeft <= EPS) {
    s.ended = true;
    events.push({ type: 'end', coins: s.coins, stars: s.scored ? starsFor(s.coins, s.spec.targetCoins, s.lost) : 0 });
  }
  return events;
}

export type ServeResult = 'rejected' | 'accepted' | 'completed';

export function serve(s: RoundState, slot: number, item: OrderItem): { result: ServeResult; events: RoundEvent[] } {
  const c = s.slots[slot];
  if (s.ended || !c || !tryServe(c.order, item)) return { result: 'rejected', events: [] };
  // a packed delivery bag waits on the counter for the rider
  if (!isComplete(c.order) || (c.delivery && c.delivery.arriveIn > 0)) return { result: 'accepted', events: [] };
  return { result: 'completed', events: [pay(s, slot, c, c.patienceLeft / c.patienceMax)] };
}

/** Coins an item sells for above its base price here: the secret recipe, and sauce and cheese on pizza. */
export function itemBonus(s: RoundState, it: OrderItem): number {
  return (s.stats.recipe[it.kind] ?? 0) + (it.kind === 'pizza' ? pizzaExtra(s.spec.pizzaSteps) : 0);
}

/** The customer in `slot` pays and leaves. */
function pay(s: RoundState, slot: number, c: Customer, patienceFrac: number): RoundEvent {
  s.combo += 1;
  const coins = customerPayout(c.order.items, patienceFrac, s.combo, s.stats.tipMult * c.tipMult, (it) => itemBonus(s, it));
  s.coins += coins;
  s.tally.customers += 1;
  s.tally.coins = s.coins;
  for (const it of c.order.items) s.tally.items[it.kind] = (s.tally.items[it.kind] ?? 0) + 1;
  if (c.regular) s.tally.regulars[c.regular] = (s.tally.regulars[c.regular] ?? 0) + 1;
  s.slots[slot] = null;
  return { type: 'paid', slot, customerId: c.id, coins, combo: s.combo };
}
