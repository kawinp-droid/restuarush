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

describe('All Star menu (all new dishes)', () => {
  it('9 new dishes, 3/5/4 parts, none shared with the normal menu', async () => {
    const { AS_DISHES, AS_COMPONENTS } = await import('../../../src/core/contest/menu');
    expect(AS_DISHES).toHaveLength(9);
    for (const d of AS_DISHES) expect(d.recipe).toHaveLength(SIZE[d.course]);
    const normalDish = new Set(DISHES.map((d) => d.id));
    const normalPart = new Set(COMPONENTS.map((c) => c.id));
    for (const d of AS_DISHES) expect(normalDish.has(d.id), d.id).toBe(false);
    expect(AS_COMPONENTS).toHaveLength(36);
    for (const c of AS_COMPONENTS) expect(normalPart.has(c.id), c.id).toBe(false);
    for (const d of AS_DISHES) for (const c of d.recipe) expect(AS_COMPONENTS.some((x) => x.id === c), c).toBe(true);
  });

  it('dishFor(..., allStar) serves the new menu, normal stays', () => {
    for (const chef of CHEFS) for (const course of COURSES) {
      const d = dishFor(chef, course, 'allStar');
      expect(d.chef).toBe(chef);
      expect(DISHES.some((x) => x.id === d.id)).toBe(false);
    }
    expect(dishFor('fr', 'main').id).toBe('wine_steak');
    expect(dishFor('fr', 'main', 'allStar').id).toBe('beef_wellington');
  });

  it('each new dish uses the same stations, in the same order, as the normal dish it replaces (same balance)', () => {
    for (const chef of CHEFS) for (const course of COURSES) {
      const st = (m: 'normal' | 'allStar') => dishFor(chef, course, m).recipe.map((c) => component(c).station);
      const burns = (m: 'normal' | 'allStar') => dishFor(chef, course, m).recipe.map((c) => component(c).burnSec !== null);
      expect(st('allStar'), `${chef} ${course}`).toEqual(st('normal'));
      expect(burns('allStar'), `${chef} ${course}`).toEqual(burns('normal'));
    }
  });
});

it('the All Star cutter lists the new parts and dishes in menu order', async () => {
  const { readFileSync } = await import('node:fs');
  const { AS_COMPONENTS, AS_DISHES } = await import('../../../src/core/contest/menu');
  const py = readFileSync('scripts/cut-allstar.py', 'utf-8');
  const list = (name: string) => [...py.slice(py.indexOf(`${name} = [`), py.indexOf(']', py.indexOf(`${name} = [`))).matchAll(/'(\w+)'/g)].map((m) => m[1]);
  expect(list('PARTS')).toEqual(AS_COMPONENTS.map((c) => c.id));
  expect(list('DISHES')).toEqual(AS_DISHES.map((d) => d.id));
});
