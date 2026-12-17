import { EPS } from '../../config';
import { branchDish } from '../data';
import type { Kitchen } from '../kitchen';
import { CREW_EVERY } from './bossNumbers';
import type { BossPlay } from './show';
import { finishShow, seat, want } from './show';

/**
 * The pirate captain: he comes ashore and orders alone; his crew follow one at a time until three are seated.
 * He himself wants four meat dishes in a row and is the most impatient man at the counter; once fed
 * he sits full and watches the rest. Crew come one dish at a time from the whole menu, eat, walk out,
 * and the next man takes the seat — never more than three crew seated at once. Total: 4 + 8 = 12 dishes.
 */
const CAPTAIN_SERVES = 4;
const CREW_COUNT = 8;
const TOTAL = CAPTAIN_SERVES + CREW_COUNT;
/** The captain's seat; his crew fill the three seats to his right. */
const CAPTAIN_SPOT = 0;
const CREW_SPOTS = [1, 2, 3];
/** A dish counts as meat when the grill's roast is in it (bone meat, and the hero's curry). */
const MEAT_PART = 'roast_meat';
/** The eight of them, in the order they come aboard. */
const CREW = Array.from({ length: CREW_COUNT }, (_, i) => `crew_${i + 1}`);

const meatDishes = (menu: readonly string[]): string[] => menu.filter((d) => branchDish('isekai', d).parts.includes(MEAT_PART));
const pick = (k: Kitchen, from: readonly string[]): string => from[Math.min(from.length - 1, Math.floor(k.rng() * from.length))];
/** A random meat dish off the menu (never: if a menu somehow had none, anything will do for the captain). */
const meatDish = (k: Kitchen): string => {
  const meat = meatDishes(k.spec.menu);
  return pick(k, meat.length > 0 ? meat : k.spec.menu);
};

export const pirates: BossPlay = {
  total: TOTAL,
  worth(menu, price) {
    const meat = meatDishes(menu);
    const mean = (xs: readonly string[]): number => (xs.length > 0 ? xs.reduce((a, d) => a + price(d), 0) / xs.length : 0);
    return [
      ...Array.from({ length: CAPTAIN_SERVES }, () => mean(meat)),
      ...Array.from({ length: CREW_COUNT }, () => mean(menu)),
    ];
  },
  start(k) {
    const s = k.show!;
    s.captain = 0;
    s.crew = [...CREW];
    seat(k, CAPTAIN_SPOT, 'boss', 'captain', [meatDish(k)]);
    s.crewIn = CREW_EVERY;
  },
  tick(k, dt, out) {
    const s = k.show!;
    const spot = CREW_SPOTS.find((x) => !k.orders.some((o) => o.spot === x));
    if (spot === undefined || !s.crew?.length) return;
    s.crewIn = (s.crewIn ?? CREW_EVERY) - dt;
    if (s.crewIn > EPS) return;
    s.crewIn = CREW_EVERY;
    out.push({ type: 'show', what: 'crew', orderId: seat(k, spot, 'crew', s.crew.shift()!, [pick(k, k.spec.menu)]).id });
  },
  served(k, o, _dish, out) {
    const s = k.show!;
    if (o.cast!.role === 'boss') {
      s.captain = (s.captain ?? 0) + 1;
      if (s.captain < CAPTAIN_SERVES) want(k, o, [meatDish(k)]);
    } else {
      // fed: he walks out, and the next of the crew takes his seat at once (if any are left)
      k.orders = k.orders.filter((x) => x !== o);
      const who = s.crew?.shift();
      if (who) seat(k, o.spot, 'crew', who, [pick(k, k.spec.menu)]);
      out.push({ type: 'show', what: 'crew', orderId: o.id });
    }
    if (s.served >= TOTAL) finishShow(k, out);
  },
};
