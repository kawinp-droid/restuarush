import { EPS } from '../config';
import { createRng, pick, randInt } from '../rng';
import { branchDish, type BranchDef } from './data';
import { boatMates, dishOfParts, newOrder, settleHeldOrder, SPOTS, type Kitchen, type KitchenEvent, type Order } from './kitchen';
import { guestsDue, type GuestId } from './isekai/guests';
import type { BranchLevelSpec } from './levels';

/**
 * Each branch's own twist (spec "กิมมิก"):
 * - beach: a wave of 3–4 tourists mid-round, all after cooling drinks and soft serve,
 * - kyoto: a hot dish served while it still steams earns a tip,
 * - rooftop: VIP prices, shorter patience, the critic twice as often, mistakes cost coins,
 * - amphawa: customers drift by on boats left to right at one steady speed for every boat, and leave off the right edge,
 * - isekai: every customer has a quirk of their own (isekai/guests.ts). `blessed`: the next customer
 *   served in full tips double (never the knight or a boss); `due`: characters met for the first time, still to visit this round.
 */
export type GimmickState =
  | { kind: 'wave'; at: number; warned: boolean; done: boolean }
  | { kind: 'hot' }
  | { kind: 'vip' }
  | { kind: 'drift' }
  | { kind: 'guests'; blessed: boolean; due: GuestId[] };

export const WAVE_FROM = 0.4;
export const WAVE_TO = 0.6;
export const WAVE_SIZE: readonly [number, number] = [3, 4];
export const WAVE_WARN_SEC = 2;
/** The wave can stand at two extra spots beside the usual four. Read late: this module and the kitchen import each other. */
const waveSpots = (): number => SPOTS + 2;

export const HOT_SEC = 8;
export const HOT_TIP = 0.5;

export const VIP_PRICE = 1.5;
export const VIP_PATIENCE = 0.95;
export const VIP_CRITIC = 2;
/** Coins lost on a wrong serve or a burnt part thrown away. */
export const VIP_FINE = 10;

/** Where a boat comes in (a full picture-width off the left edge, so it sails in gradually) and
 *  the edge it leaves by: boats only drift left to right. */
export const DRIFT_START_X = -320;
export const DRIFT_END_X = 1360;
/** Every boat paddles at the same steady speed: the crossing takes this many times the level's
 *  base patience (spec.patienceSec, patience upgrades included). One gentle speed for all boats
 *  keeps them in arrival order at their starting gaps — no surging, no overtaking — and leaves
 *  time to cook and serve (the patience clock, and its tip, still runs on its own time). */
export const DRIFT_TRAVEL_MULT = 3.8;
/** Room kept between boats coming in. */
export const DRIFT_GAP = 260;
/** How often a boat is a tour boat with two customers (when two spots are free); the rest ride alone. */
export const TOUR_CHANCE = 0.5;
/** Nearest a boat may run to the boat ahead of it: boats queue in arrival order and never overtake. */
export const DRIFT_TRAIN_GAP = 240;
/** Px added round a boat's drop zone (it moves under the finger). */
export const DRIFT_DROP_PAD = 60;
/** The boss's boat stays moored here. */
export const DRIFT_BOSS_X = 640;

export function createGimmick(b: BranchDef, spec: BranchLevelSpec, seed: number): GimmickState {
  switch (b.gimmick) {
    case 'wave': {
      const rng = createRng((seed ^ 0x3a7e) >>> 0);
      return { kind: 'wave', at: spec.seconds * (WAVE_FROM + (WAVE_TO - WAVE_FROM) * rng()), warned: false, done: !!spec.boss };
    }
    case 'hot': return { kind: 'hot' };
    case 'vip': return { kind: 'vip' };
    case 'drift': return { kind: 'drift' };
    case 'guests': return { kind: 'guests', blessed: false, due: guestsDue(spec.level) };
  }
}

export const gimmickPrice = (k: Kitchen, dish: string): number => branchDish(k.spec.branch, dish).price * (k.gimmick.kind === 'vip' ? VIP_PRICE : 1);
export const gimmickPatience = (k: Kitchen): number => (k.gimmick.kind === 'vip' ? VIP_PATIENCE : 1);
/** The isekai inn (guests) has only its own customers: the main shop's critic never comes. */
export const gimmickCriticChance = (g: GimmickState, base: number): number =>
  (g.kind === 'guests' ? 0 : g.kind === 'vip' ? Math.min(1, base * VIP_CRITIC) : base);
/** Coins a mistake costs here (rooftop only). */
export const gimmickFine = (k: Kitchen): number => (k.gimmick.kind === 'vip' ? VIP_FINE : 0);

/** A plate's parts changed: a finished hot dish starts to steam. */
export function gimmickOnPlateReady(k: Kitchen, plate: number): void {
  const p = k.plates[plate];
  if (!p) return;
  const dish = dishOfParts(k, p.parts);
  p.hotLeft = k.gimmick.kind === 'hot' && dish && branchDish(k.spec.branch, dish).hot ? HOT_SEC : null;
}

/** The extra a plate earns as it is served (before it is cleared). */
export function gimmickServeBonus(k: Kitchen, plate: number, dish: string): number {
  const p = k.plates[plate];
  if (k.gimmick.kind !== 'hot' || !p || p.hotLeft === null || p.hotLeft <= EPS) return 0;
  return Math.round(gimmickPrice(k, dish) * HOT_TIP);
}

/** The one speed every boat paddles at on this level, in px/s (same for every order, all the way across). */
function boatSpeed(k: Kitchen): number {
  const travelSec = k.spec.patienceSec * k.stats.patienceMult * DRIFT_TRAVEL_MULT;
  return (DRIFT_END_X - DRIFT_START_X) / travelSec;
}

/** A new order's starting place. */
export function gimmickOnArrive(k: Kitchen, o: Order): void {
  if (k.gimmick.kind !== 'drift') return;
  o.x = o.kind === 'boss' ? DRIFT_BOSS_X : DRIFT_START_X;
}

/** Room for another boat to come in: a tour boat is as long as two customers' boats. */
export function driftRoom(k: Kitchen): boolean {
  if (k.gimmick.kind !== 'drift') return true;
  return k.orders.every((o) => o.kind === 'boss' || o.x > DRIFT_START_X + DRIFT_GAP * boatMates(k, o).length);
}

/** Customers in this branch leave by the clock (false: the boats leave by drifting off). */
export const leavesByPatience = (k: Kitchen, o: Order): boolean => k.gimmick.kind !== 'drift' || o.kind === 'boss';

export function gimmickTick(k: Kitchen, dt: number): KitchenEvent[] {
  const g = k.gimmick;
  const out: KitchenEvent[] = [];
  if (g.kind === 'hot') {
    for (const p of k.plates) if (p.hotLeft !== null) {
      p.hotLeft -= dt;
      if (p.hotLeft <= EPS) p.hotLeft = null;
    }
  } else if (g.kind === 'wave' && !g.done) {
    if (!g.warned && k.time >= g.at - WAVE_WARN_SEC - EPS) {
      g.warned = true;
      out.push({ type: 'waveSoon' });
    }
    if (k.time >= g.at - EPS) {
      g.done = true;
      out.push({ type: 'wave' }, ...wave(k));
    }
  } else if (g.kind === 'drift') {
    // boats run in arrival order (oldest first = furthest ahead) and never overtake: a faster
    // boat behind a slower one closes up to DRIFT_TRAIN_GAP behind it and follows
    let prevX: number | null = null;
    let prevBoat = -1;
    for (const o of [...k.orders].sort((a, b) => a.id - b.id)) {
      if (o.kind === 'boss' || !k.orders.includes(o)) continue;
      const before = o.x;
      o.x += boatSpeed(k) * dt;
      if (prevX !== null && o.boat !== prevBoat) o.x = Math.max(before, Math.min(o.x, prevX - DRIFT_TRAIN_GAP));
      prevX = o.x;
      prevBoat = o.boat;
      if (o.x > DRIFT_END_X) {
        // served in full and waiting on the boat: paid (not lost) as the boat goes
        if (o.held !== undefined) {
          settleHeldOrder(k, o, out);
          continue;
        }
        k.orders = k.orders.filter((x) => x !== o);
        k.lost += 1;
        k.combo = Math.floor(k.combo * k.stats.comboKeep);
        out.push({ type: 'left', orderId: o.id });
        // a boatmate who was served in full is paid now the boat has gone without them
        for (const m of boatMates(k, o)) settleHeldOrder(k, m, out);
      }
    }
  }
  return out;
}

/** The tourists rush in: 3–4 at once, each after one quick dish. */
function wave(k: Kitchen): KitchenEvent[] {
  const quick = k.spec.menu.filter((id) => branchDish(k.spec.branch, id).quick);
  if (quick.length === 0) return [];
  const n = randInt(k.rng, WAVE_SIZE[0], WAVE_SIZE[1]);
  const out: KitchenEvent[] = [];
  for (let i = 0; i < n; i++) {
    let spot = -1;
    for (let s = 0; s < waveSpots() && spot < 0; s++) if (!k.orders.some((o) => o.spot === s)) spot = s;
    if (spot < 0) break;
    const o = newOrder(k, spot, 'normal', [pick(k.rng, quick)]);
    o.wave = true;
    out.push({ type: 'arrive', orderId: o.id });
  }
  return out;
}

/** Where boat `orderId` is now, or null once it has left. */
export function boatAt(k: Kitchen, orderId: number): number | null {
  return k.orders.find((o) => o.id === orderId)?.x ?? null;
}
