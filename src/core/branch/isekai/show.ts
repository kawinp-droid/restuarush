import { BOSS_BONUS, type BossKind } from '../../boss';
import { EPS, TIP_RATE } from '../../config';
import { comboMultiplier } from '../../economy';
import { branchDish } from '../data';
import { newOrder, patienceFor, payout, type Kitchen, type KitchenEvent, type Order } from '../kitchen';
import type { BranchLevelSpec } from '../levels';
import { onLoop, SHOW_OF, SHOW_PATIENCE, SHOW_PAY, SHOW_TARGET, type ShowName } from './bossNumbers';
import { dragon } from './dragon';
import { ninja } from './ninja';
import { pirates } from './pirates';
import { slime } from './slime';

/**
 * A boss level of the isekai inn is a show: the boss and whoever he brings sit at the counter,
 * want one dish at a time each, never walk out, and the round is won when everybody has eaten.
 * This file is what the four shows share; each boss's own story is in a file of his own.
 */
export interface Cast {
  /** 'boss' or who it is beside him. */
  role: string;
  /** Has eaten all they came for. */
  full: boolean;
}

export interface BossShow {
  name: ShowName;
  phase: number;
  served: number;
  total: number;
  /** Seconds left of a phase change (or of the last bow): the round clock and the stoves stand still. */
  pause: number;
  /** Everybody has eaten: the round ends when the pause is over. */
  ending: boolean;
  /** The dragon's craving this round; nothing on screen may show it before `ending`. */
  secret?: string;
  /** The dragon: the dishes guessed wrong so far, the ones crossed out. */
  wrong?: string[];
  /** The pirates: his crew still to come aboard, in the order they take a seat. */
  crew?: string[];
  /** The pirates: seconds until the next of them sits down, while a seat is free. */
  crewIn?: number;
  /** The pirates: how many of his four meat dishes the captain has eaten so far. */
  captain?: number;
}

export interface BossPlay {
  total: number;
  /** The price of every dish he pays for, before tips. */
  worth(menu: readonly string[], price: (dish: string) => number): number[];
  start(k: Kitchen): void;
  /** `o` has been handed `dish` (already off their order and paid for). */
  served(k: Kitchen, o: Order, dish: string, out: KitchenEvent[]): void;
  /** The smoke clears on the next phase (`show.phase` is already the new one). */
  phase?(k: Kitchen, out: KitchenEvent[]): void;
  tick?(k: Kitchen, dt: number, out: KitchenEvent[]): void;
}

export const PHASE_SEC = 1.5;
export const ENDING_SEC = 1.8;

const PLAYS: Partial<Record<ShowName, BossPlay>> = { ninja, slime, dragon, pirates };
const playOf = (name: ShowName): BossPlay => PLAYS[name] ?? ninja;

export const showName = (spec: Pick<BranchLevelSpec, 'branch' | 'boss'>): ShowName | null => (spec.branch === 'isekai' && spec.boss ? SHOW_OF[spec.boss as BossKind] : null);

export const createShow = (name: ShowName): BossShow => ({ name, phase: 1, served: 0, total: playOf(name).total, pause: 0, ending: false });

export const mean = (xs: readonly number[]): number => xs.reduce((a, x) => a + x, 0) / xs.length;

/** Coins for two stars: a share of what this boss really pays, not of an ordinary round's takings. */
export function showTarget(spec: BranchLevelSpec): number {
  const name = showName(spec)!;
  const all = playOf(name).worth(spec.menu, (d) => branchDish('isekai', d).price)
    .reduce((sum, price, i) => sum + price * (1 + TIP_RATE) * comboMultiplier(i + 1) * SHOW_PAY[name], 0);
  return Math.round((all * SHOW_TARGET[name]) / 5) * 5;
}

/** A picture of the inn's bosses, without the pose. */
export const showWho = (who: string): string => `br_isekai_boss_${who}`;

/** Somebody sits down in `spot` (0-4) and wants `dishes`; none = they only wait. */
export function seat(k: Kitchen, spot: number, role: string, who: string, dishes: string[]): Order {
  const o = newOrder(k, spot, 'boss', dishes);
  o.who = showWho(who);
  o.cast = { role, full: false };
  want(k, o, dishes);
  return o;
}

/** `o` wants `dishes` now, with a fresh patience bar. */
export function want(k: Kitchen, o: Order, dishes: string[]): void {
  o.dishes = [...dishes];
  o.all = [...dishes];
  o.cast!.full = false;
  const share = SHOW_PATIENCE[k.show!.name][o.cast!.role === 'boss' ? 'main' : 'crew'];
  if (dishes.length > 0) o.patienceMax = patienceFor(k, dishes.slice(0, 1)) * onLoop(share, k.spec.level);
  o.patience = o.patienceMax;
}

export const mainOrder = (k: Kitchen): Order => k.orders.find((o) => o.cast?.role === 'boss')!;

export function startShow(k: Kitchen): void {
  playOf(k.show!.name).start(k);
}

/** Everybody at the counter is done: the next phase comes in after a pause. */
export function nextPhase(k: Kitchen, out: KitchenEvent[]): void {
  k.show!.phase += 1;
  k.show!.pause = PHASE_SEC;
  out.push({ type: 'show', what: 'phase', orderId: mainOrder(k).id });
}

/** Everybody has eaten all they came for; `bonus` is what the boss leaves on the counter. */
export function finishShow(k: Kitchen, out: KitchenEvent[], bonus = Math.round(k.target * BOSS_BONUS)): void {
  const s = k.show!;
  s.ending = true;
  s.pause = ENDING_SEC;
  k.boss!.phase = 'full';
  k.coins += bonus;
  out.push({ type: 'bossFull', orderId: mainOrder(k).id, coins: bonus });
}

/** `dish` has just been taken off `o`'s order: pay for it and go on with the story. */
export function showServed(k: Kitchen, o: Order, dish: string): KitchenEvent[] {
  const s = k.show!;
  k.combo += 1;
  s.served += 1;
  const coins = Math.round(payout(k, branchDish('isekai', dish).price, o.patience / o.patienceMax) * SHOW_PAY[s.name]);
  k.coins += coins;
  o.patience = o.patienceMax;
  o.cast!.full = o.dishes.length === 0;
  const out: KitchenEvent[] = [{ type: 'course', orderId: o.id, coins, left: s.total - s.served }];
  playOf(s.name).served(k, o, dish, out);
  return out;
}

/** The clock stands still now. */
export const showPaused = (k: Kitchen): boolean => !!k.show && (k.show.pause > 0 || k.show.ending);

/** One step of a stopped clock; true once the round is over. */
export function pauseTick(k: Kitchen, dt: number, out: KitchenEvent[]): boolean {
  const s = k.show!;
  s.pause = Math.max(0, s.pause - dt);
  if (s.pause > EPS) return false;
  s.pause = 0;
  if (s.ending) return true;
  playOf(s.name).phase?.(k, out);
  return false;
}

/** One step of play: patience runs down, and somebody too slow a cook kept waiting sulks but stays. */
export function showTick(k: Kitchen, dt: number, out: KitchenEvent[]): void {
  for (const o of k.orders) {
    if (o.dishes.length === 0) continue;
    o.patience = Math.max(0, o.patience - dt);
    if (o.patience > EPS) continue;
    k.combo = Math.floor(k.combo * k.stats.comboKeep);
    o.patience = o.patienceMax;
    out.push({ type: 'bossHungry', orderId: o.id });
  }
  playOf(k.show!.name).tick?.(k, dt, out);
}
