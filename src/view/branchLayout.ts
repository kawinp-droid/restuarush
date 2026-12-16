import { H, W } from './layout';
import { BRANCHES, binsOf, type BranchId, type StationDef } from '../core/branch/data';

/** The branch list's cards in one row on a screen `width` wide: 290 each, narrower when they don't all fit. */
export function listCards(n: number, width = W): { x: number; w: number }[] {
  const gap = 290 * n + 16 * (n - 1) + 24 > width ? 12 : 16;
  const w = Math.min(290, Math.floor((width - 24 - gap * (n - 1)) / n));
  return Array.from({ length: n }, (_, i) => ({ x: W / 2 + (i - (n - 1) / 2) * (w + gap), w }));
}

/**
 * Each branch's stands left to right, from its gameplay example picture (art-src/branches/*_example):
 * a stand holds one station, or two that stand together (Amphawa's griddle and fryer, its coconut jar
 * and dessert case); 'plates' is the plate table.
 */
export const STANDS: Record<BranchId, readonly (readonly string[])[]> = {
  beach: [['softserve'], ['blender'], ['plates'], ['fryer'], ['grill']],
  kyoto: [['tea'], ['boiler'], ['takoyaki_pan'], ['plates'], ['charcoal']],
  rooftop: [['bar'], ['oven'], ['pasta'], ['steak_grill'], ['plates']],
  isekai: [['potion'], ['mimic'], ['cauldron'], ['dragon'], ['plates']],
  amphawa: [['coconut_jar', 'dessert_case'], ['griddle'], ['boiler'], ['charcoal'], ['plates']],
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
  /** One plain counter, trays without frames and wholly on screen, names under them: less to look at. */
  plain?: boolean;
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
const UP = 88;
const AMPHAWA_GEO: BranchGeo = {
  ...BASE_GEO,
  // the counter sits lower than the other UP-shifted lines so more of the river shows above it
  counterY: COUNTER_Y, kitchenY: KITCHEN_Y, machineTop: MACHINE_TOP - UP, blockTop: BLOCK_TOP - UP,
  machineBottom: 540, slotY: SLOT_Y - 90, binY: 650, binH: 200, tableTop: TABLE_TOP - UP, tableBottom: 540,
  sauceH: 132, slotR: 58, label: 25, custY: 216, bubbleY: 104, boatScale: 0.85,
};

/** Isekai's pictures are busy already: its trays end where the screen does, their names included. */
const ISEKAI_GEO: BranchGeo = { ...BASE_GEO, binY: 655, binH: 126, sauceH: 104, plain: true };

export const branchGeo = (b: BranchId): BranchGeo =>
  b === 'amphawa' ? AMPHAWA_GEO : b === 'isekai' ? ISEKAI_GEO : b === 'rooftop' ? { ...BASE_GEO, slotR: 38 } : BASE_GEO;

const BIN_STEP = 104;
/** A tray is never wider than this, however wide its counter. */
const BIN_MAX = 132;
const SLOT_STEP = 96;
/** Amphawa's grill spots spread wider, so its two burners stay easy to tap as the stands grow. */
const AMPHAWA_SLOT_STEP = 116;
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
  // Amphawa's plates run in one horizontal row instead of a 2x2 block, three at most.
  const plateCount = b === 'amphawa' ? Math.max(1, Math.min(3, plates)) : plates;
  // A plain counter's plates stand in one row too, however many.
  const grid = b === 'amphawa' || g.plain ? { cols: plateCount, rows: 1 } : plateGrid(plateCount);
  const spotsOf = (st: StationDef): number => slots[st.id] ?? st.slots;
  // many sauces stand in two rows of trays; the trash can stands at the end
  // (Amphawa always runs a single tray row: its sauces stay one line with the trash can last)
  const binRows = b === 'amphawa' ? 1 : sauces.length > 4 ? 2 : 1;
  const binCols = Math.ceil(sauces.length / binRows);
  // a free cell in the box's second row takes the trash can, so the table stays narrow
  const trashInBox = binRows > 1 && sauces.length < binRows * binCols;
  // Amphawa's trash can is the last cell of its single sauce row, at the far right: the pots pack
  // the rest of the row and the plates sit centred over the pots (not the trash cell).
  const extra = trashInBox ? 0 : 1;
  // Amphawa's sauce pots are hard to tap on a phone: its sauce box claims a wider share of the counter
  // and its pots may grow fatter, crowding the neighbouring stands a little.
  const sauceStep = b === 'amphawa' ? (binRows > 1 ? 145 : 112) : b === 'rooftop' ? 128 : BIN_STEP;
  // Amphawa's plate tray is wide enough for its plates to sit apart instead of hiding each other
  const tableW = Math.max((g.plain ? Math.min(2, grid.cols) : grid.cols) * (b === 'amphawa' ? 168 : PLATE_STEP) + PAD * 2, (binCols + extra) * sauceStep + PAD * 2);
  const station = (id: string): StationDef => def.stations.find((s) => s.id === id)!;
  const natural = (id: string): number => {
    if (id === 'plates') return tableW;
    const st = station(id);
    const per = st.kind === 'batch' ? BATCH_STEP : SLOT_STEP;
    const base = Math.max(MIN_STATION, binsOf(b, id).length * BIN_STEP + PAD * 2, spotsOf(st) * per + PAD * 2);
    // Amphawa widths: the three cooking stations run big and near-equal (each has two trays and two
    // spots or one-to-two machines), and the coconut jar / dessert case stay small (no trays under
    // them; their pictures grow into that room in the scene).
    if (b !== 'amphawa') return base;
    if (id === 'griddle') return Math.min(288, Math.max(272, base));
    if (id === 'charcoal') return Math.min(272, Math.max(258, base));
    if (id === 'boiler') return Math.min(268, Math.max(252, base));
    if (id === 'coconut_jar' || id === 'dessert_case') return Math.min(190, Math.max(175, base));
    return Math.min(210, Math.max(190, base));
  };
  const ids = STANDS[b].flat();
  const widths = ids.map(natural);
  // stations of one stand sit close together; stands have a gap between them
  // (Amphawa's stands sit tight against each other on the way to its sauce station.)
  const gaps: number[] = ids.map((id, i) => (i === 0 ? 0 : b === 'amphawa' ? 2 : STANDS[b].some((g) => g.includes(id) && g.indexOf(id) > 0) ? 2 : GAP));
  const margin = 10;
  const room = right - left - margin * 2 - gaps.reduce((a, g) => a + g, 0);
  const total = widths.reduce((a, w) => a + w, 0);
  // narrower screens shrink everything; wider ones give every stand more room (the trays keep their size)
  const scale = Math.min(1, room / total);
  // Amphawa's kitchen runs almost the full width of the screen, centred: its three cooking
  // stations are the big ones on a phone, with just a little air at both sides.
  const cluster = b === 'amphawa' ? 0.97 : 1;
  const grow = (room / total) * cluster;
  const binStep = BIN_STEP * scale;
  const span = total * grow + gaps.reduce((a, g2) => a + g2, 0);
  // Amphawa's kitchen is centred, not pushed to the right: even air on both sides of the stands
  let x = b === 'amphawa' ? left + (right - left - span) / 2 : left + margin;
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
    const slotStep = Math.min((b === 'amphawa' ? AMPHAWA_SLOT_STEP : SLOT_STEP) * scale, (w - PAD * 2) / n);
    const bottom = g.machineBottom;
    const machine: Box = { x: cx, y: (g.machineTop + bottom) / 2, w: w - 8, h: bottom - g.machineTop };
    return { st, x: sx, w, bins, slots: row(n, cx, slotStep).map((spx) => ({ x: spx, y: slotY })), machine, machines: [] };
  }));
  const { x: px, w: pw } = placed.get('plates')!;
  const pcx = px + pw / 2;
  const sStep = Math.min(b === 'amphawa' ? 118 : BIN_MAX, (pw - PAD * 2) / (binCols + extra));
  const binXs = row(binCols + extra, pcx, sStep);
  // two rows of trays: shorter ones, under a shorter plate tray
  // both rows wholly on screen, so the bottom one is as easy to tap as the top one.
  // Amphawa's pots instead run tall like its station trays: the top row spills down over the
  // bottom row, and the bottom row spills past the foot of the screen like every station tray.
  const smallH = g.sauceH;
  const sauceHs = b === 'amphawa' && binRows > 1 ? [190, g.binH] : [smallH, smallH];
  const binYs = binRows > 1 ? (b === 'amphawa' ? [444 + sauceHs[0] / 2, g.binY + 35] : [H - smallH * 1.5 - 12, H - smallH / 2 - 6]) : [g.binY];
  const bottom = binRows > 1 ? binYs[0] - sauceHs[0] / 2 - 6 : g.tableBottom;
  // and the plate tray rises over its counter a little (as a tall machine does) to keep the plates big;
  // Amphawa's three plates sit in the middle of its sauces, so its tray rises higher and the plates grow
  const top = Math.min(g.tableTop, bottom - (b === 'amphawa' ? 150 : 110));
  const stepX0 = Math.min(PLATE_STEP * scale, (pw - PAD * 2) / grid.cols);
  // Amphawa's plate row sits at the tray's foot, just above the sauce pots, packed closer together
  // (136 max, plate art 132 wide) and centred over the pots, clear of the fan resting on the trash can.
  const stepX = b === 'amphawa' ? Math.min(stepX0, 136) : stepX0;
  const plateCx = b === 'amphawa' ? (binXs[0] + binXs[binCols - 1]) / 2 : pcx;
  const ys = grid.rows > 1 ? [top + (bottom - top) * 0.28, top + (bottom - top) * 0.72] : b === 'amphawa' ? [bottom - 48] : [(top + bottom) / 2];
  const platesAt: Spot[] = [];
  for (let r = 0; r < grid.rows; r++) for (const sx of row(grid.cols, plateCx, stepX)) platesAt.push({ x: sx, y: ys[r] });
  return {
    stations,
    table: {
      x: px, w: pw,
      bins: sauces.map((item, j) => ({ item, x: binXs[j % binCols], y: binYs[Math.floor(j / binCols)], w: sStep - 8, h: binRows > 1 ? sauceHs[Math.floor(j / binCols)] : g.binH })),
      plates: platesAt.slice(0, Math.max(1, plateCount)),
      top,
      bottom,
      trash: b === 'amphawa' ? { x: right - Math.max(64, (sStep - 8) / 2 + 16), y: g.binY, h: g.binH } : trashInBox ? { x: binXs[binCols - 1], y: binYs[1], h: smallH } : { x: binXs[binXs.length - 1], y: g.binY, h: g.binH },
      binW: sStep - 8,
    },
    binW: binStep - 6,
    scale,
    geo: g,
  };
}
