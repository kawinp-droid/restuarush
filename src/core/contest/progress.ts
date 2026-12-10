import { allBranchStars, type BranchesSave } from '../branch/progress';
import { createRng } from '../rng';
import { CONTEST_PRIZE, type ContestPrize } from './config';
import { COOK_STATIONS, type CookStation, type Station } from './menu';

export type ContestRound = 1 | 2 | 3 | 4 | 5;
export const CONTEST_ROUNDS = 5;
/** Stars in all (every Challenge level's best) that open the contest. */
export const CONTEST_UNLOCK_STARS = 500;

/** Which contest is being played: the normal one, or All Star (opened by the first normal win). */
export type ContestMode = 'normal' | 'allStar';

/**
 * One contest run (normal or All Star). Saved only between rounds: `playing` marks a round that
 * was started and not finished, so an app closed mid-round replays that round on the next open.
 */
export interface ContestRun {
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
  /** This run skipped rounds by the test link: winning it records no win and no time. */
  jumped: boolean;
  /** A hat was lost in the round being played: closing the app now counts as elimination. */
  hatLost: boolean;
  /** In-play ms of the round being played when its last hat was lost (added to runMs if the app is closed). */
  attemptMs: number;
  /** The last run ended because the app was closed after a lost hat (the hub says so once). */
  lostOnClose: boolean;
  /** v0.7.4: this mode's first champion prize has been paid (later wins pay the smaller prize). */
  prizePaid: boolean;
}

/** Where the player is in the chef contest: the normal run itself, plus the All Star run. */
export interface ContestSave extends ContestRun {
  /** The one-time intro popup has been shown. */
  seen: boolean;
  /** Opened by the `?contest=1` test link (before 500 stars). */
  open: boolean;
  /** Stations whose how-to card has been shown ('plate' and the cook stations). */
  tips: string[];
  /** The All Star run (docs/superpowers/specs/2026-12-09-allstar-design.md); the ranking counts only its time. */
  allStar: ContestRun;
  /** The mode picked on the hub. */
  mode: ContestMode;
  /** All Star opened by the `?allstar=1` test link (before a normal win). */
  allStarOpen: boolean;
  /** v0.7.1: the All Star stats that v0.7.0 copied from the normal run have been cleared (once). */
  allStarFixed: boolean;
  /** v0.7.2: the normal time has been offered to the new normal ranking board. */
  normalRanked: boolean;
}

export const defaultRun = (): ContestRun => ({
  introSeen: false, round: 1, order: [...COOK_STATIONS], runMs: 0, playing: false, wins: 0, bestMs: null, jumped: false, hatLost: false, attemptMs: 0, lostOnClose: false, prizePaid: false,
});

export const defaultContest = (): ContestSave => ({
  ...defaultRun(), seen: false, open: false, tips: [], allStar: defaultRun(), mode: 'normal', allStarOpen: false, allStarFixed: true, normalRanked: true,
});

const isCount = (v: unknown): v is number => typeof v === 'number' && Number.isInteger(v) && v >= 0;

function isOrder(v: unknown): v is CookStation[] {
  return Array.isArray(v) && v.length === COOK_STATIONS.length && COOK_STATIONS.every((s) => v.includes(s));
}

export function parseRun(raw: unknown): ContestRun {
  const out = defaultRun();
  if (typeof raw !== 'object' || raw === null) return out;
  const r = raw as Record<string, unknown>;
  if (typeof r.introSeen === 'boolean') out.introSeen = r.introSeen;
  if (isCount(r.round) && r.round >= 1 && r.round <= CONTEST_ROUNDS) out.round = r.round as ContestRound;
  if (isOrder(r.order)) out.order = [...r.order];
  if (isCount(r.runMs)) out.runMs = r.runMs;
  if (typeof r.playing === 'boolean') out.playing = r.playing;
  if (isCount(r.wins)) out.wins = r.wins;
  if (isCount(r.bestMs) && r.bestMs > 0) out.bestMs = r.bestMs;
  if (typeof r.jumped === 'boolean') out.jumped = r.jumped;
  if (typeof r.hatLost === 'boolean') out.hatLost = r.hatLost;
  if (isCount(r.attemptMs)) out.attemptMs = r.attemptMs;
  if (typeof r.lostOnClose === 'boolean') out.lostOnClose = r.lostOnClose;
  if (typeof r.prizePaid === 'boolean') out.prizePaid = r.prizePaid;
  return out;
}

export function parseContest(raw: unknown): ContestSave {
  const out: ContestSave = { ...defaultContest(), ...parseRun(raw) };
  if (typeof raw !== 'object' || raw === null) return out;
  const r = raw as Record<string, unknown>;
  if (typeof r.seen === 'boolean') out.seen = r.seen;
  if (typeof r.open === 'boolean') out.open = r.open;
  if (Array.isArray(r.tips)) out.tips = r.tips.filter((x): x is string => typeof x === 'string');
  if (r.mode === 'allStar') out.mode = 'allStar';
  if (typeof r.allStarOpen === 'boolean') out.allStarOpen = r.allStarOpen;
  if (typeof r.allStar === 'object' && r.allStar !== null) out.allStar = parseRun(r.allStar);
  // v0.7.0 copied the normal wins and best time into All Star; v0.7.1 starts All Star from zero.
  // A save still holding that copy (the very same numbers, not yet fixed) loses it, once.
  if (r.allStarFixed !== true && out.allStar.wins > 0 && out.allStar.wins === out.wins && out.allStar.bestMs === out.bestMs) {
    out.allStar = { ...out.allStar, wins: 0, bestMs: null };
  }
  out.allStarFixed = true;
  out.normalRanked = true;
  return out;
}

/** All Star opens with the first normal win (or the test link). */
export const allStarUnlocked = (c: ContestSave): boolean => c.wins > 0 || c.allStar.wins > 0 || c.allStarOpen;

/** The mode being played: the hub's pick, normal while All Star is still locked. */
export const activeMode = (c: ContestSave): ContestMode => (c.mode === 'allStar' && allStarUnlocked(c) ? 'allStar' : 'normal');

const RUN_KEYS = Object.keys(defaultRun()) as (keyof ContestRun)[];
const pickRun = (c: ContestRun): ContestRun => Object.fromEntries(RUN_KEYS.map((k) => [k, c[k]])) as unknown as ContestRun;

/** The run of `mode`. */
export const runOf = (c: ContestSave, mode: ContestMode): ContestRun => (mode === 'allStar' ? c.allStar : pickRun(c));

/** `c` with the run of `mode` replaced (the other run untouched). */
export const withRun = (c: ContestSave, mode: ContestMode, run: ContestRun): ContestSave =>
  (mode === 'allStar' ? { ...c, allStar: pickRun(run) } : { ...c, ...pickRun(run) });

/** Stars in all: the main shop's and every branch's. */
export function contestUnlocked(save: { stars: Record<number, number | undefined>; contest?: ContestSave; branches?: BranchesSave }): boolean {
  const stars = Object.values(save.stars).reduce<number>((a, b) => a + (b ?? 0), 0) + allBranchStars(save);
  // `seen`: the invitation was already shown, so a shop let in by an older rule keeps its place
  return stars >= CONTEST_UNLOCK_STARS || save.contest?.open === true || save.contest?.seen === true;
}

/**
 * The test link: `?contest=1` opens the contest on this device's save, `&allstar=1` opens All Star
 * and picks it, `&round=N` jumps that mode's run to round N if it has not started. It never touches
 * wins or the best time, and a jumped run's win records neither (see clearRound), so it cannot fake
 * a ranking time.
 */
export function applyTestLink(c: ContestSave, params: URLSearchParams): ContestSave {
  if (params.get('contest') !== '1') return c;
  const all = params.get('allstar') === '1';
  const out: ContestSave = all ? { ...c, open: true, allStarOpen: true, mode: 'allStar' } : { ...c, open: true };
  const mode: ContestMode = all ? 'allStar' : 'normal';
  const run = runOf(out, mode);
  const n = Number(params.get('round'));
  const fresh = run.round === 1 && run.runMs === 0 && !run.playing;
  if (fresh && Number.isInteger(n) && n > 1 && n <= CONTEST_ROUNDS) return withRun(out, mode, { ...run, round: n as ContestRound, jumped: true });
  return out;
}

/** The stations the player runs this round: plating always, plus one cook station per round after the first. */
export function playerStations(c: ContestRun): Station[] {
  return ['plate', ...c.order.slice(0, c.round - 1)];
}

export const startRound = <T extends ContestRun>(c: T): T => ({ ...c, playing: true, hatLost: false, attemptMs: 0 });

/** A mistake in the round being played (saved at once, so a closed app still knows). */
export const loseHat = <T extends ContestRun>(c: T, attemptMs = 0): T => ({ ...c, hatLost: true, attemptMs: Math.max(c.attemptMs, Math.round(attemptMs)) });

function shuffled(seed: number): CookStation[] {
  const rng = createRng(seed);
  const a = [...COOK_STATIONS];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

const freshRun = <T extends ContestRun>(c: T, seed: number): T => ({ ...c, round: 1, runMs: 0, order: shuffled(seed), playing: false, jumped: false, hatLost: false, attemptMs: 0 });

/** "เริ่มใหม่ตั้งแต่รอบ 1" on the hub: a fresh run (time back to zero, a new station order; the opening does not replay). */
export const restartRun = <T extends ContestRun>(c: T, seed: number): T => freshRun(c, seed);

/**
 * A round's three courses all served: on to the next round, or a win after round 5. A real win pays
 * `prize.first` the first time (`prizePaid`) and `prize.again` after that; a jumped run's win pays nothing.
 */
export function clearRound<T extends ContestRun>(c: T, roundMs: number, seed: number, prize: ContestPrize = { first: 0, again: 0 }): { contest: T; won: boolean; prize: number } {
  const runMs = c.runMs + Math.max(0, Math.round(roundMs));
  if (c.round < CONTEST_ROUNDS) return { contest: { ...c, round: (c.round + 1) as ContestRound, runMs, playing: false, hatLost: false }, won: false, prize: 0 };
  if (c.jumped) return { contest: freshRun(c, seed), won: true, prize: 0 };
  const bestMs = c.bestMs === null ? runMs : Math.min(c.bestMs, runMs);
  const paid = c.prizePaid ? prize.again : prize.first;
  return { contest: freshRun({ ...c, wins: c.wins + 1, bestMs, prizePaid: true }, seed), won: true, prize: paid };
}

/**
 * Knocked out (v0.7.0 checkpoint, both modes): the same round again with the same stations. The
 * lost attempt's in-play `lostMs` is added to the run's time, so retries make the final time longer.
 */
export const eliminate = <T extends ContestRun>(c: T, lostMs: number): T =>
  ({ ...c, runMs: c.runMs + Math.max(0, Math.round(lostMs)), playing: false, hatLost: false, attemptMs: 0 });

/**
 * The app was closed mid-round. With no hat lost, that round replays (no loss, none of its time
 * counted). After a lost hat it counts as elimination, so closing the app cannot dodge a loss.
 */
export function resumeAfterClose<T extends ContestRun>(c: T): T {
  if (!c.playing) return c;
  if (c.hatLost) return { ...eliminate(c, c.attemptMs), lostOnClose: true };
  return { ...c, playing: false };
}

const bestOf = (a: number | null, b: number | null): number | null => (a === null ? b : b === null ? a : Math.min(a, b));

/** The runs from `kept` (its opening flag too: it plays again after a knock-out); wins and the best time only move forward. */
export function mergeContest(kept: ContestSave, other: ContestSave): ContestSave {
  return {
    ...kept,
    seen: kept.seen || other.seen,
    open: kept.open || other.open,
    wins: Math.max(kept.wins, other.wins),
    bestMs: bestOf(kept.bestMs, other.bestMs),
    prizePaid: kept.prizePaid || other.prizePaid,
    tips: [...new Set([...kept.tips, ...other.tips])],
    allStarOpen: kept.allStarOpen || other.allStarOpen,
    allStar: { ...kept.allStar, wins: Math.max(kept.allStar.wins, other.allStar.wins), bestMs: bestOf(kept.allStar.bestMs, other.allStar.bestMs), prizePaid: kept.allStar.prizePaid || other.allStar.prizePaid },
  };
}

export interface PastPrize { mode: ContestMode; coins: number }

/** Champions from before the prize money (v0.7.4) who never got their first prize, per mode. */
export function pastPrizes(c: ContestSave): PastPrize[] {
  const out: PastPrize[] = [];
  if (c.wins > 0 && !c.prizePaid) out.push({ mode: 'normal', coins: CONTEST_PRIZE.normal.first });
  if (c.allStar.wins > 0 && !c.allStar.prizePaid) out.push({ mode: 'allStar', coins: CONTEST_PRIZE.allStar.first });
  return out;
}

/** Pays every past prize (the same save back when there is none). */
export function claimPastPrizes<T extends { coins: number; syncPending: boolean; contest: ContestSave }>(save: T): T {
  const due = pastPrizes(save.contest);
  if (due.length === 0) return save;
  const coins = due.reduce((n, p) => n + p.coins, 0);
  return { ...save, coins: save.coins + coins, syncPending: true, contest: {
    ...save.contest,
    prizePaid: save.contest.prizePaid || due.some((p) => p.mode === 'normal'),
    allStar: { ...save.contest.allStar, prizePaid: save.contest.allStar.prizePaid || due.some((p) => p.mode === 'allStar') },
  } };
}

/** The how-to card of `station` has been shown. */
export const seeTip = (c: ContestSave, station: string): ContestSave => (c.tips.includes(station) ? c : { ...c, tips: [...c.tips, station] });

/** How a round can be left before its end; only walking out through the pause menu counts as a loss. */
export type LeaveReason = 'menuLeave' | 'blur' | 'closed';
export const leaveIsLoss = (reason: LeaveReason): boolean => reason === 'menuLeave';

/** A seed fixed for one round of one run: the hub and the kitchen draw the same head chefs from it. */
export function roundSeed(c: ContestRun): number {
  const order = c.order.reduce((h, st) => h * 5 + COOK_STATIONS.indexOf(st) + 1, 0);
  return (c.round * 7919 + c.wins * 104729 + order * 31) >>> 0;
}
