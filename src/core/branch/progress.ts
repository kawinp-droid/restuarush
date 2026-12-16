import { defaultDecor, parseDecor, type DecorState } from '../decor';
import type { SaveData } from '../save';
import type { Stars } from '../types';
import { BRANCHES, BRANCH_IDS, type BranchId } from './data';

/** One branch's progress: its own level stars, upgrades and decor (coins are the shared wallet). */
export interface BranchSave {
  unlocked: boolean;
  /** The opening cutscene has played. */
  introSeen: boolean;
  stars: Record<number, Stars>;
  upgrades: Record<string, number>;
  decor: DecorState;
  /** When the branch was last played (ms; 0 = never): the list shows it first. */
  lastPlayedAt: number;
  /** Stations whose how-to tip has been shown. */
  tips: string[];
  /** Test link `?branch=<id>&level=N`: the map opens up to this level (never writes stars). */
  linkLevel: number;
}

export type BranchesSave = Record<BranchId, BranchSave>;

export const defaultBranch = (): BranchSave => ({ unlocked: false, introSeen: false, stars: {}, upgrades: {}, decor: defaultDecor(), lastPlayedAt: 0, tips: [], linkLevel: 0 });

export function defaultBranches(): BranchesSave {
  return Object.fromEntries(BRANCH_IDS.map((b) => [b, defaultBranch()])) as BranchesSave;
}

const isObj = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);
const isCount = (v: unknown): v is number => typeof v === 'number' && Number.isInteger(v) && v >= 0;

function parseOne(raw: unknown): BranchSave {
  const out = defaultBranch();
  if (!isObj(raw)) return out;
  if (typeof raw.unlocked === 'boolean') out.unlocked = raw.unlocked;
  if (typeof raw.introSeen === 'boolean') out.introSeen = raw.introSeen;
  if (isObj(raw.stars)) {
    for (const [k, v] of Object.entries(raw.stars)) {
      const lvl = Number(k);
      if (Number.isInteger(lvl) && lvl >= 1 && isCount(v) && v <= 3) out.stars[lvl] = v as Stars;
    }
  }
  if (isObj(raw.upgrades)) for (const [k, v] of Object.entries(raw.upgrades)) if (isCount(v) && v > 0) out.upgrades[k] = v;
  out.decor = parseDecor(raw.decor);
  if (isCount(raw.lastPlayedAt)) out.lastPlayedAt = raw.lastPlayedAt;
  if (isCount(raw.linkLevel)) out.linkLevel = raw.linkLevel;
  if (Array.isArray(raw.tips)) out.tips = [...new Set(raw.tips.filter((x): x is string => typeof x === 'string'))];
  return out;
}

/** A save from before branches (or junk) gives every branch locked. */
export function parseBranches(raw: unknown): BranchesSave {
  const out = defaultBranches();
  if (!isObj(raw)) return out;
  for (const b of BRANCH_IDS) out[b] = parseOne(raw[b]);
  return out;
}

export const branchStars = (b: BranchSave): number => Object.values(b.stars).reduce<number>((a, s) => a + (s ?? 0), 0);

export function allBranchStars(save: Pick<SaveData, 'branches'> | { branches?: BranchesSave }): number {
  const br = save.branches;
  if (!br) return 0;
  return BRANCH_IDS.reduce((a, b) => a + (br[b] ? branchStars(br[b]) : 0), 0);
}

/** Highest main level cleared with at least one star. */
export function mainBestLevel(save: Pick<SaveData, 'stars'>): number {
  let best = 0;
  for (const [lvl, st] of Object.entries(save.stars)) if ((st ?? 0) > 0) best = Math.max(best, Number(lvl));
  return best;
}

export const branchGateOpen = (save: Pick<SaveData, 'stars'>, id: BranchId): boolean => mainBestLevel(save) >= BRANCHES[id].unlockLevel;

/** The menu's branch button: open from the first branch's level, or once any branch is open. */
export const branchesOpen = (save: Pick<SaveData, 'stars' | 'branches'>): boolean =>
  BRANCH_IDS.some((b) => save.branches[b].unlocked || branchGateOpen(save, b));

const withBranch = (save: SaveData, id: BranchId, b: BranchSave): SaveData => ({ ...save, branches: { ...save.branches, [id]: b } });

/** Pay to open a branch: null below the gate, with too few coins, or when it is already open. */
export function buyBranch(save: SaveData, id: BranchId): SaveData | null {
  const cur = save.branches[id];
  const cost = BRANCHES[id].cost;
  if (cur.unlocked || !branchGateOpen(save, id) || save.coins < cost) return null;
  return withBranch({ ...save, coins: save.coins - cost }, id, { ...cur, unlocked: true });
}

export const seeIntro = (save: SaveData, id: BranchId): SaveData =>
  save.branches[id].introSeen ? save : withBranch(save, id, { ...save.branches[id], introSeen: true });

/** Record a level's stars, keeping the best. */
export function setBranchStars(save: SaveData, id: BranchId, level: number, stars: Stars): SaveData {
  const cur = save.branches[id];
  if ((cur.stars[level] ?? 0) >= stars) return save;
  return withBranch(save, id, { ...cur, stars: { ...cur.stars, [level]: stars } });
}

/** The next level to play in a branch (one past the best cleared). */
export function branchNextLevel(b: BranchSave): number {
  let best = 0;
  for (const [lvl, st] of Object.entries(b.stars)) if ((st ?? 0) > 0) best = Math.max(best, Number(lvl));
  return best + 1;
}

/** The highest level the map lets the player start: one past the best cleared, or the test link's. */
export const branchOpenLevel = (b: BranchSave): number => Math.max(branchNextLevel(b), b.linkLevel);

/**
 * The test link: `?branch=<id>` opens that branch on this device's save (no coins, intro still
 * plays), `&level=N` lets its map start any level up to N. Never writes stars or coins. Dev server only.
 */
export function applyBranchLink(save: SaveData, params: URLSearchParams, dev: boolean): SaveData {
  const id = params.get('branch');
  // only the dev server takes it: a shared link must not open a branch for free in the real game
  if (!dev || !id || !(BRANCH_IDS as readonly string[]).includes(id)) return save;
  const b = id as BranchId;
  const cur = save.branches[b];
  const n = Number(params.get('level'));
  const linkLevel = Number.isInteger(n) && n > 1 ? Math.max(cur.linkLevel, n) : cur.linkLevel;
  return withBranch(save, b, { ...cur, unlocked: true, linkLevel });
}

export const touchBranch = (save: SaveData, id: BranchId, now: number): SaveData => withBranch(save, id, { ...save.branches[id], lastPlayedAt: now });

/** The id a seen boss entrance is kept under: one per level, so a boss who comes back stronger gets a full entrance again. */
export const bossTipId = (level: number): string => `boss:${level}`;
export const seeBranchTip = (save: SaveData, id: BranchId, station: string): SaveData =>
  save.branches[id].tips.includes(station) ? save : withBranch(save, id, { ...save.branches[id], tips: [...save.branches[id].tips, station] });

/** The list's order: the last played first, then the rest in their usual order. */
export function branchListOrder(save: Pick<SaveData, 'branches'>): BranchId[] {
  const last = [...BRANCH_IDS].sort((a, b) => save.branches[b].lastPlayedAt - save.branches[a].lastPlayedAt)[0];
  if (!save.branches[last].lastPlayedAt) return [...BRANCH_IDS];
  return [last, ...BRANCH_IDS.filter((b) => b !== last)];
}
