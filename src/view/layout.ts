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

// 1. Drinks (top) and ice cream (bottom): machine on the left, what it makes beside it
export const SODA = { x: 64, y: 404 };
export const ICE = { x: 64, y: 584 };
type Pt = { x: number; y: number };
const besideMachine = (n: number, y: number): Pt[] => (n > 1 ? [{ x: 136, y }, { x: 174, y }] : [{ x: 152, y }]);
export const cupAt = (n: number): Pt[] => besideMachine(n, 440);
export const coneAt = (n: number): Pt[] => besideMachine(n, 612);
/** Width of a cup or cone picture for one or two units. */
export const sideItemW = (n: number) => (n > 1 ? 44 : 66);

// 2. Fryers: what they fried on top, one or two fryers, potatoes, chicken and the trash below
const FRY_X = 317;
export const fryerAt = (n: number): Pt[] => (n > 1 ? [{ x: FRY_X - 56, y: 520 }, { x: FRY_X + 56, y: 520 }] : [{ x: FRY_X, y: 520 }]);
export const friedAt = (n: number): Pt[] => fryerAt(n).map((p) => ({ x: p.x, y: 392 }));
export const fryerSize = (n: number) => (n > 1 ? { w: 104, h: 116, food: 78 } : { w: 130, h: 136, food: 96 });
export const POTATO_X = 245;
export const CHICKEN_X = 317;
export const TRASH = { x: 389, y: ROW_C_Y };

// 3. Pizza: board and oven, dough and toppings below
export const PIZZA_PREP = { x: 512, y: 424, r: 62 };
export const DOUGH_X = 494;
export const PEPPERONI_X = 583;
export const MUSHROOM_X = 672;
const OVEN_X = 652;
/** Two ovens are one two-deck oven picture; each pizza sits on its deck's floor. */
export const OVEN_DOUBLE = { x: OVEN_X, y: 447, w: 136, h: 194 };
export const ovenAt = (n: number): Pt[] => (n > 1 ? [{ x: OVEN_X, y: 439 }, { x: OVEN_X, y: 504 }] : [{ x: OVEN_X, y: 436 }]);
export const ovenSize = (n: number) => (n > 1 ? { w: 136, h: 64, pizza: 52 } : { w: 126, h: 122, pizza: 76 });

// 4. Burgers: one plate centred, two side by side, three or four in a 2 x 2 grid; bun and toppings below
export const BUN_X = 774;
export const LETTUCE_X = 858;
export const TOMATO_X = 942;
export const ONION_X = 1026;
const BURGER_X = 905;
export const plateAt = (n: number): Pt[] => {
  if (n > 2) return [{ x: BURGER_X - 69, y: 430 }, { x: BURGER_X + 69, y: 430 }, { x: BURGER_X - 69, y: 552 }, { x: BURGER_X + 69, y: 552 }].slice(0, n);
  return n > 1 ? [{ x: BURGER_X - 77, y: 500 }, { x: BURGER_X + 77, y: 500 }] : [{ x: BURGER_X, y: 500 }];
};
/** Plate art box, burger width and where its bottom bun sits, and the drop/drag area above and below the plate's centre. */
export const plateSize = (n: number) => {
  if (n > 2) return { w: 134, h: 50, burger: 84, up: 66, down: 48, burgerY: 12 };
  return n > 1 ? { w: 150, h: 64, burger: 104, up: 100, down: 50, burgerY: -6 } : { w: 220, h: 88, burger: 130, up: 100, down: 50, burgerY: -6 };
};

// 5. Grill: 2 x 2 slots, the patty tray below
export const GRILL = { x0: 1133, y0: 426, step: 92, cell: 86, cols: 2, max: 4 };
export const PATTY_BOX_X = 1179;

/** Ingredient bins sit inside their station's tray. */
export const TILE = 86;
