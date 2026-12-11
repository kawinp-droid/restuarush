import { describe, expect, it } from 'vitest';
import { SHELF_CAP } from '../../../src/core/contest/config';
import { applyAction } from '../../../src/core/duo/apply';
import { botTick, newBotMemory } from '../../../src/core/duo/bot';
import { createHalf, takeFromTray } from '../../../src/core/duo/half';
import { createShared } from '../../../src/core/duo/round';
import { playDuoRound } from './duoSim';

describe('duo tray hand-off', () => {
  it('puts a tray part on the plate when it fits, else on the shelf', () => {
    const b = createHalf('B', 2);
    b.plate = ['mash'];
    expect(takeFromTray(b, 'steak')).toBe('plate');
    expect(b.plate).toEqual(['mash', 'steak']);
    expect(takeFromTray(b, 'cream')).toBe('shelf');
    expect(b.shelf.cream).toBe(1);
    b.shelf.cream = SHELF_CAP;
    expect(takeFromTray(b, 'cream')).toBeNull();
  });

  it('refuses a pop that B cannot take and leaves the tray as it was', () => {
    const b = createHalf('B', 2);
    const s = createShared(2, 1);
    s.tray = ['cream', null, null];
    b.shelf.cream = SHELF_CAP;
    expect(applyAction(b, s, { kind: 'pop', slot: 0 })).toBe(false);
    expect(s.tray[0]).toBe('cream');
  });
});

describe('duo bot', () => {
  it('waits 1/speed seconds between actions', () => {
    const a = createHalf('A', 1);
    const view = { orders: [{ id: 1, dish: 'tuna_tartare', patience: 40, patienceMax: 40 }], tray: [null, null, null] };
    const mem = newBotMemory();
    expect(botTick(a, view, 0.4, 2, mem)).toBeNull();
    expect(botTick(a, view, 0.2, 2, mem)).not.toBeNull();
    expect(botTick(a, view, 0.1, 2, mem)).toBeNull();
  });

  it('serves dishes in every round at average speed', () => {
    for (const r of [1, 2, 3] as const) for (const seed of [1, 2, 3]) expect(playDuoRound(r, seed, 1.2, 1.2).served).toBeGreaterThan(0);
  });

  it('never lets role A burn a part while the tray has room', () => {
    for (const r of [1, 2, 3] as const) expect(playDuoRound(r, 4, 1.2, 1.2).aBurntWithRoom).toBe(0);
  });
});
