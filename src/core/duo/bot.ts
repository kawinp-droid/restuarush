import { component, type CookStation } from '../contest/menu';
import { canTakeFromTray, halfPlateDish, halfPlateRuined, type HalfState } from './half';
import { duoDishes, roleParts } from './menu';
import type { DuoOrder } from './round';

/** One thing a player (or the bot) does in their half. Station/slot index into that half's stations. */
export type DuoAction =
  | { kind: 'cook'; station: CookStation; comp: string }
  | { kind: 'push'; station: CookStation; slot: number }
  | { kind: 'shelf'; station: CookStation; slot: number }
  | { kind: 'pop'; slot: number }
  | { kind: 'plate'; comp: string }
  | { kind: 'serve'; orderId: number }
  | { kind: 'trash'; station: CookStation; slot: number }
  | { kind: 'clear' };

/** What a half sees of the shared round. `held` is parts the partner keeps out of sight (B's shelf and plate). */
export interface DuoView {
  orders: readonly DuoOrder[];
  tray: readonly (string | null)[];
  held?: Readonly<Record<string, number>>;
}

export interface BotMemory { wait: number }
export const newBotMemory = (): BotMemory => ({ wait: 0 });

const add = (m: Map<string, number>, k: string, n: number) => m.set(k, (m.get(k) ?? 0) + n);

/** Parts this half still has to cook for the open orders: their demand minus what is already cooking, waiting or held. */
export function halfNeeds(h: HalfState, orders: readonly DuoOrder[], tray: readonly (string | null)[], held: Readonly<Record<string, number>> = {}): Map<string, number> {
  const mine = roleParts(h.round, h.role);
  const need = new Map<string, number>();
  const dishes = duoDishes(h.round);
  for (const o of orders) {
    const d = dishes.find((x) => x.id === o.dish);
    for (const p of d?.recipe ?? []) if (mine.has(p) && component(p).station !== 'plate') add(need, p, 1);
  }
  const have = (p: string) => need.has(p) && add(need, p, -1);
  for (const slots of Object.values(h.stations)) for (const s of slots!) if (s.comp && (s.phase === 'cooking' || s.phase === 'ready')) have(s.comp);
  for (const p of tray) if (p) have(p);
  for (const [p, n] of Object.entries({ ...held, ...h.shelf })) for (let i = 0; i < n; i++) have(p);
  for (const p of h.plate) have(p);
  return need;
}

type Spot = { station: CookStation; slot: number; comp: string; t: number };

function spots(h: HalfState, phase: 'ready' | 'burnt'): Spot[] {
  const out: Spot[] = [];
  for (const [st, slots] of Object.entries(h.stations) as [CookStation, NonNullable<HalfState['stations'][CookStation]>][]) {
    slots.forEach((s, i) => {
      if (s.phase === phase) out.push({ station: st, slot: i, comp: s.comp!, t: s.t });
    });
  }
  return out.sort((a, b) => b.t - a.t);
}

const byUrgency = (orders: readonly DuoOrder[]) => [...orders].sort((a, b) => a.patience - b.patience);

function cookNext(h: HalfState, view: DuoView): DuoAction | null {
  const need = halfNeeds(h, view.orders, view.tray, view.held);
  const dishes = duoDishes(h.round);
  for (const o of byUrgency(view.orders)) {
    for (const p of dishes.find((d) => d.id === o.dish)?.recipe ?? []) {
      if ((need.get(p) ?? 0) <= 0) continue;
      const st = component(p).station as CookStation;
      if (h.stations[st]?.some((s) => s.phase === 'empty')) return { kind: 'cook', station: st, comp: p };
    }
  }
  return null;
}

/** Role B: the next step towards a served plate, or null when nothing can go on it now. */
function plateNext(h: HalfState, view: DuoView): DuoAction | null {
  if (halfPlateRuined(h)) return { kind: 'clear' };
  const whole = halfPlateDish(h);
  if (whole) {
    const o = byUrgency(view.orders).find((x) => x.dish === whole.id);
    // nobody ordered it any more: free the plate instead of holding a dish nobody will take
    return o ? { kind: 'serve', orderId: o.id } : { kind: 'clear' };
  }
  const from = (p: string): DuoAction | null => {
    if (component(p).station === 'plate' || (h.shelf[p] ?? 0) > 0) return { kind: 'plate', comp: p };
    const slot = view.tray.indexOf(p);
    return slot >= 0 ? { kind: 'pop', slot } : null;
  };
  const dishes = duoDishes(h.round);
  if (h.plate.length > 0) {
    const fits = dishes.filter((d) => h.plate.every((p, i) => d.recipe[i] === p));
    const target = fits.find((d) => view.orders.some((o) => o.dish === d.id));
    // when the order this plate was for has gone, clear it rather than build a dish nobody ordered
    return target ? from(target.recipe[h.plate.length]) : { kind: 'clear' };
  }
  // Start the most urgent order whose first part is at hand now, even if later parts are still
  // on their way: the plate waits for them (choose falls through to cooking meanwhile) and the
  // part comes off the shared tray at once instead of blocking a tray slot.
  for (const o of byUrgency(view.orders)) {
    const d = dishes.find((x) => x.id === o.dish);
    const first = d ? from(d.recipe[0]) : null;
    if (first) return first;
  }
  return null;
}

function choose(h: HalfState, view: DuoView): DuoAction | null {
  const burnt = spots(h, 'burnt')[0];
  const ready = spots(h, 'ready');
  if (h.role === 'A') {
    if (ready.length > 0 && view.tray.includes(null)) {
      // Push a part some open order still wants (beyond what the tray/shelf already hold) before
      // an older surplus part: the tray has only a few slots, and a wanted part beats a queued one.
      const want = new Map<string, number>();
      const dishes = duoDishes(h.round);
      for (const o of view.orders) for (const p of dishes.find((d) => d.id === o.dish)?.recipe ?? []) add(want, p, 1);
      for (const p of view.tray) if (p) add(want, p, -1);
      for (const [p, n] of Object.entries({ ...view.held, ...h.shelf })) add(want, p, -n);
      for (const p of h.plate) add(want, p, -1);
      const pick = ready.find((r) => (want.get(r.comp) ?? 0) > 0) ?? ready[0];
      return { kind: 'push', station: pick.station, slot: pick.slot };
    }
    if (burnt) return { kind: 'trash', station: burnt.station, slot: burnt.slot };
    return cookNext(h, view);
  }
  const shelfable = ready.filter((r) => (h.shelf[r.comp] ?? 0) < 3);
  const burning = shelfable.find((r) => component(r.comp).burnSec !== null);
  if (burning) return { kind: 'shelf', station: burning.station, slot: burning.slot };
  const plate = plateNext(h, view);
  if (plate) return plate;
  if (shelfable[0]) return { kind: 'shelf', station: shelfable[0].station, slot: shelfable[0].slot };
  if (burnt) return { kind: 'trash', station: burnt.station, slot: burnt.slot };
  const popSlot = view.tray.findIndex((p) => p !== null && canTakeFromTray(h, p));
  if (popSlot >= 0 && !view.tray.includes(null)) return { kind: 'pop', slot: popSlot };
  return cookNext(h, view) ?? (popSlot >= 0 ? { kind: 'pop', slot: popSlot } : null);
}

/**
 * The bot partner: at most one action every 1/speed seconds. While it has nothing useful to do it
 * keeps its turn, so it acts the moment something comes up.
 */
export function botTick(h: HalfState, view: DuoView, dt: number, speed: number, mem: BotMemory): DuoAction | null {
  mem.wait += dt;
  if (mem.wait < 1 / speed) return null;
  const a = choose(h, view);
  if (a) mem.wait = 0;
  return a;
}
