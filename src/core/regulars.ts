import type { LevelSpec } from './levels';
import type { Rng } from './rng';
import type { MenuId } from './types';

/** Regular customers: they keep coming back, and serving them builds friendship (hearts) that pays rewards. */
export const REGULARS = [
  { id: 'grandma', art: 'regular_1', favorite: 'soda' },
  { id: 'boy', art: 'regular_2', favorite: 'fries' },
  // the rider never walks in: he picks up delivery orders
  { id: 'rider', art: 'regular_3', favorite: null },
  { id: 'office', art: 'regular_4', favorite: 'pizza' },
] as const satisfies readonly { id: string; art: string; favorite: MenuId | null }[];

export type RegularId = (typeof REGULARS)[number]['id'];
export type Friends = Partial<Record<RegularId, number>>;

export const regularDef = (id: RegularId) => REGULARS.find((r) => r.id === id)!;

/** Chance a new walk-in customer is a regular (when one can come). */
export const REGULAR_CHANCE = 0.15;
/** Visits needed for hearts 1, 2 and 3. */
export const FRIEND_STEPS = [3, 10, 25];
/** Coins paid when each heart is reached. */
export const FRIEND_REWARDS = [100, 250, 600];
/** Extra tip per heart. */
export const FRIEND_TIP_STEP = 0.25;

// ---- Deliveries ----
export const DELIVERY_FROM_LEVEL = 8;
/** Chance a new arrival is a delivery order (when none is out). */
export const DELIVERY_CHANCE = 0.15;
/** A delivery starts as a phone ringing; unanswered this long, it hangs up (no order, nothing lost). */
export const CALL_RING_SEC = 6;
/** Time from answering the phone to the rider arriving. Once here he waits as long as any customer. */
export const RIDER_ARRIVE_SEC = 5;
/** Share of the order's price the shop pays when the rider leaves without the bag. */
export const DELIVERY_FINE = 0.5;

export function friendLevel(points: number): number {
  return FRIEND_STEPS.filter((s) => points >= s).length;
}

export const friendTip = (level: number): number => 1 + FRIEND_TIP_STEP * level;

/** A regular who may walk in now: favourite on the menu, not already here. Null most of the time. */
export function pickRegular(spec: LevelSpec, rng: Rng, present: RegularId[]): RegularId | null {
  const can = REGULARS.filter((r) => r.favorite && spec.menu.includes(r.favorite) && !present.includes(r.id));
  if (can.length === 0 || rng() >= REGULAR_CHANCE) return null;
  return can[Math.floor(rng() * can.length)].id;
}

export interface FriendReward { id: RegularId; level: number; coins: number }

/** Add a round's visits; returns the new points and the hearts reached on the way. */
export function addFriendship(friends: Friends, served: Friends): { friends: Friends; rewards: FriendReward[] } {
  const out: Friends = { ...friends };
  const rewards: FriendReward[] = [];
  for (const r of REGULARS) {
    const n = served[r.id] ?? 0;
    if (n <= 0) continue;
    const before = friendLevel(out[r.id] ?? 0);
    out[r.id] = (out[r.id] ?? 0) + n;
    for (let l = before + 1; l <= friendLevel(out[r.id]!); l++) rewards.push({ id: r.id, level: l, coins: FRIEND_REWARDS[l - 1] });
  }
  return { friends: out, rewards };
}

export function parseFriends(raw: unknown): Friends {
  const out: Friends = {};
  if (typeof raw !== 'object' || raw === null) return out;
  for (const r of REGULARS) {
    const v = (raw as Record<string, unknown>)[r.id];
    if (typeof v === 'number' && Number.isInteger(v) && v > 0) out[r.id] = v;
  }
  return out;
}
