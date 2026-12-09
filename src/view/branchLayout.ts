import { BRANCHES, binsOf, type BranchId, type StationDef } from '../core/branch/data';

/**
 * Each branch's stands left to right, from its gameplay example picture (art-src/branches/*_example):
 * a stand holds one station, or two that stand together (Amphawa's griddle and fryer, its coconut jar
 * and dessert case); 'plates' is the plate table.
 */
export const STANDS: Record<BranchId, readonly (readonly string[])[]> = {
  beach: [['softserve'], ['blender'], ['plates'], ['fryer'], ['grill']],
  kyoto: [['tea'], ['boiler'], ['takoyaki_pan'], ['plates'], ['charcoal']],
  rooftop: [['bar'], ['oven'], ['pasta'], ['steak_grill'], ['plates']],
  amphawa: [['boiler'], ['griddle', 'fryer'], ['charcoal'], ['coconut_jar', 'dessert_case'], ['plates']],
};

/**
 * A branch kitchen laid out like the main shop: a wall with the customers at the top, a counter, then the
 * equipment standing on the floor left to right. Each station's machine stands tall, the spots where its
 * food cooks sit on a ledge in front of it, and the trays of what it takes stand along the front. The
 * last stand is the plate table, with the sauce box and the trash can in front of it.
 */

export const COUNTER_Y = 296;
export const KITCHEN_Y = 336;
/** Top of a machine picture (it may rise over the counter, like the main shop's soda machine). */
export const MACHINE_TOP = 300;
/** Each station is a counter block like the main shop's, from the kitchen line to the screen's foot. */
export const BLOCK_TOP = 336;
export const BLOCK_BOTTOM = 714;
/** Machines stand on their counter down to here; the trays sit in the counter's front row, below. */
export const MACHINE_BOTTOM = 584;
/** The food cooks on the machine itself, on this row, as in the example pictures. */
export const SLOT_Y = 460;
export const BIN_Y = 648;
export const BIN_H = 112;
/** The plate tray's top and bottom on the plate counter. */
export const TABLE_TOP = 346;
export const TABLE_BOTTOM = 584;

const BIN_STEP = 86;
const SLOT_STEP = 96;
const PLATE_STEP = 186;
const PAD = 10;
const GAP = 8;
const MIN_STATION = 150;

export interface Bin { item: string; x: number; y: number; h: number }
export interface Spot { x: number; y: number }
export interface Box { x: number; y: number; w: number; h: number }
/**
 * `machine`: its picture's box, null when it shares the stand partner's picture. `machines`: a fryer or
 * boiler's one picture per machine (empty for other stations).
 */
export interface StationStand { st: StationDef; x: number; w: number; bins: Bin[]; slots: Spot[]; machine: Box | null; machines: Box[] }
export interface PlateTable { x: number; w: number; bins: Bin[]; plates: Spot[]; trash: Spot & { h: number } }
export interface BranchLayout { stations: StationStand[]; table: PlateTable; binW: number; scale: number }

const plateGrid = (n: number): { cols: number; rows: number } => (n > 2 ? { cols: 2, rows: 2 } : { cols: Math.max(1, n), rows: 1 });

/** Lay out branch `b` with `plates` plates and `slots` spots per station across the visible width `left`..`right`. */
export function branchLayout(b: BranchId, plates: number, left: number, right: number, slots: Record<string, number> = {}): BranchLayout {
  const def = BRANCHES[b];
  const sauces = binsOf(b, 'plates');
  const grid = plateGrid(plates);
  const spotsOf = (st: StationDef): number => slots[st.id] ?? st.slots;
  // many sauces stand in two rows of trays; the trash can stands at the end
  const binRows = sauces.length > 4 ? 2 : 1;
  const binCols = Math.ceil(sauces.length / binRows);
  // a free cell in the box's second row takes the trash can, so the table stays narrow
  const trashInBox = binRows > 1 && sauces.length < binRows * binCols;
  const extra = trashInBox ? 0 : 1;
  const tableW = Math.max(grid.cols * PLATE_STEP + PAD * 2, (binCols + extra) * BIN_STEP + PAD * 2);
  const station = (id: string): StationDef => def.stations.find((s) => s.id === id)!;
  const natural = (id: string): number => {
    if (id === 'plates') return tableW;
    const st = station(id);
    const per = st.kind === 'batch' ? 150 : SLOT_STEP;
    return Math.max(MIN_STATION, binsOf(b, id).length * BIN_STEP + PAD * 2, spotsOf(st) * per + PAD * 2);
  };
  const ids = STANDS[b].flat();
  const widths = ids.map(natural);
  // stations of one stand sit close together; stands have a gap between them
  const gaps: number[] = ids.map((id, i) => (i === 0 ? 0 : STANDS[b].some((g) => g.includes(id) && g.indexOf(id) > 0) ? 2 : GAP));
  const margin = 10;
  const room = right - left - margin * 2 - gaps.reduce((a, g) => a + g, 0);
  const total = widths.reduce((a, w) => a + w, 0);
  // narrower screens shrink everything; wider ones give every stand more room (the trays keep their size)
  const scale = Math.min(1, room / total);
  const grow = room / total;
  const binStep = BIN_STEP * scale;
  let x = left + margin;
  const placed = new Map<string, { x: number; w: number }>();
  ids.forEach((id, i) => {
    x += gaps[i];
    const w = widths[i] * grow;
    placed.set(id, { x, w });
    x += w;
  });
  const row = (n: number, cx: number, step: number): number[] => Array.from({ length: n }, (_, i) => cx + (i - (n - 1) / 2) * step);
  const stations: StationStand[] = STANDS[b].flatMap((group) => group.filter((id) => id !== 'plates').map((id, gi): StationStand => {
    const st = station(id);
    const { x: sx, w } = placed.get(id)!;
    const cx = sx + w / 2;
    const items = binsOf(b, id);
    const bins = row(items.length, cx, binStep).map((bx, j) => ({ item: items[j], x: bx, y: BIN_Y, h: BIN_H }));
    const n = spotsOf(st);
    if (st.kind === 'batch') {
      const step = (w - PAD * 2) / n;
      const xs = row(n, cx, step);
      return {
        st, x: sx, w, bins,
        slots: xs.map((mx) => ({ x: mx, y: SLOT_Y })),
        machine: null,
        machines: xs.map((mx) => ({ x: mx, y: (MACHINE_TOP + MACHINE_BOTTOM) / 2, w: step - 6, h: MACHINE_BOTTOM - MACHINE_TOP })),
      };
    }
    const slotY = SLOT_Y;
    const slotStep = Math.min(SLOT_STEP * scale, (w - PAD * 2) / n);
    const bottom = MACHINE_BOTTOM;
    // two stations of one picture share it: the first draws it across the whole stand
    const partner = group.length > 1 ? station(group[gi === 0 ? 1 : 0]) : null;
    const shared = partner !== null && partner.pic === st.pic;
    let machine: Box | null = { x: cx, y: (MACHINE_TOP + bottom) / 2, w: w - 8, h: bottom - MACHINE_TOP };
    if (shared && gi > 0) machine = null;
    else if (shared) {
      const p = placed.get(partner.id)!;
      const x0 = Math.min(sx, p.x), x1 = Math.max(sx + w, p.x + p.w);
      machine = { x: (x0 + x1) / 2, y: machine.y, w: x1 - x0 - 8, h: machine.h };
    }
    return { st, x: sx, w, bins, slots: row(n, cx, slotStep).map((spx) => ({ x: spx, y: slotY })), machine, machines: [] };
  }));
  const { x: px, w: pw } = placed.get('plates')!;
  const pcx = px + pw / 2;
  const binXs = row(binCols + extra, pcx, binStep);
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
      trash: trashInBox ? { x: binXs[binCols - 1], y: binYs[1], h: smallH } : { x: binXs[binXs.length - 1], y: BIN_Y, h: BIN_H },
    },
    binW: binStep - 6,
    scale,
  };
}
