import { pick } from '../../rng';
import { patienceFor, type Kitchen, type KitchenEvent, type Order } from '../kitchen';

/**
 * Isekai's eight customers and their quirks (docs/superpowers/specs/2026-12-16-isekai-branch-design.md).
 * The kitchen asks here when somebody arrives, is served, runs out of patience and on every tick; an
 * order without `guest` (the critic, a boss, a practice customer, any other branch) has no quirk.
 * The numbers are the owner's: balance the level values (levels.ts), not these.
 */
export type GuestId = 'fighter' | 'knight' | 'magical' | 'swordsman' | 'truck' | 'goddess' | 'wizard' | 'demon';
export type GuestMoment = 'power' | 'boost' | 'slash' | 'revive' | 'bless' | 'curse' | 'wandSoon' | 'wand';

const FROM = [
  ['fighter', 1], ['knight', 1], ['magical', 3], ['swordsman', 6], ['truck', 9], ['goddess', 12], ['wizard', 15], ['demon', 18],
] as const;
/** In the order of the branch's `customers`; `from`: the level they first come on, as its first customer. */
export const GUESTS: readonly { id: GuestId; who: string; from: number }[] =
  FROM.map(([id, from], i) => ({ id, who: `br_isekai_cust_${i + 1}`, from }));

/** A quirk that takes patience from others leaves them this share of their own maximum. */
export const FLOOR = 0.1;
const POWER_AT = 0.35;
const POWER_PAY = 1.5;
/** Extra seconds lost per second, on top of the usual one. */
const POWER_DRAIN = 0.5;
const DEMON_DRAIN = 0.25;
const KNIGHT_PATIENCE = 1.6;
const BOOST_OVER = 0.5;
const BOOST = 0.15;
const CURSE = 0.15;
const REVIVE = 0.5;
const BLESS_TIP = 2;
/** The wizard's dish changes once this share of the patience is used up; the wand shakes this long before. */
const WAND_AT = 0.25;
const WAND_WARN_SEC = 1.5;
/** What the swordsman's second dish can be (for the one in the lunchbox). */
const SWEETS: readonly string[] = ['honey_toast', 'slime_bun', 'slime_jelly'];

export const guestsAt = (level: number): GuestId[] => GUESTS.filter((g) => g.from <= level).map((g) => g.id);
/** The characters this very level brings in. */
export const guestsDue = (level: number): GuestId[] => GUESTS.filter((g) => g.from === level).map((g) => g.id);
/** Who still needs an introduction: here by this level, and no card seen (branch tip `guest:<id>`). */
export const guestCards = (level: number, tips: readonly string[]): GuestId[] => guestsAt(level).filter((id) => !tips.includes(`guest:${id}`));
export const guestWho = (id: GuestId): string => GUESTS.find((g) => g.id === id)!.who;

/** Who walks in next: the level's new character, else anyone not in the shop (anyone at all when everyone is). */
export function pickGuest(k: Kitchen): GuestId {
  const due = k.gimmick.kind === 'guests' ? k.gimmick.due.shift() : undefined;
  if (due) return due;
  const all = guestsAt(k.spec.level);
  const away = all.filter((id) => !k.orders.some((o) => o.guest?.id === id));
  return pick(k.rng, away.length > 0 ? away : all);
}

/** Their own way with the order just drawn. */
export function guestDishes(k: Kitchen, id: GuestId, dishes: string[]): string[] {
  if (id === 'wizard') return dishes.slice(0, 1);
  if (id === 'swordsman') return [dishes[0], pick(k.rng, SWEETS.filter((d) => k.spec.menu.includes(d)))];
  return dishes;
}

export const guestPatience = (id: GuestId): number => (id === 'knight' ? KNIGHT_PATIENCE : 1);

/** What this customer's payment and tip are multiplied by; spends the goddess's blessing. */
export function guestPay(k: Kitchen, o: Order): { pay: number; tip: number } {
  if (k.gimmick.kind !== 'guests') return { pay: 1, tip: 1 };
  if (o.guest?.id === 'knight') return { pay: 1, tip: 0 };
  const tip = k.gimmick.blessed ? BLESS_TIP : 1;
  k.gimmick.blessed = false;
  return { pay: o.guest?.powered ? POWER_PAY : 1, tip };
}

const moment = (what: GuestMoment, o: Order): KitchenEvent => ({ type: 'guest', what, orderId: o.id });
/** Everybody a quirk may touch: never a boss, never the one it belongs to. */
const others = (k: Kitchen, o: Order): Order[] => k.orders.filter((x) => x !== o && x.kind !== 'boss');
/** Take `sec` from somebody, down to FLOOR and no further (nothing from one already below it). */
function drain(o: Order, sec: number): void {
  const floor = o.patienceMax * FLOOR;
  if (o.patience > floor) o.patience = Math.max(floor, o.patience - sec);
}

/** A dish reached the customer; `full`: it was the last one. Call it after the payment is worked out. */
export function guestServed(k: Kitchen, o: Order, full: boolean): KitchenEvent[] {
  if (!o.guest || k.gimmick.kind !== 'guests') return [];
  switch (o.guest.id) {
    case 'swordsman': return full ? [] : [moment('slash', o)];
    case 'magical':
      if (!full || o.patience <= o.patienceMax * BOOST_OVER) return [];
      for (const x of others(k, o)) x.patience = Math.min(x.patienceMax, x.patience + x.patienceMax * BOOST);
      return [moment('boost', o)];
    case 'goddess':
      if (!full) return [];
      k.gimmick.blessed = true;
      return [moment('bless', o)];
    default: return [];
  }
}

/** Out of patience: `stays` when the customer does not leave after all. */
export function guestTimeout(k: Kitchen, o: Order): { stays: boolean; events: KitchenEvent[] } {
  if (o.guest?.id === 'truck' && !o.guest.revived) {
    o.guest.revived = true;
    o.patience = o.patienceMax * REVIVE;
    return { stays: true, events: [moment('revive', o)] };
  }
  if (o.guest?.id === 'goddess') {
    for (const x of others(k, o)) drain(x, x.patienceMax * CURSE);
    return { stays: false, events: [moment('curse', o)] };
  }
  return { stays: false, events: [] };
}

/** Before the usual patience loop: only what quirks take on top of it, and the wizard's change of mind. */
export function guestTick(k: Kitchen, dt: number): KitchenEvent[] {
  const out: KitchenEvent[] = [];
  for (const o of k.orders) {
    const g = o.guest;
    if (g?.id === 'fighter') {
      if (!g.powered && o.patience < o.patienceMax * POWER_AT) {
        g.powered = true;
        out.push(moment('power', o));
      }
      if (g.powered) o.patience = Math.max(0, o.patience - POWER_DRAIN * dt);
    } else if (g?.id === 'demon') {
      for (const x of others(k, o)) if (Math.abs(x.spot - o.spot) === 1) drain(x, DEMON_DRAIN * dt);
    } else if (g?.id === 'wizard' && !g.changed) {
      // the warning runs on the clock: others may move the patience meanwhile
      if (g.wandIn === undefined) {
        if (o.patience > o.patienceMax * (1 - WAND_AT) + WAND_WARN_SEC) continue;
        g.wandIn = WAND_WARN_SEC;
        out.push(moment('wandSoon', o));
        continue;
      }
      g.wandIn -= dt;
      if (g.wandIn > 1e-6) continue;
      g.changed = true;
      o.dishes = [pick(k.rng, k.spec.menu.filter((d) => !o.dishes.includes(d)))];
      o.all = [...o.dishes];
      // full again, for the new dish: a four-part one gets a four-part one's time
      o.patienceMax = patienceFor(k, o.all);
      o.patience = o.patienceMax;
      out.push(moment('wand', o));
    }
  }
  return out;
}
