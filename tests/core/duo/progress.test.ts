import { describe, expect, it } from 'vitest';
import { defaultDuo, duoPrize, finishDuoRound, mergeDuo, parseDuo, startDuoRun, applyGuestWin } from '../../../src/core/duo/progress';
import { standings } from '../../../src/core/duo/tournament';
import { defaultSave, loadSave, SAVE_KEY } from '../../../src/core/save';

const win = (score: number, n: number) => standings(score, Array.from({ length: n }, (_, i) => ({ id: `ai${i + 1}`, score: 0 })));
const lose = (score: number, n: number) => standings(score, Array.from({ length: n }, (_, i) => ({ id: `ai${i + 1}`, score: score + 100 })));

describe('duo progress', () => {
  it('moves to the next round with the winning score', () => {
    const r = finishDuoRound(defaultDuo(), startDuoRun(7, false), 120, win(120, 4));
    expect(r.qualified).toBe(true);
    expect(r.run).toMatchObject({ round: 2, total: 120 });
    expect(r.run!.aiAlive).toHaveLength(2);
  });

  it('keeps the round and total after a failed attempt', () => {
    const run = { ...startDuoRun(7, false), round: 2 as const, total: 120, aiAlive: ['ai1', 'ai2'] };
    const r = finishDuoRound(defaultDuo(), run, 300, lose(300, 2));
    expect(r.qualified).toBe(false);
    expect(r.run).toMatchObject({ round: 2, total: 120 });
    expect(r.prize).toBe(0);
  });

  it('crowns the champion and pays the prize', () => {
    const run = { ...startDuoRun(7, false), round: 3 as const, total: 500, aiAlive: ['ai4'] };
    const r = finishDuoRound(defaultDuo(), run, 400, win(400, 1));
    expect(r.champion).toBe(true);
    expect(r.run).toBeNull();
    expect(r.save).toMatchObject({ wins: 1, best: 900, run: null });
    expect(r.prize).toBe(30000);
    expect(finishDuoRound(r.save, run, 400, win(400, 1)).prize).toBe(15000);
  });

  it('pays half for a solo bot run but not for a takeover', () => {
    expect(duoPrize(0, false)).toBe(30000);
    expect(duoPrize(1, false)).toBe(15000);
    expect(duoPrize(0, true)).toBe(15000);
    const takeover = { ...startDuoRun(7, false), round: 3 as const, withBot: true, aiAlive: ['ai4'] };
    expect(finishDuoRound(defaultDuo(), takeover, 400, win(400, 1)).prize).toBe(30000);
  });

  it('pays the guest on a team win', () => {
    const g = applyGuestWin(defaultDuo(), false);
    expect(g.prize).toBe(30000);
    expect(g.save.wins).toBe(1);
  });

  it('parses junk to the default and merges by the larger stats', () => {
    expect(parseDuo(undefined)).toEqual(defaultDuo());
    expect(parseDuo('x')).toEqual(defaultDuo());
    expect(parseDuo({ wins: 'a', best: -3, run: { round: 9 } })).toEqual(defaultDuo());
    const run = startDuoRun(1, false);
    expect(parseDuo({ wins: 2, best: 900, run })).toEqual({ wins: 2, best: 900, run, soloRun: null });
    expect(mergeDuo({ run, soloRun: null, wins: 1, best: 50 }, { run: null, soloRun: null, wins: 3, best: 10 })).toEqual({ run, soloRun: null, wins: 3, best: 50 });
  });

  it('loads an old save without duo', () => {
    const { duo: _d, ...old } = defaultSave();
    const s = loadSave({ getItem: (k: string) => (k === SAVE_KEY ? JSON.stringify(old) : null) });
    expect(s.duo).toEqual(defaultDuo());
  });
});

describe('duo session run', () => {
  it('saves the run through onRun and resumes a saved one', async () => {
    const { DuoSession } = await import('../../../src/core/duo/session');
    const runs: unknown[] = [];
    const saved = { ...startDuoRun(4, true), round: 2 as const, total: 300, aiAlive: ['ai3', 'ai4'] };
    const s = new DuoSession({ seat: 'p1', link: null, profile: { name: 'me', avatar: null }, version: '0.8.0', botSpeed: 1.2, run: saved, onRun: (r) => runs.push(r) });
    s.ready();
    expect(s.startMatch()).toBe(true);
    expect(s.round).toBe(2);
    for (let t = 0; t < 190; t += 0.1) s.tick(0.1);
    expect(s.phase === 'roundEnd' || s.phase === 'champion').toBe(true);
    expect(runs.length).toBeGreaterThan(0);
    expect(runs[runs.length - 1]).toMatchObject({ seed: expect.any(Number) });
  });

  it('keeps a solo run and an online run in separate slots', () => {
    const online = { ...startDuoRun(7, false), round: 3 as const, total: 500, aiAlive: ['ai4'] };
    const save = { ...defaultDuo(), run: online };
    const r = finishDuoRound(save, startDuoRun(9, true), 120, win(120, 4));
    expect(r.save.run).toEqual(online);
    expect(r.save.soloRun).toMatchObject({ round: 2, solo: true });
    const won = finishDuoRound(r.save, { ...r.save.soloRun!, round: 3, aiAlive: ['ai4'] }, 900, win(900, 1));
    expect(won.save.soloRun).toBeNull();
    expect(won.save.run).toEqual(online);
  });

  it('moves an old saved solo run into the solo slot', () => {
    const d = parseDuo({ run: startDuoRun(4, true), wins: 1, best: 0 });
    expect(d.run).toBeNull();
    expect(d.soloRun).toMatchObject({ solo: true, seed: 4 });
  });
});
