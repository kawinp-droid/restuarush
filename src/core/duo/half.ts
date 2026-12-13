import { SHELF_CAP, SLOTS_PER_STATION } from '../contest/config';
import { component, type CookStation, type DishDef } from '../contest/menu';
import { isPrefix, type CookSlot } from '../contest/stage';
import { duoDishes, ROLE_STATIONS, roleParts, type DuoRound, type Role } from './menu';

/**
 * One role's half of the duo kitchen, run on that player's own phone: its cook stations, and for role B
 * its own pass shelf and the plate. Cooking and burning follow the contest (core/contest/stage).
 */
export interface HalfState {
  role: Role;
  round: DuoRound;
  stations: Partial<Record<CookStation, CookSlot[]>>;
  /** Role B's own ready parts, by part id (role A's go to the shared tray instead). */
  shelf: Record<string, number>;
  /** Role B's plate being built, in order. */
  plate: string[];
}

export type HalfEvent = { type: 'cookDone' | 'burnt'; station: CookStation; slot: number };
export type PartnerAnim = 'IDLE' | 'COOKING' | 'BURN_WARN' | 'SHOCK';

/** A ready part this close to burning shows the partner's burn warning. */
const WARN_SEC = 2;

const emptySlot = (): CookSlot => ({ comp: null, phase: 'empty', t: 0 });

export function createHalf(role: Role, round: DuoRound): HalfState {
  const stations: Partial<Record<CookStation, CookSlot[]>> = {};
  for (const st of ROLE_STATIONS[role]) if (st !== 'plate') stations[st] = Array.from({ length: SLOTS_PER_STATION }, emptySlot);
  return { role, round, stations, shelf: {}, plate: [] };
}

const eachSlot = (h: HalfState, fn: (st: CookStation, slot: CookSlot, i: number) => void): void => {
  for (const [st, slots] of Object.entries(h.stations) as [CookStation, CookSlot[]][]) slots.forEach((slot, i) => fn(st, slot, i));
};

export function tickHalf(h: HalfState, dt: number): HalfEvent[] {
  const ev: HalfEvent[] = [];
  eachSlot(h, (station, slot, i) => {
    if (slot.phase === 'empty' || slot.phase === 'burnt') return;
    slot.t += dt;
    const c = component(slot.comp!);
    if (slot.phase === 'cooking' && slot.t >= c.cookSec) {
      slot.phase = 'ready';
      slot.t = 0;
      ev.push({ type: 'cookDone', station, slot: i });
    } else if (slot.phase === 'ready' && c.burnSec !== null && slot.t >= c.burnSec) {
      slot.phase = 'burnt';
      slot.t = 0;
      ev.push({ type: 'burnt', station, slot: i });
    }
  });
  return ev;
}

export function halfStartCook(h: HalfState, station: CookStation, comp: string): boolean {
  const slots = h.stations[station];
  if (!slots || !roleParts(h.round, h.role).has(comp) || component(comp).station !== station) return false;
  const i = slots.findIndex((x) => x.phase === 'empty');
  if (i < 0) return false;
  slots[i] = { comp, phase: 'cooking', t: 0 };
  return true;
}

/**
 * Take a ready part off its station. Role A gets the part id back to put on the tray (the caller has
 * checked a tray slot is free); role B's goes onto its own shelf, refused while that part's shelf is full.
 */
export function halfTakeReady(h: HalfState, station: CookStation, slot: number): string | null {
  const s = h.stations[station]?.[slot];
  if (!s || s.phase !== 'ready') return null;
  const id = s.comp!;
  if (h.role === 'B') {
    if ((h.shelf[id] ?? 0) >= SHELF_CAP) return null;
    h.shelf[id] = (h.shelf[id] ?? 0) + 1;
  }
  h.stations[station]![slot] = emptySlot();
  return id;
}

export function halfTrash(h: HalfState, station: CookStation, slot: number): boolean {
  const s = h.stations[station]?.[slot];
  if (!s || s.phase !== 'burnt') return false;
  h.stations[station]![slot] = emptySlot();
  return true;
}

/** Role B: a part from its own shelf, or a garnish, onto the plate. */
export function plateAddFromShelf(h: HalfState, comp: string): boolean {
  if (h.role !== 'B') return false;
  if (component(comp).station !== 'plate') {
    if ((h.shelf[comp] ?? 0) <= 0) return false;
    h.shelf[comp] -= 1;
  }
  h.plate = [...h.plate, comp];
  return true;
}

/** Role B: a part the caller has already taken off the tray, onto the plate. */
export function plateAddFromTray(h: HalfState, comp: string): void {
  h.plate = [...h.plate, comp];
}

export function halfPlateDish(h: HalfState): DishDef | null {
  return duoDishes(h.round).find((d) => d.recipe.length === h.plate.length && isPrefix(h.plate, d.recipe)) ?? null;
}

export const halfPlateRuined = (h: HalfState): boolean => h.plate.length > 0 && !duoDishes(h.round).some((d) => isPrefix(h.plate, d.recipe));

export function halfPlateClear(h: HalfState): void {
  h.plate = [];
}

/** Hand over the finished plate: its dish id, or null (and the plate stays) when it is not a whole dish. */
export function takePlate(h: HalfState): string | null {
  const d = halfPlateDish(h);
  if (!d) return null;
  h.plate = [];
  return d.id;
}

export function animOf(h: HalfState): PartnerAnim {
  // a burnt part or a ruined plate is a mistake to react to, ahead of everything else
  if (halfPlateRuined(h)) return 'SHOCK';
  let anim: PartnerAnim = 'IDLE';
  eachSlot(h, (_st, slot) => {
    if (slot.phase === 'burnt') anim = 'SHOCK';
    else if (slot.phase === 'empty') return;
    else if (anim !== 'SHOCK') {
      const burn = component(slot.comp!).burnSec;
      if (slot.phase === 'ready' && burn !== null && burn - slot.t <= WARN_SEC) anim = 'BURN_WARN';
      else if (anim === 'IDLE') anim = 'COOKING';
    }
  });
  return anim;
}

/**
 * Role B takes a part off the shared tray: onto the plate when it is the next part of a round dish,
 * else onto its own shelf, else nowhere (null; the caller then leaves the tray as it was).
 */
export function takeFromTray(h: HalfState, comp: string): 'plate' | 'shelf' | null {
  const next = [...h.plate, comp];
  if (duoDishes(h.round).some((d) => isPrefix(next, d.recipe))) {
    h.plate = next;
    return 'plate';
  }
  if ((h.shelf[comp] ?? 0) >= SHELF_CAP) return null;
  h.shelf[comp] = (h.shelf[comp] ?? 0) + 1;
  return 'shelf';
}

/** Whether takeFromTray would accept this part, without changing anything. */
export function canTakeFromTray(h: HalfState, comp: string): boolean {
  const next = [...h.plate, comp];
  return duoDishes(h.round).some((d) => isPrefix(next, d.recipe)) || (h.shelf[comp] ?? 0) < SHELF_CAP;
}
