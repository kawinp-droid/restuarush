import { LEVEL_CAP } from './config';
import type { Stars } from './types';
import { UPGRADE_IDS, UPGRADES, upgradeCost, type UpgradeId } from './upgrades';

export interface SaveData {
  version: 1;
  coins: number;
  upgrades: Partial<Record<UpgradeId, number>>;
  stars: Record<number, Stars>;
  muted: boolean;
}

export const SAVE_KEY = 'restuarush.save';

export function defaultSave(): SaveData {
  return { version: 1, coins: 0, upgrades: {}, stars: {}, muted: false };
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
  if (!isObj(raw) || raw.version !== 1) return out;
  if (isCount(raw.coins)) out.coins = raw.coins;
  if (isObj(raw.upgrades)) {
    for (const id of UPGRADE_IDS) {
      const v = raw.upgrades[id];
      if (isCount(v) && v > 0) out.upgrades[id] = v;
    }
  }
  if (isObj(raw.stars)) {
    for (const [k, v] of Object.entries(raw.stars)) {
      const lvl = Number(k);
      if (Number.isInteger(lvl) && lvl >= 1 && isCount(v) && v <= 3) out.stars[lvl] = v as Stars;
    }
  }
  if (typeof raw.muted === 'boolean') out.muted = raw.muted;
  return out;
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

export function buyUpgrade(save: SaveData, id: UpgradeId): SaveData | null {
  const def = UPGRADES.find((u) => u.id === id);
  if (!def) return null;
  const cur = save.upgrades[id] ?? 0;
  const cost = upgradeCost(def, cur);
  if (cost === null || save.coins < cost) return null;
  return { ...save, coins: save.coins - cost, upgrades: { ...save.upgrades, [id]: cur + 1 } };
}
