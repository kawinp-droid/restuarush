import { MENU_UNLOCK } from './config';
import { createRng, type Rng } from './rng';
import type { Friends } from './regulars';
import type { MenuId } from './types';

/** Daily missions: three a day, doable but long (many rounds), each paying coins once. */
export type MissionKind = MenuId | 'customers' | 'coins' | 'rounds';

export interface Mission {
  kind: MissionKind;
  target: number;
  reward: number;
  progress: number;
  claimed: boolean;
}

export interface DailyMissions {
  /** Local date the missions belong to, YYYY-MM-DD. */
  day: string;
  missions: Mission[];
}

/** What one round adds: customers fully served, coins earned and food items served. */
export interface RoundTally {
  customers: number;
  coins: number;
  items: Partial<Record<MenuId, number>>;
  /** Regulars (and rider pick-ups) served, for friendship. */
  regulars: Friends;
}

const GOALS: Record<MissionKind, { target: number; reward: number }> = {
  customers: { target: 20, reward: 100 },
  coins: { target: 400, reward: 100 },
  rounds: { target: 3, reward: 60 },
  burger: { target: 12, reward: 80 },
  fries: { target: 10, reward: 70 },
  soda: { target: 10, reward: 70 },
  pizza: { target: 6, reward: 90 },
  icecream: { target: 8, reward: 80 },
  chicken: { target: 8, reward: 90 },
};
const KINDS = Object.keys(GOALS) as MissionKind[];
const FOODS = Object.keys(MENU_UNLOCK) as MenuId[];

export function dayKey(d: Date): string {
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

function seedOf(day: string): number {
  let h = 2166136261;
  for (const ch of day) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
  return h >>> 0;
}

const pick = <T>(rng: Rng, xs: T[]): T => xs[Math.floor(rng() * xs.length)];

const mission = (kind: MissionKind): Mission => ({ kind, ...GOALS[kind], progress: 0, claimed: false });

/** Today's three: customers or coins, one unlocked food, and another food or a number of rounds. */
export function createDailyMissions(day: string, level: number): DailyMissions {
  const rng = createRng(seedOf(day));
  const foods = FOODS.filter((f) => MENU_UNLOCK[f] <= level);
  const first = pick(rng, ['customers', 'coins'] as MissionKind[]);
  const food = pick(rng, foods);
  const rest = foods.filter((f) => f !== food);
  const third: MissionKind = rest.length && rng() < 0.6 ? pick(rng, rest) : 'rounds';
  return { day, missions: [mission(first), mission(food), mission(third)] };
}

/** Keep today's missions; a new day (or none yet) starts a fresh set. */
export function refreshDaily(d: DailyMissions | null, day: string, level: number): DailyMissions {
  return d && d.day === day ? d : createDailyMissions(day, level);
}

export function addProgress(d: DailyMissions, t: Omit<RoundTally, 'regulars'>): DailyMissions {
  const gain = (k: MissionKind): number => {
    if (k === 'customers') return t.customers;
    if (k === 'coins') return t.coins;
    if (k === 'rounds') return 1;
    return t.items[k] ?? 0;
  };
  return { ...d, missions: d.missions.map((m) => ({ ...m, progress: Math.min(m.target, m.progress + gain(m.kind)) })) };
}

const done = (m: Mission) => m.progress >= m.target && !m.claimed;

/** Missions finished but not yet paid. */
export const claimable = (d: DailyMissions | null): number => (d ? d.missions.filter(done).length : 0);

export function claimReward(d: DailyMissions, i: number): { daily: DailyMissions; coins: number } | null {
  const m = d.missions[i];
  if (!m || !done(m)) return null;
  return { daily: { ...d, missions: d.missions.map((x, j) => (j === i ? { ...x, claimed: true } : x)) }, coins: m.reward };
}

const isObj = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);
const isCount = (v: unknown): v is number => typeof v === 'number' && Number.isInteger(v) && v >= 0;

/** The saved missions, or null when they are missing or broken (a fresh set is made then). */
export function parseDaily(raw: unknown): DailyMissions | null {
  if (!isObj(raw) || typeof raw.day !== 'string' || !Array.isArray(raw.missions)) return null;
  const missions: Mission[] = [];
  for (const m of raw.missions) {
    if (!isObj(m) || !KINDS.includes(m.kind as MissionKind) || !isCount(m.target) || m.target < 1) return null;
    if (!isCount(m.reward) || !isCount(m.progress) || typeof m.claimed !== 'boolean') return null;
    missions.push({ kind: m.kind as MissionKind, target: m.target, reward: m.reward, progress: Math.min(m.progress, m.target), claimed: m.claimed });
  }
  return { day: raw.day, missions };
}
