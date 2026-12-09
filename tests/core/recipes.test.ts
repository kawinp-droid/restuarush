import { describe, expect, it } from 'vitest';
import { getLevelSpec } from '../../src/core/levels';
import { shopRecipes } from '../../src/core/recipes';

describe('main shop pause menu (v0.7.0)', () => {
  it('level 1: just the burger, bun + grilled patty + the vegetables asked for', () => {
    expect(shopRecipes(getLevelSpec(1))).toEqual([{ dish: 'burger', items: ['bun', 'patty', 'lettuce', 'tomato', 'onion'] }]);
  });
  it('one row per item on the level menu, in menu order', () => {
    const spec = getLevelSpec(30);
    expect(shopRecipes(spec).map((r) => r.dish)).toEqual(spec.menu);
  });
  it('pizza shows the dough steps the level asks for, then the toppings and the oven', () => {
    const plain = { ...getLevelSpec(30), menu: ['pizza' as const], pizzaSteps: { sauce: false, cheese: false } };
    expect(shopRecipes(plain)[0].items).toEqual(['dough', 'pepperoni', 'mushroom', 'oven']);
    const full = { ...plain, pizzaSteps: { sauce: true, cheese: true } };
    expect(shopRecipes(full)[0].items).toEqual(['dough', 'sauce', 'cheese', 'pepperoni', 'mushroom', 'oven']);
  });
  it('fries, soda, ice cream and chicken come from their machines', () => {
    const spec = { ...getLevelSpec(30), menu: ['fries', 'soda', 'icecream', 'chicken'] as const };
    expect(shopRecipes({ ...spec, menu: [...spec.menu] }).map((r) => r.items)).toEqual([['fryer'], ['soda_machine'], ['icecream_machine'], ['chicken_raw', 'fryer']]);
  });
});
