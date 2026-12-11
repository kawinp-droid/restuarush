import { describe, expect, it } from 'vitest';
import { MAX_ORDERS, PENALTY, ROUND_SEC } from '../../../src/core/duo/config';
import { createShared, pointsFor, serveOrder, tickShared, trayPop, trayPush, type SharedState } from '../../../src/core/duo/round';

const run = (s: SharedState, sec: number) => {
  const ev = [];
  for (let t = 0; t < sec - 1e-9; t += 0.1) ev.push(...tickShared(s, 0.1));
  return ev;
};

describe('duo shared round', () => {
  it('opens the first order within a second and never more than MAX_ORDERS', () => {
    const s = createShared(1, 7);
    run(s, 1);
    expect(s.orders.length).toBeGreaterThan(0);
    for (let i = 0; i < 300; i++) {
      tickShared(s, 0.1);
      expect(s.orders.length).toBeLessThanOrEqual(MAX_ORDERS);
    }
  });

  it('ends once at ROUND_SEC and then stops ticking', () => {
    const s = createShared(1, 1);
    const ev = run(s, ROUND_SEC + 2);
    expect(ev.filter((e) => e.type === 'end')).toHaveLength(1);
    expect(s.ended).toBe(true);
    expect(s.timeLeft).toBe(0);
    expect(tickShared(s, 1)).toEqual([]);
  });

  it('takes PENALTY points for an order that runs out of patience', () => {
    const s = createShared(1, 3);
    run(s, 0.6);
    const first = s.orders[0];
    const ev = run(s, first.patienceMax + 0.2);
    expect(ev.some((e) => e.type === 'expired' && e.orderId === first.id)).toBe(true);
    expect(s.score).toBeLessThanOrEqual(-PENALTY);
  });

  it('scores 10 a part plus up to half again for patience left', () => {
    expect(pointsFor(3, 60, 60)).toBe(45);
    expect(pointsFor(5, 0, 50)).toBe(50);
  });

  it('fills the 3 tray slots in order and refuses a 4th', () => {
    const s = createShared(1, 1);
    expect([trayPush(s, 'tuna'), trayPush(s, 'ponzu'), trayPush(s, 'salmon')]).toEqual([0, 1, 2]);
    expect(trayPush(s, 'tuna')).toBe(-1);
    expect(trayPop(s, 1)).toBe('ponzu');
    expect(trayPush(s, 'miso_glaze')).toBe(1);
  });

  it('pops nothing from an empty slot and leaves the tray as it was', () => {
    const s = createShared(1, 1);
    trayPush(s, 'tuna');
    expect(trayPop(s, 2)).toBeNull();
    expect(s.tray).toEqual(['tuna', null, null]);
  });

  describe('serving', () => {
    const withOrders = (): SharedState => {
      const s = createShared(1, 5);
      s.orders = [
        { id: 1, dish: 'tuna_tartare', patience: 30, patienceMax: 60 },
        { id: 2, dish: 'miang_kham', patience: 10, patienceMax: 60 },
        { id: 3, dish: 'tuna_tartare', patience: 5, patienceMax: 60 },
      ];
      return s;
    };

    it('scores the matching order and removes it', () => {
      const s = withOrders();
      expect(serveOrder(s, 1, 'tuna_tartare')).toEqual({ points: pointsFor(3, 30, 60), orderId: 1 });
      expect(s.orders.map((o) => o.id)).toEqual([2, 3]);
      expect(s.served).toBe(1);
    });

    it('takes PENALTY for the wrong dish and keeps the order', () => {
      const s = withOrders();
      expect(serveOrder(s, 2, 'tuna_tartare')).toEqual({ points: -PENALTY, orderId: null });
      expect(s.score).toBe(-PENALTY);
      expect(s.orders).toHaveLength(3);
    });

    it('falls back to the same dish with the least patience when the order is gone', () => {
      const s = withOrders();
      expect(serveOrder(s, 99, 'tuna_tartare').orderId).toBe(3);
    });

    it('wastes the plate with no penalty when no order wants it', () => {
      const s = withOrders();
      expect(serveOrder(s, 99, 'matcha_pannacotta')).toEqual({ points: 0, orderId: null });
      expect(s.score).toBe(0);
    });

    it('ignores a serve that arrives after the round ended', () => {
      const s = withOrders();
      s.ended = true;
      expect(serveOrder(s, 1, 'tuna_tartare')).toEqual({ points: 0, orderId: null });
      expect(s.score).toBe(0);
      expect(s.orders).toHaveLength(3);
    });
  });
});
