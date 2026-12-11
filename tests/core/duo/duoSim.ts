import { applyAction } from '../../../src/core/duo/apply';
import { botTick, halfNeeds, newBotMemory } from '../../../src/core/duo/bot';
import { createHalf, tickHalf } from '../../../src/core/duo/half';
import type { DuoRound } from '../../../src/core/duo/menu';
import { createShared, tickShared } from '../../../src/core/duo/round';

/**
 * One duo round played by two bots on one "phone": no network, dt 0.1. `aIdle` is the share of time
 * role A had a free spot and nothing the orders needed; `aBurntWithRoom` counts A parts that burnt while
 * the tray had a free slot (a bot mistake).
 */
export function playDuoRound(round: DuoRound, seed: number, speedA: number, speedB: number): { score: number; served: number; aIdle: number; aBurntWithRoom: number } {
  const s = createShared(round, seed);
  const a = createHalf('A', round);
  const b = createHalf('B', round);
  const ma = newBotMemory();
  const mb = newBotMemory();
  let ticks = 0;
  let idle = 0;
  let burnt = 0;
  while (!s.ended) {
    const dt = 0.1;
    tickShared(s, dt);
    for (const e of tickHalf(a, dt)) if (e.type === 'burnt' && s.tray.includes(null)) burnt++;
    tickHalf(b, dt);
    const held: Record<string, number> = { ...b.shelf };
    for (const p of b.plate) held[p] = (held[p] ?? 0) + 1;
    const actA = botTick(a, { orders: s.orders, tray: s.tray, held }, dt, speedA, ma);
    if (actA) applyAction(a, s, actA);
    const actB = botTick(b, { orders: s.orders, tray: s.tray }, dt, speedB, mb);
    if (actB) applyAction(b, s, actB);
    ticks++;
    const freeSpot = Object.values(a.stations).some((slots) => slots!.some((x) => x.phase === 'empty'));
    if (freeSpot && ![...halfNeeds(a, s.orders, s.tray).values()].some((n) => n > 0)) idle++;
  }
  return { score: s.score, served: s.served, aIdle: idle / ticks, aBurntWithRoom: burnt };
}
