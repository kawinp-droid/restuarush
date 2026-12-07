/** What goes on an ordinary burger. */
export type VegTopping = 'lettuce' | 'tomato' | 'onion';
/** Taken from another station onto a burger: only the secret critic orders these. */
export type OddTopping = 'cheese' | 'mushroom' | 'pepperoni' | 'fries';
export type Topping = VegTopping | OddTopping;
/** `meat`: a grilled patty from the grill, for the critic's pizza. */
export type PizzaTopping = 'pepperoni' | 'mushroom' | 'meat';
/** Which fresh-dough steps every pizza needs at a level. */
export interface PizzaSteps { sauce: boolean; cheese: boolean }
export const NO_PIZZA_STEPS: PizzaSteps = { sauce: false, cheese: false };

export type MenuId = 'burger' | 'fries' | 'soda' | 'pizza' | 'icecream' | 'chicken';
/** What a fryer can fry. */
export type FryFood = 'fries' | 'chicken';

/** Burger toppings are always sorted alphabetically with no duplicates. */
export type OrderItem =
  | { kind: 'burger'; toppings: Topping[] }
  | { kind: 'fries' }
  | { kind: 'soda' }
  /** Pizza toppings are sorted alphabetically with no duplicates, like burger toppings. */
  | { kind: 'pizza'; toppings: PizzaTopping[] }
  | { kind: 'icecream'; scoops: 1 | 2 | 3 }
  | { kind: 'chicken' };

export type CustomerType = 'normal' | 'impatient' | 'bigOrder' | 'critic';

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
  /** Time between customers is multiplied by this (shop lamps make it smaller). */
  spawnMult: number;
  /** Extra chance a customer is a VIP, once VIPs come at all (neon signs). */
  vipBonus: number;
  /** Share of the combo kept when a customer walks out (counter decor). */
  comboKeep: number;
  /** Secret recipe level per menu: each level sells that dish for a coin more. */
  recipe: Partial<Record<MenuId, number>>;
}

export type Stars = 0 | 1 | 2 | 3;
