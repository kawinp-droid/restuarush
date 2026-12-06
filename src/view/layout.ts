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
export const ROW_C_Y = 656; // raw ingredient tiles
export const ROW_D_Y = ROW_C_Y;

// 1. Drinks (top) and ice cream (bottom): machine on the left, what it makes beside it
export const SODA = { x: 68, y: 404 };
export const ICE = { x: 68, y: 584 };
type Pt = { x: number; y: number };
const besideMachine = (n: number, y: number): Pt[] => (n > 1 ? [{ x: 142, y }, { x: 184, y }] : [{ x: 160, y }]);
export const cupAt = (n: number): Pt[] => besideMachine(n, 440);
export const coneAt = (n: number): Pt[] => besideMachine(n, 612);
/** Width of a cup or cone picture for one or two units. */
export const sideItemW = (n: number) => (n > 1 ? 50 : 74);

// 2. Fryer: fries ready on top, the fryer, the trash below
export const FRIES_READY = { x: 268, y: 390 };
export const FRYER = { x: 268, y: 518 };
export const TRASH = { x: 268, y: ROW_C_Y };

// 3. Pizza: board and oven, dough and toppings below
export const PIZZA_PREP = { x: 410, y: 424, r: 62 };
export const DOUGH_X = 388;
export const PEPPERONI_X = 490;
export const MUSHROOM_X = 592;
/** Two ovens are one two-deck oven picture; each pizza sits on its deck's floor. */
export const OVEN_DOUBLE = { x: 562, y: 447, w: 140, h: 199 };
export const ovenAt = (n: number): Pt[] => (n > 1 ? [{ x: 562, y: 439 }, { x: 562, y: 505 }] : [{ x: 562, y: 436 }]);
export const ovenSize = (n: number) => (n > 1 ? { w: 140, h: 66, pizza: 54 } : { w: 130, h: 126, pizza: 78 });

// 4. Burgers: one plate centred, two side by side, three or four in a 2 x 2 grid; bun and toppings below
export const BUN_X = 692;
export const LETTUCE_X = 796;
export const TOMATO_X = 900;
export const ONION_X = 1004;
const BURGER_X = 848;
export const plateAt = (n: number): Pt[] => {
  if (n > 2) return [{ x: BURGER_X - 69, y: 440 }, { x: BURGER_X + 69, y: 440 }, { x: BURGER_X - 69, y: 566 }, { x: BURGER_X + 69, y: 566 }].slice(0, n);
  return n > 1 ? [{ x: BURGER_X - 77, y: 500 }, { x: BURGER_X + 77, y: 500 }] : [{ x: BURGER_X, y: 500 }];
};
/** Plate art box, burger width and where its bottom bun sits, and the drop/drag area above and below the plate's centre. */
export const plateSize = (n: number) => {
  if (n > 2) return { w: 134, h: 50, burger: 84, up: 66, down: 48, burgerY: 12 };
  return n > 1 ? { w: 150, h: 64, burger: 104, up: 100, down: 50, burgerY: -6 } : { w: 220, h: 88, burger: 130, up: 100, down: 50, burgerY: -6 };
};

// 5. Grill: 2 x 2 slots, the patty box below
export const GRILL = { x0: 1124, y0: 426, step: 92, cell: 86, cols: 2, max: 4 };
export const PATTY_BOX_X = 1171;

/** Ingredient bins sit inside their station's tray. */
export const TILE = 86;
