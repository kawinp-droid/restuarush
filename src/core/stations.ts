import { EPS } from './config';
import type { KitchenStats } from './types';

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

export interface Fryer { phase: 'empty' | 'frying' | 'ready'; t: number; portions: number }

export function createFryer(): Fryer {
  return { phase: 'empty', t: 0, portions: 0 };
}

export function fryerStart(f: Fryer, _stats: KitchenStats): boolean {
  if (f.phase !== 'empty') return false;
  f.phase = 'frying';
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
  if (f.t >= stats.fryerSec - EPS) {
    f.phase = 'ready';
    f.t = 0;
    f.portions = stats.fryerPortions;
  }
}
