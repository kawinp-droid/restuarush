import { describe, expect, it } from 'vitest';
import { StallClock } from '../../src/view/stallClock';

/** Tick once a second from `from` to `to`; the times it said "stalled". */
const run = (c: StallClock, from: number, to: number, mark: (s: number) => string | null): number[] => {
  const out: number[] = [];
  for (let s = from; s <= to; s++) if (c.tick(s * 1000, mark(s))) out.push(s);
  return out;
};

describe('StallClock', () => {
  it('never fires while downloads move, however slow the whole load is', () => {
    expect(run(new StallClock(8000), 0, 120, (s) => `bytes ${Math.floor(s / 5)}`)).toEqual([]);
  });

  it('fires after 8 s without movement, then again every 8 s', () => {
    expect(run(new StallClock(8000), 0, 20, () => 'same')).toEqual([8, 16]);
  });

  it('does not count time when nothing is loading', () => {
    const c = new StallClock(8000);
    expect(run(c, 0, 7, () => 'same')).toEqual([]);
    expect(run(c, 8, 30, () => null)).toEqual([]);
    expect(run(c, 31, 38, () => 'same')).toEqual([]);
  });

  it('does not count time the phone had the app asleep', () => {
    const c = new StallClock(8000);
    run(c, 0, 3, () => 'same');
    expect(c.tick(60000, 'same')).toBe(false);
    expect(c.tick(61000, 'same')).toBe(false);
  });
});
