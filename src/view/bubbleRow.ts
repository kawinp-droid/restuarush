/** The drawn card of an order menu of `n` dishes: lay menus out by this, not by the container's
 *  `getBounds`, which sees only the dish pictures and not the card round them. */
export function menuCard(n: number, big: boolean): { w: number; h: number; step: number } {
  const step = big ? 92 : 74;
  return { w: (big ? 24 : 20) + n * step, h: big ? 96 : 80, step };
}

/** Middle of a tour rider's menu, `w` wide: outside the pair, beside the rider it belongs to
 *  (seat 0 is the left rider, seat 1 the right one). */
export function pairMenuX(seat: number, riderX: number, w: number): number {
  return riderX + (seat === 0 ? -1 : 1) * (w / 2 + 12);
}

/**
 * Where the drift customers' order menus sit, left to right, between the screen edges `left`..`right`:
 * each over its boat (`want`), pushed apart so none overlap, and held on screen at the right, where a
 * boat sails out. At the left a menu comes in with its boat: it is never held at the edge ahead of it.
 */
export function bubbleRow(items: readonly { w: number; want: number }[], left: number, right: number, gap = 10, pad = 8): number[] {
  const xs = items.map((it) => it.want);
  const order = items.map((_, i) => i).sort((a, b) => items[a].want - items[b].want);
  let edge = -Infinity;
  for (const i of order) {
    const { w } = items[i];
    xs[i] = Math.max(xs[i], edge + gap + w / 2);
    edge = xs[i] + w / 2;
  }
  // past the right edge: push back from that end, moving only the menus in the way
  edge = right - pad + gap;
  for (const i of [...order].reverse()) {
    const { w } = items[i];
    xs[i] = Math.min(xs[i], edge - gap - w / 2);
    edge = xs[i] - w / 2;
  }
  // a row too full for the screen keeps its left end in view, unless that boat is still on its way in
  edge = -Infinity;
  for (const i of order) {
    const { w, want } = items[i];
    xs[i] = Math.max(xs[i], Math.min(left + pad + w / 2, want), edge + gap + w / 2);
    edge = xs[i] + w / 2;
  }
  return xs;
}
