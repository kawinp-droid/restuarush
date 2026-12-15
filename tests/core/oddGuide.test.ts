import { expect, test } from 'vitest';
import { plateAdd, prepAddBase, prepAddCheese, prepAddSauce, prepAddTopping } from '../../src/core/assembly';
import { getLevelSpec } from '../../src/core/levels';
import { createOrder } from '../../src/core/order';
import { createRound, type RoundState } from '../../src/core/round';
import { defaultSave, loadSave, SAVE_KEY } from '../../src/core/save';
import type { Customer } from '../../src/core/customers';
import type { OrderItem } from '../../src/core/types';
import { ODD_IDS, oddGuideStep, oddIdOf } from '../../src/core/oddGuide';
import { kitchenStats } from '../../src/core/upgrades';

const store = (v: unknown) => ({ getItem: (k: string) => (k === SAVE_KEY ? JSON.stringify(v) : null) });

function roundWith(item: OrderItem, slot = 0, level = 40, stats = kitchenStats({ plate2: 1, pizza2: 1, oven2: 1 })) {
  const s = createRound(level, stats, 7, { spec: getLevelSpec(level), scored: false });
  const c: Customer = { id: 99, type: 'critic', order: createOrder([item]), patienceMax: 30, patienceLeft: 30, tipMult: 1 };
  s.slots[slot] = c;
  return s;
}

const step = (s: RoundState, slot = 0) => oddGuideStep(s, slot);

test('oddIdOf names the five mixed dishes and nothing else', () => {
  expect(ODD_IDS).toHaveLength(5);
  expect(oddIdOf({ kind: 'burger', toppings: ['mushroom'] })).toBe('burgerMushroom');
  expect(oddIdOf({ kind: 'burger', toppings: ['pepperoni'] })).toBe('burgerPepperoni');
  expect(oddIdOf({ kind: 'burger', toppings: ['cheese'] })).toBe('burgerCheese');
  expect(oddIdOf({ kind: 'burger', toppings: ['fries'] })).toBe('burgerFries');
  expect(oddIdOf({ kind: 'pizza', toppings: ['meat'] })).toBe('pizzaMeat');
  expect(oddIdOf({ kind: 'burger', toppings: ['lettuce'] })).toBeNull();
  expect(oddIdOf({ kind: 'pizza', toppings: ['pepperoni'] })).toBeNull();
  expect(oddIdOf({ kind: 'fries' })).toBeNull();
});

test('the mushroom-burger guide walks the kitchen from the live state', () => {
  const s = roundWith({ kind: 'burger', toppings: ['lettuce', 'mushroom'] });
  expect(step(s)).toMatchObject({ allow: 'pattyBox', at: 'pattyBox', to: 'grill0' });
  s.grill.slots[0].phase = 'side1';
  expect(step(s)).toMatchObject({ allow: 'grill', at: 'grillPatty' });
  expect(step(s)?.ready?.(s)).toBe(false);
  s.grill.slots[0].phase = 'needFlip';
  expect(step(s)?.ready?.(s)).toBe(true);
  s.grill.slots[0].phase = 'done';
  expect(step(s)).toMatchObject({ allow: 'grill', to: 'plate0' });
  plateAdd(s.plates[0], 'patty');
  expect(step(s)).toMatchObject({ allow: 'bun', at: 'bun' });
  plateAdd(s.plates[0], 'bun');
  expect(step(s)).toMatchObject({ allow: 'lettuce', at: 'lettuce' });
  plateAdd(s.plates[0], 'lettuce');
  expect(step(s)).toMatchObject({ allow: 'mushroom', at: 'mushroom', to: 'plate0' });
  plateAdd(s.plates[0], 'mushroom');
  expect(step(s)).toMatchObject({ allow: 'plate', to: 'customer0' });
});

test('the fries-burger guide fries first, then puts a portion on the plate', () => {
  const s = roundWith({ kind: 'burger', toppings: ['fries'] });
  plateAdd(s.plates[0], 'patty'); plateAdd(s.plates[0], 'bun');
  expect(step(s)).toMatchObject({ allow: 'potato', at: 'potato', to: 'fryer' });
  s.fryers[0].phase = 'frying'; s.fryers[0].food = 'fries';
  expect(step(s)).toMatchObject({ allow: 'oddFries', at: 'fries' });
  expect(step(s)?.ready?.(s)).toBe(false);
  s.fryers[0].phase = 'ready'; s.fryers[0].portions = 2;
  expect(step(s)).toMatchObject({ allow: 'oddFries', to: 'plate0' });
  plateAdd(s.plates[0], 'fries');
  expect(step(s)).toMatchObject({ allow: 'plate' });
});

test('the meat-pizza guide follows dough, sauce, cheese, the grill, then the oven', () => {
  const s = roundWith({ kind: 'pizza', toppings: ['meat', 'pepperoni'] });
  const spec = s.spec.pizzaSteps;
  expect(spec).toEqual({ sauce: true, cheese: true });
  expect(step(s)).toMatchObject({ allow: 'dough', at: 'dough' });
  prepAddBase(s.pizzaPreps[0]);
  expect(step(s)).toMatchObject({ allow: 'sauce' });
  prepAddSauce(s.pizzaPreps[0], spec);
  expect(step(s)).toMatchObject({ allow: 'cheese' });
  prepAddCheese(s.pizzaPreps[0], spec);
  // the meat goes through the grill before it can be a topping
  expect(step(s)).toMatchObject({ allow: 'pattyBox' });
  s.grill.slots[0].phase = 'done';
  expect(step(s)).toMatchObject({ allow: 'meat', at: 'grillPatty', to: 'prep' });
  prepAddTopping(s.pizzaPreps[0], 'meat', spec);
  expect(step(s)).toMatchObject({ allow: 'pepperoni', at: 'pepperoni' });
  prepAddTopping(s.pizzaPreps[0], 'pepperoni', spec);
  expect(step(s)).toMatchObject({ allow: 'prep', at: 'prep', to: 'ovenFree' });
  s.ovens[0].phase = 'baking'; s.ovens[0].toppings = ['meat', 'pepperoni'];
  expect(step(s)).toMatchObject({ allow: 'pizza' });
  expect(step(s)?.ready?.(s)).toBe(false);
  s.ovens[0].phase = 'done';
  expect(step(s)).toMatchObject({ allow: 'pizza', to: 'customer0' });
});

test('the guide picks the plate already holding part of this burger, and trashes a wrong one', () => {
  const s = roundWith({ kind: 'burger', toppings: ['mushroom'] }, 2);
  plateAdd(s.plates[0], 'tomato'); // wrong plate, and the order does not want tomato
  plateAdd(s.plates[1], 'bun');
  expect(step(s, 2)).toMatchObject({ allow: 'pattyBox', at: 'pattyBox', to: 'grill0' });
  s.grill.slots[0].phase = 'done';
  expect(step(s, 2)).toMatchObject({ allow: 'grill', to: 'plate1' });
  const s2 = roundWith({ kind: 'burger', toppings: ['mushroom'] });
  plateAdd(s2.plates[0], 'tomato'); plateAdd(s2.plates[1], 'onion');
  expect(step(s2)).toMatchObject({ allow: 'plate', to: 'trash' });
});

test('a served odd dish, or no customer there, ends the guide', () => {
  const s = roundWith({ kind: 'burger', toppings: ['pepperoni'] }, 1);
  expect(step(s, 1)).not.toBeNull();
  s.slots[1]!.order.served[0] = true;
  expect(step(s, 1)).toBeNull();
  expect(step(s, 3)).toBeNull();
  const normal = roundWith({ kind: 'burger', toppings: ['lettuce'] });
  expect(step(normal)).toBeNull();
});

test('oddSeen starts empty, survives a round trip, and drops junk', () => {
  expect(defaultSave().oddSeen).toEqual([]);
  const saved = loadSave(store({ ...defaultSave(), oddSeen: ['burgerFries', 'bogus', 'burgerFries', 7] }));
  expect(saved.oddSeen).toEqual(['burgerFries']);
  const old = loadSave(store({ version: 2, coins: 5, stars: { 15: 1 } }));
  expect(old.oddSeen).toEqual([]);
});
