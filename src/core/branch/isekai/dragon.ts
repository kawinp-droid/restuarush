import { branchDish } from '../data';
import { payout } from '../kitchen';
import { SHOW_PAY } from './bossNumbers';
import type { BossPlay } from './show';
import { finishShow, seat } from './show';

/**
 * The dragon: a tsundere who will not say what he craves. One of the nine dishes is his secret this round,
 * with no hint at all. Anything sent is eaten and paid for; a wrong guess is crossed out and never taken
 * again, and the right one ends the round on the spot. Once found, the untried dishes are paid as well,
 * as if he had been saving them for after his craving, so an early guess never earns less than a late one.
 */
const MENU = 9;
const MIDDLE = 2;

export const dragon: BossPlay = {
  total: MENU,
  worth(menu, price) {
    return menu.slice(0, MENU).map(price);
  },
  start(k) {
    const s = k.show!;
    const menu = k.spec.menu;
    s.secret = menu[Math.min(menu.length - 1, Math.floor(k.rng() * menu.length))];
    s.wrong = [];
    seat(k, MIDDLE, 'boss', 'dragon', [...menu]);
  },
  served(k, o, dish, out) {
    const s = k.show!;
    if (dish !== s.secret) {
      (s.wrong ??= []).push(dish);
      out.push({ type: 'show', what: 'wrong', orderId: o.id });
      return;
    }
    const price = (d: string): number => branchDish('isekai', d).price;
    /** What one dish pays with a full tip at the `combo`th serve in a row. */
    const gain = (d: string, combo: number): number => payout(k, price(d), 1, { pay: SHOW_PAY[s.name], tip: 1 }, combo);
    // the current serve was the `now`th in a row: had he been saved for last, the untried would have come
    // next (dearest last, where the combo is highest) and the secret after them
    const untried = [...o.dishes].sort((a, b) => price(a) - price(b));
    const now = k.combo;
    const rest = untried.reduce((sum, d, i) => sum + gain(d, now + i), 0) + gain(dish, now + untried.length) - gain(dish, now);
    // nothing left on his mind: the rest of the menu is settled in one go and the sign comes down
    o.dishes = [];
    o.cast!.full = true;
    // the last bow first, so the fire that ends him is the face the screen is left with
    finishShow(k, out, Math.max(0, rest));
    out.push({ type: 'show', what: 'right', orderId: o.id });
  },
};
