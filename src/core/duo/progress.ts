import { DUO_PRIZE, SOLO_BOT_PRIZE_MULT } from './config';
import type { DuoRound } from './menu';
import { AI_TEAMS, aiSurvivors, qualifies, type Standing } from './tournament';

/** A tournament in progress, kept on the host's save. `seed` changes on every failed attempt, so a replay gets new AI scores. */
export interface DuoRun { round: DuoRound; total: number; seed: number; aiAlive: string[]; withBot: boolean; solo: boolean }

/** Duo progress on one player's save. An online run and a solo (bot) run are kept apart, so starting one never wipes the other. */
export interface DuoSave { run: DuoRun | null; soloRun: DuoRun | null; wins: number; best: number }

export const defaultDuo = (): DuoSave => ({ run: null, soloRun: null, wins: 0, best: 0 });

/** The save with this kind of run (solo or online) replaced. */
export const withRun = (save: DuoSave, solo: boolean, run: DuoRun | null): DuoSave => (solo ? { ...save, soloRun: run } : { ...save, run });

export const startDuoRun = (seed: number, solo: boolean): DuoRun => ({ round: 1, total: 0, seed, aiAlive: AI_TEAMS.map((t) => t.id), withBot: solo, solo });

const count = (v: unknown): number => (typeof v === 'number' && Number.isInteger(v) && v >= 0 ? v : 0);

function parseRun(raw: unknown): DuoRun | null {
  if (!raw || typeof raw !== 'object') return null;
  const r = raw as Record<string, unknown>;
  const ids = new Set(AI_TEAMS.map((t) => t.id));
  if (r.round !== 1 && r.round !== 2 && r.round !== 3) return null;
  if (typeof r.seed !== 'number' || !Number.isFinite(r.seed)) return null;
  if (!Array.isArray(r.aiAlive) || !r.aiAlive.every((x) => typeof x === 'string' && ids.has(x))) return null;
  return { round: r.round, total: count(r.total), seed: r.seed, aiAlive: [...r.aiAlive] as string[], withBot: r.withBot === true, solo: r.solo === true };
}

export function parseDuo(raw: unknown): DuoSave {
  if (!raw || typeof raw !== 'object') return defaultDuo();
  const r = raw as Record<string, unknown>;
  const run = parseRun(r.run);
  const soloRun = parseRun(r.soloRun);
  // saves from before the split kept a solo run in `run`
  if (run?.solo) return { run: null, soloRun: soloRun ?? run, wins: count(r.wins), best: count(r.best) };
  return { run: run && !run.solo ? run : null, soloRun: soloRun?.solo ? soloRun : null, wins: count(r.wins), best: count(r.best) };
}

/** The save the player kept, with the larger win count and best score of the two. */
export const mergeDuo = (kept: DuoSave, other: DuoSave): DuoSave => ({ run: kept.run, soloRun: kept.soloRun, wins: Math.max(kept.wins, other.wins), best: Math.max(kept.best, other.best) });

/** 30,000 for the first duo win, then 15,000; a solo run with the bot pays half (a bot takeover does not). */
export const duoPrize = (winsBefore: number, solo: boolean): number =>
  (winsBefore === 0 ? DUO_PRIZE.first : DUO_PRIZE.again) * (solo ? SOLO_BOT_PRIZE_MULT : 1);

/** Next run step after a round: qualifying adds the score and moves on; failing keeps round and total with a new seed. */
export function finishDuoRound(save: DuoSave, run: DuoRun, score: number, table: Standing[]): { save: DuoSave; run: DuoRun | null; qualified: boolean; champion: boolean; prize: number } {
  const qualified = qualifies(run.round, table);
  if (!qualified) {
    const next = { ...run, seed: (run.seed * 1103515245 + 12345) % 2147483648 };
    return { save: withRun(save, run.solo, next), run: next, qualified, champion: false, prize: 0 };
  }
  const total = run.total + score;
  if (run.round === 3) {
    const prize = duoPrize(save.wins, run.solo);
    return { save: { ...withRun(save, run.solo, null), wins: save.wins + 1, best: Math.max(save.best, total) }, run: null, qualified, champion: true, prize };
  }
  const next: DuoRun = { ...run, round: (run.round + 1) as DuoRound, total, aiAlive: aiSurvivors(run.round, table) };
  return { save: withRun(save, run.solo, next), run: next, qualified, champion: false, prize: 0 };
}

/** The guest's side of a team win: the prize and the win count (the run itself lives on the host). */
export function applyGuestWin(save: DuoSave, solo: false): { save: DuoSave; prize: number } {
  return { save: { ...save, wins: save.wins + 1 }, prize: duoPrize(save.wins, solo) };
}
