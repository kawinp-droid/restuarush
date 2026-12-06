import { describe, expect, test } from 'vitest';
import {
  createFryer, createGrill, fryerStart, fryerTakePortion, fryerTick,
  grillFlip, grillPlace, grillPlaceAt, grillTake, grillTick, grillTrash,
} from '../../src/core/stations';
import { baseStats, run } from './helpers';

describe('grill', () => {
  test('patty cooks side 1 then waits for flip', () => {
    const g = createGrill(2);
    expect(grillPlace(g)).toBe(0);
    run(39, 0.1, (dt) => grillTick(g, dt, baseStats));
    expect(g.slots[0].phase).toBe('side1');
    grillTick(g, 0.1, baseStats);
    expect(g.slots[0].phase).toBe('needFlip');
  });

  test('unflipped patty burns after burn time', () => {
    const g = createGrill(2);
    grillPlace(g);
    grillTick(g, 4, baseStats);
    grillTick(g, 4.9, baseStats);
    expect(g.slots[0].phase).toBe('needFlip');
    grillTick(g, 0.2, baseStats);
    expect(g.slots[0].phase).toBe('burnt');
    expect(grillTrash(g, 0)).toBe(true);
    expect(g.slots[0].phase).toBe('empty');
  });

  test('flip path reaches done, then burns', () => {
    const g = createGrill(2);
    grillPlace(g);
    grillTick(g, 4, baseStats);
    expect(grillFlip(g, 0)).toBe(true);
    expect(g.slots[0].phase).toBe('side2');
    grillTick(g, 4, baseStats);
    expect(g.slots[0].phase).toBe('done');
    grillTick(g, 5.1, baseStats);
    expect(g.slots[0].phase).toBe('burnt');
  });

  test('leftover dt carries into the next phase', () => {
    const g = createGrill(2);
    grillPlace(g);
    grillTick(g, 10, baseStats);
    expect(g.slots[0]).toEqual({ phase: 'burnt', t: 1 });
  });

  test('take only works when done', () => {
    const g = createGrill(2);
    grillPlace(g);
    grillTick(g, 4, baseStats);
    grillFlip(g, 0);
    expect(grillTake(g, 0)).toBe(false);
    grillTick(g, 4, baseStats);
    expect(grillTake(g, 0)).toBe(true);
    expect(g.slots[0].phase).toBe('empty');
  });

  test('repeated taps are no-ops', () => {
    const g = createGrill(2);
    grillPlace(g);
    grillPlace(g);
    const before = JSON.stringify(g);
    expect(grillPlace(g)).toBe(-1);
    expect(grillFlip(g, 0)).toBe(false); // side1, not ready
    expect(grillFlip(g, 5)).toBe(false); // out of range
    expect(grillTrash(g, 1)).toBe(false);
    expect(JSON.stringify(g)).toBe(before);
    expect(grillFlip(createGrill(2), 0)).toBe(false); // empty
  });

  test('grill uses the first free slot', () => {
    const g = createGrill(3);
    grillPlace(g);
    grillPlace(g);
    grillTick(g, 4, baseStats);
    grillFlip(g, 0);
    grillTick(g, 4, baseStats);
    grillTake(g, 0);
    expect(grillPlace(g)).toBe(0);
  });
});

describe('fryer', () => {
  test('fries after fryerSec with stats portions; never burn', () => {
    const f = createFryer();
    expect(fryerStart(f, 'fries')).toBe(true);
    expect(fryerStart(f, 'chicken')).toBe(false);
    fryerTick(f, 4.9, baseStats);
    expect(f.phase).toBe('frying');
    fryerTick(f, 0.2, baseStats);
    expect(f).toMatchObject({ phase: 'ready', portions: 2 });
    fryerTick(f, 100, baseStats);
    expect(f.phase).toBe('ready');
  });

  test('taking portions empties the fryer', () => {
    const f = createFryer();
    expect(fryerTakePortion(f)).toBe(false);
    fryerStart(f, 'fries');
    fryerTick(f, 5, baseStats);
    expect(fryerTakePortion(f)).toBe(true);
    expect(fryerTakePortion(f)).toBe(true);
    expect(f.phase).toBe('empty');
    expect(fryerTakePortion(f)).toBe(false);
  });

  test('chicken takes chickenSec and the fryer remembers what it fried', () => {
    const f = createFryer();
    expect(fryerStart(f, 'chicken')).toBe(true);
    fryerTick(f, 7.9, baseStats);
    expect(f.phase).toBe('frying');
    fryerTick(f, 0.2, baseStats);
    expect(f).toMatchObject({ phase: 'ready', food: 'chicken', portions: 2 });
  });
});

import {
  createIceCream, createOven, createSoda, iceAddScoop, iceMachinePress, sodaPress, iceHoldEnd, iceHoldStart, iceTake, iceTick,
  ovenInsert, ovenTake, ovenTick, ovenTrash, sodaStart, sodaTake, sodaTick,
} from '../../src/core/stations';
import { createPizzaPrep, prepAddBase, prepAddCheese, prepAddSauce, prepAddTopping } from '../../src/core/assembly';
import { prepRest, prepTake } from '../../src/core/stations';

describe('soda', () => {
  test('fills in sodaFillSec, one cup at a time', () => {
    const s = createSoda();
    expect(sodaTake(s)).toBe(false);
    expect(sodaStart(s)).toBe(true);
    expect(sodaStart(s)).toBe(false);
    sodaTick(s, 2.9, baseStats);
    expect(s.phase).toBe('filling');
    sodaTick(s, 0.2, baseStats);
    expect(s.phase).toBe('full');
    expect(sodaTake(s)).toBe(true);
    expect(s.phase).toBe('empty');
  });
});

describe('pizza', () => {
  test('toppings need a base first; each topping goes on once, kept sorted', () => {
    const p = createPizzaPrep();
    expect(prepAddTopping(p, 'mushroom')).toBe(false);
    expect(prepAddBase(p)).toBe(true);
    expect(prepAddBase(p)).toBe(false);
    expect(prepAddTopping(p, 'pepperoni')).toBe(true);
    expect(prepAddTopping(p, 'mushroom')).toBe(true);
    expect(prepAddTopping(p, 'pepperoni')).toBe(false);
    expect(p.toppings).toEqual(['mushroom', 'pepperoni']);
  });

  test('a done pizza rests on an empty board and stops burning', () => {
    const o = createOven();
    const p = createPizzaPrep();
    prepAddBase(p);
    prepAddTopping(p, 'mushroom');
    ovenInsert(o, p);
    expect(prepRest(p, o)).toBe(false); // still baking
    ovenTick(o, 6, baseStats);
    expect(prepRest(p, o)).toBe(true);
    expect(o.phase).toBe('empty');
    expect(p).toMatchObject({ hasBase: true, baked: true, toppings: ['mushroom'] });
    expect(prepTake(p)).toEqual({ kind: 'pizza', toppings: ['mushroom'] });
    expect(p).toEqual(createPizzaPrep());
  });

  test('a resting pizza blocks new dough and toppings, and cannot go back in the oven', () => {
    const o = createOven();
    const p = createPizzaPrep();
    prepAddBase(p);
    ovenInsert(o, p);
    ovenTick(o, 6, baseStats);
    prepRest(p, o);
    expect(prepAddBase(p)).toBe(false);
    expect(prepAddTopping(p, 'pepperoni')).toBe(false);
    expect(ovenInsert(o, p)).toBe(false);
    expect(prepTake(createPizzaPrep())).toBeNull(); // nothing baked to take
  });

  test('resting needs an empty board', () => {
    const o = createOven();
    const a = createPizzaPrep();
    prepAddBase(a);
    ovenInsert(o, a);
    ovenTick(o, 6, baseStats);
    const busy = createPizzaPrep();
    prepAddBase(busy);
    expect(prepRest(busy, o)).toBe(false);
    expect(o.phase).toBe('done');
  });

  test('oven bakes then burns', () => {
    const o = createOven();
    const p = createPizzaPrep();
    expect(ovenInsert(o, p)).toBe(false); // no base
    prepAddBase(p);
    prepAddTopping(p, 'pepperoni');
    expect(ovenInsert(o, p)).toBe(true);
    expect(p).toEqual(createPizzaPrep());
    expect(ovenTake(o)).toBeNull();
    ovenTick(o, 6, baseStats);
    expect(o.phase).toBe('done');
    ovenTick(o, 6, baseStats);
    expect(o.phase).toBe('burnt');
    expect(ovenTake(o)).toBeNull();
    expect(ovenTrash(o)).toBe(true);
    expect(o.phase).toBe('empty');
  });

  test('taking a done pizza returns the item and empties the oven', () => {
    const o = createOven();
    const p = createPizzaPrep();
    prepAddBase(p);
    ovenInsert(o, p);
    ovenTick(o, 6, baseStats);
    expect(ovenTake(o)).toEqual({ kind: 'pizza', toppings: [] });
    expect(o.phase).toBe('empty');
  });

  test('oven refuses a second pizza while busy', () => {
    const o = createOven();
    const p = createPizzaPrep();
    prepAddBase(p);
    ovenInsert(o, p);
    prepAddBase(p);
    expect(ovenInsert(o, p)).toBe(false);
    expect(p.hasBase).toBe(true);
  });
});

describe('ice cream', () => {
  const hold = (sec: number) => {
    const m = createIceCream();
    expect(iceHoldStart(m)).toBe(true);
    for (let t = 0; t < sec - 1e-9; t += 0.1) iceTick(m, 0.1);
    iceHoldEnd(m);
    return m;
  };
  test('scoops = 1 + floor(hold / 0.6), max 3', () => {
    expect(hold(0.5).cone).toBe(1);
    expect(hold(0.7).cone).toBe(2);
    expect(hold(1.3).cone).toBe(3);
    expect(hold(5).cone).toBe(3);
  });
  test('cannot start while a cone is waiting; take resets', () => {
    const m = hold(0.7);
    expect(iceHoldStart(m)).toBe(false);
    expect(iceTake(m)).toEqual({ kind: 'icecream', scoops: 2 });
    expect(m.cone).toBe(0);
    expect(iceTake(m)).toBeNull();
  });
  test('tapping the machine with a cone waiting adds a scoop, up to 3', () => {
    const m = hold(0.2);
    expect(m.cone).toBe(1);
    expect(iceAddScoop(m)).toBe(true);
    expect(m.cone).toBe(2);
    expect(iceAddScoop(m)).toBe(true);
    expect(m.cone).toBe(3);
    expect(iceAddScoop(m)).toBe(false);
    expect(m.cone).toBe(3);
  });
  test('no scoop to add onto without a cone', () => {
    expect(iceAddScoop(createIceCream())).toBe(false);
  });
  test('releasing without holding does nothing', () => {
    const m = createIceCream();
    iceHoldEnd(m);
    expect(m.cone).toBe(0);
  });
});

describe('pressing a machine with two units', () => {
  test('ice: starts the first empty unit, else adds a scoop to a waiting cone', () => {
    const ices = [createIceCream(), createIceCream()];
    expect(iceMachinePress(ices)).toBe(0);
    expect(ices[0].holding).toBe(true);
    expect(iceMachinePress(ices)).toBe(-1); // one finger at a time
    iceHoldEnd(ices[0]);
    expect(iceMachinePress(ices)).toBe(1);
    iceHoldEnd(ices[1]);
    expect(iceMachinePress(ices)).toBe(0);
    expect(ices[0].cone).toBe(2);
    ices[0].cone = 3;
    expect(iceMachinePress(ices)).toBe(1);
    ices[1].cone = 3;
    expect(iceMachinePress(ices)).toBe(-1);
  });
  test('soda: fills the first empty cup', () => {
    const sodas = [createSoda(), createSoda()];
    expect(sodaPress(sodas)).toBe(0);
    expect(sodaPress(sodas)).toBe(1);
    expect(sodaPress(sodas)).toBe(-1);
  });
});

test('a patty dropped on a grill spot cooks there, or on the first free spot when it is taken', () => {
  const g = createGrill(3);
  expect(grillPlaceAt(g, 2)).toBe(2);
  expect(g.slots[2].phase).toBe('side1');
  expect(grillPlaceAt(g, 2)).toBe(0);
  expect(grillPlaceAt(g, 9)).toBe(1);
  expect(grillPlaceAt(g, 0)).toBe(-1);
});

describe('fresh-dough pizza steps', () => {
  const SAUCE = { sauce: true, cheese: false };
  const BOTH = { sauce: true, cheese: true };
  test('below level 30 a pizza needs only dough', () => {
    const p = createPizzaPrep();
    prepAddBase(p);
    expect(prepAddSauce(p, { sauce: false, cheese: false })).toBe(false); // no sauce step yet
    expect(ovenInsert(createOven(), p)).toBe(true);
  });
  test('from level 30 sauce goes on before toppings and the oven', () => {
    const p = createPizzaPrep();
    expect(prepAddSauce(p, SAUCE)).toBe(false); // no dough
    prepAddBase(p);
    expect(prepAddTopping(p, 'pepperoni', SAUCE)).toBe(false);
    expect(ovenInsert(createOven(), p, SAUCE)).toBe(false);
    expect(prepAddSauce(p, SAUCE)).toBe(true);
    expect(prepAddSauce(p, SAUCE)).toBe(false);
    expect(prepAddTopping(p, 'pepperoni', SAUCE)).toBe(true);
    expect(ovenInsert(createOven(), p, SAUCE)).toBe(true);
  });
  test('from level 35 cheese comes after sauce and before toppings', () => {
    const p = createPizzaPrep();
    prepAddBase(p);
    expect(prepAddCheese(p, BOTH)).toBe(false); // sauce first
    prepAddSauce(p, BOTH);
    expect(prepAddTopping(p, 'mushroom', BOTH)).toBe(false); // cheese first
    expect(ovenInsert(createOven(), p, BOTH)).toBe(false);
    expect(prepAddCheese(p, BOTH)).toBe(true);
    expect(prepAddCheese(p, BOTH)).toBe(false);
    expect(prepAddTopping(p, 'mushroom', BOTH)).toBe(true);
    expect(prepAddSauce(p, BOTH)).toBe(false); // too late for sauce
    expect(ovenInsert(createOven(), p, BOTH)).toBe(true);
  });
});
