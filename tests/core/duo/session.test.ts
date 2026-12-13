import { describe, expect, it } from 'vitest';
import { duoDishes } from '../../../src/core/duo/menu';
import { DuoSession } from '../../../src/core/duo/session';
import { createFakePair } from './fakeLink';

const profile = (name: string) => ({ name, avatar: null });

function setup(v2 = '0.8.0') {
  const pair = createFakePair(0.15);
  const p1 = new DuoSession({ seat: 'p1', link: pair.a, profile: profile('หนึ่ง'), version: '0.8.0', botSpeed: 1.2 });
  const p2 = new DuoSession({ seat: 'p2', link: pair.b, profile: profile('สอง'), version: v2, botSpeed: 1.2 });
  const run = (sec: number) => {
    for (let t = 0; t < sec - 1e-9; t += 0.05) {
      pair.advance(0.05);
      p1.tick(0.05);
      p2.tick(0.05);
    }
  };
  return { pair, p1, p2, run };
}

function playing() {
  const s = setup();
  s.run(0.5);
  s.p1.ready();
  s.p2.ready();
  s.run(0.5);
  s.p1.startMatch();
  s.run(4);
  return s;
}

describe('duo session sync', () => {
  it('one surrender does nothing; both surrendered ends the round on both phones', () => {
    const s = playing();
    s.p1.surrender();
    s.run(1);
    expect(s.p1.surrenderMe).toBe(true);
    expect(s.p2.surrenderPeer).toBe(true);
    expect([s.p1.phase, s.p2.phase]).toEqual(['playing', 'playing']);
    s.p2.surrender();
    s.run(0.5);
    expect(s.p1.surrenderPeer).toBe(true);
    expect([s.p1.phase, s.p2.phase]).toEqual(['roundEnd', 'roundEnd']);
    expect(s.p2.table).toEqual(s.p1.table);
  });

  it('against the bot, one surrender press ends the round', () => {
    const solo = new DuoSession({ seat: 'p1', link: null, profile: profile('หนึ่ง'), version: '0.8.0', botSpeed: 1.2 });
    solo.ready();
    expect(solo.startMatch()).toBe(true);
    for (let t = 0; t < 4; t += 0.05) solo.tick(0.05);
    expect(solo.phase).toBe('playing');
    solo.surrender();
    solo.tick(0.05);
    expect(solo.phase).toBe('roundEnd');
  });

  it('both ready does not start: only the host pressing start begins the round', () => {
    const s = setup();
    s.run(0.5);
    s.p1.ready();
    s.p2.ready();
    s.run(0.5);
    expect([s.p1.phase, s.p2.phase]).toEqual(['lobby', 'lobby']);
    expect(s.p1.canStart).toBe(true);
    expect(s.p2.canStart).toBe(false);
    expect(s.p2.startMatch()).toBe(false);
    expect(s.p1.startMatch()).toBe(true);
    s.run(0.5);
    expect([s.p1.phase, s.p2.phase]).toEqual(['countdown', 'countdown']);
  });

  it('meets in the lobby and starts with opposite roles', () => {
    const { p1, p2 } = playing();
    expect(p1.partner.name).toBe('สอง');
    expect(p2.partner.name).toBe('หนึ่ง');
    expect([p1.phase, p2.phase]).toEqual(['playing', 'playing']);
    expect([p1.role, p2.role]).toEqual(['A', 'B']);
    expect(p1.isHost && !p2.isHost).toBe(true);
  });

  it('shows a pushed part on both trays, and a pop clears it on both', () => {
    const { p1, p2, run } = playing();
    p1.half.stations.protein![0] = { comp: 'tuna', phase: 'ready', t: 0 };
    expect(p1.act({ kind: 'push', station: 'protein', slot: 0 })).toBe(true);
    expect(p1.view.tray).toContain('tuna');
    run(0.3);
    const slot = p2.view.tray.indexOf('tuna');
    expect(slot).toBeGreaterThanOrEqual(0);
    expect(p2.act({ kind: 'pop', slot })).toBe(true);
    expect(p2.view.tray).not.toContain('tuna');
    run(0.1);
    expect(p2.view.tray).not.toContain('tuna');
    run(0.3);
    expect(p1.view.tray).not.toContain('tuna');
  });

  it('scores a dish the guest serves on the host and back', () => {
    const { p1, p2, run } = playing();
    const o = p2.view.orders[0];
    p2.half.plate = [...duoDishes(1).find((d) => d.id === o.dish)!.recipe];
    expect(p2.act({ kind: 'serve', orderId: o.id })).toBe(true);
    run(0.3);
    expect(p1.view.score).toBeGreaterThan(0);
    expect(p2.view.score).toBe(p1.view.score);
  });

  it('ignores a stale snapshot', () => {
    const { pair, p1, p2, run } = playing();
    const score = p2.view.score;
    pair.a.send({ type: 'STATE', seq: 1, ack: 0, orders: [], tray: ['x', 'x', 'x'], score: 12345, timeLeft: 1, ended: false });
    run(0.2);
    expect(p2.view.score).toBe(score);
    expect(p2.view.tray).not.toContain('x');
    expect(p1.view.score).toBe(score);
  });

  it('stops the phone with the older version', () => {
    const { p1, p2, run } = setup('0.7.9');
    run(0.5);
    expect(p2.phase).toBe('versionMismatch');
    expect(p1.phase).toBe('lobby');
  });

  it('ends the round on both phones with the same table', () => {
    const { p1, p2, run } = playing();
    run(185);
    expect([p1.phase, p2.phase]).toEqual(['roundEnd', 'roundEnd']);
    expect(p2.table).toEqual(p1.table);
    expect(p1.table).toHaveLength(5);
  }, 20_000);
});
