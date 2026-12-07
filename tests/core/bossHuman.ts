import { answerCall, createRound, serve, tick, type RoundState } from '../../src/core/round';
import type { OrderItem } from '../../src/core/types';
import { baseStats } from './helpers';

/**
 * Seconds of a player's hands one dish takes, cooking in parallel stations included. A rough model
 * of a quick, practised player on a phone: drags, toppings and waiting on the grill or oven.
 */
export function workSec(it: OrderItem): number {
  switch (it.kind) {
    case 'burger': return 3 + 0.8 * it.toppings.length;
    case 'pizza': return 3.5 + 0.8 * it.toppings.length;
    case 'icecream': return 1 + 0.6 * it.scoops;
    case 'fries': return 2;
    case 'chicken': return 2.5;
    case 'soda': return 1.5;
  }
}

/**
 * One pair of hands: always works on the most hurried open order (least patience left), one dish
 * at a time, and serves it when done. Returns whether the boss was filled and the stars.
 */
export function playLikeAHuman(level: number, seed: number, speed = 1): { full: boolean; stars: number; eaten: number; total: number } {
  const s: RoundState = createRound(level, baseStats, seed);
  let stars = 0;
  let job: { slot: number; id: number; item: OrderItem; left: number } | null = null;
  const dt = 0.1;
  while (!s.ended) {
    const events = tick(s, dt);
    if (events.some((e) => e.type === 'call')) events.push(...answerCall(s));
    for (const e of events) if (e.type === 'end') stars = e.stars;
    if (s.ended) break;
    // the dish in hand is for a customer who left (or a boss course that changed): drop it
    if (job) {
      const c = s.slots[job.slot];
      const still = c && c.id === job.id && c.order.items.some((it, i) => !c.order.served[i] && JSON.stringify(it) === JSON.stringify(job!.item));
      if (!still) job = null;
    }
    if (!job) {
      let best: { slot: number; id: number; item: OrderItem; urgency: number } | null = null;
      s.slots.forEach((c, slot) => {
        if (!c || (c.delivery && c.delivery.arriveIn > 0)) return;
        const i = c.order.items.findIndex((_, k) => !c.order.served[k]);
        if (i < 0) return;
        const urgency = c.patienceLeft;
        if (!best || urgency < best.urgency) best = { slot, id: c.id, item: c.order.items[i], urgency };
      });
      if (best) { const b = best as { slot: number; id: number; item: OrderItem }; job = { slot: b.slot, id: b.id, item: b.item, left: workSec(b.item) / speed }; }
    }
    if (job) {
      job.left -= dt;
      if (job.left <= 0) {
        const r = serve(s, job.slot, job.item);
        for (const e of r.events) if (e.type === 'end') stars = e.stars;
        job = null;
      }
    }
  }
  const b = s.boss;
  return { full: b ? b.phase === 'full' : true, stars, eaten: b ? b.total - b.left : 0, total: b ? b.total : 0 };
}
