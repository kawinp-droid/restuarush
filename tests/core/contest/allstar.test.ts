import { describe, expect, it } from 'vitest';
import {
  activeMode, allStarUnlocked, applyTestLink, defaultContest, defaultRun, eliminate, mergeContest, parseContest, restartRun, resumeAfterClose, runOf, withRun,
  type ContestSave,
} from '../../../src/core/contest/progress';

const won = (): ContestSave => ({ ...defaultContest(), wins: 2, bestMs: 500_000 });

describe('All Star save run', () => {
  it('an old save (no allStar) copies its wins and best time into All Star once', () => {
    const c = parseContest({ ...won(), allStar: undefined, round: 3 });
    expect(c.allStar.wins).toBe(2);
    expect(c.allStar.bestMs).toBe(500_000);
    expect(c.allStar.round).toBe(1);
    expect(c.allStar.introSeen).toBe(false);
    expect(c.round).toBe(3);
  });

  it('an old save without a win has an empty All Star run', () => {
    const c = parseContest({ round: 2 });
    expect(c.allStar).toEqual(defaultRun());
  });

  it('a v0.7 save keeps its own All Star run (no second copy)', () => {
    const c = parseContest({ ...won(), wins: 5, allStar: { ...defaultRun(), wins: 1, bestMs: 900_000, round: 4 } });
    expect(c.allStar.wins).toBe(1);
    expect(c.allStar.bestMs).toBe(900_000);
    expect(c.allStar.round).toBe(4);
    // parsing what was saved again changes nothing
    expect(parseContest(JSON.parse(JSON.stringify(c)))).toEqual(c);
  });

  it('opens after the first normal win, or by the test link', () => {
    expect(allStarUnlocked(defaultContest())).toBe(false);
    expect(allStarUnlocked(won())).toBe(true);
    expect(allStarUnlocked({ ...defaultContest(), allStarOpen: true })).toBe(true);
  });

  it('activeMode falls back to normal while All Star is locked', () => {
    expect(activeMode({ ...defaultContest(), mode: 'allStar' })).toBe('normal');
    expect(activeMode({ ...won(), mode: 'allStar' })).toBe('allStar');
    expect(activeMode(won())).toBe('normal');
  });

  it('runOf / withRun touch only the chosen run', () => {
    const c = { ...won(), round: 3 as const, allStar: { ...defaultRun(), round: 4 as const, introSeen: true } };
    expect(runOf(c, 'normal').round).toBe(3);
    expect(runOf(c, 'allStar').round).toBe(4);
    const out = withRun(c, 'allStar', eliminate(runOf(c, 'allStar'), 3000));
    expect(out.round).toBe(3);
    expect(out.wins).toBe(2);
    expect(out.allStar.round).toBe(4); // checkpoint: round 4 again
    expect(out.allStar.runMs).toBe(3000);
    expect(out.allStar.introSeen).toBe(true); // the All Star opening plays only the first time
    const n = withRun(c, 'normal', restartRun(runOf(c, 'normal'), 1));
    expect(n.round).toBe(1);
    expect(n.allStar.round).toBe(4);
    expect(n.mode).toBe(c.mode);
  });

  it('closed mid-round after a lost hat: only that run is out', () => {
    const c = { ...won(), round: 3 as const, allStar: { ...defaultRun(), round: 4 as const, playing: true, hatLost: true, attemptMs: 8000, runMs: 1000 } };
    const out = withRun(c, 'allStar', resumeAfterClose(runOf(c, 'allStar')));
    expect(out.allStar.round).toBe(4);
    expect(out.allStar.runMs).toBe(9000);
    expect(out.allStar.lostOnClose).toBe(true);
    expect(out.round).toBe(3);
  });

  it('the cloud merge keeps the better All Star wins and time from either side', () => {
    const a = { ...won(), allStar: { ...defaultRun(), wins: 1, bestMs: 800_000 } };
    const b = { ...won(), allStar: { ...defaultRun(), wins: 3, bestMs: 950_000, round: 5 as const } };
    const m = mergeContest(a, b);
    expect(m.allStar.wins).toBe(3);
    expect(m.allStar.bestMs).toBe(800_000);
    expect(m.allStar.round).toBe(1); // the run itself comes from the kept side
  });

  it('?contest=1&allstar=1&round=4 opens All Star and jumps its fresh run only', () => {
    const c = applyTestLink(defaultContest(), new URLSearchParams('contest=1&allstar=1&round=4'));
    expect(c.allStarOpen).toBe(true);
    expect(c.mode).toBe('allStar');
    expect(c.allStar.round).toBe(4);
    expect(c.allStar.jumped).toBe(true);
    expect(c.round).toBe(1);
    expect(c.jumped).toBe(false);
  });

  it('?contest=1&round=4 without allstar still jumps the normal run', () => {
    const c = applyTestLink(defaultContest(), new URLSearchParams('contest=1&round=4'));
    expect(c.round).toBe(4);
    expect(c.allStar.round).toBe(1);
    expect(c.mode).toBe('normal');
  });
});
