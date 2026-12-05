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
export const CONE = { x: 76, y: 540 };
export const FRYER = { x: 214, y: 404 };
export const FRIES_READY = { x: 214, y: 540 };
export const SODA = { x: 352, y: 400 };
export const SODA_CUP = { x: 352, y: 540 };

// Burger plate, pizza board + oven, grill 2x2 on the right
export const PLATE = { x: 560, y: 500 };
export const PIZZA_PREP = { x: 790, y: 470 };
export const OVEN = { x: 962, y: 456 };
export const GRILL = { x0: 1104, y0: 398, step: 116, cell: 108 };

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
