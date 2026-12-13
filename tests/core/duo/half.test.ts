import { describe, expect, it } from 'vitest';
import { SHELF_CAP } from '../../../src/core/contest/config';
import {
  animOf, createHalf, halfPlateDish, halfPlateRuined, halfStartCook, halfTakeReady, halfTrash, plateAddFromShelf, plateAddFromTray,
  takePlate, tickHalf, type HalfState,
} from '../../../src/core/duo/half';

const run = (h: HalfState, sec: number) => {
  const ev = [];
  for (let t = 0; t < sec - 1e-9; t += 0.1) ev.push(...tickHalf(h, 0.1));
  return ev;
};

describe('duo half kitchen', () => {
  it('gives role A only the protein and sauce stations, 2 spots each', () => {
    const h = createHalf('A', 2);
    expect(Object.keys(h.stations).sort()).toEqual(['protein', 'sauce']);
    expect(h.stations.protein).toHaveLength(2);
  });

  it('refuses parts that are not this role\'s or not this station\'s', () => {
    const a = createHalf('A', 2);
    expect(halfStartCook(a, 'protein', 'custard')).toBe(false);
    expect(halfStartCook(a, 'sauce', 'steak')).toBe(false);
    expect(halfStartCook(a, 'protein', 'tuna')).toBe(false); // not on round 2's menu
    expect(halfStartCook(a, 'protein', 'steak')).toBe(true);
  });

  it('cooks a steak in 6 s and burns it 5 s later', () => {
    const a = createHalf('A', 2);
    halfStartCook(a, 'protein', 'steak');
    expect(run(a, 6.05).some((e) => e.type === 'cookDone')).toBe(true);
    expect(run(a, 5.05).some((e) => e.type === 'burnt')).toBe(true);
    expect(halfTakeReady(a, 'protein', 0)).toBeNull();
    expect(halfTrash(a, 'protein', 0)).toBe(true);
  });

  it('hands A\'s ready part out (for the tray) and frees the spot', () => {
    const a = createHalf('A', 2);
    halfStartCook(a, 'protein', 'steak');
    run(a, 6.05);
    expect(halfTakeReady(a, 'protein', 0)).toBe('steak');
    expect(a.stations.protein![0].phase).toBe('empty');
  });

  it('moves B\'s ready parts to its shelf up to SHELF_CAP', () => {
    const b = createHalf('B', 2);
    b.shelf.custard = SHELF_CAP;
    halfStartCook(b, 'pastry', 'custard');
    run(b, 5.05);
    expect(halfTakeReady(b, 'pastry', 0)).toBeNull();
    b.shelf.custard = 0;
    expect(halfTakeReady(b, 'pastry', 0)).toBe('custard');
    expect(b.shelf.custard).toBe(1);
  });

  it('lets B plate a creme brulee alone', () => {
    const b = createHalf('B', 2);
    b.shelf = { custard: 1, caramel_top: 1, berries: 1 };
    for (const c of ['custard', 'caramel_top', 'berries', 'mint']) expect(plateAddFromShelf(b, c)).toBe(true);
    expect(halfPlateDish(b)?.id).toBe('creme_brulee');
    expect(takePlate(b)).toBe('creme_brulee');
    expect(b.plate).toEqual([]);
  });

  it('takes tray parts onto B\'s plate, and a wrong order ruins it', () => {
    const b = createHalf('B', 2);
    b.shelf = { mash: 1 };
    plateAddFromShelf(b, 'mash');
    plateAddFromTray(b, 'steak');
    expect(halfPlateRuined(b)).toBe(false);
    plateAddFromTray(b, 'cream');
    expect(halfPlateRuined(b)).toBe(true);
    expect(takePlate(b)).toBeNull();
  });

  it('has no plate for role A', () => {
    const a = createHalf('A', 2);
    expect(plateAddFromShelf(a, 'mint')).toBe(false);
  });

  it('shows the partner cooking, then a burn warning near burning', () => {
    const a = createHalf('A', 2);
    expect(animOf(a)).toBe('IDLE');
    halfStartCook(a, 'protein', 'steak');
    expect(animOf(a)).toBe('COOKING');
    run(a, 6 + 3.5);
    expect(animOf(a)).toBe('BURN_WARN');
    run(a, 2);
    expect(animOf(a)).toBe('SHOCK');
  });

  it('a ruined plate shows shock', () => {
    const b = createHalf('B', 2);
    b.plate = ['bogus'];
    expect(animOf(b)).toBe('SHOCK');
  });
});
