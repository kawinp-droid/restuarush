import { COMBO_MAX_BONUS_STEPS, COMBO_STEP, PRICES, STAR_RATIOS, TIP_RATE } from './config';
import type { OrderItem, PizzaSteps, Stars } from './types';

export function itemPrice(item: OrderItem): number {
  switch (item.kind) {
    case 'burger':
      return PRICES.burger + PRICES.burgerTopping * item.toppings.length;
    case 'fries':
      return PRICES.fries;
    case 'soda':
      return PRICES.soda;
    case 'pizza':
      return PRICES.pizza + PRICES.pizzaTopping * item.toppings.length;
    case 'chicken':
      return PRICES.chicken;
    case 'icecream':
      return PRICES.icecreamPerScoop * item.scoops;
  }
}

/** What sauce and cheese add to a pizza's price at a level that needs them. */
export function pizzaExtra(steps: PizzaSteps): number {
  return (steps.sauce ? PRICES.pizzaSauce : 0) + (steps.cheese ? PRICES.pizzaCheese : 0);
}

export function tipFor(basePrice: number, patienceFraction: number, tipMult: number): number {
  return Math.round(basePrice * TIP_RATE * patienceFraction * tipMult);
}

/** `combo` = streak length including this customer. */
export function comboMultiplier(combo: number): number {
  return 1 + COMBO_STEP * Math.min(Math.max(combo - 1, 0), COMBO_MAX_BONUS_STEPS);
}

/** `bonus` adds coins to an item's price (secret recipes), before the tip. */
export function customerPayout(
  items: OrderItem[], patienceFraction: number, combo: number, tipMult: number, bonus: (it: OrderItem) => number = () => 0,
): number {
  const base = items.reduce((sum, it) => sum + itemPrice(it) + bonus(it), 0);
  return Math.round((base + tipFor(base, patienceFraction, tipMult)) * comboMultiplier(combo));
}

export function starsFor(coins: number, target: number): Stars {
  let stars: Stars = 0;
  STAR_RATIOS.forEach((r, i) => {
    if (coins >= target * r) stars = (i + 1) as Stars;
  });
  return stars;
}
