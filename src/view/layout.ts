/** Fixed coordinates in the 1280x720 landscape canvas. Phase 2 zones are reserved so nothing moves later. */
export const W = 1280;
export const H = 720;
export const HUD_H = 64;

// Customer strip: body behind the counter, order bubble to the body's right.
export const CUSTOMER_Y = 222; // body center
export const BUBBLE_TOP = 78;
export const COUNTER_Y = 296;  // top edge of the counter strip
export const KITCHEN_Y = 326;

export function customerXs(n: number): number[] {
  return n >= 4 ? [96, 412, 728, 1044] : [150, 560, 970];
}
export const CUSTOMER_HIT_W = 300; // body + bubble, measured from body center - 70

// The kitchen is five stations left to right, each a column: drinks + ice cream, fryer, pizza, burgers, grill.
// Within a column the food that is ready sits above, the machine in the middle, raw ingredients at the bottom.
export const ROW_C_Y = 648; // raw ingredient tiles
export const ROW_D_Y = ROW_C_Y;

/**
 * The kitchen is designed across 1280 px; on a wider screen (an iPhone in landscape shows ~1560) every
 * station x is spread to fill the visible width. Sizes stay the same: the stations and gaps widen.
 * GameScene calls layoutKitchen() with the visible edges before building the kitchen.
 */
let span = { left: 0, f: 1 };
/** A design x (0..1280) on this screen. */
export const kx = (x: number): number => span.left + x * span.f;
/** A design width on this screen. */
export const kw = (w: number): number => w * span.f;

type Pt = { x: number; y: number };

// Five stations side by side with padding at both ends; design x of each counter block:
// drinks 20-206, fryers 212-398, pizza 404-724, burgers 730-1064, grill 1070-1256.

// 1. Drinks (top) and ice cream (bottom): machine on the left, what it makes beside it
export let SODA = { x: 92, y: 342 };
export let ICE = { x: 92, y: 518 };
/** One, two side by side, or three-four in two rows (soda2 / ice2 upgrades). */
const besideMachine = (n: number, y: number): Pt[] => {
  if (n > 2) return [{ x: kx(148), y: y - 34 }, { x: kx(186), y: y - 34 }, { x: kx(148), y: y + 30 }, { x: kx(186), y: y + 30 }].slice(0, n);
  return n > 1 ? [{ x: kx(150), y }, { x: kx(182), y }] : [{ x: kx(166), y }];
};
export const cupAt = (n: number): Pt[] => besideMachine(n, 452);
export const coneAt = (n: number): Pt[] => besideMachine(n, 628);
/** Machine picture box. Each machine stands at the back-left corner of its tray, its top rising past the tray (over the customers for the soda one). */
export const MACHINE = { w: 120, h: 132 };
const machineAt = (trayTop: number): Pt => ({ x: kx(32) + MACHINE.w / 2, y: trayTop + 80 - MACHINE.h / 2 });
/** Width of a cup or cone picture for one or two units. */
export const sideItemW = (n: number) => (n > 2 ? 36 : n > 1 ? 40 : 62);
/** Height of a cup or cone picture (smaller in two rows). */
export const sideItemH = (n: number) => (n > 2 ? 58 : 96);

// 2. Fryers: what they fried on top, one or two fryers, potatoes and chicken below
export const fryerAt = (n: number): Pt[] => (n > 1 ? [{ x: kx(305 - 44), y: 516 }, { x: kx(305 + 44), y: 516 }] : [{ x: kx(305), y: 516 }]);
export const friedAt = (n: number): Pt[] => fryerAt(n).map((p) => ({ x: p.x, y: 392 }));
export const fryerSize = (n: number) => (n > 1 ? { w: 84, h: 98, food: 66 } : { w: 122, h: 128, food: 90 });
export let POTATO_X = 262;
export let CHICKEN_X = 348;

// 3. Pizza: one or two boards stacked on the left, the oven on the right, dough and toppings below
/** Half-height of a pizza board; the board is an oval 1.14 x this wide, 0.8 x this tall. */
export const BOARD_R = 62;
export const boardAt = (n: number): Pt[] => (n > 1 ? [{ x: kx(485), y: 412 }, { x: kx(485), y: 526 }] : [{ x: kx(485), y: 466 }]);
export let DOUGH_X = 474;
export let PEPPERONI_X = 564;
export let MUSHROOM_X = 654;
/**
 * Where the pizza ingredient trays stand when there are `n` of them (3 to 5), and how big each is.
 * Sauce and cheese join the row in later levels, so the trays narrow to fit the pizza block (404-724).
 */
export const pizzaTiles = (n: number): { xs: number[]; size: number } => {
  if (n <= 3) return { xs: [DOUGH_X, PEPPERONI_X, MUSHROOM_X], size: TILE };
  const step = n > 4 ? 64 : 80;
  const mid = 564;
  const xs = Array.from({ length: n }, (_, i) => kx(mid + (i - (n - 1) / 2) * step));
  return { xs, size: Math.min(TILE, kw(step) - 6) };
};
/** Two ovens are one two-deck oven picture; each pizza sits on its deck's floor. */
export let OVEN_DOUBLE = { x: 644, y: 462, w: 160, h: 240 };
export const ovenAt = (n: number): Pt[] => (n > 1 ? [{ x: kx(644), y: 452 }, { x: kx(644), y: 532 }] : [{ x: kx(644), y: 456 }]);
export const ovenSize = (n: number) => (n > 1 ? { w: 160, h: 78, pizza: 64 } : { w: 156, h: 152, pizza: 94 });

// 4. Burgers: one plate centred, two side by side, three or four in a 2 x 2 grid; bun and toppings below
export let BUN_X = 777;
export let LETTUCE_X = 857;
export let TOMATO_X = 937;
export let ONION_X = 1017;
export const plateAt = (n: number): Pt[] => {
  const x = kx(897);
  // three or four plates zigzag: back row, front row, back row, front row, left to right
  if (n > 3) return [{ x: x - 102, y: 454 }, { x: x - 34, y: 526 }, { x: x + 34, y: 454 }, { x: x + 102, y: 526 }];
  if (n > 2) return [{ x: x - 90, y: 454 }, { x, y: 526 }, { x: x + 90, y: 454 }];
  return n > 1 ? [{ x: x - 92, y: 516 }, { x: x + 92, y: 516 }] : [{ x, y: 520 }];
};
/** Plate art box, burger width and where its bottom bun sits, and the drop/drag area above and below the plate's centre. */
export const plateSize = (n: number) => {
  // sized so the tallest burger stays inside the burger tray (y 344..584)
  if (n > 2) return { w: 138, h: 46, burger: 82, up: 40, down: 30, burgerY: 10 };
  return n > 1 ? { w: 170, h: 66, burger: 110, up: 110, down: 46, burgerY: -6 } : { w: 220, h: 88, burger: 124, up: 120, down: 50, burgerY: -6 };
};

// 5. Grill: 2 x 2 slots, the patty tray and the trash below
export let GRILL = { x0: 1117, y0: 426, step: 92, cell: 86, cols: 2, max: 4 };
export let PATTY_BOX_X = 1120;
export let TRASH = { x: 1206, y: ROW_C_Y };

/** Spread the kitchen over the visible width `left`..`right` (never narrower than the design). */
export function layoutKitchen(left: number, right: number): void {
  // a margin at both ends keeps the stations close together instead of stretched to the screen edge
  const pad = Math.min(48, Math.max(0, (right - left - W) / 2));
  left += pad; right -= pad;
  span = right - left > W ? { left, f: (right - left) / W } : { left: 0, f: 1 };
  SODA = machineAt(346);
  ICE = machineAt(522);
  POTATO_X = kx(262);
  CHICKEN_X = kx(348);
  DOUGH_X = kx(474);
  PEPPERONI_X = kx(564);
  MUSHROOM_X = kx(654);
  OVEN_DOUBLE = { x: kx(644), y: 462, w: 160, h: 240 };
  BUN_X = kx(777);
  LETTUCE_X = kx(857);
  TOMATO_X = kx(937);
  ONION_X = kx(1017);
  GRILL = { x0: kx(1163) - 46, y0: 426, step: 92, cell: 86, cols: 2, max: 4 };
  PATTY_BOX_X = kx(1120);
  TRASH = { x: kx(1206), y: ROW_C_Y };
}

/** Ingredient bins sit inside their station's tray. */
export const TILE = 86;
