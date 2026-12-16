import type { Kitchen } from '../kitchen';
import type { BossPlay } from './show';
import { finishShow, mainOrder, nextPhase, seat, want } from './show';

/**
 * The slime king: he comes alone, calls his two goblins, then stands up as a man and
 * brings four friends. Nobody at his counter orders the same dish as another in one phase.
 * Total: 1 + 2 + 5 = 8 dishes.
 */
const KING = 2;
const GOBLIN_SPOTS: [number, string][] = [[1, 'crew_goblin'], [3, 'crew_elder']];
const FRIENDS: [number, string][] = [[0, 'crew_ogre'], [1, 'crew_pink'], [3, 'crew_shade'], [4, 'crew_mage']];
const TOTAL = 8;

/** `n` different dishes from the unlocked menu, in a random order (uses the kitchen's own rng). */
function dishesFrom(k: Kitchen, n: number): string[] {
  const rest = [...k.spec.menu];
  const out: string[] = [];
  while (out.length < n && rest.length > 0) {
    const i = Math.floor(k.rng() * rest.length);
    out.push(rest.splice(i, 1)[0]);
  }
  // a menu shorter than the table cannot happen at a slime level, but never leave somebody without a dish
  for (let i = 0; out.length < n; i++) out.push(k.spec.menu[i % k.spec.menu.length]);
  return out;
}

export const slime: BossPlay = {
  total: TOTAL,
  worth(menu, price) {
    const mean = menu.length > 0 ? menu.reduce((sum, d) => sum + price(d), 0) / menu.length : 0;
    return Array.from({ length: TOTAL }, () => mean);
  },
  start(k) {
    seat(k, KING, 'boss', 'slime', [dishesFrom(k, 1)[0]]);
  },
  served(k, _o, _dish, out) {
    if (k.orders.some((x) => x.dishes.length > 0)) return;
    if (k.show!.phase === 3) finishShow(k, out);
    else nextPhase(k, out);
  },
  phase(k, out) {
    const king = mainOrder(k);
    k.orders = [king];
    if (k.show!.phase === 2) {
      const dishes = dishesFrom(k, GOBLIN_SPOTS.length);
      GOBLIN_SPOTS.forEach(([spot, who], i) => seat(k, spot, 'crew', who, [dishes[i]]));
      out.push({ type: 'show', what: 'summon', orderId: king.id });
      return;
    }
    // phase 3: the king stands as a man and brings his four friends
    const dishes = dishesFrom(k, FRIENDS.length + 1);
    FRIENDS.forEach(([spot, who], i) => seat(k, spot, 'crew', who, [dishes[i + 1]]));
    want(k, king, [dishes[0]]);
    out.push({ type: 'show', what: 'transform', orderId: king.id });
  },
};
