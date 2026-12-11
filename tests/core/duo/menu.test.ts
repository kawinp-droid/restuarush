import { describe, expect, it } from 'vitest';
import { component } from '../../../src/core/contest/menu';
import { DUO_MENU, duoDishes, ROLE_STATIONS, roleOf, roleParts, type DuoRound } from '../../../src/core/duo/menu';

const ROUNDS: DuoRound[] = [1, 2, 3];

describe('duo menu', () => {
  it('uses the owner\'s dishes for each round', () => {
    expect(DUO_MENU[1]).toEqual(['tuna_tartare', 'miso_salmon', 'miang_kham', 'matcha_pannacotta']);
    expect(DUO_MENU[2]).toEqual(['wine_steak', 'pumpkin_soup', 'lamb_massaman', 'creme_brulee', 'mango_sticky_rice']);
    expect(DUO_MENU[3]).toEqual(['beef_wellington', 'lobster_bisque', 'wagyu_garlic_rice', 'river_prawn_tamarind', 'chocolate_fondant']);
    for (const r of ROUNDS) expect(duoDishes(r).map((d) => d.id)).toEqual(DUO_MENU[r]);
  });

  it('splits the stations between role A and role B', () => {
    expect(ROLE_STATIONS.A).toEqual(['protein', 'sauce']);
    expect(ROLE_STATIONS.B).toEqual(['veg', 'pastry', 'plate']);
  });

  it('swaps roles each round and never gives both seats the same role', () => {
    expect(roleOf(1, 'p1')).toBe('A');
    expect(roleOf(1, 'p2')).toBe('B');
    expect(roleOf(2, 'p1')).toBe('B');
    expect(roleOf(2, 'p2')).toBe('A');
    expect(roleOf(3, 'p1')).toBe('A');
    for (const r of ROUNDS) expect(roleOf(r, 'p1')).not.toBe(roleOf(r, 'p2'));
  });

  it('lists the parts each role makes', () => {
    const b = roleParts(2, 'B');
    expect(b.has('custard')).toBe(true);
    expect(b.has('mint')).toBe(true);
    expect(b.has('steak')).toBe(false);
    expect(roleParts(2, 'A').has('steak')).toBe(true);
  });

  it('has B-solo desserts with no role-A part', () => {
    for (const [r, id] of [[2, 'creme_brulee'], [3, 'chocolate_fondant']] as const) {
      const d = duoDishes(r).find((x) => x.id === id)!;
      expect(d.recipe.some((c) => ROLE_STATIONS.A.includes(component(c).station))).toBe(false);
    }
  });
});
