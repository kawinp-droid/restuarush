import { createPizzaPrep, createPlate, type PizzaPrep, type Plate } from './assembly';
import { EPS, MAX_DT, ROUND_SECONDS } from './config';
import { BOSS_BONUS, BOSS_PAY, BOSS_SECONDS, BOSS_SPAWN, bossCourses, bossKind, createBoss, FAN_SEC, nextCourse, targetFor, type BossState } from './boss';
import { createCritic, createCustomer, createDelivery, createRegular, oddDishes, type Customer } from './customers';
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
  /** Rush hour: customers come faster and pay double for a while. */
  | { type: 'rushStart'; fans?: boolean }
  | { type: 'rushEnd' }
  | { type: 'callMissed' }
  /** The rider for the delivery ticket in this slot has arrived. */
  | { type: 'rider'; slot: number }
  /** The server helper handed a dish to the customer in this slot. */
  | { type: 'served'; slot: number }
  | { type: 'paid'; slot: number; customerId: number; coins: number; combo: number }
  /** The boss ate a course (paid `coins`); his next one is up. */
  | { type: 'bossCourse'; slot: number; coins: number; left: number }
  /** The boss's course took too long: hungrier again, a new course (the rival took a customer instead). */
  | { type: 'bossHungry'; slot: number; left: number }
  /** The boss is full: pays a bonus and leaves. */
  | { type: 'bossFull'; slot: number; coins: number }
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
  /** Rush hour this round: it starts when `at` seconds are left and lasts `len`. */
  rush: { at: number; len: number } | null;
  /** The secret critic comes in this round once `at` seconds are left (then null). */
  critic: { at: number } | null;
  /** The boss of a boss level (core/boss). */
  boss: BossState | null;
  /** The influencer's fans rush in until `timeLeft` drops to this. */
  fans: number | null;
}

export interface RoundOptions { spec?: LevelSpec; seconds?: number; scored?: boolean; friends?: Friends; helpers?: { spot: HelperSpot; level: number; energy?: number }[] }

const many = <T>(n: number, make: () => T): T[] => Array.from({ length: Math.max(1, n) }, make);

export const FIRST_SPAWN_SEC = 1;

// ---- Rush hour: an extra event in some rounds; a lost customer then never costs the third star ----
export const RUSH_FROM_LEVEL = 6;
export const RUSH_CHANCE = 0.5;
export const RUSH_SEC = 10;
/** Time between customers is multiplied by this during the rush. */
export const RUSH_SPAWN = 0.45;
export const RUSH_PAY = 2;

/** Whether this round has a rush hour, and when: somewhere in the middle of the round. */
function planRush(level: number, seconds: number, seed: number): RoundState['rush'] {
  // its own random stream, so the customers of a seed stay the same with or without a rush
  const rng = createRng((seed ^ 0x5eed) >>> 0);
  if (level < RUSH_FROM_LEVEL || seconds < RUSH_SEC * 3 || rng() >= RUSH_CHANCE) return null;
  const latest = seconds - RUSH_SEC, earliest = RUSH_SEC * 2;
  // a 45 s round: it starts with 22 to 28 s left
  const at = Math.min(latest, Math.max(earliest, Math.round(seconds * 0.55 + (rng() - 0.5) * 6)));
  return { at, len: RUSH_SEC };
}

// ---- The secret critic: an odd dish, paid three times over; walking out costs its price ----
export const CRITIC_FROM_LEVEL = 15;
export const CRITIC_CHANCE = 0.35;
export const CRITIC_PAY = 3;
/** Share of the dish's price the shop loses when the critic walks out. */
export const CRITIC_FINE = 1;

/** Whether the critic visits this round, and from when (between a quarter and two thirds in). */
function planCritic(spec: LevelSpec, seconds: number, seed: number): RoundState['critic'] {
  const rng = createRng((seed ^ 0xc41c) >>> 0);
  if (spec.level < CRITIC_FROM_LEVEL || oddDishes(spec).length === 0 || rng() >= CRITIC_CHANCE) return null;
  return { at: Math.round(seconds * (0.75 - 0.4 * rng())) };
}

/** Rush hour is on right now. */
export function rushOn(s: RoundState): boolean {
  if (s.fans !== null && s.timeLeft > s.fans + EPS) return true;
  return !!s.rush && s.timeLeft <= s.rush.at + EPS && s.timeLeft > s.rush.at - s.rush.len + EPS;
}

export function createRound(level: number, stats: KitchenStats, seed: number, opts: RoundOptions = {}): RoundState {
  const scored = opts.scored ?? true;
  const base = opts.spec ?? getLevelSpec(level);
  // a boss level (challenge only): a longer round with a bigger target, and no rush hour or critic
  const kind = scored ? bossKind(base.level) : null;
  const spec = kind ? { ...base, targetCoins: targetFor(base) } : base;
  const seconds = opts.seconds ?? (kind ? BOSS_SECONDS : ROUND_SECONDS);
  const boss: BossState | null = kind ? { kind, total: bossCourses(kind, base.level), left: bossCourses(kind, base.level), slot: Math.floor(stats.customerSlots / 2), phase: 'coming' } : null;
  return {
    spec,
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
    scored,
    tally: { customers: 0, coins: 0, items: {}, regulars: {} },
    friends: opts.friends ?? {},
    helpers: (opts.helpers ?? []).map((h) => helperWork(h.spot, h.level, h.energy)),
    lost: 0,
    call: null,
    rush: boss ? null : planRush(base.level, seconds, seed),
    critic: boss ? null : planCritic(base, seconds, seed),
    boss,
    fans: null,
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
  if (s.critic && s.timeLeft <= s.critic.at + EPS) {
    s.critic = null;
    return createCritic(id, s.spec, s.rng, pm);
  }
  if (s.spec.level >= DELIVERY_FROM_LEVEL && !s.call && !here.some((c) => c.delivery) && s.rng() < DELIVERY_CHANCE) {
    return createDelivery(id, s.spec, s.rng, pm, level('rider'));
  }
  const who = pickRegular(s.spec, s.rng, here.flatMap((c) => (c.regular ? [c.regular] : [])));
  if (who) return createRegular(id, who, s.spec, s.rng, pm, level(who));
  return createCustomer(id, s.spec, s.rng, pm, s.stats.vipBonus);
}

function trySpawn(s: RoundState, events: RoundEvent[]): void {
  if (s.nextSpawnIn > EPS) return;
  const b = s.boss;
  if (b?.phase === 'coming' && !s.slots[b.slot]) {
    // the boss walks in first, to the middle of the counter
    const customer = createBoss(s.nextCustomerId++, b.kind, s.spec, s.rng, s.stats.patienceMult);
    b.phase = 'here';
    s.slots[b.slot] = customer;
    s.nextSpawnIn = s.spec.spawnIntervalSec * s.stats.spawnMult;
    events.push({ type: 'arrive', slot: b.slot, customer });
    return;
  }
  const slot = s.slots.findIndex((c, i) => c === null && i !== s.call?.slot);
  if (slot < 0) return; // wait until someone leaves
  const customer = newArrival(s);
  const rush = rushOn(s);
  if (rush) customer.rush = true;
  s.nextSpawnIn = s.spec.spawnIntervalSec * s.stats.spawnMult * (rush ? RUSH_SPAWN : 1) * (b?.phase === 'here' ? BOSS_SPAWN : 1) * (0.75 + 0.5 * s.rng());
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
  const wasRush = rushOn(s);
  s.timeLeft = Math.max(0, s.timeLeft - dt);
  const isRush = rushOn(s);
  if (isRush !== wasRush) events.push(isRush ? { type: 'rushStart', ...(s.fans !== null && s.timeLeft > s.fans + EPS ? { fans: true } : {}) } : { type: 'rushEnd' });
  if (!isRush && s.fans !== null) s.fans = null;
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
    if (c.patienceLeft <= EPS && c.boss) { events.push(...bossLate(s, slot, c)); return; }
    if (c.patienceLeft <= EPS) {
      s.slots[slot] = null;
      if (!c.rush && !rushOn(s)) s.lost += 1;
      s.combo = Math.floor(s.combo * s.stats.comboKeep);
      if (c.delivery || c.type === 'critic') {
        const fine = Math.round(c.order.items.reduce((n, it) => n + itemPrice(it), 0) * (c.delivery ? DELIVERY_FINE : CRITIC_FINE));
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
    events.push({ type: 'end', coins: s.coins, stars: roundStars(s) });
  }
  return events;
}

export type ServeResult = 'rejected' | 'accepted' | 'completed';

export function serve(s: RoundState, slot: number, item: OrderItem): { result: ServeResult; events: RoundEvent[] } {
  const c = s.slots[slot];
  if (s.ended || !c || !tryServe(c.order, item)) return { result: 'rejected', events: [] };
  if (c.boss) return isComplete(c.order) ? { result: 'completed', events: bossAte(s, slot, c) } : { result: 'accepted', events: [] };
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
  const pay = customerPayout(c.order.items, patienceFrac, s.combo, s.stats.tipMult * c.tipMult, (it) => itemBonus(s, it));
  const coins = Math.round(pay * (c.rush ? RUSH_PAY : 1) * (c.type === 'critic' ? CRITIC_PAY : 1));
  s.coins += coins;
  s.tally.customers += 1;
  s.tally.coins = s.coins;
  for (const it of c.order.items) s.tally.items[it.kind] = (s.tally.items[it.kind] ?? 0) + 1;
  if (c.regular) s.tally.regulars[c.regular] = (s.tally.regulars[c.regular] ?? 0) + 1;
  s.slots[slot] = null;
  return { type: 'paid', slot, customerId: c.id, coins, combo: s.combo };
}

/** Stars at the end: none on a boss level until the boss is full, then at least one. */
function roundStars(s: RoundState): Stars {
  if (!s.scored) return 0;
  const stars = starsFor(s.coins, s.spec.targetCoins, s.lost);
  if (!s.boss) return stars;
  return s.boss.phase === 'full' ? (Math.max(1, stars) as Stars) : 0;
}

/** The boss finished a course: it pays double; the next one goes up, or he is full and leaves with a bonus. */
function bossAte(s: RoundState, slot: number, c: Customer): RoundEvent[] {
  const b = s.boss!;
  s.combo += 1;
  const coins = Math.round(customerPayout(c.order.items, c.patienceLeft / c.patienceMax, s.combo, s.stats.tipMult, (it) => itemBonus(s, it)) * BOSS_PAY);
  s.coins += coins;
  s.tally.coins = s.coins;
  for (const it of c.order.items) s.tally.items[it.kind] = (s.tally.items[it.kind] ?? 0) + 1;
  b.left -= 1;
  const out: RoundEvent[] = [{ type: 'bossCourse', slot, coins, left: b.left }];
  // the influencer's fans pour in for a few seconds
  if (b.kind === 'influencer') {
    if (!rushOn(s)) out.push({ type: 'rushStart', fans: true });
    s.fans = s.timeLeft - FAN_SEC;
  }
  if (b.left > 0) {
    nextCourse(c, s.spec, s.rng, s.stats.patienceMult);
    return out;
  }
  b.phase = 'full';
  const bonus = Math.round(s.spec.targetCoins * BOSS_BONUS);
  s.coins += bonus;
  s.tally.coins = s.coins;
  s.tally.customers += 1;
  s.slots[slot] = null;
  out.push({ type: 'bossFull', slot, coins: bonus });
  return out;
}

/** The boss's course took too long: hungrier again (the rival chef takes a customer instead), and a new course. */
function bossLate(s: RoundState, slot: number, c: Customer): RoundEvent[] {
  const b = s.boss!;
  const out: RoundEvent[] = [];
  s.combo = Math.floor(s.combo * s.stats.comboKeep);
  if (b.kind === 'rival') {
    const victims = s.slots.flatMap((x, i) => (x && i !== slot && !x.delivery ? [i] : []));
    if (victims.length > 0) {
      const v = victims[Math.floor(s.rng() * victims.length)];
      const gone = s.slots[v]!;
      s.slots[v] = null;
      s.lost += 1;
      out.push({ type: 'leave', slot: v, customerId: gone.id });
    }
  } else b.left = Math.min(b.total, b.left + 1);
  nextCourse(c, s.spec, s.rng, s.stats.patienceMult);
  out.push({ type: 'bossHungry', slot, left: b.left });
  return out;
}
