/** A tap box, centred at (x, y). */
export interface Cell { x: number; y: number; w: number; h: number }

const GAP = 6;

/**
 * Where a station's raw-part buttons go: one row for 1–2 parts, a 2×2 grid for 3–4, filling the
 * box from `x` (width `w`) between `top` and `bottom`. Keeps each button big enough to hit on a
 * phone even when four stations share the screen.
 */
export function partCells(n: number, x: number, w: number, top: number, bottom: number): Cell[] {
  // two rows at most: past four parts the station grows columns (duo veg has up to seven)
  const cols = n <= 1 ? 1 : n <= 4 ? 2 : Math.ceil(n / 2);
  const rows = n <= 2 ? 1 : 2;
  const cw = (w - 16 - GAP * (cols - 1)) / cols;
  const ch = (bottom - top - GAP * (rows - 1)) / rows;
  const cells: Cell[] = [];
  for (let i = 0; i < n; i++) {
    const c = i % cols, r = Math.floor(i / cols);
    cells.push({ x: x + 8 + c * (cw + GAP) + cw / 2, y: top + r * (ch + GAP) + ch / 2, w: cw, h: ch });
  }
  return cells;
}
