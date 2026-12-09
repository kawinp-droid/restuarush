import { describe, expect, it } from 'vitest';
import { COMPONENTS, COURSES, DISHES, component, dishFor, roundChefs, type ChefId } from '../../../src/core/contest/menu';
import { createRng } from '../../../src/core/rng';

const SIZE = { appetizer: 3, main: 5, dessert: 4 } as const;
const CHEFS: ChefId[] = ['fr', 'jp', 'th'];

describe('contest menu', () => {
  it('every dish has 3/5/4 components by course', () => {
    expect(DISHES).toHaveLength(9);
    for (const d of DISHES) expect(d.recipe).toHaveLength(SIZE[d.course]);
  });

  it('every recipe component exists', () => {
    for (const d of DISHES) for (const c of d.recipe) expect(() => component(c)).not.toThrow();
  });

  it('each chef has one dish per course', () => {
    for (const chef of CHEFS) for (const course of COURSES) expect(dishFor(chef, course).chef).toBe(chef);
    expect(dishFor('fr', 'main').id).toBe('wine_steak');
    expect(dishFor('th', 'dessert').id).toBe('mango_sticky_rice');
  });

  it('ids are unique', () => {
    expect(new Set(DISHES.map((d) => d.id)).size).toBe(DISHES.length);
    expect(new Set(COMPONENTS.map((c) => c.id)).size).toBe(COMPONENTS.length);
  });

  it('roundChefs gives the fixed pairs for rounds 1-3 and a valid pair for 4-5', () => {
    const rng = createRng(1);
    expect(roundChefs(1, rng)).toEqual(['fr', 'jp']);
    expect(roundChefs(2, rng)).toEqual(['jp', 'th']);
    expect(roundChefs(3, rng)).toEqual(['fr', 'th']);
    const pairs = ['fr,jp', 'jp,th', 'fr,th'];
    for (let i = 0; i < 20; i++) {
      expect(pairs).toContain(roundChefs(4, rng).join(','));
      expect(pairs).toContain(roundChefs(5, rng).join(','));
    }
  });

  it('plate components cook in 0 s and never burn', () => {
    const plate = COMPONENTS.filter((c) => c.station === 'plate');
    expect(plate.length).toBeGreaterThan(0);
    for (const c of plate) {
      expect(c.cookSec).toBe(0);
      expect(c.burnSec).toBeNull();
    }
  });
});
