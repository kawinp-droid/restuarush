import { allBranchStars, type BranchesSave } from '../branch/progress';
import { createRng } from '../rng';
import { COOK_STATIONS, type CookStation, type Station } from './menu';

export type ContestRound = 1 | 2 | 3 | 4 | 5;
export const CONTEST_ROUNDS = 5;
/** Stars in all (every Challenge level's best) that open the contest. */
export const CONTEST_UNLOCK_STARS = 500;

/**
 * Where the player is in the chef contest. Saved only between rounds: `playing` marks a round that
 * was started and not finished, so an app closed mid-round replays that round on the next open.
 */
export interface ContestSave {
  /** The one-time intro popup has been shown. */
  seen: boolean;
  /** The opening cutscene has played (before the first round 1). */
  introSeen: boolean;
  /** The round to play next. */
  round: ContestRound;
  /** The cook stations the player takes over, in order (one more each round after the first). */
  order: CookStation[];
  /** In-play time of this run's cleared rounds. */
  runMs: number;
  playing: boolean;
  wins: number;
  /** Fastest winning run; null before the first win. */
  bestMs: number | null;
  /** Opened by the `?contest=1` test link (before 500 stars). */
  open: boolean;
  /** This run skipped rounds by the test link: winning it records no win and no time. */
  jumped: boolean;
  /** A hat was lost in the round being played: closing the app now counts as elimination. */
  hatLost: boolean;
  /** The last run ended because the app was closed after a lost hat (the hub says so once). */
  lostOnClose: boolean;
  /** Stations whose how-to card has been shown ('plate' and the cook stations). */
  tips: string[];
}

export const defaultContest = (): ContestSave => ({
  seen: false, introSeen: false, round: 1, order: [...COOK_STATIONS], runMs: 0, playing: false, wins: 0, bestMs: null, open: false, jumped: false, hatLost: false, lostOnClose: false, tips: [],
});

const isCount = (v: unknown): v is number => typeof v === 'number' && Number.isInteger(v) && v >= 0;

function isOrder(v: unknown): v is CookStation[] {
  return Array.isArray(v) && v.length === COOK_STATIONS.length && COOK_STATIONS.every((s) => v.includes(s));
}

export function parseContest(raw: unknown): ContestSave {
  const out = defaultContest();
  if (typeof raw !== 'object' || raw === null) return out;
  const r = raw as Record<string, unknown>;
  if (typeof r.seen === 'boolean') out.seen = r.seen;
  if (typeof r.introSeen === 'boolean') out.introSeen = r.introSeen;
  if (isCount(r.round) && r.round >= 1 && r.round <= CONTEST_ROUNDS) out.round = r.round as ContestRound;
  if (isOrder(r.order)) out.order = [...r.order];
  if (isCount(r.runMs)) out.runMs = r.runMs;
  if (typeof r.playing === 'boolean') out.playing = r.playing;
  if (isCount(r.wins)) out.wins = r.wins;
  if (isCount(r.bestMs) && r.bestMs > 0) out.bestMs = r.bestMs;
  if (typeof r.open === 'boolean') out.open = r.open;
  if (typeof r.jumped === 'boolean') out.jumped = r.jumped;
  if (typeof r.hatLost === 'boolean') out.hatLost = r.hatLost;
  if (typeof r.lostOnClose === 'boolean') out.lostOnClose = r.lostOnClose;
  if (Array.isArray(r.tips)) out.tips = r.tips.filter((x): x is string => typeof x === 'string');
  return out;
}

/** Stars in all: the main shop's and every branch's. */
export function contestUnlocked(save: { stars: Record<number, number | undefined>; contest?: ContestSave; branches?: BranchesSave }): boolean {
  const stars = Object.values(save.stars).reduce<number>((a, b) => a + (b ?? 0), 0) + allBranchStars(save);
  // `seen`: the invitation was already shown, so a shop let in by an older rule keeps its place
  return stars >= CONTEST_UNLOCK_STARS || save.contest?.open === true || save.contest?.seen === true;
}

/**
 * The test link: `?contest=1` opens the contest on this device's save, `&round=N` jumps a run that
 * has not started to round N. It never touches wins or the best time, and a jumped run's win
 * records neither (see clearRound), so it cannot fake a ranking time.
 */
export function applyTestLink(c: ContestSave, params: URLSearchParams): ContestSave {
  if (params.get('contest') !== '1') return c;
  const out = { ...c, open: true };
  const n = Number(params.get('round'));
  const fresh = c.round === 1 && c.runMs === 0 && !c.playing;
  if (fresh && Number.isInteger(n) && n > 1 && n <= CONTEST_ROUNDS) return { ...out, round: n as ContestRound, jumped: true };
  return out;
}

/** The stations the player runs this round: plating always, plus one cook station per round after the first. */
export function playerStations(c: ContestSave): Station[] {
  return ['plate', ...c.order.slice(0, c.round - 1)];
}

export const startRound = (c: ContestSave): ContestSave => ({ ...c, playing: true, hatLost: false });

/** A mistake in the round being played (saved at once, so a closed app still knows). */
export const loseHat = (c: ContestSave): ContestSave => (c.hatLost ? c : { ...c, hatLost: true });

function shuffled(seed: number): CookStation[] {
  const rng = createRng(seed);
  const a = [...COOK_STATIONS];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

const freshRun = (c: ContestSave, seed: number): ContestSave => ({ ...c, round: 1, runMs: 0, order: shuffled(seed), playing: false, jumped: false, hatLost: false });

/** A round's three courses all served: on to the next round, or a win after round 5. */
export function clearRound(c: ContestSave, roundMs: number, seed: number): { contest: ContestSave; won: boolean } {
  const runMs = c.runMs + Math.max(0, Math.round(roundMs));
  if (c.round < CONTEST_ROUNDS) return { contest: { ...c, round: (c.round + 1) as ContestRound, runMs, playing: false, hatLost: false }, won: false };
  if (c.jumped) return { contest: freshRun(c, seed), won: true };
  const bestMs = c.bestMs === null ? runMs : Math.min(c.bestMs, runMs);
  return { contest: freshRun({ ...c, wins: c.wins + 1, bestMs }, seed), won: true };
}

/** Out of the contest: the run starts again at round 1. */
/** Knocked out: back to round 1, and signing up again plays the opening once more. */
export const eliminate = (c: ContestSave, seed: number): ContestSave => ({ ...freshRun(c, seed), introSeen: false });

/**
 * The app was closed mid-round. With no hat lost, that round replays (no loss, none of its time
 * counted). After a lost hat it counts as elimination, so closing the app cannot dodge a loss.
 */
export function resumeAfterClose(c: ContestSave, seed: number): ContestSave {
  if (!c.playing) return c;
  if (c.hatLost) return { ...eliminate(c, seed), lostOnClose: true };
  return { ...c, playing: false };
}

/** The run from `kept` (its opening flag too: it plays again after a knock-out); wins and the best time only move forward. */
export function mergeContest(kept: ContestSave, other: ContestSave): ContestSave {
  const times = [kept.bestMs, other.bestMs].filter((v): v is number => v !== null);
  return {
    ...kept,
    seen: kept.seen || other.seen,
    open: kept.open || other.open,
    wins: Math.max(kept.wins, other.wins),
    bestMs: times.length ? Math.min(...times) : null,
    tips: [...new Set([...kept.tips, ...other.tips])],
  };
}

/** The how-to card of `station` has been shown. */
export const seeTip = (c: ContestSave, station: string): ContestSave => (c.tips.includes(station) ? c : { ...c, tips: [...c.tips, station] });

/** How a round can be left before its end; only walking out through the pause menu counts as a loss. */
export type LeaveReason = 'menuLeave' | 'blur' | 'closed';
export const leaveIsLoss = (reason: LeaveReason): boolean => reason === 'menuLeave';

/** A seed fixed for one round of one run: the hub and the kitchen draw the same head chefs from it. */
export function roundSeed(c: ContestSave): number {
  const order = c.order.reduce((h, st) => h * 5 + COOK_STATIONS.indexOf(st) + 1, 0);
  return (c.round * 7919 + c.wins * 104729 + order * 31) >>> 0;
}
