import { BRANCHES, binsOf, type BranchId, type StationDef } from '../core/branch/data';

/**
 * A branch kitchen laid out like the main shop: a wall with the customers at the top, a counter, then the
 * equipment standing on the floor left to right. Each station's machine stands tall, the spots where its
 * food cooks sit on a ledge in front of it, and the trays of what it takes stand along the front. The
 * last stand is the plate table, with the sauce box and the trash can in front of it.
 */

export const COUNTER_Y = 296;
export const KITCHEN_Y = 336;
/** Top of a machine picture (it may rise over the counter, like the main shop's soda machine). */
export const MACHINE_TOP = 262;
export const SLOT_Y = 540;
/** Slot row for a station with no trays: lower, so its machine stands taller. */
export const SLOT_Y_LOW = 640;
export const BIN_Y = 650;
export const BIN_H = 112;
/** The plate table's top and bottom. */
export const TABLE_TOP = 344;
export const TABLE_BOTTOM = 590;

const BIN_STEP = 86;
const SLOT_STEP = 96;
const PLATE_STEP = 186;
const PAD = 10;
const GAP = 8;
const MIN_STATION = 150;

export interface Bin { item: string; x: number; y: number; h: number }
export interface Spot { x: number; y: number }
export interface StationStand { st: StationDef; x: number; w: number; bins: Bin[]; slots: Spot[]; machine: { x: number; y: number; w: number; h: number } }
export interface PlateTable { x: number; w: number; bins: Bin[]; plates: Spot[]; trash: Spot }
export interface BranchLayout { stations: StationStand[]; table: PlateTable; binW: number; scale: number }

const plateGrid = (n: number): { cols: number; rows: number } => (n > 2 ? { cols: 2, rows: 2 } : { cols: Math.max(1, n), rows: 1 });

/** Lay out branch `b` with `plates` plates across the visible width `left`..`right`. */
export function branchLayout(b: BranchId, plates: number, left: number, right: number): BranchLayout {
  const def = BRANCHES[b];
  const sauces = binsOf(b, 'plates');
  const grid = plateGrid(plates);
  // many sauces stand in two rows of small pots; the trash can stands at the end
  const binRows = sauces.length > 4 ? 2 : 1;
  const binCols = Math.ceil(sauces.length / binRows);
  const stationW = def.stations.map((s) => Math.max(MIN_STATION, binsOf(b, s.id).length * BIN_STEP + PAD * 2, s.slots * SLOT_STEP + PAD * 2));
  const tableW = Math.max(grid.cols * PLATE_STEP + PAD * 2, (binCols + 1) * BIN_STEP + PAD * 2);
  const widths = [...stationW, tableW];
  const margin = 10;
  const room = right - left - margin * 2 - GAP * (widths.length - 1);
  const natural = widths.reduce((a, w) => a + w, 0);
  // narrower screens shrink everything; wider ones give every stand more room (the trays keep their size)
  const scale = Math.min(1, room / natural);
  const grow = room / natural;
  const binStep = BIN_STEP * scale;
  let x = left + margin;
  const placed = widths.map((w) => {
    const ww = w * grow;
    const at = x;
    x += ww + GAP;
    return { x: at, w: ww };
  });
  const row = (n: number, cx: number, step: number): number[] => Array.from({ length: n }, (_, i) => cx + (i - (n - 1) / 2) * step);
  const stations: StationStand[] = def.stations.map((st, i) => {
    const { x: sx, w } = placed[i];
    const cx = sx + w / 2;
    const items = binsOf(b, st.id);
    const slotY = items.length === 0 ? SLOT_Y_LOW : SLOT_Y;
    const slotStep = Math.min(SLOT_STEP * scale, (w - PAD * 2) / st.slots);
    // the machine's foot stands behind the ledge
    const bottom = slotY + 24;
    return {
      st, x: sx, w,
      bins: row(items.length, cx, binStep).map((bx, j) => ({ item: items[j], x: bx, y: BIN_Y, h: BIN_H })),
      slots: row(st.slots, cx, slotStep).map((spx) => ({ x: spx, y: slotY })),
      machine: { x: cx, y: (MACHINE_TOP + bottom) / 2, w: w - 8, h: bottom - MACHINE_TOP },
    };
  });
  const { x: px, w: pw } = placed[placed.length - 1];
  const pcx = px + pw / 2;
  const binXs = row(binCols + 1, pcx, binStep);
  const smallH = (BIN_H - 6) / 2;
  const binYs = binRows > 1 ? [BIN_Y - BIN_H / 2 + smallH / 2, BIN_Y + BIN_H / 2 - smallH / 2] : [BIN_Y];
  const stepX = Math.min(PLATE_STEP * scale, (pw - PAD * 2) / grid.cols);
  const ys = grid.rows > 1 ? [414, 520] : [470];
  const platesAt: Spot[] = [];
  for (let r = 0; r < grid.rows; r++) for (const sx of row(grid.cols, pcx, stepX)) platesAt.push({ x: sx, y: ys[r] });
  return {
    stations,
    table: {
      x: px, w: pw,
      bins: sauces.map((item, j) => ({ item, x: binXs[j % binCols], y: binYs[Math.floor(j / binCols)], h: binRows > 1 ? smallH : BIN_H })),
      plates: platesAt.slice(0, Math.max(1, plates)),
      trash: { x: binXs[binXs.length - 1], y: BIN_Y },
    },
    binW: binStep - 6,
    scale,
  };
}
