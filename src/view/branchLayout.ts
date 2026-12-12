import { H } from './layout';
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

export const COUNTER_Y = 404;
export const KITCHEN_Y = 444;
/** Top of a machine picture (it may rise over the counter, like the main shop's soda machine). */
/** The highest a machine picture may reach: tall ones rise over their counter, like the main shop's soda machine. */
export const MACHINE_TOP = 372;
/** Each station is a counter block like the main shop's, low, running off the foot of the screen. */
export const BLOCK_TOP = 452;
export const BLOCK_BOTTOM = 740;
/** Machines stand on their counter, their foot here, the trays in front of them below. */
export const MACHINE_BOTTOM = 586;
/** Where the food cooks when a machine has no picture yet (it cooks on the machine's top otherwise). */
export const SLOT_Y = 470;
/** The trays: big, their bottoms spilling off the screen. */
export const BIN_Y = 676;
export const BIN_H = 160;
/** The plate tray on the plate counter. */
export const TABLE_TOP = 462;
export const TABLE_BOTTOM = 590;

/** Where things go up and down the screen. Every branch uses the numbers above except Amphawa (below). */
export interface BranchGeo {
  counterY: number; kitchenY: number; machineTop: number; blockTop: number; blockBottom: number; machineBottom: number;
  slotY: number; binY: number; binH: number; tableTop: number; tableBottom: number;
  /** Height of a tray in the two-row sauce box. */
  sauceH: number;
  /** Largest radius of a cook spot. */
  slotR: number;
  /** Station name size. */
  label: number;
  /** Customers: where they stand, their order bubble, and the size of a boat and its passenger. */
  custY: number; bubbleY: number; boatScale: number;
}

const BASE_GEO: BranchGeo = {
  counterY: COUNTER_Y, kitchenY: KITCHEN_Y, machineTop: MACHINE_TOP, blockTop: BLOCK_TOP, blockBottom: BLOCK_BOTTOM, machineBottom: MACHINE_BOTTOM,
  slotY: SLOT_Y, binY: BIN_Y, binH: BIN_H, tableTop: TABLE_TOP, tableBottom: TABLE_BOTTOM, sauceH: 92, slotR: 48, label: 15,
  custY: 318, bubbleY: 166, boatScale: 1,
};

/**
 * Amphawa has the most stations, so on a phone they came out small while the river took half the
 * screen: its shop counter sits ~100 px higher (a narrower river, smaller boats) and everything below
 * grows into the room: taller machines, bigger cook spots, trays that show more of themselves.
 */
const UP = 104;
const AMPHAWA_GEO: BranchGeo = {
  ...BASE_GEO,
  counterY: COUNTER_Y - UP, kitchenY: KITCHEN_Y - UP, machineTop: MACHINE_TOP - UP, blockTop: BLOCK_TOP - UP,
  machineBottom: 540, slotY: SLOT_Y - 90, binY: 650, binH: 200, tableTop: TABLE_TOP - UP, tableBottom: 540,
  sauceH: 132, slotR: 58, label: 21, custY: 216, bubbleY: 104, boatScale: 0.85,
};

export const branchGeo = (b: BranchId): BranchGeo => (b === 'amphawa' ? AMPHAWA_GEO : BASE_GEO);

const BIN_STEP = 104;
/** A tray is never wider than this, however wide its counter. */
const BIN_MAX = 132;
const SLOT_STEP = 96;
/** Room a fryer / boiler machine asks for: two of them (bought) must not squeeze their neighbours. */
const BATCH_STEP = 118;
const PLATE_STEP = 186;
const PAD = 10;
const GAP = 8;
const MIN_STATION = 150;

export interface Bin { item: string; x: number; y: number; w: number; h: number }
export interface Spot { x: number; y: number }
export interface Box { x: number; y: number; w: number; h: number }
/**
 * `machine`: its picture's box, null when it shares the stand partner's picture. `machines`: a fryer or
 * boiler's one picture per machine (empty for other stations).
 */
export interface StationStand { st: StationDef; x: number; w: number; bins: Bin[]; slots: Spot[]; machine: Box | null; machines: Box[] }
export interface PlateTable { x: number; w: number; bins: Bin[]; plates: Spot[]; trash: Spot & { h: number }; top: number; bottom: number; binW: number }
export interface BranchLayout { stations: StationStand[]; table: PlateTable; binW: number; scale: number; geo: BranchGeo }

const plateGrid = (n: number): { cols: number; rows: number } => (n > 2 ? { cols: 2, rows: 2 } : { cols: Math.max(1, n), rows: 1 });

/** Lay out branch `b` with `plates` plates and `slots` spots per station across the visible width `left`..`right`. */
export function branchLayout(b: BranchId, plates: number, left: number, right: number, slots: Record<string, number> = {}): BranchLayout {
  const def = BRANCHES[b];
  const g = branchGeo(b);
  const sauces = binsOf(b, 'plates');
  const grid = plateGrid(plates);
  const spotsOf = (st: StationDef): number => slots[st.id] ?? st.slots;
  // many sauces stand in two rows of trays; the trash can stands at the end
  const binRows = sauces.length > 4 ? 2 : 1;
  const binCols = Math.ceil(sauces.length / binRows);
  // a free cell in the box's second row takes the trash can, so the table stays narrow
  const trashInBox = binRows > 1 && sauces.length < binRows * binCols;
  const extra = trashInBox ? 0 : 1;
  // Amphawa's seven sauce pots are hard to tell apart on a phone: its sauce box claims a wider share of the counter.
  const sauceStep = b === 'amphawa' ? 122 : BIN_STEP;
  const tableW = Math.max(grid.cols * PLATE_STEP + PAD * 2, (binCols + extra) * sauceStep + PAD * 2);
  const station = (id: string): StationDef => def.stations.find((s) => s.id === id)!;
  const natural = (id: string): number => {
    if (id === 'plates') return tableW;
    const st = station(id);
    const per = st.kind === 'batch' ? BATCH_STEP : SLOT_STEP;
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
  const stations: StationStand[] = STANDS[b].flatMap((group) => group.filter((id) => id !== 'plates').map((id): StationStand => {
    const st = station(id);
    const { x: sx, w } = placed.get(id)!;
    const cx = sx + w / 2;
    const items = binsOf(b, id);
    // the trays spread over their whole counter, as wide as it allows
    const step = Math.min(BIN_MAX, (w - PAD * 2) / Math.max(1, items.length));
    const bins = row(items.length, cx, step).map((bx, j) => ({ item: items[j], x: bx, y: g.binY, w: step - 8, h: g.binH }));
    const n = spotsOf(st);
    if (st.kind === 'batch') {
      const mStep = (w - PAD * 2) / n;
      const xs = row(n, cx, mStep);
      return {
        st, x: sx, w, bins,
        slots: xs.map((mx) => ({ x: mx, y: g.slotY })),
        machine: null,
        machines: xs.map((mx) => ({ x: mx, y: (g.machineTop + g.machineBottom) / 2, w: mStep - 6, h: g.machineBottom - g.machineTop })),
      };
    }
    const slotY = g.slotY;
    const slotStep = Math.min(SLOT_STEP * scale, (w - PAD * 2) / n);
    const bottom = g.machineBottom;
    const machine: Box = { x: cx, y: (g.machineTop + bottom) / 2, w: w - 8, h: bottom - g.machineTop };
    return { st, x: sx, w, bins, slots: row(n, cx, slotStep).map((spx) => ({ x: spx, y: slotY })), machine, machines: [] };
  }));
  const { x: px, w: pw } = placed.get('plates')!;
  const pcx = px + pw / 2;
  const sStep = Math.min(BIN_MAX, (pw - PAD * 2) / (binCols + extra));
  const binXs = row(binCols + extra, pcx, sStep);
  // two rows of trays: shorter ones, under a shorter plate tray
  // both rows wholly on screen, so the bottom one is as easy to tap as the top one
  const smallH = g.sauceH;
  const binYs = binRows > 1 ? [H - smallH * 1.5 - 12, H - smallH / 2 - 6] : [g.binY];
  const bottom = binRows > 1 ? binYs[0] - smallH / 2 - 6 : g.tableBottom;
  // and the plate tray rises over its counter a little (as a tall machine does) to keep the plates big
  const top = Math.min(g.tableTop, bottom - 110);
  const stepX = Math.min(PLATE_STEP * scale, (pw - PAD * 2) / grid.cols);
  const ys = grid.rows > 1 ? [top + (bottom - top) * 0.28, top + (bottom - top) * 0.72] : [(top + bottom) / 2];
  const platesAt: Spot[] = [];
  for (let r = 0; r < grid.rows; r++) for (const sx of row(grid.cols, pcx, stepX)) platesAt.push({ x: sx, y: ys[r] });
  return {
    stations,
    table: {
      x: px, w: pw,
      bins: sauces.map((item, j) => ({ item, x: binXs[j % binCols], y: binYs[Math.floor(j / binCols)], w: sStep - 8, h: binRows > 1 ? smallH : g.binH })),
      plates: platesAt.slice(0, Math.max(1, plates)),
      top,
      bottom,
      trash: trashInBox ? { x: binXs[binCols - 1], y: binYs[1], h: smallH } : { x: binXs[binXs.length - 1], y: g.binY, h: g.binH },
      binW: sStep - 8,
    },
    binW: binStep - 6,
    scale,
    geo: g,
  };
}
