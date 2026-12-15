import { LEVEL_CAP } from './config';
import { parseAvatar } from './avatars';
import { defaultContest, parseContest, type ContestSave } from './contest/progress';
import { defaultDuo, parseDuo, type DuoSave } from './duo/progress';
import { defaultBranches, parseBranches, type BranchesSave } from './branch/progress';
import { defaultCheckin, parseCheckin, type CheckinState } from './checkin';
import { defaultDecor, parseDecor, type DecorState } from './decor';
import { defaultThemes, parseThemes, type ThemeState } from './themes';
import { parseDaily, type DailyMissions } from './missions';
import { parseFriends, type Friends } from './regulars';
import { parseHelperEnergy, parseHelperLevels, parseHelpers, type HelperEnergy, type HelperLevels, type HelperState } from './helpers';
import { DEFAULT_CHEF, parseChef, type ChefConfig } from './chef';
import type { Stars } from './types';
import { isOddId, type OddId } from './oddGuide';
import { isTutorialId, seenFromProgress, type TutorialId } from './tutorial';
import { refundAboveMax, UPGRADES, upgradeCost, type UpgradeId } from './upgrades';

export interface EndlessStats { rounds: number; totalEarned: number; bestRound: number }

export interface SaveData {
  version: 2;
  coins: number;
  upgrades: Partial<Record<UpgradeId, number>>;
  stars: Record<number, Stars>;
  muted: boolean;
  /** null until the player names the shop. */
  shopName: string | null;
  musicMuted: boolean;
  endless: EndlessStats;
  /** Something the ranking shows changed and has not reached the server yet. */
  syncPending: boolean;
  lang: 'th' | 'en';
  /** Tutorials already shown (see core/tutorial). */
  tutorials: TutorialId[];
  /** Mixed dishes already walked through hands-on (see core/oddGuide): one id per odd mix. */
  oddSeen: OddId[];
  /** First-time tips already shown in a round: the secret critic, the delivery phone. */
  tips: TipId[];
  /** Today's missions (core/missions); null until first made. */
  daily: DailyMissions | null;
  /** Shop decor bought and put up (core/decor). */
  decor: DecorState;
  /** Shop themes bought and the one up (core/themes). */
  themes: ThemeState;
  /** Friendship points with each regular (core/regulars). */
  friends: Friends;
  /** Helpers hired today (core/helpers); null until the first hire. */
  helpers: HelperState | null;
  /** Each helper's level, bought for good. */
  helperLevels: HelperLevels;
  /** Stamina each helper has used; a helper who ran out takes the next round off. */
  helperEnergy: HelperEnergy;
  /** Daily check-in reward (core/checkin). */
  checkin: CheckinState;
  /** Profile picture id (core/avatars); null = the default. */
  avatar: string | null;
  /** The player's own chef (core/chef); shown wherever the fixed girl appeared. */
  chef: ChefConfig;
  /** Whether the "แต่งเชฟ" first-launch prompt was shown (or dismissed). */
  chefSeen: boolean;
  /** Chef contest progress (core/contest/progress). */
  contest: ContestSave;
  /** Duo co-op progress (core/duo/progress). */
  duo: DuoSave;
  /** The branch shops (core/branch/progress); coins stay the one wallet above. */
  branches: BranchesSave;
  /** When play last changed this save (ms); see core/cloudSync. */
  savedAt: number;
  /** The `savedAt` this device and the cloud last agreed on; null = never synced. */
  syncedAt: number | null;
}

export const SAVE_KEY = 'restuarush.save';

export function defaultSave(): SaveData {
  return {
    version: 2, coins: 0, upgrades: {}, stars: {}, muted: false,
    shopName: null, musicMuted: false, endless: { rounds: 0, totalEarned: 0, bestRound: 0 }, syncPending: false, lang: 'th', tutorials: [], oddSeen: [], tips: [], daily: null, decor: defaultDecor(), themes: defaultThemes(), friends: {}, helpers: null, helperLevels: {}, helperEnergy: {}, checkin: defaultCheckin(), avatar: null, chef: { ...DEFAULT_CHEF }, chefSeen: false, contest: defaultContest(), duo: defaultDuo(), branches: defaultBranches(), savedAt: 0, syncedAt: null,
  };
}

const isObj = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);
const isCount = (v: unknown): v is number => typeof v === 'number' && Number.isInteger(v) && v >= 0;

export function loadSave(storage: Pick<Storage, 'getItem'>): SaveData {
  const out = defaultSave();
  let raw: unknown;
  try {
    raw = JSON.parse(storage.getItem(SAVE_KEY) ?? 'null');
  } catch {
    return out;
  }
  // version 1 (first release) has a subset of the version 2 fields
  if (!isObj(raw) || (raw.version !== 1 && raw.version !== 2)) return out;
  if (isCount(raw.coins)) out.coins = raw.coins;
  if (isObj(raw.upgrades)) {
    for (const u of UPGRADES) {
      const v = raw.upgrades[u.id];
      if (!isCount(v) || v <= 0) continue;
      out.upgrades[u.id] = Math.min(v, u.maxLevel);
      out.coins += refundAboveMax(u, v);
    }
  }
  if (isObj(raw.stars)) {
    for (const [k, v] of Object.entries(raw.stars)) {
      const lvl = Number(k);
      if (Number.isInteger(lvl) && lvl >= 1 && isCount(v) && v <= 3) out.stars[lvl] = v as Stars;
    }
  }
  if (typeof raw.muted === 'boolean') out.muted = raw.muted;
  if (typeof raw.shopName === 'string') out.shopName = cleanShopName(raw.shopName);
  if (typeof raw.musicMuted === 'boolean') out.musicMuted = raw.musicMuted;
  if (raw.lang === 'th' || raw.lang === 'en') out.lang = raw.lang;
  if (isObj(raw.endless)) {
    for (const k of ['rounds', 'totalEarned', 'bestRound'] as const) {
      const v = raw.endless[k];
      if (isCount(v)) out.endless[k] = v;
    }
  }
  if (typeof raw.syncPending === 'boolean') out.syncPending = raw.syncPending;
  out.daily = parseDaily(raw.daily);
  out.decor = parseDecor(raw.decor);
  out.themes = parseThemes(raw.themes);
  out.friends = parseFriends(raw.friends);
  out.helpers = parseHelpers(raw.helpers);
  out.helperLevels = parseHelperLevels(raw.helperLevels);
  out.helperEnergy = parseHelperEnergy(raw.helperEnergy);
  out.checkin = parseCheckin(raw.checkin);
  out.avatar = parseAvatar(raw.avatar);
  out.chef = parseChef(raw.chef);
  if (typeof raw.chefSeen === 'boolean') out.chefSeen = raw.chefSeen;
  out.contest = parseContest(raw.contest);
  out.duo = parseDuo(raw.duo);
  // v0.7.1 cleared the All Star stats v0.7.0 copied: upload the row again so the copied time leaves the board
  const rc = raw.contest as { allStarFixed?: unknown; allStar?: unknown; normalRanked?: unknown } | undefined;
  if (rc && typeof rc === 'object' && rc.allStar && rc.allStarFixed !== true) out.syncPending = true;
  // v0.7.2 added the normal contest board: a normal champion uploads once to appear on it
  if (rc && typeof rc === 'object' && rc.normalRanked !== true && out.contest.wins > 0) out.syncPending = true;
  // the All Star champion picture needs a real All Star win
  if (out.avatar === 'allstar_champion' && out.contest.allStar.wins === 0) out.avatar = null;
  out.branches = parseBranches(raw.branches);
  if (isCount(raw.savedAt)) out.savedAt = raw.savedAt;
  if (isCount(raw.syncedAt)) out.syncedAt = raw.syncedAt;
  // saves from before tutorials: skip what the player has already got past
  out.tutorials = Array.isArray(raw.tutorials) ? [...new Set(raw.tutorials.filter(isTutorialId))] : seenFromProgress(out);
  out.oddSeen = Array.isArray(raw.oddSeen) ? [...new Set(raw.oddSeen.filter(isOddId))] : [];
  out.tips = Array.isArray(raw.tips) ? [...new Set(raw.tips.filter(isTipId))] : [];
  return out;
}

export const TIP_IDS = ['critic', 'phone'] as const;
export type TipId = (typeof TIP_IDS)[number];
const isTipId = (v: unknown): v is TipId => (TIP_IDS as readonly unknown[]).includes(v);

/** The save with `id` marked as shown. */
export function markTip(save: SaveData, id: TipId): SaveData {
  return save.tips.includes(id) ? save : { ...save, tips: [...save.tips, id] };
}

/** The save with this mixed dish marked as already walked through (core/oddGuide). */
export function markOddSeen(save: SaveData, id: OddId): SaveData {
  return save.oddSeen.includes(id) ? save : { ...save, oddSeen: [...save.oddSeen, id] };
}

export function writeSave(storage: Pick<Storage, 'setItem'>, data: SaveData): void {
  try {
    storage.setItem(SAVE_KEY, JSON.stringify(data));
  } catch {
    // Storage full or blocked: keep playing; progress stays in memory.
  }
}

export function highestUnlockedLevel(save: SaveData, cap: number | null = LEVEL_CAP): number {
  let best = 0;
  for (const [k, v] of Object.entries(save.stars)) if (v > 0) best = Math.max(best, Number(k));
  const next = best + 1;
  return cap === null ? next : Math.min(next, cap);
}

export function recordRound(save: SaveData, level: number, coinsEarned: number, stars: Stars): SaveData {
  const prev = save.stars[level] ?? 0;
  const nextStars = { ...save.stars };
  if (stars > prev) nextStars[level] = stars;
  return { ...save, coins: save.coins + coinsEarned, stars: nextStars };
}

export function recordEndless(save: SaveData, coinsEarned: number): SaveData {
  const e = save.endless;
  return {
    ...save,
    coins: save.coins + coinsEarned,
    endless: { rounds: e.rounds + 1, totalEarned: e.totalEarned + coinsEarned, bestRound: Math.max(e.bestRound, coinsEarned) },
  };
}

export function buyUpgrade(save: SaveData, id: UpgradeId): SaveData | null {
  const def = UPGRADES.find((u) => u.id === id);
  if (!def) return null;
  const cur = save.upgrades[id] ?? 0;
  const cost = upgradeCost(def, cur);
  if (cost === null || save.coins < cost) return null;
  return { ...save, coins: save.coins - cost, upgrades: { ...save.upgrades, [id]: cur + 1 } };
}

export const SHOP_NAME_MAX = 16;

/** Trim, collapse whitespace and cap at 16 visible characters; empty → null. */
export function cleanShopName(raw: string): string | null {
  const s = raw.replace(/\s+/g, ' ').trim();
  if (!s) return null;
  return graphemes(s).slice(0, SHOP_NAME_MAX).join('').trim();
}

/** Visible characters: a Thai consonant keeps its vowel and tone marks. */
export function graphemes(s: string): string[] {
  const Seg = (Intl as unknown as { Segmenter?: new (l: string, o: { granularity: 'grapheme' }) => { segment(t: string): Iterable<{ segment: string }> } }).Segmenter;
  if (Seg) return Array.from(new Seg('th', { granularity: 'grapheme' }).segment(s), (x) => x.segment);
  // old browsers: attach combining marks (Thai above/below vowels and tones) to the previous letter
  const out: string[] = [];
  for (const ch of s) {
    if (out.length && /[ัิ-ฺ็-๎̀-ͯ]/.test(ch)) out[out.length - 1] += ch;
    else out.push(ch);
  }
  return out;
}

/** Fallback name when the player skips naming: ร้านอร่อย #1234. */
export function randomShopName(rand: () => number, prefix = 'ร้านอร่อย'): string {
  const n = 1000 + Math.floor(Math.min(0.9999, Math.max(0, rand())) * 9000);
  return `${prefix} #${n}`;
}
