import { describe, expect, it, test } from 'vitest';
import {
  applyTestLink, clearRound, contestUnlocked, defaultContest, eliminate, leaveIsLoss, mergeContest, parseContest, playerStations, loseHat, restartRun, resumeAfterClose, roundSeed, seeTip, startRound,
  type ContestSave,
} from '../../../src/core/contest/progress';
import { COOK_STATIONS } from '../../../src/core/contest/menu';
import { defaultSave, loadSave } from '../../../src/core/save';
import { withContestFrom } from '../../../src/core/cloudSync';

const at = (round: 1 | 2 | 3 | 4 | 5, extra: Partial<ContestSave> = {}): ContestSave => ({ ...defaultContest(), round, ...extra });

describe('contest progress', () => {
  it('opens once the shop has 500 stars in all', () => {
    const stars = (n: number) => Object.fromEntries(Array.from({ length: Math.ceil(n / 3) }, (_, i) => [i + 1, Math.min(3, n - i * 3)]));
    expect(contestUnlocked({ stars: stars(499) })).toBe(false);
    expect(contestUnlocked({ stars: stars(500) })).toBe(true);
    expect(contestUnlocked({ stars: { 250: 1 } })).toBe(false); // the old rule (a star on level 250) is gone
    // a shop that already got in under the old rule keeps it
    expect(contestUnlocked({ stars: { 250: 1 }, contest: { ...defaultContest(), seen: true } })).toBe(true);
  });

  it('playerStations: round 1 = plate only; round 5 = plate + all 4', () => {
    expect(playerStations(at(1))).toEqual(['plate']);
    const c = at(3, { order: ['veg', 'sauce', 'protein', 'pastry'] });
    expect(playerStations(c)).toEqual(['plate', 'veg', 'sauce']);
    expect(playerStations(at(5))).toHaveLength(5);
  });

  it('clearRound rounds 1-4 adds time and moves on', () => {
    const r = clearRound(startRound(at(2, { runMs: 1000 })), 500, 7);
    expect(r.won).toBe(false);
    expect(r.contest.round).toBe(3);
    expect(r.contest.runMs).toBe(1500);
    expect(r.contest.playing).toBe(false);
  });

  it('clearRound round 5 counts a win, keeps the best time, starts a fresh run', () => {
    const r = clearRound(startRound(at(5, { runMs: 4000, bestMs: 9000 })), 1000, 7);
    expect(r.won).toBe(true);
    expect(r.contest.wins).toBe(1);
    expect(r.contest.bestMs).toBe(5000);
    expect(r.contest.round).toBe(1);
    expect(r.contest.runMs).toBe(0);
    const slower = clearRound(at(5, { runMs: 9000, bestMs: 5000, wins: 1 }), 1000, 7);
    expect(slower.contest.bestMs).toBe(5000);
    expect(slower.contest.wins).toBe(2);
  });

  it('knocked out: the same round again, same stations, the lost attempt time added (checkpoint, v0.7.0)', () => {
    const order = ['veg', 'sauce', 'protein', 'pastry'] as const;
    const c = eliminate(startRound(at(4, { runMs: 7000, wins: 1, bestMs: 3000, order: [...order] })), 2500.4);
    expect(c.round).toBe(4);
    expect(c.runMs).toBe(9500);
    expect(c.order).toEqual([...order]);
    expect(c.playing).toBe(false);
    expect(c.wins).toBe(1);
    expect(c.bestMs).toBe(3000);
  });

  it('restartRun: a fresh run at round 1 with zero time and a new order', () => {
    const c = restartRun(at(4, { runMs: 7000, wins: 1, bestMs: 3000, jumped: true, introSeen: true }), 99);
    expect(c.round).toBe(1);
    expect(c.runMs).toBe(0);
    expect(c.jumped).toBe(false);
    expect([...c.order].sort()).toEqual([...COOK_STATIONS].sort());
    expect(c.wins).toBe(1);
    expect(c.introSeen).toBe(true); // the opening does not play again
  });

  it('a round left mid-play replays with no time added and no loss', () => {
    const before = at(3, { runMs: 2000 });
    const c = resumeAfterClose(startRound(before));
    expect(c).toEqual(before);
  });

  it('closing the app after losing a hat counts as a knock-out: same round, the time up to the last lost hat added', () => {
    const playing = loseHat(loseHat(startRound(at(4, { runMs: 9000, wins: 1, bestMs: 5000 })), 4000), 12000);
    expect(playing.attemptMs).toBe(12000);
    const c = resumeAfterClose(playing);
    expect(c.round).toBe(4);
    expect(c.runMs).toBe(21000);
    expect(c.playing).toBe(false);
    expect(c.hatLost).toBe(false);
    expect(c.attemptMs).toBe(0);
    expect(c.lostOnClose).toBe(true);
    // a win and the best time are never taken away
    expect(c.wins).toBe(1);
    expect(c.bestMs).toBe(5000);
  });

  it('a knock-out does not play the opening again', () => {
    expect(eliminate(at(3, { introSeen: true }), 0).introSeen).toBe(true);
    expect(resumeAfterClose(loseHat(startRound(at(2, { introSeen: true })), 10)).introSeen).toBe(true);
    expect(clearRound(at(5, { introSeen: true }), 1000, 7).contest.introSeen).toBe(true);
  });

  it('a new attempt starts with no attempt time', () => {
    expect(startRound(at(2, { attemptMs: 500 })).attemptMs).toBe(0);
    expect(parseContest({ attemptMs: 1234 }).attemptMs).toBe(1234);
  });

  it('station tips are remembered once seen and survive a new run', () => {
    expect(defaultContest().tips).toEqual([]);
    const c = seeTip(seeTip(at(2), 'veg'), 'veg');
    expect(c.tips).toEqual(['veg']);
    expect(eliminate(c, 0).tips).toEqual(['veg']);
    expect(parseContest({ tips: ['plate', 3, 'veg'] }).tips).toEqual(['plate', 'veg']);
    expect(mergeContest(at(1, { tips: ['veg'] }), at(1, { tips: ['plate'] })).tips.sort()).toEqual(['plate', 'veg']);
  });

  it('a lost hat is forgotten once the round ends either way', () => {
    const r = clearRound(loseHat(startRound(at(2))), 100000, 7);
    expect(r.contest.hatLost).toBe(false);
    expect(eliminate(loseHat(startRound(at(2))), 0).hatLost).toBe(false);
    expect(startRound(at(2, { hatLost: true })).hatLost).toBe(false);
    expect(parseContest({ hatLost: true, lostOnClose: true })).toMatchObject({ hatLost: true, lostOnClose: true });
  });

  it('mergeContest keeps the better wins/bestMs/seen from either side', () => {
    const kept = at(2, { seen: false, wins: 0, bestMs: null });
    const other = at(4, { seen: true, wins: 2, bestMs: 6000 });
    const m = mergeContest(kept, other);
    expect(m.round).toBe(2);
    expect(m.seen).toBe(true);
    expect(m.wins).toBe(2);
    expect(m.bestMs).toBe(6000);
    expect(mergeContest(at(1, { bestMs: 5000 }), at(1, { bestMs: 8000 })).bestMs).toBe(5000);
  });

  it('parseContest falls back to the default for missing or bad fields', () => {
    expect(parseContest(null)).toEqual(defaultContest());
    const c = parseContest({ round: 9, order: ['veg', 'veg', 'x', 'pastry'], runMs: -1, wins: 3, bestMs: 1234, seen: true });
    expect(c.round).toBe(1);
    expect(c.order).toEqual(defaultContest().order);
    expect(c.runMs).toBe(0);
    expect(c.wins).toBe(3);
    expect(c.bestMs).toBe(1234);
    expect(c.seen).toBe(true);
  });

  it('an older save without contest loads the default', () => {
    const s = loadSave({ getItem: () => JSON.stringify({ ...defaultSave(), contest: undefined }) });
    expect(s.contest).toEqual(defaultContest());
  });
});

describe('cloud choice keeps contest wins', () => {
  it('keeping the cloud save keeps a win this device had', () => {
    const local = { ...defaultSave(), contest: at(1, { wins: 1, bestMs: 4000 }) };
    const cloud = { ...defaultSave(), contest: at(3) };
    const out = withContestFrom(cloud, local);
    expect(out.contest.round).toBe(3);
    expect(out.contest.wins).toBe(1);
    expect(out.contest.bestMs).toBe(4000);
  });

  it('keeping this device keeps a win the cloud had', () => {
    const local = { ...defaultSave(), contest: at(2) };
    const cloud = { ...defaultSave(), contest: at(1, { wins: 2, bestMs: 3000, seen: true }) };
    const out = withContestFrom(local, cloud);
    expect(out.contest.round).toBe(2);
    expect(out.contest.wins).toBe(2);
    expect(out.contest.seen).toBe(true);
  });
});

describe('leaving a round', () => {
  it('only leaving from the pause menu is a loss', () => {
    expect(leaveIsLoss('menuLeave')).toBe(true);
    expect(leaveIsLoss('blur')).toBe(false);
    expect(leaveIsLoss('closed')).toBe(false);
  });

  it('the round seed is the same for the hub and the kitchen, and changes with the run', () => {
    const c = at(3, { order: ['veg', 'sauce', 'protein', 'pastry'] });
    expect(roundSeed(c)).toBe(roundSeed({ ...c }));
    expect(roundSeed(c)).not.toBe(roundSeed(at(4, { order: c.order })));
    expect(roundSeed(c)).not.toBe(roundSeed(at(3, { order: ['pastry', 'sauce', 'protein', 'veg'] })));
  });
});

test('the test link opens the contest and sets the round but never a win', () => {
  const locked = { stars: {} as Record<number, number>, contest: defaultContest() };
  expect(contestUnlocked(locked)).toBe(false);
  const c = applyTestLink(defaultContest(), new URLSearchParams('?contest=1&round=4'));
  expect(contestUnlocked({ stars: {}, contest: c })).toBe(true);
  expect(c.round).toBe(4);
  expect(c.wins).toBe(0);
  expect(c.bestMs).toBeNull();
  // no link: nothing changes
  expect(applyTestLink(defaultContest(), new URLSearchParams(''))).toEqual(defaultContest());
});

test('the test link does not move a run that has started', () => {
  const started = { ...defaultContest(), round: 2 as const, runMs: 500000 };
  expect(applyTestLink(started, new URLSearchParams('?contest=1&round=5')).round).toBe(2);
  expect(applyTestLink({ ...defaultContest(), playing: true }, new URLSearchParams('?contest=1&round=5')).round).toBe(1);
  expect(applyTestLink(defaultContest(), new URLSearchParams('?contest=1&round=9')).round).toBe(1);
});

test('winning a run that jumped rounds by the test link records no win and no time', () => {
  const jumped = applyTestLink(defaultContest(), new URLSearchParams('?contest=1&round=5'));
  const r = clearRound(jumped, 150000, 7);
  expect(r.won).toBe(true);
  expect(r.contest.wins).toBe(0);
  expect(r.contest.bestMs).toBeNull();
  expect(r.contest.round).toBe(1);
  // the next, full run counts again
  let c = r.contest;
  for (let i = 0; i < 5; i++) c = clearRound(c, 100000, 7).contest;
  expect(c.wins).toBe(1);
  expect(c.bestMs).toBe(500000);
});
