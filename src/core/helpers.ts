import { EPS, ICE_SCOOP_SEC, MENU_UNLOCK } from './config';
import { itemsMatch } from './order';
import type { RoundState } from './round';
import { fryerStart, fryerTakePortion, iceTake, ovenTake, prepTake, sodaStart, sodaTake } from './stations';
import type { FryFood, MenuId, OrderItem } from './types';

/**
 * Kitchen helpers, hired for the day:
 * - drinks: keeps the cups filled and makes the cones customers wait for,
 * - fries: fries the chicken and fries customers wait for,
 * - server: carries ready drinks, fried food, cones and pizzas to the customers (never burgers,
 *   which the player may still be building).
 */
export const HELPER_SPOTS = ['drinks', 'fries', 'server'] as const;
export type HelperSpot = (typeof HELPER_SPOTS)[number];

/** Coins for one day's work. */
export const HELPER_WAGE: Record<HelperSpot, number> = { drinks: 120, fries: 150, server: 180 };
/** A helper is a little slower than the player: it waits this long before starting a job (level 0). */
export const HELPER_DELAY = 1.5;
/** The server's walk to the station and on to the customer (level 0). */
export const SERVER_WALK_SEC = 1.6;
const SERVER_FROM_LEVEL = 10;
/** Helpers level up for good, each level a little quicker. */
export const HELPER_MAX_LEVEL = 10;

/** Seconds a helper at `level` waits before starting a job: 1.5 down to 0.3. */
export function helperDelay(level: number): number {
  return HELPER_DELAY - 0.12 * level;
}

/** The server's walk at `level`: 1.6 down to 0.6 seconds. */
export function serverWalkSec(level: number): number {
  return SERVER_WALK_SEC - 0.1 * level;
}

const round5 = (n: number) => Math.round(n / 5) * 5;

/** Coins for the next level from `level`; null at the top. */
export function helperUpgradeCost(level: number): number | null {
  return level >= HELPER_MAX_LEVEL ? null : round5(150 * 1.3 ** level);
}

/** Each helper's level, 0 when never upgraded. */
export type HelperLevels = Partial<Record<HelperSpot, number>>;

export function parseHelperLevels(raw: unknown): HelperLevels {
  const out: HelperLevels = {};
  if (typeof raw !== 'object' || raw === null) return out;
  for (const spot of HELPER_SPOTS) {
    const v = (raw as Record<string, unknown>)[spot];
    if (typeof v === 'number' && Number.isFinite(v)) out[spot] = Math.max(0, Math.min(HELPER_MAX_LEVEL, Math.floor(v)));
  }
  return out;
}

/** Pay for one more level. Null when the helper is locked, already at the top or too dear. */
export function upgradeHelper<T extends { coins: number; helperLevels: HelperLevels }>(save: T, spot: HelperSpot, unlockedLevel: number): T | null {
  const level = save.helperLevels[spot] ?? 0;
  const cost = helperUpgradeCost(level);
  if (cost === null || unlockedLevel < helperUnlock(spot) || save.coins < cost) return null;
  return { ...save, coins: save.coins - cost, helperLevels: { ...save.helperLevels, [spot]: level + 1 } };
}

/** Level a helper can first be hired at. */
export function helperUnlock(spot: HelperSpot): number {
  return spot === 'drinks' ? MENU_UNLOCK.soda : spot === 'fries' ? MENU_UNLOCK.fries : SERVER_FROM_LEVEL;
}

/** A helper out of stamina keeps going, this many times slower (the server walks slower too). */
export const TIRED_SLOW = 2.5;

/** Jobs a helper can do on full stamina (level 0): about two rounds of steady work. */
export const STAMINA_BASE: Record<HelperSpot, number> = { drinks: 18, fries: 10, server: 24 };

/** Full stamina at `level`: 10% more each level. */
export function staminaMax(spot: HelperSpot, level: number): number {
  return Math.round(STAMINA_BASE[spot] * (1 + 0.1 * level));
}

/** Stamina a helper has used, and whether they ran out and take the next round off. */
export interface Energy { used: number; leave: boolean }
/** Helpers missing here are at full stamina. */
export type HelperEnergy = Partial<Record<HelperSpot, Energy>>;

export function energyLeft(e: HelperEnergy, spot: HelperSpot, level: number): number {
  return Math.max(0, staminaMax(spot, level) - (e[spot]?.used ?? 0));
}

/** Out of stamina last time: sits this round out. */
export function onLeave(e: HelperEnergy, spot: HelperSpot): boolean {
  return e[spot]?.leave ?? false;
}

/** After a round: each helper who worked spends a point per job and takes the next round off when
 * out; everyone who did not work this round (on leave, told to rest or not hired) is back to full. */
export function spendEnergy(e: HelperEnergy, worked: { spot: HelperSpot; done: number }[], levels: HelperLevels): HelperEnergy {
  const out: HelperEnergy = {};
  for (const w of worked) {
    const max = staminaMax(w.spot, levels[w.spot] ?? 0);
    const used = Math.min(max, (e[w.spot]?.used ?? 0) + w.done);
    out[w.spot] = { used, leave: used >= max };
  }
  return out;
}

export function parseHelperEnergy(raw: unknown): HelperEnergy {
  const out: HelperEnergy = {};
  if (typeof raw !== 'object' || raw === null) return out;
  for (const spot of HELPER_SPOTS) {
    const v = (raw as Record<string, unknown>)[spot];
    if (typeof v !== 'object' || v === null) continue;
    const r = v as { used?: unknown; leave?: unknown };
    const used = typeof r.used === 'number' && Number.isFinite(r.used) ? Math.max(0, Math.floor(r.used)) : 0;
    out[spot] = { used, leave: r.leave === true };
  }
  return out;
}

/** Helpers hired on `day` (YYYY-MM-DD), and those of them told to rest; a new day needs hiring again. */
export interface HelperState { day: string; spots: HelperSpot[]; paused: HelperSpot[] }

export function hiredToday(h: HelperState | null, day: string): HelperSpot[] {
  return h && h.day === day ? h.spots : [];
}

/** Helpers hired today and not resting: the ones who come to work. */
export function workingToday(h: HelperState | null, day: string): HelperSpot[] {
  return h && h.day === day ? h.spots.filter((x) => !h.paused.includes(x)) : [];
}

/** Rest a helper hired today, or put them back to work. Anyone not hired today: no change. */
export function togglePause<T extends { helpers: HelperState | null }>(save: T, spot: HelperSpot, day: string): T {
  const h = save.helpers;
  if (!h || !hiredToday(h, day).includes(spot)) return save;
  const paused = h.paused.includes(spot) ? h.paused.filter((x) => x !== spot) : [...h.paused, spot];
  return { ...save, helpers: { ...h, paused } };
}

interface WithHelpers { coins: number; helpers: HelperState | null }

/** Pay today's wage and put a helper to work. Null when locked, already hired today or too dear. */
export function hireHelper<T extends WithHelpers>(save: T, spot: HelperSpot, day: string, level: number): T | null {
  const today = hiredToday(save.helpers, day);
  if (today.includes(spot) || level < helperUnlock(spot) || save.coins < HELPER_WAGE[spot]) return null;
  const paused = save.helpers && save.helpers.day === day ? save.helpers.paused : [];
  return { ...save, coins: save.coins - HELPER_WAGE[spot], helpers: { day, spots: [...today, spot], paused } };
}

export function parseHelpers(raw: unknown): HelperState | null {
  if (typeof raw !== 'object' || raw === null) return null;
  const r = raw as { day?: unknown; spots?: unknown; paused?: unknown };
  if (typeof r.day !== 'string' || !Array.isArray(r.spots)) return null;
  const spots = [...new Set(r.spots.filter((x): x is HelperSpot => (HELPER_SPOTS as readonly unknown[]).includes(x)))];
  const paused = Array.isArray(r.paused) ? spots.filter((x) => (r.paused as unknown[]).includes(x)) : [];
  return { day: r.day, spots, paused };
}

/** Where the server picked a dish up. */
export type PickupFrom = 'soda' | 'fries' | 'icecream' | 'pizza';
/** A dish on its way: `t` counts up to the server's walkSec. */
export interface Carry { item: OrderItem; from: PickupFrom; slot: number; t: number }

/** A helper at work in a round: time spent waiting toward its next job, the server's dish, and how
 * much it did (cups filled, cones, portions put in the fryer, dishes carried out). `energy`: jobs it can
 * do at full speed; past that it is tired and slow (`slowed`). */
export interface HelperWork { spot: HelperSpot; wait: number; carry: Carry | null; done: number; delay: number; walkSec: number; energy: number; slowed?: boolean }

/** A helper at `level` arriving for a round with `energy` jobs of stamina left. */
export function helperWork(spot: HelperSpot, level: number, energy = Infinity): HelperWork {
  return { spot, wait: 0, carry: null, done: 0, delay: helperDelay(level), walkSec: serverWalkSec(level), energy };
}

/** Out of stamina: works on for the rest of the round, slower. */
export function tired(h: HelperWork): boolean {
  return h.done >= h.energy;
}

/** Items of `kind` customers still wait for. */
function wanted(s: RoundState, kind: MenuId): number {
  let n = 0;
  for (const c of s.slots) c?.order.items.forEach((it, i) => { if (it.kind === kind && !c.order.served[i]) n++; });
  return n;
}

/** Portions of `food` already frying, ready, or on their way to a customer with the server. */
function inFryers(s: RoundState, food: FryFood): number {
  const fried = s.fryers.reduce((n, f) => n + (f.food !== food ? 0 : f.phase === 'ready' ? f.portions : f.phase === 'frying' ? s.stats.fryerPortions : 0), 0);
  return fried + s.helpers.filter((h) => h.carry?.item.kind === food).length;
}

/** Cone sizes customers wait for that no machine holds yet, in the order they came in. */
function conesNeeded(s: RoundState): number[] {
  const made = s.ices.map((m) => m.cone as number).filter((c) => c > 0);
  const need: number[] = [];
  for (const c of s.slots) {
    c?.order.items.forEach((it, i) => {
      if (it.kind !== 'icecream' || c.order.served[i]) return;
      const k = made.indexOf(it.scoops);
      if (k >= 0) made.splice(k, 1);
      else need.push(it.scoops);
    });
  }
  return need;
}

/** `run` does the job and says how many things it made. */
interface Job { /** Seconds beyond the helper's own delay. */ sec: number; run: () => number }

function sodaJob(s: RoundState): Job | null {
  if (!s.spec.menu.includes('soda') || !s.sodas.some((x) => x.phase === 'empty')) return null;
  return { sec: 0, run: () => s.sodas.reduce((n, x) => (x.phase === 'empty' ? (sodaStart(x), n + 1) : n), 0) };
}

function iceJob(s: RoundState): Job | null {
  if (!s.spec.menu.includes('icecream') || s.ices.some((m) => m.holding)) return null;
  const free = s.ices.find((m) => m.cone === 0);
  const scoops = conesNeeded(s)[0];
  if (!free || !scoops) return null;
  return { sec: ICE_SCOOP_SEC * (scoops - 1), run: () => { free.cone = scoops as 1 | 2 | 3; return 1; } };
}

function fryJob(s: RoundState): Job | null {
  // only what customers wait for beyond what is already frying or ready: idle fries would
  // block a fryer a chicken order needs later
  const next = (): FryFood | null =>
    wanted(s, 'chicken') > inFryers(s, 'chicken') ? 'chicken' : wanted(s, 'fries') > inFryers(s, 'fries') ? 'fries' : null;
  if (!s.fryers.some((f) => f.phase === 'empty') || !next()) return null;
  return {
    sec: 0,
    run: () => {
      let n = 0;
      for (const f of s.fryers) {
        const food = next();
        if (!food) break;
        if (f.phase === 'empty') { fryerStart(f, food); n++; }
      }
      return n;
    },
  };
}

/** Slot of the customer who wants `item` and is closest to walking out; -1 when nobody does. */
function customerFor(s: RoundState, item: OrderItem): number {
  let best = -1;
  let bestFrac = Infinity;
  s.slots.forEach((c, slot) => {
    if (!c || !c.order.items.some((it, i) => !c.order.served[i] && itemsMatch(it, item))) return;
    const frac = c.patienceLeft / c.patienceMax;
    if (frac < bestFrac) { best = slot; bestFrac = frac; }
  });
  return best;
}

/** Ready dishes the server could pick up, each with how to take it. */
function readyDishes(s: RoundState): { item: OrderItem; from: PickupFrom; take: () => void }[] {
  const out: { item: OrderItem; from: PickupFrom; take: () => void }[] = [];
  for (const x of s.sodas) if (x.phase === 'full') out.push({ item: { kind: 'soda' }, from: 'soda', take: () => sodaTake(x) });
  for (const f of s.fryers) if (f.phase === 'ready') out.push({ item: { kind: f.food }, from: 'fries', take: () => fryerTakePortion(f) });
  for (const m of s.ices) if (m.cone > 0) out.push({ item: { kind: 'icecream', scoops: m.cone as 1 | 2 | 3 }, from: 'icecream', take: () => iceTake(m) });
  for (const p of s.pizzaPreps) if (p.baked) out.push({ item: { kind: 'pizza', toppings: p.toppings }, from: 'pizza', take: () => prepTake(p) });
  for (const o of s.ovens) if (o.phase === 'done') out.push({ item: { kind: 'pizza', toppings: o.toppings }, from: 'pizza', take: () => ovenTake(o) });
  return out;
}

/** The server's next pick-up: the ready dish for the most hurried customer who wants one. */
function serverJob(s: RoundState): (Job & { pick: Carry }) | null {
  let pick: { dish: ReturnType<typeof readyDishes>[number]; slot: number; frac: number } | null = null;
  for (const dish of readyDishes(s)) {
    const slot = customerFor(s, dish.item);
    if (slot < 0) continue;
    const c = s.slots[slot]!;
    const frac = c.patienceLeft / c.patienceMax;
    if (!pick || frac < pick.frac) pick = { dish, slot, frac };
  }
  if (!pick) return null;
  const { dish, slot } = pick;
  return { sec: 0, pick: { item: dish.item, from: dish.from, slot, t: 0 }, run: () => { dish.take(); return 0; } };
}

/** Hand `item` over at `slot`; true when it was taken. */
export type ServeFn = (slot: number, item: OrderItem) => boolean;

function walk(s: RoundState, h: HelperWork, dt: number, serve: ServeFn): void {
  const c = h.carry!;
  c.t += dt;
  if (c.t < h.walkSec - EPS) return;
  h.carry = null;
  // the customer may have left (or been served) on the way: then someone else who wants it
  if (serve(c.slot, c.item)) { h.done++; return; }
  const other = customerFor(s, c.item);
  if (other >= 0 && serve(other, c.item)) h.done++;
}

/** Helpers wait while there is work at their station, then do it; the server walks dishes out. */
export function helpersTick(s: RoundState, dt: number, serve: ServeFn): void {
  for (const h of s.helpers) {
    if (h.carry) { walk(s, h, dt, serve); continue; }
    if (tired(h) && !h.slowed) {
      h.slowed = true;
      h.delay *= TIRED_SLOW;
      h.walkSec *= TIRED_SLOW;
    }
    const j = h.spot === 'drinks' ? (sodaJob(s) ?? iceJob(s)) : h.spot === 'fries' ? fryJob(s) : serverJob(s);
    if (!j) { h.wait = 0; continue; }
    h.wait += dt;
    if (h.wait < h.delay + j.sec - EPS) continue;
    h.wait = 0;
    h.done += j.run();
    if ('pick' in j) h.carry = j.pick as Carry;
  }
}
