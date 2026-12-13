import { describe, expect, it } from 'vitest';
import { botTick, newBotMemory } from '../../../src/core/duo/bot';
import { DuoSession } from '../../../src/core/duo/session';
import { createFakePair } from './fakeLink';

/** Two linked phones whose players are played by bots, already in round 1. */
function playing() {
  const pair = createFakePair(0.15);
  const mk = (seat: 'p1' | 'p2', link: typeof pair.a) => new DuoSession({ seat, link, profile: { name: seat, avatar: null }, version: '0.8.0', botSpeed: 1.2, seed: 5 });
  const p1 = mk('p1', pair.a);
  const p2 = mk('p2', pair.b);
  const mems = new Map([[p1, newBotMemory()], [p2, newBotMemory()]]);
  const run = (sec: number) => {
    for (let t = 0; t < sec - 1e-9; t += 0.05) {
      pair.advance(0.05);
      for (const p of [p1, p2]) {
        p.tick(0.05);
        if (p.phase !== 'playing') continue;
        const a = botTick(p.half, p.view, 0.05, 1.2, mems.get(p)!);
        if (a) p.act(a);
      }
    }
  };
  run(0.5);
  p1.ready();
  p2.ready();
  run(0.5);
  p1.startMatch();
  run(4);
  run(10);
  return { pair, p1, p2, run };
}

describe('duo session drops', () => {
  it('pauses when the partner drops', () => {
    const { pair, p1, run } = playing();
    pair.drop('b');
    run(3.1);
    expect(p1.phase).toBe('paused');
    expect(p1.act({ kind: 'cook', station: 'protein', comp: 'tuna' })).toBe(false);
    expect(p1.waitLeft).toBeGreaterThan(25);
  });

  it('resumes when the partner is back in time', () => {
    const { pair, p1, p2, run } = playing();
    const before = p1.view.timeLeft;
    pair.drop('b');
    run(10);
    pair.restore('b');
    run(0.5);
    expect([p1.phase, p2.phase]).toEqual(['playing', 'playing']);
    expect(Math.abs(p1.view.timeLeft - p2.view.timeLeft)).toBeLessThan(0.35);
    expect(p1.view.timeLeft).toBeGreaterThan(before - 1);
  });

  it('lets the bot take over a guest that stays away', () => {
    const { pair, p1, run } = playing();
    pair.drop('b');
    run(31);
    expect(p1.phase).toBe('playing');
    expect(p1.withBot).toBe(true);
    const score = p1.view.score;
    run(40);
    expect(p1.view.score).toBeGreaterThan(score);
  });

  it('makes the guest host when the host stays away', () => {
    const { pair, p2, run } = playing();
    const last = p2.view.timeLeft;
    pair.drop('a');
    run(31);
    expect(p2.isHost).toBe(true);
    expect(p2.withBot).toBe(true);
    // paused for 30 s with the clock stopped, then 1 s of play as host
    expect(Math.abs(p2.view.timeLeft - (last - 1))).toBeLessThan(0.5);
    const maxId = Math.max(0, ...p2.view.orders.map((o) => o.id));
    run(20);
    expect(p2.view.timeLeft).toBeLessThan(last - 19);
    expect(Math.max(0, ...p2.view.orders.map((o) => o.id))).toBeGreaterThan(maxId);
    expect(new Set(p2.view.orders.map((o) => o.id)).size).toBe(p2.view.orders.length);
  });

  it('plays a solo round with the bot partner', () => {
    const s = new DuoSession({ seat: 'p1', link: null, profile: { name: 'me', avatar: null }, version: '0.8.0', botSpeed: 1.2, seed: 3 });
    expect(s.withBot).toBe(true);
    s.ready();
    expect(s.startMatch()).toBe(true);
    const mem = newBotMemory();
    for (let t = 0; t < 190; t += 0.05) {
      s.tick(0.05);
      if (s.phase === 'paused') throw new Error('solo paused');
      if (s.phase !== 'playing') continue;
      const a = botTick(s.half, s.view, 0.05, 1.2, mem);
      if (a) s.act(a);
    }
    expect(s.phase === 'roundEnd' || s.phase === 'champion').toBe(true);
    expect(s.table.find((r) => r.me)!.score).toBeGreaterThan(0);
  });
});

describe('a phone that comes back after the bot took its seat', () => {
  /** Only `who` runs (the other phone is asleep in the background). */
  const only = (pair: ReturnType<typeof createFakePair>, who: DuoSession[], sec: number) => {
    for (let t = 0; t < sec - 1e-9; t += 0.05) {
      pair.advance(0.05);
      for (const p of who) p.tick(0.05);
    }
  };

  it('tells a returning guest it was replaced, and stops sending it the kitchen', () => {
    const { pair, p1, p2 } = playing();
    pair.drop('b');
    only(pair, [p1], 31);
    expect(p1.withBot).toBe(true);
    pair.restore('b');
    only(pair, [p1, p2], 1);
    expect(p2.phase).toBe('replaced');
    expect(p2.act({ kind: 'cook', station: 'veg', comp: 'cucumber' })).toBe(false);
    const frozen = p2.view.timeLeft;
    only(pair, [p1, p2], 2);
    expect(p2.view.timeLeft).toBe(frozen);
    expect(p1.phase).toBe('playing');
  });

  it('tells a returning host it was replaced', () => {
    const { pair, p1, p2 } = playing();
    pair.drop('a');
    only(pair, [p2], 31);
    expect(p2.isHost).toBe(true);
    pair.restore('a');
    only(pair, [p1, p2], 1);
    expect(p1.phase).toBe('replaced');
    expect(p2.phase).toBe('playing');
  });
});
