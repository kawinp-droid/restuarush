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
export let SODA = { x: 64, y: 404 };
export let ICE = { x: 64, y: 584 };
const besideMachine = (n: number, y: number): Pt[] => (n > 1 ? [{ x: kx(136), y }, { x: kx(174), y }] : [{ x: kx(152), y }]);
export const cupAt = (n: number): Pt[] => besideMachine(n, 440);
export const coneAt = (n: number): Pt[] => besideMachine(n, 612);
/** Width of a cup or cone picture for one or two units. */
export const sideItemW = (n: number) => (n > 1 ? 44 : 66);

// 2. Fryers: what they fried on top, one or two fryers, potatoes, chicken and the trash below
export const fryerAt = (n: number): Pt[] => (n > 1 ? [{ x: kx(317 - 56), y: 520 }, { x: kx(317 + 56), y: 520 }] : [{ x: kx(317), y: 520 }]);
export const friedAt = (n: number): Pt[] => fryerAt(n).map((p) => ({ x: p.x, y: 392 }));
export const fryerSize = (n: number) => (n > 1 ? { w: 104, h: 116, food: 78 } : { w: 130, h: 136, food: 96 });
export let POTATO_X = 245;
export let CHICKEN_X = 317;
export let TRASH = { x: 389, y: ROW_C_Y };

// 3. Pizza: board and oven, dough and toppings below
export let PIZZA_PREP = { x: 512, y: 424, r: 62 };
export let DOUGH_X = 494;
export let PEPPERONI_X = 583;
export let MUSHROOM_X = 672;
/** Two ovens are one two-deck oven picture; each pizza sits on its deck's floor. */
export let OVEN_DOUBLE = { x: 652, y: 447, w: 136, h: 194 };
export const ovenAt = (n: number): Pt[] => (n > 1 ? [{ x: kx(652), y: 439 }, { x: kx(652), y: 504 }] : [{ x: kx(652), y: 436 }]);
export const ovenSize = (n: number) => (n > 1 ? { w: 136, h: 64, pizza: 52 } : { w: 126, h: 122, pizza: 76 });

// 4. Burgers: one plate centred, two side by side, three or four in a 2 x 2 grid; bun and toppings below
export let BUN_X = 774;
export let LETTUCE_X = 858;
export let TOMATO_X = 942;
export let ONION_X = 1026;
export const plateAt = (n: number): Pt[] => {
  const x = kx(905);
  if (n > 2) return [{ x: x - 69, y: 430 }, { x: x + 69, y: 430 }, { x: x - 69, y: 552 }, { x: x + 69, y: 552 }].slice(0, n);
  return n > 1 ? [{ x: x - 77, y: 500 }, { x: x + 77, y: 500 }] : [{ x, y: 500 }];
};
/** Plate art box, burger width and where its bottom bun sits, and the drop/drag area above and below the plate's centre. */
export const plateSize = (n: number) => {
  if (n > 2) return { w: 134, h: 50, burger: 84, up: 66, down: 48, burgerY: 12 };
  return n > 1 ? { w: 150, h: 64, burger: 104, up: 100, down: 50, burgerY: -6 } : { w: 220, h: 88, burger: 130, up: 100, down: 50, burgerY: -6 };
};

// 5. Grill: 2 x 2 slots, the patty tray below
export let GRILL = { x0: 1133, y0: 426, step: 92, cell: 86, cols: 2, max: 4 };
export let PATTY_BOX_X = 1179;

/** Spread the kitchen over the visible width `left`..`right` (never narrower than the design). */
export function layoutKitchen(left: number, right: number): void {
  span = right - left > W ? { left, f: (right - left) / W } : { left: 0, f: 1 };
  SODA = { x: kx(64), y: 404 };
  ICE = { x: kx(64), y: 584 };
  POTATO_X = kx(245);
  CHICKEN_X = kx(317);
  TRASH = { x: kx(389), y: ROW_C_Y };
  PIZZA_PREP = { x: kx(512), y: 424, r: 62 };
  DOUGH_X = kx(494);
  PEPPERONI_X = kx(583);
  MUSHROOM_X = kx(672);
  OVEN_DOUBLE = { x: kx(652), y: 447, w: 136, h: 194 };
  BUN_X = kx(774);
  LETTUCE_X = kx(858);
  TOMATO_X = kx(942);
  ONION_X = kx(1026);
  GRILL = { x0: kx(1179) - 46, y0: 426, step: 92, cell: 86, cols: 2, max: 4 };
  PATTY_BOX_X = kx(1179);
}

/** Ingredient bins sit inside their station's tray. */
export const TILE = 86;
