import { describe, expect, it } from 'vitest';
import { lastCall } from '../../src/core/lastCall';

describe('last call', () => {
  const beats = (from: number, to: number) => Array.from({ length: from - to }, (_, i) => ({ sec: from - i - 1, ...lastCall(from - i, from - i - 1) }));
  it('ticks once a second through the last ten, music up at ten, big numbers for the last three', () => {
    const b = beats(14, 0);
    expect(b.filter((x) => x.tick).map((x) => x.sec)).toEqual([10, 9, 8, 7, 6, 5, 4, 3, 2, 1]);
    expect(b.filter((x) => x.hurry).map((x) => x.sec)).toEqual([10]);
    expect(b.filter((x) => x.big).map((x) => x.sec)).toEqual([3, 2, 1]);
  });
  it('is quiet between seconds and on the first frame', () => {
    const quiet = { tick: false, hurry: false, big: false };
    expect(lastCall(7, 7)).toEqual(quiet);
    expect(lastCall(-1, 9)).toEqual(quiet);
  });
  it('still hurries when a slow frame skips the tenth second', () => {
    expect(lastCall(11, 9)).toEqual({ tick: true, hurry: true, big: false });
  });
});
