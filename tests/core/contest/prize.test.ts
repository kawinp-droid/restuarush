import { describe, expect, it } from 'vitest';
import { clearRound, defaultContest, defaultRun, mergeContest, parseContest, parseRun, type ContestSave } from '../../../src/core/contest/progress';
import { CONTEST_PRIZE } from '../../../src/core/contest/config';

const at5 = (extra: Partial<ContestSave> = {}): ContestSave => ({ ...defaultContest(), round: 5, ...extra });

describe('champion prize money (v0.7.4)', () => {
  it('normal 20,000 and All Star 50,000', () => {
    expect(CONTEST_PRIZE).toEqual({ normal: 20000, allStar: 50000 });
  });

  it('the first real win pays the prize and marks it paid', () => {
    const r = clearRound(at5(), 1000, 7, CONTEST_PRIZE.normal);
    expect(r.won).toBe(true);
    expect(r.prize).toBe(20000);
    expect(r.contest.prizePaid).toBe(true);
  });

  it('later wins pay nothing (once per mode)', () => {
    const r = clearRound(at5({ prizePaid: true, wins: 3 }), 1000, 7, CONTEST_PRIZE.normal);
    expect(r.won).toBe(true);
    expect(r.prize).toBe(0);
  });

  it('a champion from before v0.7.4 gets it on the next win', () => {
    const r = clearRound(at5({ wins: 2, bestMs: 500 }), 1000, 7, CONTEST_PRIZE.normal);
    expect(r.prize).toBe(20000);
  });

  it('a jumped (test link) win and a cleared round 1-4 pay nothing', () => {
    const j = clearRound(at5({ jumped: true }), 1000, 7, CONTEST_PRIZE.normal);
    expect(j.prize).toBe(0);
    expect(j.contest.prizePaid).toBe(false);
    const mid = clearRound({ ...defaultContest(), round: 2 }, 1000, 7, CONTEST_PRIZE.normal);
    expect(mid.prize).toBe(0);
  });

  it('the flag is saved, loaded and kept by a cloud merge', () => {
    expect(defaultRun().prizePaid).toBe(false);
    expect(parseRun({ prizePaid: true }).prizePaid).toBe(true);
    expect(parseContest({ prizePaid: true, allStar: { prizePaid: true } }).allStar.prizePaid).toBe(true);
    const paid = { ...defaultContest(), prizePaid: true, allStar: { ...defaultRun(), prizePaid: true } };
    const m = mergeContest(defaultContest(), paid);
    expect(m.prizePaid).toBe(true);
    expect(m.allStar.prizePaid).toBe(true);
  });
});
