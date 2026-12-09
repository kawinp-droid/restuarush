import { createRng, type Rng } from '../rng';
import {
  CHEF_WALK_SEC, HATS, MAX_TICKETS, PATIENCE_SEC, patienceRound, quotaFor, SHELF_CAP, SLOTS_PER_STATION, TICKET_GAP_SEC,
} from './config';
import { COOK_STATIONS, component, dishFor, type ChefId, type CookStation, type Course, type DishDef, type Station } from './menu';
import type { ContestMode, ContestRound } from './progress';
import { teammatesTick } from './teammates';

/**
 * One stage of the chef contest: one course, two head chefs calling tickets for their dish. Parts are
 * cooked at the stations and wait on the shelf (the pass); plating takes them in recipe order.
 * Pure game logic, no Phaser.
 */
export interface CookSlot { comp: string | null; phase: 'empty' | 'cooking' | 'ready' | 'burnt'; t: number }

export interface Ticket { id: number; chef: ChefId; dish: string; patience: number; patienceMax: number; walkLeft: number }

export type StageEvent =
  | { type: 'chefIn'; ticket: Ticket }
  | { type: 'yesChef' }
  | { type: 'cookDone'; station: CookStation; slot: number }
  | { type: 'burnt'; station: CookStation; slot: number }
  | { type: 'served'; ticketId: number }
  | { type: 'mistake'; reason: 'wrongDish' | 'patience'; ticketId: number }
  | { type: 'cleared' }
  | { type: 'out'; reason: 'hats' };

export interface StageState {
  round: ContestRound;
  /** Normal or All Star: picks the plates and the patience. */
  mode: ContestMode;
  course: Course;
  chefs: [ChefId, ChefId];
  dishes: [DishDef, DishDef];
  /** Stations the player runs; teammates run the rest. */
  mine: Station[];
  stations: Record<CookStation, CookSlot[]>;
  /** Ready parts waiting on the pass, by part id. */
  shelf: Record<string, number>;
  /** Parts on the plate being built, in order. */
  plate: string[];
  tickets: Ticket[];
  served: number;
  quota: number;
  hats: number;
  /** Seconds played this stage (stops once it ends). */
  elapsed: number;
  nextTicketIn: number;
  ended: null | 'cleared' | 'out';
  rng: Rng;
  nextId: number;
  /** Seconds each teammate station has been waiting to start its next part (core/contest/teammates). */
  teamWait: Partial<Record<CookStation, number>>;
}

const emptySlot = (): CookSlot => ({ comp: null, phase: 'empty', t: 0 });

export function createStage(round: number, course: Course, chefs: [ChefId, ChefId], mine: Station[], seed: number, mode: ContestMode = 'normal'): StageState {
  const r = Math.min(5, Math.max(1, Math.round(round))) as ContestRound;
  const stations = Object.fromEntries(COOK_STATIONS.map((st) => [st, Array.from({ length: SLOTS_PER_STATION }, emptySlot)])) as Record<CookStation, CookSlot[]>;
  return {
    round: r, mode, course, chefs, dishes: [dishFor(chefs[0], course, mode), dishFor(chefs[1], course, mode)], mine: [...mine], stations,
    shelf: {}, plate: [], tickets: [], served: 0, quota: quotaFor(mode, r, course), hats: HATS, elapsed: 0,
    nextTicketIn: 0.5, ended: null, rng: createRng(seed), nextId: 1, teamWait: {},
  };
}

/** Parts of today's two dishes. */
export const stageParts = (s: StageState): Set<string> => new Set(s.dishes.flatMap((d) => d.recipe));

function spawnTicket(s: StageState): Ticket {
  const open = (d: DishDef) => s.tickets.filter((t) => t.dish === d.id).length;
  const [a, b] = s.dishes;
  const dish = open(a) === open(b) ? (s.rng() < 0.5 ? a : b) : open(a) < open(b) ? a : b;
  const p = PATIENCE_SEC[s.course] * patienceRound(s.mode, s.round);
  const t: Ticket = { id: s.nextId++, chef: dish.chef, dish: dish.id, patience: p, patienceMax: p, walkLeft: CHEF_WALK_SEC };
  s.tickets.push(t);
  return t;
}

function loseHat(s: StageState, ev: StageEvent[]): void {
  s.hats -= 1;
  if (s.hats <= 0 && !s.ended) {
    s.ended = 'out';
    ev.push({ type: 'out', reason: 'hats' });
  }
}

/** Advance the stage by `dt` seconds, teammates included (core/contest/teammates). */
export function tickStage(s: StageState, dt: number): StageEvent[] {
  if (s.ended) return [];
  const ev: StageEvent[] = [];
  s.elapsed += dt;

  for (const st of COOK_STATIONS) {
    s.stations[st].forEach((slot, i) => {
      if (slot.phase === 'empty' || slot.phase === 'burnt') return;
      slot.t += dt;
      const c = component(slot.comp!);
      if (slot.phase === 'cooking' && slot.t >= c.cookSec) {
        slot.phase = 'ready';
        slot.t = 0;
        ev.push({ type: 'cookDone', station: st, slot: i });
      } else if (slot.phase === 'ready' && c.burnSec !== null && slot.t >= c.burnSec) {
        slot.phase = 'burnt';
        slot.t = 0;
        ev.push({ type: 'burnt', station: st, slot: i });
      }
    });
  }

  for (const t of [...s.tickets]) {
    if (t.walkLeft > 0) {
      t.walkLeft = Math.max(0, t.walkLeft - dt);
      continue;
    }
    t.patience -= dt;
    if (t.patience <= 0) {
      s.tickets = s.tickets.filter((x) => x !== t);
      ev.push({ type: 'mistake', reason: 'patience', ticketId: t.id });
      loseHat(s, ev);
      if (s.ended) return ev;
    }
  }

  s.nextTicketIn -= dt;
  if (s.nextTicketIn <= 0 && s.tickets.length < MAX_TICKETS && s.served + s.tickets.length < s.quota) {
    const t = spawnTicket(s);
    ev.push({ type: 'chefIn', ticket: t }, { type: 'yesChef' });
    s.nextTicketIn = TICKET_GAP_SEC;
  }

  teammatesTick(s, dt);

  return ev;
}

/** Start cooking `comp` at `station` on its first free spot. */
export function startCook(s: StageState, station: CookStation, comp: string): boolean {
  if (s.ended) return false;
  if (!stageParts(s).has(comp) || component(comp).station !== station) return false;
  const slot = s.stations[station].find((x) => x.phase === 'empty');
  if (!slot) return false;
  slot.comp = comp;
  slot.phase = 'cooking';
  slot.t = 0;
  return true;
}

/** A ready part goes onto the shelf (refused while that part's shelf is full). */
export function takeCooked(s: StageState, station: CookStation, i: number): boolean {
  const slot = s.stations[station][i];
  if (!slot || slot.phase !== 'ready') return false;
  const id = slot.comp!;
  if ((s.shelf[id] ?? 0) >= SHELF_CAP) return false;
  s.shelf[id] = (s.shelf[id] ?? 0) + 1;
  s.stations[station][i] = emptySlot();
  return true;
}

export function trashSlot(s: StageState, station: CookStation, i: number): boolean {
  const slot = s.stations[station][i];
  if (!slot || slot.phase !== 'burnt') return false;
  s.stations[station][i] = emptySlot();
  return true;
}

const isPrefix = (a: readonly string[], b: readonly string[]) => a.length <= b.length && a.every((x, i) => x === b[i]);

/**
 * Put a part on the plate. Any cooked part on the pass (or a garnish) goes, in any order:
 * a wrong one ruins the plate (see plateRuined), which then has to be cleared.
 */
export function plateAdd(s: StageState, comp: string): boolean {
  if (s.ended) return false;
  if (component(comp).station !== 'plate') {
    if ((s.shelf[comp] ?? 0) <= 0) return false;
    s.shelf[comp] -= 1;
  }
  s.plate = [...s.plate, comp];
  return true;
}

/** The plate is no longer on its way to any of today's dishes: it cannot be served. */
export const plateRuined = (s: StageState): boolean => s.plate.length > 0 && !s.dishes.some((d) => isPrefix(s.plate, d.recipe));

/** Wash the plate: what was on it is thrown away (the team cooks more). */
export function plateClear(s: StageState): void {
  s.plate = [];
}

export function plateDish(s: StageState): DishDef | null {
  return s.dishes.find((d) => d.recipe.length === s.plate.length && isPrefix(s.plate, d.recipe)) ?? null;
}

/** Hand the finished plate to the chef of ticket `ticketId`. */
export function serveTo(s: StageState, ticketId: number): StageEvent[] {
  if (s.ended) return [];
  const t = s.tickets.find((x) => x.id === ticketId);
  const dish = plateDish(s);
  if (!t || t.walkLeft > 0 || !dish) return [];
  s.plate = [];
  const ev: StageEvent[] = [];
  if (dish.id !== t.dish) {
    ev.push({ type: 'mistake', reason: 'wrongDish', ticketId });
    loseHat(s, ev);
    return ev;
  }
  s.tickets = s.tickets.filter((x) => x !== t);
  s.served += 1;
  ev.push({ type: 'served', ticketId });
  if (s.served >= s.quota) {
    s.ended = 'cleared';
    ev.push({ type: 'cleared' });
  }
  return ev;
}
