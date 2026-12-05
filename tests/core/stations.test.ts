import { describe, expect, test } from 'vitest';
import {
  createFryer, createGrill, fryerStart, fryerTakePortion, fryerTick,
  grillFlip, grillPlace, grillTake, grillTick, grillTrash,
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
    expect(fryerStart(f, baseStats)).toBe(true);
    expect(fryerStart(f, baseStats)).toBe(false);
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
    fryerStart(f, baseStats);
    fryerTick(f, 5, baseStats);
    expect(fryerTakePortion(f)).toBe(true);
    expect(fryerTakePortion(f)).toBe(true);
    expect(f.phase).toBe('empty');
    expect(fryerTakePortion(f)).toBe(false);
  });
});
