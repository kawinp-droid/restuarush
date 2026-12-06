import { createPizzaPrep, prepReady, type PizzaPrep } from './assembly';
import { EPS, ICE_SCOOP_SEC } from './config';
import { NO_PIZZA_STEPS, type FryFood, type KitchenStats, type OrderItem, type PizzaSteps, type PizzaTopping } from './types';

export type GrillPhase = 'empty' | 'side1' | 'needFlip' | 'side2' | 'done' | 'burnt';
/** t = seconds spent in the current phase. */
export interface GrillSlot { phase: GrillPhase; t: number }
export interface Grill { slots: GrillSlot[] }

export function createGrill(slots: number): Grill {
  return { slots: Array.from({ length: slots }, () => ({ phase: 'empty' as GrillPhase, t: 0 })) };
}

export function grillPlace(g: Grill): number {
  const i = g.slots.findIndex((s) => s.phase === 'empty');
  if (i >= 0) g.slots[i] = { phase: 'side1', t: 0 };
  return i;
}

/** Patty dropped on grill spot `i`: cook it there, or on the first free spot if that one is taken. */
export function grillPlaceAt(g: Grill, i: number): number {
  const s = g.slots[i];
  if (s && s.phase === 'empty') {
    g.slots[i] = { phase: 'side1', t: 0 };
    return i;
  }
  return grillPlace(g);
}

function setIf(g: Grill, i: number, from: GrillPhase, to: GrillPhase): boolean {
  const s = g.slots[i];
  if (!s || s.phase !== from) return false;
  g.slots[i] = { phase: to, t: 0 };
  return true;
}

export const grillFlip = (g: Grill, i: number) => setIf(g, i, 'needFlip', 'side2');
export const grillTake = (g: Grill, i: number) => setIf(g, i, 'done', 'empty');
export const grillTrash = (g: Grill, i: number) => setIf(g, i, 'burnt', 'empty');

/** Seconds a phase lasts before it advances on its own, or null if it waits for the player. */
export function grillPhaseDuration(phase: GrillPhase, stats: KitchenStats): number | null {
  switch (phase) {
    case 'side1':
    case 'side2': return stats.grillCookSec;
    case 'needFlip':
    case 'done': return stats.grillBurnSec;
    default: return null;
  }
}

const NEXT: Partial<Record<GrillPhase, GrillPhase>> = { side1: 'needFlip', needFlip: 'burnt', side2: 'done', done: 'burnt' };

export function grillTick(g: Grill, dt: number, stats: KitchenStats): void {
  for (const s of g.slots) {
    s.t += dt;
    for (let d = grillPhaseDuration(s.phase, stats); d !== null && s.t >= d - EPS; d = grillPhaseDuration(s.phase, stats)) {
      s.t = Math.max(0, s.t - d);
      s.phase = NEXT[s.phase]!;
    }
  }
}

/** One fryer: it fries one food at a time, a batch of `stats.fryerPortions`. */
export interface Fryer { phase: 'empty' | 'frying' | 'ready'; t: number; portions: number; food: FryFood }

export function createFryer(): Fryer {
  return { phase: 'empty', t: 0, portions: 0, food: 'fries' };
}

export function fryerStart(f: Fryer, food: FryFood): boolean {
  if (f.phase !== 'empty') return false;
  f.phase = 'frying';
  f.food = food;
  f.t = 0;
  return true;
}

export function fryerTakePortion(f: Fryer): boolean {
  if (f.phase !== 'ready' || f.portions <= 0) return false;
  f.portions -= 1;
  if (f.portions === 0) f.phase = 'empty';
  return true;
}

export function fryerTick(f: Fryer, dt: number, stats: KitchenStats): void {
  if (f.phase !== 'frying') return;
  f.t += dt;
  if (f.t >= (f.food === 'chicken' ? stats.chickenSec : stats.fryerSec) - EPS) {
    f.phase = 'ready';
    f.t = 0;
    f.portions = stats.fryerPortions;
  }
}

// ---------- Phase 2: soda, oven, ice cream ----------

export interface Soda { phase: 'empty' | 'filling' | 'full'; t: number }
export const createSoda = (): Soda => ({ phase: 'empty', t: 0 });

export function sodaStart(s: Soda): boolean {
  if (s.phase !== 'empty') return false;
  s.phase = 'filling';
  s.t = 0;
  return true;
}

export function sodaTake(s: Soda): boolean {
  if (s.phase !== 'full') return false;
  s.phase = 'empty';
  s.t = 0;
  return true;
}

export function sodaTick(s: Soda, dt: number, stats: KitchenStats): void {
  if (s.phase !== 'filling') return;
  s.t += dt;
  if (s.t >= stats.sodaFillSec - EPS) {
    s.phase = 'full';
    s.t = 0;
  }
}

export interface Oven { phase: 'empty' | 'baking' | 'done' | 'burnt'; t: number; toppings: PizzaTopping[] }
export const createOven = (): Oven => ({ phase: 'empty', t: 0, toppings: [] });

export function ovenInsert(o: Oven, p: PizzaPrep, steps: PizzaSteps = NO_PIZZA_STEPS): boolean {
  if (o.phase !== 'empty' || !prepReady(p, steps) || p.baked) return false;
  o.phase = 'baking';
  o.t = 0;
  o.toppings = p.toppings;
  Object.assign(p, createPizzaPrep());
  return true;
}

export function ovenTake(o: Oven): OrderItem | null {
  if (o.phase !== 'done') return null;
  const item: OrderItem = { kind: 'pizza', toppings: o.toppings };
  o.phase = 'empty';
  o.t = 0;
  o.toppings = [];
  return item;
}

/** Move a done pizza out of the oven onto an empty board, where it waits without burning. */
export function prepRest(p: PizzaPrep, o: Oven): boolean {
  if (o.phase !== 'done' || p.hasBase) return false;
  Object.assign(p, { hasBase: true, toppings: o.toppings, baked: true });
  o.phase = 'empty';
  o.t = 0;
  o.toppings = [];
  return true;
}

/** Take the resting pizza off its board; null when the board holds no baked pizza. */
export function prepTake(p: PizzaPrep): OrderItem | null {
  if (!p.baked) return null;
  const item: OrderItem = { kind: 'pizza', toppings: p.toppings };
  Object.assign(p, createPizzaPrep());
  return item;
}

export function ovenTrash(o: Oven): boolean {
  if (o.phase !== 'burnt' && o.phase !== 'done') return false;
  o.phase = 'empty';
  o.t = 0;
  o.toppings = [];
  return true;
}

export function ovenTick(o: Oven, dt: number, stats: KitchenStats): void {
  if (o.phase !== 'baking' && o.phase !== 'done') return;
  o.t += dt;
  const d = o.phase === 'baking' ? stats.ovenBakeSec : stats.ovenBurnSec;
  if (o.t >= d - EPS) {
    o.t -= d;
    o.phase = o.phase === 'baking' ? 'done' : 'burnt';
    if (o.phase === 'done' && o.t >= stats.ovenBurnSec - EPS) {
      o.t -= stats.ovenBurnSec;
      o.phase = 'burnt';
    }
  }
}

export interface IceCream { holding: boolean; holdT: number; cone: 0 | 1 | 2 | 3 }
export const createIceCream = (): IceCream => ({ holding: false, holdT: 0, cone: 0 });

export function iceHoldStart(m: IceCream): boolean {
  if (m.cone !== 0 || m.holding) return false;
  m.holding = true;
  m.holdT = 0;
  return true;
}

/** Scoops the current hold would give (1..3). */
export function iceScoops(holdT: number): 1 | 2 | 3 {
  return Math.min(3, 1 + Math.floor((holdT + EPS) / ICE_SCOOP_SEC)) as 1 | 2 | 3;
}

export function iceHoldEnd(m: IceCream): void {
  if (!m.holding) return;
  m.holding = false;
  m.cone = iceScoops(m.holdT);
}

/** Tap on the machine while a cone waits: one more scoop (max 3). */
export function iceAddScoop(m: IceCream): boolean {
  if (m.holding || m.cone === 0 || m.cone === 3) return false;
  m.cone = (m.cone + 1) as 2 | 3;
  return true;
}

export function iceTake(m: IceCream): OrderItem | null {
  if (m.cone === 0) return null;
  const item: OrderItem = { kind: 'icecream', scoops: m.cone };
  m.cone = 0;
  m.holdT = 0;
  return item;
}

export function iceTick(m: IceCream, dt: number): void {
  if (m.holding) m.holdT += dt;
}

/** Press on the soda machine: start filling the first empty cup. Returns its index or -1. */
export function sodaPress(sodas: Soda[]): number {
  const i = sodas.findIndex((s) => s.phase === 'empty');
  if (i >= 0) sodaStart(sodas[i]);
  return i;
}

/** Press on the ice cream machine: start a new cone in the first empty unit, otherwise add a
 *  scoop to the first cone that can take one. Returns the unit used or -1. */
export function iceMachinePress(ices: IceCream[]): number {
  if (ices.some((m) => m.holding)) return -1;
  const empty = ices.findIndex((m) => m.cone === 0);
  if (empty >= 0) return iceHoldStart(ices[empty]) ? empty : -1;
  const i = ices.findIndex((m) => m.cone > 0 && m.cone < 3);
  return i >= 0 && iceAddScoop(ices[i]) ? i : -1;
}
