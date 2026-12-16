import { BOSS_BONUS, BOSS_PAY, BOSS_TARGET, bossCourses, type BossKind } from '../boss';
import { EPS, MAX_DT, STAR_RATIOS, TIP_RATE } from '../config';
import { comboMultiplier, starsFor } from '../economy';
import { createRng, pick, type Rng } from '../rng';
import type { Stars } from '../types';
import { bossRule, perLoop, type BranchBossRule } from './bosses';
import { BATCH_PORTIONS, BRANCHES, branchDish, ICE, needsTwoMachines, type BranchDef, type StationDef, type BranchId } from './data';
import {
  createGimmick, driftRoom, TOUR_CHANCE, gimmickCriticChance, gimmickFine, gimmickOnArrive, gimmickOnPlateReady, gimmickPatience, gimmickPrice,
  gimmickServeBonus, gimmickTick, leavesByPatience, type GimmickState,
} from './gimmicks';
import { guestDishes, guestPatience, guestPay, guestsAt, guestServed, guestTick, guestTimeout, guestWho, pickGuest, type GuestId, type GuestMoment } from './isekai/guests';
import { createShow, pauseTick, showName, showPaused, showServed, showTarget, showTick, startShow, type BossShow, type Cast } from './isekai/show';
import { BRANCH_PAY_MULT, type BranchLevelSpec } from './levels';

/**
 * One round in a branch kitchen: stations cook parts, parts go on plates in any order, a finished
 * plate is a dish, and dishes go to customers' orders. Pure logic; BranchScene draws it.
 */
export interface BranchStats {
  /** Per station id: cook time is multiplied by this (upgrades make it smaller). */
  cookMult: Record<string, number>;
  /** Time before a done part burns is multiplied by this. */
  burnMult: number;
  plates: number;
  tipMult: number;
  patienceMult: number;
  spawnMult: number;
  /** Unused in branches for now (neon decor): kept so decor applies the same way. */
  vipBonus: number;
  /** Share of the combo kept when a customer walks out. */
  comboKeep: number;
  /** Per station id: machines bought beyond its own (a second fryer, like the main shop's). */
  extraSlots: Record<string, number>;
  /** Amphawa only: the woven fan upgrade is owned (the scene can fanned-cook one stove at a time). */
  fan?: boolean;
}

export const defaultBranchStats = (): BranchStats => ({ cookMult: {}, burnMult: 1, plates: 2, tipMult: 1, patienceMult: 1, spawnMult: 1, vipBonus: 0, comboKeep: 0, extraSlots: {}, fan: false });

/** `filling`: a blender jug with ice or a flavour in, waiting for the other. */
export type SlotPhase = 'empty' | 'filling' | 'cooking' | 'ready' | 'burnt';
export interface Slot {
  part: string | null;
  phase: SlotPhase;
  /** Seconds in the current phase. */
  t: number;
  portions: number;
  /** Blender: what has been dropped in so far (ice, a flavour). */
  got: string[];
}

export interface Order {
  id: number;
  /** Picture key of who ordered. */
  who: string;
  /** Dishes still to bring. */
  dishes: string[];
  /** Every dish of the order (what it pays for). */
  all: string[];
  patience: number;
  patienceMax: number;
  kind: 'normal' | 'critic' | 'boss';
  /** Boss: courses still to eat, the one he is waiting for included (a boss with his own rules: dishes). */
  coursesLeft: number;
  /** A boss with his own rules: he has already waited out the dish he wants now. */
  late?: boolean;
  /** A boss who goes through the whole menu: the dishes still to come, next one first. */
  deck?: string[];
  /** Amphawa: the boat's x (design px). */
  x: number;
  /** Amphawa: the boat they ride in (the id of the first order aboard); a solo boat is their own id. */
  boat: number;
  /** Where the customer stands (0-3). */
  spot: number;
  /** Came in the beach wave. */
  wave?: boolean;
  /**
   * Amphawa drift only: coins earned when this order's dishes were all served, held back until
   * everyone in the same boat is served in full (then paid together; or paid on their own when
   * the boat leaves / the round ends with this customer complete and the boatmate not).
   */
  held?: number;
  /** Isekai: the character, and what their quirk has done so far. A customer without it has no quirk. */
  guest?: { id: GuestId; powered?: boolean; revived?: boolean; /** The wizard's wand is shaking: seconds until the dish changes. */ wandIn?: number; changed?: boolean };
  /** Isekai boss level: who they are in the show. */
  cast?: Cast;
}

export interface Plate {
  parts: string[];
  /** Kyoto: seconds left to serve the finished hot dish with a tip; null when not hot. */
  hotLeft: number | null;
}

export type KitchenEvent =
  | { type: 'arrive'; orderId: number }
  | { type: 'served'; orderId: number; plate: number }
  | { type: 'paid'; orderId: number; coins: number; combo: number }
  | { type: 'left'; orderId: number; fine?: number }
  | { type: 'fine'; orderId: number; coins: number }
  | { type: 'ready' | 'burnt'; station: string; slot: number }
  | { type: 'ruined'; plate: number }
  | { type: 'course'; orderId: number; coins: number; left: number }
  | { type: 'bossHungry'; orderId: number }
  | { type: 'bossFull'; orderId: number; coins: number }
  | { type: 'waveSoon' | 'wave' }
  | { type: 'hotTip'; orderId: number; coins: number }
  | { type: 'guest'; what: GuestMoment; orderId: number }
  /** Isekai boss level: a turn in the story, for the screen to draw. */
  | { type: 'show'; what: 'phase' | 'split' | 'summon' | 'transform' | 'wrong' | 'right' | 'crew'; orderId: number }
  | { type: 'end'; coins: number; stars: Stars };

export interface Kitchen {
  def: BranchDef;
  spec: BranchLevelSpec;
  stats: BranchStats;
  rng: Rng;
  /** Seconds played. */
  time: number;
  seconds: number;
  /** Coins for one star (bigger on a boss level). */
  target: number;
  coins: number;
  combo: number;
  /** Customers who walked out. */
  lost: number;
  orders: Order[];
  stations: Record<string, Slot[]>;
  plates: Plate[];
  nextSpawnIn: number;
  nextOrderId: number;
  /** The critic walks in once this many seconds have been played (then null). */
  criticAt: number | null;
  boss: { total: number; phase: 'coming' | 'here' | 'full' } | null;
  /** Isekai: the boss level's show (isekai/show); null everywhere else. */
  show: BossShow | null;
  /** The branch's own twist (core/branch/gimmicks). */
  gimmick: GimmickState;
  ended: boolean;
  abandoned: boolean;
}

export const SPOTS = 4;
export const FIRST_SPAWN_SEC = 1;
/** Each part of an order beyond the first adds this share of the level's patience. */
export const PATIENCE_PER_PART = 0.45;
export const CRITIC_FROM_LEVEL = 15;
export const CRITIC_CHANCE = 0.35;
export const CRITIC_PAY = 3;
/** Share of the dish's price lost to the critic: a wrong dish, or walking out. */
export const CRITIC_FINE = 1;
export const CRITIC_PATIENCE = 0.85;
/** A boss course's patience, as a share of a one-dish order's. */
export const BOSS_COURSE_PATIENCE = 1.8;
/** A branch dish is more work than a main-shop one: the boss eats this share of his usual courses. */
export const BOSS_COURSE_SHARE = 0.5;
/** Time between other customers while the boss eats (more than the main shop's BOSS_SPAWN). */
export const BRANCH_BOSS_SPAWN = 1.8;
/** Never more courses than this in a branch, however many times the bosses come round (none: no cap of its own). */
export const BRANCH_BOSS_MAX: Partial<Record<BranchId, number>> = { amphawa: 5 };
export const branchBossCourses = (kind: Parameters<typeof bossCourses>[0], level: number, b: BranchId): number =>
  Math.min(BRANCH_BOSS_MAX[b] ?? Infinity, Math.max(3, Math.ceil(bossCourses(kind, level) * BOSS_COURSE_SHARE)));
const bossTotal = (spec: BranchLevelSpec, kind: BossKind): number => {
  const rule = bossRule(spec.branch, kind);
  return rule ? perLoop(rule.dishes, spec.level) : branchBossCourses(kind, spec.level, spec.branch);
};
/** This level's boss's own rules; null on an ordinary level and for a main-shop boss. */
const ruleOf = (k: Kitchen): BranchBossRule | null => (k.spec.boss ? bossRule(k.spec.branch, k.spec.boss) : null);
export const PLATE_MAX = 4;

const emptySlot = (): Slot => ({ part: null, phase: 'empty', t: 0, portions: 0, got: [] });

export function createKitchen(spec: BranchLevelSpec, stats: BranchStats, seed: number): Kitchen {
  const def = BRANCHES[spec.branch];
  const rng = createRng(seed);
  const stations: Record<string, Slot[]> = {};
  for (const s of def.stations) {
    const extra = Math.max(stats.extraSlots?.[s.id] ?? 0, needsTwoMachines(spec.branch, s.id, spec.menu) ? 1 : 0);
    // Amphawa's griddle and charcoal grill stop at two spots however much is bought
    const cap = spec.branch === 'amphawa' && (s.id === 'griddle' || s.id === 'charcoal') ? 2 : Number.POSITIVE_INFINITY;
    stations[s.id] = Array.from({ length: Math.min(cap, s.slots + extra) }, emptySlot);
    // a shelf's food is always ready; one no dish on the menu needs yet stays empty (locked)
    if (s.kind === 'shelf') stations[s.id].forEach((x, i) => {
      const part = s.makes[i % s.makes.length];
      if (spec.menu.some((d) => branchDish(spec.branch, d).parts.includes(part))) Object.assign(x, { part, phase: 'ready' });
    });
  }
  const gimmick = createGimmick(def, spec, seed);
  const critRng = createRng((seed ^ 0xc41c) >>> 0);
  const criticAt = !spec.boss && spec.level >= CRITIC_FROM_LEVEL && critRng() < gimmickCriticChance(gimmick, CRITIC_CHANCE) ? spec.seconds * (0.25 + 0.4 * critRng()) : null;
  const name = showName(spec);
  const show = name && createShow(name);
  return {
    def, spec, stats, rng, time: 0, seconds: spec.seconds,
    target: show ? showTarget(spec) : spec.boss ? Math.round((spec.targetCoins * BOSS_TARGET) / 5) * 5 : spec.targetCoins,
    coins: 0, combo: 0, lost: 0, orders: [], stations,
    plates: Array.from({ length: Math.max(1, stats.plates) }, () => ({ parts: [], hotLeft: null })),
    nextSpawnIn: FIRST_SPAWN_SEC, nextOrderId: 1, criticAt,
    boss: spec.boss ? { total: show ? show.total : bossTotal(spec, spec.boss), phase: 'coming' } : null,
    show,
    gimmick,
    ended: false, abandoned: false,
  };
}

const stationDef = (k: Kitchen, id: string): StationDef | undefined => k.def.stations.find((s) => s.id === id);
const cookSec = (k: Kitchen, s: StationDef): number => s.cookSec * (k.stats.cookMult[s.id] ?? 1);
const burnSec = (k: Kitchen, s: StationDef): number | null => (s.burnSec === null ? null : s.burnSec * k.stats.burnMult);
const slotOf = (k: Kitchen, station: string, slot: number): Slot | undefined => k.stations[station]?.[slot];

/**
 * What `input` turns into at `station`, or null when the station does not take it. A blender takes
 * ice too (it answers ICE: the drink depends on the flavour).
 */
export function outputOf(k: Kitchen, station: string, input: string): string | null {
  const s = stationDef(k, station);
  if (!s) return null;
  if (s.kind === 'fill') return s.makes.includes(input) ? input : null;
  if (s.kind === 'shelf') return null;
  if (s.kind === 'blend' && input === ICE) return ICE;
  return k.def.parts.find((p) => p.from === station && p.input === input)?.id ?? null;
}

/** A blender jug would take `input` now (it holds at most one ice and one flavour). */
export function blendTakes(k: Kitchen, station: string, slot: number, input: string): boolean {
  const s = stationDef(k, station);
  const x = slotOf(k, station, slot);
  if (!s || s.kind !== 'blend' || !x || (x.phase !== 'empty' && x.phase !== 'filling') || !outputOf(k, station, input)) return false;
  const isIce = input === ICE;
  return !x.got.some((g) => (g === ICE) === isIce);
}

/**
 * Put `input` in a station spot: a raw item on a grill/oven/batch, the part chosen at a drink tap
 * (fill), or ice / a flavour into a blender jug, which starts once it has both.
 */
export function load(k: Kitchen, station: string, slot: number, input: string): boolean {
  const s = stationDef(k, station);
  const x = slotOf(k, station, slot);
  if (k.ended || !s || !x) return false;
  if (s.kind === 'blend') {
    if (!blendTakes(k, station, slot, input)) return false;
    x.got.push(input);
    const flavour = x.got.find((g) => g !== ICE);
    if (x.got.includes(ICE) && flavour) Object.assign(x, { part: outputOf(k, station, flavour), phase: 'cooking', t: 0 });
    else x.phase = 'filling';
    return true;
  }
  if (x.phase !== 'empty') return false;
  const out = outputOf(k, station, input);
  if (!out) return false;
  Object.assign(x, { part: out, phase: 'cooking', t: 0, portions: 0, got: [] });
  return true;
}

/** Take a done part off a station (a portion from a batch); null when nothing is ready. */
export function take(k: Kitchen, station: string, slot: number): string | null {
  const s = stationDef(k, station);
  const x = slotOf(k, station, slot);
  if (k.ended || !s || !x || x.phase !== 'ready' || !x.part) return null;
  const part = x.part;
  if (s.kind === 'shelf') return part;
  if (s.kind === 'batch') {
    x.portions -= 1;
    if (x.portions <= 0) Object.assign(x, emptySlot());
    return part;
  }
  Object.assign(x, emptySlot());
  return part;
}

/** Throw a burnt part away. */
export function trash(k: Kitchen, station: string, slot: number): boolean {
  const x = slotOf(k, station, slot);
  if (k.ended || !x || x.phase !== 'burnt') return false;
  Object.assign(x, emptySlot());
  k.coins = Math.max(0, k.coins - gimmickFine(k));
  return true;
}

function counts(parts: readonly string[]): Map<string, number> {
  const m = new Map<string, number>();
  for (const p of parts) m.set(p, (m.get(p) ?? 0) + 1);
  return m;
}

/** `a` fits inside `b` as a multiset. */
function within(a: readonly string[], b: readonly string[]): boolean {
  const mb = counts(b);
  for (const [p, n] of counts(a)) if ((mb.get(p) ?? 0) < n) return false;
  return true;
}

const sameParts = (a: readonly string[], b: readonly string[]): boolean => a.length === b.length && within(a, b);

/** The dish on the menu a set of parts makes exactly, or null. */
export function dishOfParts(k: Kitchen, parts: readonly string[]): string | null {
  if (parts.length === 0) return null;
  return k.spec.menu.find((id) => sameParts(parts, branchDish(k.spec.branch, id).parts)) ?? null;
}

/** The parts fit no dish on the menu: the plate can only go in the bin. */
export function partsRuined(k: Kitchen, parts: readonly string[]): boolean {
  if (parts.length === 0) return false;
  return !k.spec.menu.some((id) => within(parts, branchDish(k.spec.branch, id).parts));
}

export const plateDish = (k: Kitchen, plate: number): string | null => (k.plates[plate] ? dishOfParts(k, k.plates[plate].parts) : null);
export const plateRuined = (k: Kitchen, plate: number): boolean => (k.plates[plate] ? partsRuined(k, k.plates[plate].parts) : false);

/** Put a part on a plate. A wrong part is still put down (the plate is ruined); a ruined or full plate takes nothing. */
export function addToPlate(k: Kitchen, plate: number, part: string): boolean {
  const p = k.plates[plate];
  if (k.ended || !p || p.parts.length >= PLATE_MAX || partsRuined(k, p.parts)) return false;
  p.parts.push(part);
  p.hotLeft = null;
  plateChanged(k, plate);
  return true;
}

/** Hook for gimmicks when a plate's parts change (Kyoto's steam starts on a finished hot dish). */
function plateChanged(k: Kitchen, plate: number): void {
  gimmickOnPlateReady(k, plate);
}

export function binPlate(k: Kitchen, plate: number): void {
  const p = k.plates[plate];
  if (p) Object.assign(p, { parts: [], hotLeft: null });
}

const orderPrice = (k: Kitchen, dishes: readonly string[]): number => dishes.reduce((a, id) => a + gimmickPrice(k, id), 0);

/** `q`: what a customer's quirk makes of the whole payment and of the tip alone; `combo`: the streak to pay at (the kitchen's own by default). */
export function payout(k: Kitchen, base: number, frac: number, q = { pay: 1, tip: 1 }, combo = k.combo): number {
  const tip = base * TIP_RATE * frac * k.stats.tipMult * q.tip;
  return Math.round((base + tip) * q.pay * comboMultiplier(combo) * BRANCH_PAY_MULT[k.spec.branch]);
}

/** Amphawa only: does this order ride a boat whose pay is settled per boat, not per customer? */
const isBoatOrder = (k: Kitchen, o: Order): boolean => k.gimmick.kind === 'drift' && o.kind !== 'boss';

/** Everyone in o's boat, o included. */
export const boatMates = (k: Kitchen, o: Order): Order[] => k.orders.filter((m) => m.kind !== 'boss' && m.boat === o.boat);

/** Credit a served-in-full boat customer's held coins and take them out of the round; no-op when not held. */
export function settleHeldOrder(k: Kitchen, o: Order, out: KitchenEvent[]): void {
  if (o.held === undefined) return;
  const coins = o.held;
  o.held = undefined;
  k.coins += coins;
  k.orders = k.orders.filter((x) => x !== o);
  out.push({ type: 'paid', orderId: o.id, coins, combo: k.combo });
}

/**
 * Hand the dish on `plate` to an order. Refused (no events) when the plate is not a finished dish
 * or the order does not want it; the critic also fines a wrong dish.
 */
export function serve(k: Kitchen, plate: number, orderId: number): KitchenEvent[] {
  const dish = plateDish(k, plate);
  if (k.ended || !dish) return [];
  return serveDish(k, dish, orderId, plate, () => binPlate(k, plate));
}

/**
 * A part that is a whole dish by itself on this menu (a smoothie, a plain soft serve, a cup of tea,
 * dango): it needs no plate and goes straight to the customer, like the main shop's drinks. v0.7.0
 */
export function soloDish(k: Kitchen, part: string): string | null {
  return k.spec.menu.find((id) => {
    const ps = branchDish(k.spec.branch, id).parts;
    return ps.length === 1 && ps[0] === part;
  }) ?? null;
}

/** Serve the ready part at a station spot straight to an order (no plate); refused like `serve`. */
export function serveFromSlot(k: Kitchen, station: string, slot: number, orderId: number): KitchenEvent[] {
  const x = slotOf(k, station, slot);
  const dish = x && x.phase === 'ready' && x.part ? soloDish(k, x.part) : null;
  if (k.ended || !dish) return [];
  return serveDish(k, dish, orderId, -1, () => take(k, station, slot));
}

/** Serve a tray / pot item that is a dish by itself straight to an order. */
export function serveItem(k: Kitchen, part: string, orderId: number): KitchenEvent[] {
  const dish = soloDish(k, part);
  if (k.ended || !dish) return [];
  return serveDish(k, dish, orderId, -1, () => undefined);
}

/** `dish` to an order; `used` clears what it came from once it is accepted. `plate` -1 = not from a plate. */
function serveDish(k: Kitchen, dish: string, orderId: number, plate: number, used: () => void): KitchenEvent[] {
  const o = k.orders.find((x) => x.id === orderId);
  if (!o) return [];
  const i = o.dishes.indexOf(dish);
  if (i < 0) {
    const fine = (o.kind === 'critic' ? Math.round(gimmickPrice(k, dish) * CRITIC_FINE) : 0) + gimmickFine(k);
    if (fine === 0) return [];
    k.coins = Math.max(0, k.coins - fine);
    return [{ type: 'fine', orderId, coins: fine }];
  }
  const bonus = plate >= 0 ? gimmickServeBonus(k, plate, dish) : 0;
  o.dishes.splice(i, 1);
  used();
  const out: KitchenEvent[] = [{ type: 'served', orderId, plate }];
  if (bonus > 0) {
    k.coins += bonus;
    out.push({ type: 'hotTip', orderId, coins: bonus });
  }
  if (k.show && o.cast) return [...out, ...showServed(k, o, dish)];
  if (o.kind === 'boss') return [...out, ...bossAte(k, o, dish)];
  if (o.dishes.length > 0) return [...out, ...guestServed(k, o, false)];
  k.combo += 1;
  const coins = Math.round(payout(k, orderPrice(k, o.all), o.patience / o.patienceMax, guestPay(k, o)) * (o.kind === 'critic' ? CRITIC_PAY : 1));
  if (isBoatOrder(k, o)) {
    const mates = boatMates(k, o).filter((m) => m !== o);
    // a boatmate still wants food: hold this customer's pay until the boat is served in full
    // (the boat leaving or the round ending releases it on its own: see gimmicks / tickKitchen)
    if (mates.some((m) => m.dishes.length > 0)) {
      o.held = coins;
      return out;
    }
    // the boat is complete (or this is a solo boat): pay the held boatmate(s), then this customer
    for (const m of mates) settleHeldOrder(k, m, out);
  }
  out.push(...guestServed(k, o, true));
  k.coins += coins;
  k.orders = k.orders.filter((x) => x !== o);
  out.push({ type: 'paid', orderId: o.id, coins, combo: k.combo });
  return out;
}

function bossAte(k: Kitchen, o: Order, dish: string): KitchenEvent[] {
  k.combo += 1;
  const coins = Math.round(payout(k, orderPrice(k, [dish]), (o.patience / o.patienceMax) * bossTip(k, o)) * BOSS_PAY);
  k.coins += coins;
  if (o.coursesLeft > 1) {
    o.coursesLeft -= 1;
    // the rest of a set ordered together is still on its way
    if (o.dishes.length === 0) nextCourse(k, o);
    return [{ type: 'course', orderId: o.id, coins, left: o.coursesLeft }];
  }
  o.coursesLeft = 0;
  k.boss!.phase = 'full';
  const bonus = Math.round(k.target * BOSS_BONUS);
  k.coins += bonus;
  k.orders = k.orders.filter((x) => x !== o);
  return [{ type: 'course', orderId: o.id, coins, left: 0 }, { type: 'bossFull', orderId: o.id, coins: bonus }];
}

const partCount = (k: Kitchen, dishes: readonly string[]): number => dishes.reduce((a, id) => a + branchDish(k.spec.branch, id).parts.length, 0);
export const patienceFor = (k: Kitchen, dishes: readonly string[]): number => k.spec.patienceSec * k.stats.patienceMult * gimmickPatience(k) * (1 + PATIENCE_PER_PART * (partCount(k, dishes) - 1));

/** What a boss's own rules make of his tip. */
function bossTip(k: Kitchen, o: Order): number {
  const rule = ruleOf(k);
  if (!rule) return 1;
  if (o.late && !rule.lateTip) return 0;
  return rule.tip * (o.patience > o.patienceMax / 2 ? rule.quickTip : 1);
}

/** The whole menu in a new order, dishes with more parts likely first, and not `last` at once again. */
function shuffledMenu(k: Kitchen, last: string | undefined): string[] {
  const rest = [...k.spec.menu];
  const out: string[] = [];
  while (rest.length > 0) {
    const open = rest.filter((d) => out.length > 0 || d !== last || rest.length === 1);
    const weight = (d: string): number => partCount(k, [d]) ** 2;
    let at = k.rng() * open.reduce((a, d) => a + weight(d), 0);
    const d = open.find((x) => (at -= weight(x)) < 0) ?? open[open.length - 1];
    rest.splice(rest.indexOf(d), 1);
    out.push(d);
  }
  return out;
}

/** The next dishes of a boss with his own rules. */
function ruledCourse(k: Kitchen, o: Order, rule: BranchBossRule): void {
  const n = Math.min(rule.atOnce, o.coursesLeft);
  o.late = false;
  o.dishes = Array.from({ length: n }, () => {
    if (!rule.varied) return pick(k.rng, k.spec.menu);
    if (!o.deck?.length) o.deck = shuffledMenu(k, o.all[0]);
    return o.deck.shift()!;
  });
  o.all = [...o.dishes];
  o.patienceMax = patienceFor(k, o.dishes) * perLoop(rule.patience, k.spec.level);
  o.patience = o.patienceMax;
}

function nextCourse(k: Kitchen, o: Order): void {
  const rule = ruleOf(k);
  if (rule) {
    ruledCourse(k, o, rule);
    return;
  }
  const d = pick(k.rng, k.spec.menu);
  o.dishes = [d];
  o.all = [d];
  o.patienceMax = patienceFor(k, [d]) * BOSS_COURSE_PATIENCE;
  o.patience = o.patienceMax;
}

const freeSpot = (k: Kitchen): number => {
  for (let i = 0; i < SPOTS; i++) if (!k.orders.some((o) => o.spot === i)) return i;
  return -1;
};

/** A new customer in `spot` with an order drawn from the menu. */
export function newOrder(k: Kitchen, spot: number, kind: Order['kind'], dishes?: string[]): Order {
  const n = k.spec.maxDishes === 2 && k.rng() < 0.5 ? 2 : 1;
  // isekai: a character with a quirk (never for a practice order, which names its dish)
  const guest = k.gimmick.kind === 'guests' && kind === 'normal' && !dishes ? pickGuest(k) : null;
  const drawn = dishes ?? Array.from({ length: n }, () => pick(k.rng, k.spec.menu));
  const ds = guest ? guestDishes(k, guest, drawn) : drawn;
  const who = guest ? guestWho(guest) : kind === 'critic' ? 'critic' : pick(k.rng, k.gimmick.kind === 'guests' ? guestsAt(k.spec.level).map(guestWho) : k.def.customers);
  const patienceMax = patienceFor(k, ds) * (kind === 'critic' ? CRITIC_PATIENCE : 1) * (guest ? guestPatience(guest) : 1);
  const id = k.nextOrderId++;
  const o: Order = { id, boat: id, who, dishes: [...ds], all: [...ds], patience: patienceMax, patienceMax, kind, coursesLeft: 0, x: 0, spot };
  if (guest) o.guest = { id: guest };
  gimmickOnArrive(k, o);
  k.orders.push(o);
  return o;
}

/** A boss with his own rules (or a show at the inn) comes before the round starts (his intro is shown then); null when there is none to come. */
export function moorBoss(k: Kitchen): Order | null {
  if (k.show) {
    if (k.boss!.phase !== 'coming') return null;
    startShow(k);
    k.boss!.phase = 'here';
    return k.orders[0];
  }
  const rule = ruleOf(k);
  if (!rule || k.boss?.phase !== 'coming') return null;
  const o = newOrder(k, Math.max(0, freeSpot(k)), 'boss', []);
  o.who = `br_${k.spec.branch}_boss_${rule.name}`;
  o.coursesLeft = k.boss.total;
  nextCourse(k, o);
  k.boss.phase = 'here';
  return o;
}

/** How much longer the other customers take to come while the boss is here. */
const bossCrowd = (k: Kitchen): number => {
  const rule = ruleOf(k);
  return rule ? perLoop(rule.crowd, k.spec.level) : BRANCH_BOSS_SPAWN;
};

function trySpawn(k: Kitchen, events: KitchenEvent[]): void {
  if (k.nextSpawnIn > EPS) return;
  const spot = freeSpot(k);
  if (spot < 0 || !driftRoom(k)) return;
  const pace = k.spec.spawnSec * k.stats.spawnMult;
  if (k.boss?.phase === 'coming') {
    const o = newOrder(k, spot, 'boss', []);
    o.who = `boss_${k.spec.boss}`;
    o.coursesLeft = k.boss.total;
    nextCourse(k, o);
    gimmickOnArrive(k, o);
    k.boss.phase = 'here';
    k.nextSpawnIn = pace;
    events.push({ type: 'arrive', orderId: o.id });
    return;
  }
  const critic = k.criticAt !== null && k.time >= k.criticAt - EPS;
  if (critic) k.criticAt = null;
  const o = newOrder(k, spot, critic ? 'critic' : 'normal');
  const wait = (): number => pace * (k.boss?.phase === 'here' ? bossCrowd(k) : 1) * (0.75 + 0.5 * k.rng());
  k.nextSpawnIn = wait();
  events.push({ type: 'arrive', orderId: o.id });
  // Amphawa: a tour boat comes in with both its customers aboard, and takes two customers' wait
  const second = freeSpot(k);
  if (k.gimmick.kind === 'drift' && !critic && second >= 0 && k.rng() < TOUR_CHANCE) {
    const mate = newOrder(k, second, 'normal');
    mate.boat = o.boat;
    k.nextSpawnIn += wait();
    events.push({ type: 'arrive', orderId: mate.id });
  }
}

function tickStation(k: Kitchen, s: StationDef, slot: Slot, i: number, dt: number, events: KitchenEvent[]): void {
  if (slot.phase === 'empty' || slot.phase === 'filling' || s.kind === 'shelf') return;
  slot.t += dt;
  const cook = cookSec(k, s);
  const burn = burnSec(k, s);
  if (slot.phase === 'cooking' && slot.t >= cook - EPS) {
    slot.phase = 'ready';
    if (s.kind === 'batch') slot.portions = BATCH_PORTIONS;
    slot.t = 0;
    events.push({ type: 'ready', station: s.id, slot: i });
    return;
  }
  if (slot.phase === 'ready' && burn !== null && (s.kind === 'grill' || s.kind === 'oven') && slot.t >= burn - EPS) {
    slot.phase = 'burnt';
    slot.t = 0;
    events.push({ type: 'burnt', station: s.id, slot: i });
  }
}

export function tickKitchen(k: Kitchen, rawDt: number): KitchenEvent[] {
  if (k.ended) return [];
  const dt = Math.min(Math.max(rawDt, 0), MAX_DT);
  const events: KitchenEvent[] = [];
  const moored = moorBoss(k);
  if (moored) for (const o of k.show ? k.orders : [moored]) events.push({ type: 'arrive', orderId: o.id });
  // a phase change or the last bow: the clock and the stoves stand still
  if (showPaused(k)) {
    if (pauseTick(k, dt, events)) endRound(k, events);
    return events;
  }
  k.time = Math.min(k.seconds, k.time + dt);
  for (const s of k.def.stations) k.stations[s.id].forEach((slot, i) => tickStation(k, s, slot, i, dt, events));
  events.push(...gimmickTick(k, dt));
  if (k.gimmick.kind === 'guests') events.push(...guestTick(k, dt));
  if (k.show) {
    showTick(k, dt, events);
    if (k.time >= k.seconds - EPS) endRound(k, events);
    return events;
  }
  for (const o of [...k.orders]) {
    o.patience = Math.max(0, o.patience - dt);
    if (o.patience > EPS || !leavesByPatience(k, o)) continue;
    if (o.guest) {
      const { stays, events: did } = guestTimeout(k, o);
      events.push(...did);
      if (stays) continue;
    }
    k.combo = Math.floor(k.combo * k.stats.comboKeep);
    if (o.kind === 'boss' && ruleOf(k)?.late === 'same') {
      o.late = true;
      o.patience = o.patienceMax;
      events.push({ type: 'bossHungry', orderId: o.id });
      continue;
    }
    if (o.kind === 'boss') {
      // too slow: hungrier again, and a new course
      o.coursesLeft = Math.min(k.boss!.total, o.coursesLeft + 1);
      nextCourse(k, o);
      events.push({ type: 'bossHungry', orderId: o.id });
      continue;
    }
    k.orders = k.orders.filter((x) => x !== o);
    k.lost += 1;
    if (o.kind === 'critic') {
      const fine = Math.round(orderPrice(k, o.dishes) * CRITIC_FINE);
      k.coins = Math.max(0, k.coins - fine);
      events.push({ type: 'left', orderId: o.id, fine });
    } else events.push({ type: 'left', orderId: o.id });
  }
  k.nextSpawnIn -= dt;
  trySpawn(k, events);
  if (k.time >= k.seconds - EPS) {
    // boat customers served in full but held for their boat are paid now; the rest earn nothing
    for (const o of [...k.orders]) settleHeldOrder(k, o, events);
    endRound(k, events);
  }
  return events;
}

function endRound(k: Kitchen, events: KitchenEvent[]): void {
  k.ended = true;
  events.push({ type: 'end', coins: k.coins, stars: roundStars(k) });
}

/** Stars at the end: none on a boss level until the boss is full, then at least one. */
export function roundStars(k: Kitchen): Stars {
  if (k.abandoned) return 0;
  // a show: one star for feeding everybody, the others for coins (nobody can walk out of it)
  if (k.show) return k.boss!.phase !== 'full' ? 0 : ((1 + STAR_RATIOS.filter((r) => k.coins >= k.target * r).length) as Stars);
  const stars = starsFor(k.coins, k.target, k.lost);
  if (!k.boss) return stars;
  return k.boss.phase === 'full' ? (Math.max(1, stars) as Stars) : 0;
}

/** Walked out mid-round: the round ends with nothing earned and nothing to record. */
export function abandonRound(k: Kitchen): void {
  k.ended = true;
  k.abandoned = true;
  k.coins = 0;
}
