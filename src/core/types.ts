export type Topping = 'lettuce' | 'tomato' | 'onion';
export type PizzaTopping = 'pepperoni' | 'mushroom';
export type MenuId = 'burger' | 'fries' | 'soda' | 'pizza' | 'icecream' | 'chicken';
/** What a fryer can fry. */
export type FryFood = 'fries' | 'chicken';

/** Burger toppings are always sorted alphabetically with no duplicates. */
export type OrderItem =
  | { kind: 'burger'; toppings: Topping[] }
  | { kind: 'fries' }
  | { kind: 'soda' }
  | { kind: 'pizza'; topping: PizzaTopping | null }
  | { kind: 'icecream'; scoops: 1 | 2 | 3 }
  | { kind: 'chicken' };

export type CustomerType = 'normal' | 'impatient' | 'bigOrder';

export interface KitchenStats {
  grillCookSec: number;
  grillSlots: number;
  grillBurnSec: number;
  fryerSec: number;
  chickenSec: number;
  fryerPortions: number;
  fryers: number;
  /** Pizza boards to prepare pizzas on, each its own prep. */
  pizzaBoards: number;
  sodaFillSec: number;
  ovenBakeSec: number;
  ovenBurnSec: number;
  patienceMult: number;
  tipMult: number;
  customerSlots: number;
  plates: number;
  sodaCups: number;
  ovens: number;
  iceMachines: number;
  /** Length of an open-shop (endless) round. */
  openSec: number;
}

export type Stars = 0 | 1 | 2 | 3;
