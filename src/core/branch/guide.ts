import { BRANCH_IDS, BRANCHES, branchDish, branchPart, ICE, type BranchId } from './data';
import { newOrder, partsRuined, soloDish, type Kitchen, type Order } from './kitchen';

/**
 * Hands-on first cook of a branch dish. The first time a dish is on a branch's menu, the round waits
 * while one practice customer orders it and a hand shows each step. The step is read from the
 * kitchen as it is now (not a fixed list), so a player who does things in another order, burns
 * something or ruins a plate is still shown the right next thing.
 */

/** A round's state before a guide is replayed in the middle of it, to put back after (the rng is not rewound). */
export type KitchenSnap = Pick<Kitchen,
  'orders' | 'stations' | 'plates' | 'stats' | 'coins' | 'combo' | 'lost' | 'time' | 'nextSpawnIn' | 'nextOrderId' | 'criticAt' | 'boss' | 'show' | 'gimmick'>;

export function snapKitchen(k: Kitchen): KitchenSnap {
  const { orders, stations, plates, stats, coins, combo, lost, time, nextSpawnIn, nextOrderId, criticAt, boss, show, gimmick } = k;
  const snap: KitchenSnap = { orders, stations, plates, stats, coins, combo, lost, time, nextSpawnIn, nextOrderId, criticAt, boss, show, gimmick };
  return JSON.parse(JSON.stringify(snap)) as KitchenSnap;
}

export function restoreKitchen(k: Kitchen, s: KitchenSnap): void {
  Object.assign(k, s);
}

/** What the hand points at. */
export type GuideAt =
  | { bin: string }
  | { slot: { station: string; i: number } }
  | { plate: number }
  | { order: number };

export interface GuideStep {
  /** i18n key, `branch.guide.*`. */
  text: string;
  /** Item / station for the text: ids, the scene turns them into names. */
  item?: string;
  station?: string;
  at: GuideAt;
  /** A drag: from `at` to here. */
  to?: GuideAt;
  /** Something is cooking: nothing to press. */
  waiting: boolean;
}

/** A dish of one part (a drink, plain soft serve, dango) in any branch: served straight, no plate (v0.7.0). */
const SOLO = new Set(BRANCH_IDS.flatMap((b) => BRANCHES[b].dishes.filter((d) => d.parts.length === 1).map((d) => d.id)));

/** Dishes whose steps changed: lod chong comes from the dessert case, not the coconut jar (v0.9.31). */
const MOVED = new Set(['lod_chong']);

/**
 * Tips ids that mark a dish's guide as seen (in the branch save's `tips`). A one-part dish has a new
 * id since v0.7.0, so players who learnt it via a plate are shown the straight-to-the-customer way once;
 * so has a dish whose steps moved to another station.
 */
export const guideTipId = (dish: string): string => (SOLO.has(dish) || MOVED.has(dish) ? `dish2:${dish}` : `dish:${dish}`);

/** Most dishes guided before one round; the rest wait for the next rounds. */
export const GUIDE_MAX = 3;

/** The menu's dishes whose guide has not been seen, in the order they open, at most GUIDE_MAX. */
export function dishesToGuide(menu: readonly string[], tips: readonly string[]): string[] {
  return menu.filter((d) => !tips.includes(guideTipId(d))).slice(0, GUIDE_MAX);
}

/** A patient practice customer for `dish`, in the first spot (on Amphawa, a boat held in reach). */
export function practiceOrder(k: Kitchen, dish: string): Order {
  const o = newOrder(k, 0, 'normal', [dish]);
  o.kind = 'normal';
  o.patience = o.patienceMax = 9999;
  if (k.gimmick.kind === 'drift') o.x = 420;
  return o;
}

/** A plate may go to `o` now: during a lesson (`lesson` = the practice order's id) to that customer alone, so nobody real eats, or gives anything away. */
export const servable = (o: Order, lesson: number | null): boolean => lesson === null || o.id === lesson;

/** Who a tap hands `dish` to: the most impatient customer on screen who wants it, or null. */
export function whoWants(k: Kitchen, dish: string, lesson: number | null, onScreen: (id: number) => boolean = () => true): number | null {
  const who = k.orders.filter((o) => o.dishes.includes(dish) && servable(o, lesson) && onScreen(o.id)).sort((x, y) => x.patience - y.patience)[0];
  return who ? who.id : null;
}

/** Practice time: food cooks, but no clock, no patience, no new customers, no twists. */
export function practiceTick(k: Kitchen, dt: number): void {
  for (const s of k.def.stations) {
    if (s.kind === 'shelf') continue;
    for (const x of k.stations[s.id]) {
      if (x.phase !== 'cooking') continue;
      x.t += dt;
      const cook = s.cookSec * (k.stats.cookMult[s.id] ?? 1);
      if (x.t >= cook) Object.assign(x, { phase: 'ready', t: 0, portions: s.kind === 'batch' ? 3 : x.portions });
    }
  }
}

/** Practice over: the round starts clean (food already cooked stays). */
export function endPractice(k: Kitchen): void {
  Object.assign(k, { coins: 0, combo: 0, lost: 0, time: 0, orders: [], nextSpawnIn: 1 });
  for (const p of k.plates) Object.assign(p, { parts: [], hotLeft: null });
}

/** `a` minus `b`, as multisets. */
function minus(a: readonly string[], b: readonly string[]): string[] {
  const out = [...a];
  for (const x of b) {
    const i = out.indexOf(x);
    if (i >= 0) out.splice(i, 1);
  }
  return out;
}

/** `a` fits inside `b`, as multisets. */
const within = (a: readonly string[], b: readonly string[]): boolean => minus(a, b).length === 0;

/** The plate the dish is being built on: one holding some of its parts, else an empty one. */
export function workPlate(k: Kitchen, parts: readonly string[]): number {
  const some = k.plates.findIndex((p) => p.parts.length > 0 && within(p.parts, parts));
  return some >= 0 ? some : k.plates.findIndex((p) => p.parts.length === 0);
}

/** The next thing to do for the practice order, or null once it is served. */
export function guideStep(k: Kitchen, orderId: number): GuideStep | null {
  const o = k.orders.find((x) => x.id === orderId);
  if (!o || o.dishes.length === 0) return null;
  const b: BranchId = k.spec.branch;
  const dish = branchDish(b, o.dishes[0]);

  const ruined = k.plates.findIndex((p) => partsRuined(k, p.parts));
  if (ruined >= 0) return { text: 'branch.guide.trash', at: { plate: ruined }, waiting: false };
  for (const s of k.def.stations) {
    const i = k.stations[s.id].findIndex((x) => x.phase === 'burnt');
    if (i >= 0) return { text: 'branch.guide.burnt', station: s.id, at: { slot: { station: s.id, i } }, waiting: false };
  }

  // a one-part dish skips the plate: the part goes straight to the customer once it is ready
  const solo = soloDish(k, dish.parts[0]) === dish.id && dish.parts.length === 1;
  if (solo) {
    const part = dish.parts[0];
    const p = branchPart(b, part);
    if (p.from === 'tray' || p.from === 'pot') return { text: 'branch.guide.serveDirect', item: part, at: { bin: part }, to: { order: o.id }, waiting: false };
    const ready = k.stations[p.from]?.findIndex((x) => x.phase === 'ready' && x.part === part) ?? -1;
    if (ready >= 0) return { text: 'branch.guide.serveDirect', item: part, at: { slot: { station: p.from, i: ready } }, to: { order: o.id }, waiting: false };
  }

  const plate = workPlate(k, dish.parts);
  const need = plate >= 0 ? minus(dish.parts, k.plates[plate].parts) : [...dish.parts];
  if (plate >= 0 && need.length === 0) return { text: 'branch.guide.serve', at: { plate }, to: { order: o.id }, waiting: false };

  const takes: GuideStep[] = [];
  const starts: GuideStep[] = [];
  const trays: GuideStep[] = [];
  const waits: GuideStep[] = [];
  for (const part of need) {
    const p = branchPart(b, part);
    if (p.from === 'tray' || p.from === 'pot') {
      trays.push({ text: 'branch.guide.tray', item: part, at: { bin: part }, waiting: false });
      continue;
    }
    const s = k.def.stations.find((x) => x.id === p.from)!;
    const slots = k.stations[s.id];
    const ready = slots.findIndex((x) => x.phase === 'ready' && x.part === part);
    if (ready >= 0) {
      takes.push({ text: 'branch.guide.take', item: part, at: { slot: { station: s.id, i: ready } }, waiting: false });
      continue;
    }
    const cooking = slots.findIndex((x) => x.phase === 'cooking' && x.part === part);
    if (cooking >= 0) {
      waits.push({ text: 'branch.guide.wait', item: part, station: s.id, at: { slot: { station: s.id, i: cooking } }, waiting: true });
      continue;
    }
    if (s.kind === 'fill') {
      const i = slots.findIndex((x, j) => x.phase === 'empty' && s.makes[j % s.makes.length] === part);
      if (i >= 0) starts.push({ text: 'branch.guide.fill', item: part, station: s.id, at: { slot: { station: s.id, i } }, waiting: false });
      continue;
    }
    if (s.kind === 'blend') {
      const flavour = p.input!;
      // a jug already started with ice (or this flavour) waits for the other one
      const half = slots.findIndex((x) => x.phase === 'filling' && (x.got.includes(ICE) ? !x.got.some((g) => g !== ICE) : x.got.includes(flavour)));
      const jug = half >= 0 ? half : slots.findIndex((x) => x.phase === 'empty');
      if (jug < 0) continue;
      const hasIce = slots[jug].got.includes(ICE);
      starts.push(hasIce
        ? { text: 'branch.guide.flavour', item: flavour, station: s.id, at: { bin: flavour }, to: { slot: { station: s.id, i: jug } }, waiting: false }
        : { text: 'branch.guide.ice', item: ICE, station: s.id, at: { bin: ICE }, to: { slot: { station: s.id, i: jug } }, waiting: false });
      continue;
    }
    const free = slots.findIndex((x) => x.phase === 'empty');
    if (free >= 0) starts.push({ text: 'branch.guide.load', item: p.input!, station: s.id, at: { bin: p.input! }, to: { slot: { station: s.id, i: free } }, waiting: false });
  }
  // take what is done, start what cooks (so it cooks while the rest is added), then trays, then wait
  // nothing free to start yet (every spot busy): wait at the plate
  return takes[0] ?? starts[0] ?? trays[0] ?? waits[0] ?? { text: 'branch.guide.wait', item: need[0], at: { plate: Math.max(0, plate) }, waiting: true };
}
