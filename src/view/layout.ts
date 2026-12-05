/** Fixed coordinates in the 720x1280 logical canvas. Phase 2 zones are reserved so nothing moves later. */
export const W = 720;
export const H = 1280;
export const HUD_H = 90;

export const BUBBLE_TOP = 110;
export const CUSTOMER_Y = 380; // body center
export const COUNTER_Y = 470;  // top edge of the counter strip
export const KITCHEN_Y = 500;

export function customerXs(n: number): number[] {
  return n >= 4 ? [96, 272, 448, 624] : [140, 360, 580];
}
export const CUSTOMER_HIT_W = 168;

// Row A: grill 2x2, fryer, soda, ice cream
export const GRILL = { x0: 96, y0: 580, step: 124, cell: 112 };
export const FRYER = { x: 370, y: 590 };
export const FRIES_READY = { x: 370, y: 720 };
export const SODA = { x: 515, y: 590 };
export const SODA_CUP = { x: 515, y: 720 };
export const ICE = { x: 648, y: 590 };
export const CONE = { x: 648, y: 724 };

// Row B: burger plate, pizza prep, oven
export const PLATE = { x: 190, y: 935 };
export const PIZZA_PREP = { x: 440, y: 900 };
export const OVEN = { x: 610, y: 890 };

// Row C: burger ingredients + trash
export const ROW_C_Y = 1065;
export const PATTY_BOX_X = 76;
export const BUN_X = 196;
export const LETTUCE_X = 316;
export const TOMATO_X = 436;
export const ONION_X = 556;
export const TRASH = { x: 660, y: 1065 };

// Row D: pizza ingredients
export const ROW_D_Y = 1195;
export const DOUGH_X = 420;
export const PEPPERONI_X = 540;
export const MUSHROOM_X = 660;

export const TILE = 104;
