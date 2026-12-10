import { describe, expect, it } from 'vitest';
import { claimPastPrizes, clearRound, defaultContest, defaultRun, mergeContest, parseContest, parseRun, pastPrizes, type ContestSave } from '../../../src/core/contest/progress';
import { CONTEST_PRIZE } from '../../../src/core/contest/config';

const at5 = (extra: Partial<ContestSave> = {}): ContestSave => ({ ...defaultContest(), round: 5, ...extra });

describe('champion prize money (v0.7.4)', () => {
  it('normal 20,000 first then 10,000; All Star 100,000 first then 30,000 (v0.7.5)', () => {
    expect(CONTEST_PRIZE).toEqual({ normal: { first: 20000, again: 10000 }, allStar: { first: 100000, again: 30000 } });
  });

  it('the first real win pays the prize and marks it paid', () => {
    const r = clearRound(at5(), 1000, 7, CONTEST_PRIZE.normal);
    expect(r.won).toBe(true);
    expect(r.prize).toBe(20000);
    expect(r.contest.prizePaid).toBe(true);
  });

  it('later wins pay the smaller prize', () => {
    expect(clearRound(at5({ prizePaid: true, wins: 3 }), 1000, 7, CONTEST_PRIZE.normal).prize).toBe(10000);
    const as = clearRound({ ...defaultRun(), round: 5, prizePaid: true }, 1000, 7, CONTEST_PRIZE.allStar);
    expect(as.prize).toBe(30000);
    expect(clearRound({ ...defaultRun(), round: 5 }, 1000, 7, CONTEST_PRIZE.allStar).prize).toBe(100000);
  });

  it('champions from before the prize get the first prize once, right away', () => {
    const old = { coins: 500, syncPending: false, contest: { ...defaultContest(), wins: 1, bestMs: 500 } };
    expect(pastPrizes(old.contest)).toEqual([{ mode: 'normal', coins: 20000 }]);
    const got = claimPastPrizes(old);
    expect(got.coins).toBe(20500);
    expect(got.contest.prizePaid).toBe(true);
    expect(got.syncPending).toBe(true);
    expect(pastPrizes(got.contest)).toEqual([]);
    expect(claimPastPrizes(got)).toBe(got);
    expect(got.contest.allStar.prizePaid).toBe(false); // the first All Star win still pays 100,000
    const both = { ...defaultContest(), wins: 2, allStar: { ...defaultRun(), wins: 1 } };
    expect(pastPrizes(both).map((p) => p.coins)).toEqual([20000, 100000]);
    expect(pastPrizes(defaultContest())).toEqual([]);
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
