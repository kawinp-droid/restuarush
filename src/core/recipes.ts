import type { LevelSpec } from './levels';
import type { MenuId } from './types';

/** One line of the pause screen's menu (v0.7.0): what goes into `dish`, in the order it is made. */
export interface ShopRecipe { dish: MenuId; items: string[] }

/**
 * The main shop's menu at a level, as the pause screen lists it: the burger is a bun, a grilled patty
 * and the vegetables the customer asks for; a pizza is the dough (plus sauce and cheese where the
 * level needs them), its toppings, then the oven; the rest come out of their machines.
 */
export function shopRecipes(spec: Pick<LevelSpec, 'menu' | 'pizzaSteps'>): ShopRecipe[] {
  return spec.menu.map((dish) => {
    switch (dish) {
      case 'burger': return { dish, items: ['bun', 'patty', 'lettuce', 'tomato', 'onion'] };
      case 'pizza': return {
        dish,
        items: ['dough', ...(spec.pizzaSteps.sauce ? ['sauce'] : []), ...(spec.pizzaSteps.cheese ? ['cheese'] : []), 'pepperoni', 'mushroom', 'oven'],
      };
      case 'fries': return { dish, items: ['fryer'] };
      case 'soda': return { dish, items: ['soda_machine'] };
      case 'icecream': return { dish, items: ['icecream_machine'] };
      case 'chicken': return { dish, items: ['chicken_raw', 'fryer'] };
    }
  });
}
