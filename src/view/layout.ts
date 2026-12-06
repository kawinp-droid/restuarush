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

// Back row: ice cream, fryer, soda (machines) with their product below
export const ICE = { x: 76, y: 400 };
export const FRYER = { x: 214, y: 404 };
export const FRIES_READY = { x: 214, y: 540 };
export const SODA = { x: 352, y: 400 };
const PRODUCT_Y = 540;

type Pt = { x: number; y: number };
/** Where each unit of a station sits: one unit centred, two side by side (or stacked for ovens). */
export const coneAt = (n: number): Pt[] => (n > 1 ? [{ x: 48, y: PRODUCT_Y }, { x: 106, y: PRODUCT_Y }] : [{ x: 76, y: PRODUCT_Y }]);
export const cupAt = (n: number): Pt[] => (n > 1 ? [{ x: 322, y: PRODUCT_Y }, { x: 384, y: PRODUCT_Y }] : [{ x: 352, y: PRODUCT_Y }]);
/** One plate centred, two side by side, three or four in a 2 x 2 grid. */
export const plateAt = (n: number): Pt[] => {
  if (n > 2) return [{ x: 502, y: 440 }, { x: 640, y: 440 }, { x: 502, y: 566 }, { x: 640, y: 566 }].slice(0, n);
  return n > 1 ? [{ x: 494, y: 500 }, { x: 648, y: 500 }] : [{ x: 560, y: 500 }];
};
/** Two ovens are one two-deck oven picture; each pizza sits on its deck's floor. */
export const OVEN_DOUBLE = { x: 924, y: 467, w: 140, h: 199 };
export const ovenAt = (n: number): Pt[] => (n > 1 ? [{ x: 924, y: 459 }, { x: 924, y: 525 }] : [{ x: 924, y: 456 }]);
/** Plate art box, burger width and where its bottom bun sits, and the drop/drag area above and below the plate's centre. */
export const plateSize = (n: number) => {
  if (n > 2) return { w: 134, h: 50, burger: 84, up: 66, down: 48, burgerY: 12 };
  return n > 1 ? { w: 150, h: 64, burger: 104, up: 100, down: 50, burgerY: -6 } : { w: 220, h: 88, burger: 130, up: 100, down: 50, burgerY: -6 };
};
export const ovenSize = (n: number) => (n > 1 ? { w: 140, h: 66, pizza: 54 } : { w: 130, h: 126, pizza: 78 });

// Pizza board, grill 3x2 on the right
export const PIZZA_PREP = { x: 792, y: 470, r: 66 };
export const GRILL = { x0: 1036, y0: 404, step: 96, cell: 90, cols: 3, max: 6 };

// Front row: ingredient tiles
export const ROW_C_Y = 656;
export const TRASH = { x: 76, y: 656 };
export const BUN_X = 360;
export const LETTUCE_X = 468;
export const TOMATO_X = 576;
export const ONION_X = 684;
export const ROW_D_Y = 656;
export const DOUGH_X = 812;
export const PEPPERONI_X = 920;
export const MUSHROOM_X = 1028;
export const PATTY_BOX_X = 1162;

export const TILE = 96;
