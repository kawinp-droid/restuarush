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

export interface RowItem { id: number; w: number; want: number }
/** Where a menu is drawn, and how far its card is open (the width's scale: 1 but while it changes side). */
export interface RowSpot { x: number; s: number }

/** A change of side: the card folds away at one edge of the boss's card, then opens at the other, slower,
 *  as it pushes the menus already there along. */
const FOLD_SEC = 0.1;
const OPEN_SEC = 0.25;
const PAD = 8;

/**
 * The menus of the boats drifting past a moored boss. They stay left or right of `boss` (the room his
 * card and face take), and change side with a quick fold once their boat has passed him, so no menu ever
 * lies on another or on his. With no boss (he has sailed off) they glide back over their boats.
 */
export class BossRow {
  private order: number[] = [];
  private at = new Map<number, RowSpot & { side: 'L' | 'R'; folding: boolean }>();

  step(items: readonly RowItem[], boss: { x: number; w: number } | null, left: number, right: number, dt: number, gap = 10): RowSpot[] {
    const ids = new Set(items.map((it) => it.id));
    for (const id of [...this.at.keys()]) if (!ids.has(id)) this.at.delete(id);
    const fresh = new Set<number>();
    for (const it of items) {
      if (this.at.has(it.id)) continue;
      this.at.set(it.id, { x: it.want, s: 1, side: boss && it.want > boss.x ? 'R' : 'L', folding: false });
      fresh.add(it.id);
    }
    // the boats keep their order on the water, so the menus do too: a pair's long reach never cuts in
    // ahead of the boat before it
    const was = new Map(this.order.map((id, i) => [id, i]));
    const row = [...items].sort((a, b) => (was.get(a.id) ?? -1) - (was.get(b.id) ?? -1) || a.want - b.want);
    this.order = row.map((it) => it.id);
    const spot = (it: RowItem) => this.at.get(it.id)!;
    for (const it of row) {
      const a = spot(it);
      if (!a.folding || !boss) { a.folding = false; a.s = Math.min(1, a.s + dt / OPEN_SEC); continue; }
      a.s = Math.max(0, a.s - dt / FOLD_SEC);
      if (a.s === 0) Object.assign(a, { side: 'R', folding: false, x: boss.x + boss.w / 2 + gap });
    }

    // how the row lies now, and a soft step towards it: a menu that opens or closes pushes no one abruptly
    const glide = 1 - Math.exp(-dt * 7);
    const most = 900 * dt;
    const soft = (goal: Map<number, number>): Map<number, number> => {
      const to = new Map<number, number>();
      let ahead = Infinity;
      for (const it of [...row].reverse()) {
        const g = goal.get(it.id)!;
        const a = spot(it);
        // one just sailing in waits behind the menu ahead of it until that one has made room
        const x = fresh.has(it.id) ? Math.min(g, ahead - gap - it.w / 2) : a.x + Math.max(-most, Math.min(most, (g - a.x) * glide));
        to.set(it.id, x);
        ahead = x - (it.w * a.s) / 2;
      }
      return to;
    };
    const wants = new Map(row.map((it) => [it.id, it.want]));
    const put = (w: Map<number, number>): Map<number, number> => (boss ? this.sides(row, w, boss, right, gap) : this.open(row, w, left, right, gap));
    const end = put(soft(put(wants)));
    for (const it of row) spot(it).x = end.get(it.id)!;

    if (boss) this.turn(row, boss, left, right, gap);
    return items.map((it) => ({ x: spot(it).x, s: spot(it).s }));
  }

  private open(row: readonly RowItem[], want: Map<number, number>, left: number, right: number, gap: number): Map<number, number> {
    const xs = new Map(want);
    this.forward(row, xs, gap, -Infinity);
    this.back(row, xs, gap, right - PAD);
    // a row too full for the screen keeps its left end in view, unless that boat is still on its way in
    for (const it of row) xs.set(it.id, Math.max(xs.get(it.id)!, Math.min(left + PAD + it.w / 2, want.get(it.id)!)));
    this.forward(row, xs, gap, -Infinity);
    return xs;
  }

  /** Both sides of the boss, each kept in order; the left one gives way off the screen, the right one never onto him. */
  private sides(row: readonly RowItem[], want: Map<number, number>, boss: { x: number; w: number }, right: number, gap: number): Map<number, number> {
    const xs = new Map(want);
    const side = (s: 'L' | 'R') => row.filter((it) => this.at.get(it.id)!.side === s);
    const L = side('L'), R = side('R');
    this.forward(L, xs, gap, -Infinity);
    this.back(L, xs, gap, boss.x - boss.w / 2 - gap);
    const wall = boss.x + boss.w / 2;
    this.forward(R, xs, gap, wall);
    this.back(R, xs, gap, right - PAD);
    this.forward(R, xs, gap, wall);
    return xs;
  }

  /** Pushes the menus rightwards until each is clear of the one behind it (and of `edge`). */
  private forward(list: readonly RowItem[], xs: Map<number, number>, gap: number, edge: number): void {
    for (const it of list) {
      const { s } = this.at.get(it.id)!;
      xs.set(it.id, Math.max(xs.get(it.id)!, edge + gap * s + (it.w * s) / 2));
      edge = xs.get(it.id)! + (it.w * s) / 2;
    }
  }

  /** ... and leftwards, from `edge`. */
  private back(list: readonly RowItem[], xs: Map<number, number>, gap: number, edge: number): void {
    for (const it of [...list].reverse()) {
      const { s } = this.at.get(it.id)!;
      xs.set(it.id, Math.min(xs.get(it.id)!, edge - (it.w * s) / 2));
      edge = xs.get(it.id)! - (it.w * s) / 2 - gap * s;
    }
  }

  /** The menu furthest ahead on the left goes over when its boat is past the boss (or its side has no room
   *  left), and the right has room for it. One at a time. */
  private turn(row: readonly RowItem[], boss: { x: number; w: number }, left: number, right: number, gap: number): void {
    const L = row.filter((it) => this.at.get(it.id)!.side === 'L');
    const next = L[L.length - 1];
    if (!next || L.some((it) => this.at.get(it.id)!.folding)) return;
    const need = (list: readonly RowItem[]) => list.reduce((a, it) => a + it.w + gap, 0);
    const R = row.filter((it) => this.at.get(it.id)!.side === 'R');
    const crowded = need(L.filter((it) => it.want > left)) > boss.x - boss.w / 2 - gap - left;
    if (next.want <= boss.x && !crowded) return;
    if (need([...R, next]) <= right - PAD - (boss.x + boss.w / 2)) this.at.get(next.id)!.folding = true;
  }
}
