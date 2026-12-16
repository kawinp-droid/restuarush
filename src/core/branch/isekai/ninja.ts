import type { BossPlay } from './show';
import { finishShow, mainOrder, nextPhase, seat, want } from './show';

/** The ninja: one of him, then three, then five, and every one of them wants the same ramen. */
const RAMEN = 'guild_ramen';
/** He keeps the middle seat; his doubles fill the ones beside him. */
const MIDDLE = 2;
const BESIDE: Record<number, number[]> = { 2: [1, 3], 3: [0, 1, 3, 4] };

export const ninja: BossPlay = {
  total: 9,
  worth: (_menu, price) => Array.from({ length: 9 }, () => price(RAMEN)),
  start(k) {
    seat(k, MIDDLE, 'boss', 'ninja', [RAMEN]);
  },
  served(k, _o, _dish, out) {
    if (k.orders.some((x) => x.dishes.length > 0)) return;
    if (k.show!.phase === 3) finishShow(k, out);
    else nextPhase(k, out);
  },
  phase(k, out) {
    const real = mainOrder(k);
    k.orders = [real];
    want(k, real, [RAMEN]);
    for (const spot of BESIDE[k.show!.phase]) seat(k, spot, 'clone', 'ninja', [RAMEN]);
    out.push({ type: 'show', what: 'split', orderId: real.id });
  },
};
