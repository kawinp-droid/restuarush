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

// 1. Drinks (top) and ice cream (bottom): machine on the left, what it makes beside it
export let SODA = { x: 71, y: 342 };
export let ICE = { x: 71, y: 518 };
const besideMachine = (n: number, y: number): Pt[] => (n > 1 ? [{ x: kx(138), y }, { x: kx(176), y }] : [{ x: kx(154), y }]);
export const cupAt = (n: number): Pt[] => besideMachine(n, 452);
export const coneAt = (n: number): Pt[] => besideMachine(n, 628);
/** Machine picture box. Each machine stands at the back-left corner of its tray, its top rising past the tray (over the customers for the soda one). */
export const MACHINE = { w: 120, h: 132 };
const machineAt = (trayTop: number): Pt => ({ x: kx(16) + MACHINE.w / 2, y: trayTop + 80 - MACHINE.h / 2 });
/** Width of a cup or cone picture for one or two units. */
export const sideItemW = (n: number) => (n > 1 ? 44 : 66);

// 2. Fryers: what they fried on top, one or two fryers, potatoes and chicken below
export const fryerAt = (n: number): Pt[] => (n > 1 ? [{ x: kx(295 - 45), y: 516 }, { x: kx(295 + 45), y: 516 }] : [{ x: kx(295), y: 516 }]);
export const friedAt = (n: number): Pt[] => fryerAt(n).map((p) => ({ x: p.x, y: 392 }));
export const fryerSize = (n: number) => (n > 1 ? { w: 86, h: 100, food: 68 } : { w: 122, h: 128, food: 90 });
export let POTATO_X = 252;
export let CHICKEN_X = 338;

// 3. Pizza: board and oven, dough and toppings below
export let PIZZA_PREP = { x: 468, y: 424, r: 62 };
export let DOUGH_X = 450;
export let PEPPERONI_X = 539;
export let MUSHROOM_X = 628;
/** Two ovens are one two-deck oven picture; each pizza sits on its deck's floor. */
export let OVEN_DOUBLE = { x: 608, y: 447, w: 136, h: 194 };
export const ovenAt = (n: number): Pt[] => (n > 1 ? [{ x: kx(608), y: 439 }, { x: kx(608), y: 504 }] : [{ x: kx(608), y: 436 }]);
export const ovenSize = (n: number) => (n > 1 ? { w: 136, h: 64, pizza: 52 } : { w: 126, h: 122, pizza: 76 });

// 4. Burgers: one plate centred, two side by side, three or four in a 2 x 2 grid; bun and toppings below
export let BUN_X = 745;
export let LETTUCE_X = 837;
export let TOMATO_X = 929;
export let ONION_X = 1021;
export const plateAt = (n: number): Pt[] => {
  const x = kx(883);
  if (n > 2) return [{ x: x - 84, y: 450 }, { x: x + 84, y: 450 }, { x: x - 84, y: 548 }, { x: x + 84, y: 548 }].slice(0, n);
  return n > 1 ? [{ x: x - 90, y: 516 }, { x: x + 90, y: 516 }] : [{ x, y: 516 }];
};
/** Plate art box, burger width and where its bottom bun sits, and the drop/drag area above and below the plate's centre. */
export const plateSize = (n: number) => {
  // sized so the tallest burger stays inside the burger tray (y 344..584)
  if (n > 2) return { w: 128, h: 46, burger: 78, up: 60, down: 40, burgerY: 12 };
  return n > 1 ? { w: 150, h: 60, burger: 100, up: 100, down: 46, burgerY: -6 } : { w: 200, h: 80, burger: 116, up: 110, down: 50, burgerY: -6 };
};

// 5. Grill: 2 x 2 slots, the patty tray and the trash below
export let GRILL = { x0: 1133, y0: 426, step: 92, cell: 86, cols: 2, max: 4 };
export let PATTY_BOX_X = 1136;
export let TRASH = { x: 1226, y: ROW_C_Y };

/** Spread the kitchen over the visible width `left`..`right` (never narrower than the design). */
export function layoutKitchen(left: number, right: number): void {
  span = right - left > W ? { left, f: (right - left) / W } : { left: 0, f: 1 };
  SODA = machineAt(346);
  ICE = machineAt(522);
  POTATO_X = kx(252);
  CHICKEN_X = kx(338);
  PIZZA_PREP = { x: kx(468), y: 424, r: 62 };
  DOUGH_X = kx(450);
  PEPPERONI_X = kx(539);
  MUSHROOM_X = kx(628);
  OVEN_DOUBLE = { x: kx(608), y: 447, w: 136, h: 194 };
  BUN_X = kx(745);
  LETTUCE_X = kx(837);
  TOMATO_X = kx(929);
  ONION_X = kx(1021);
  GRILL = { x0: kx(1179) - 46, y0: 426, step: 92, cell: 86, cols: 2, max: 4 };
  PATTY_BOX_X = kx(1136);
  TRASH = { x: kx(1226), y: ROW_C_Y };
}

/** Ingredient bins sit inside their station's tray. */
export const TILE = 86;
