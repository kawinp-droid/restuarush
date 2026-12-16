import { BOSS_SECONDS, bossKind, type BossKind } from '../boss';
import { getLevelSpec } from '../levels';
import { BRANCHES, branchDish, type BranchId } from './data';

export interface BranchLevelSpec {
  branch: BranchId;
  level: number;
  /** Length of the round (longer on a boss level). */
  seconds: number;
  /** Coins for one star (a boss level multiplies it, see kitchen). */
  targetCoins: number;
  /** Patience of a one-part order; more parts get more (see kitchen). */
  patienceSec: number;
  /** Seconds between customers. */
  spawnSec: number;
  maxDishes: 1 | 2;
  menu: string[];
  boss: BossKind | null;
}

/** The main-shop level whose patience and pace branch level 1 copies: later branches start harder. */
export const BRANCH_START_EQUIV: Record<BranchId, number> = { beach: 30, kyoto: 34, rooftop: 37, amphawa: 40, isekai: 44 };

export const BRANCH_SECONDS = 60;
/** Share of a level's possible takings that earns one star. */
export const BRANCH_TARGET_RATIO = 0.75;
/** Per branch: what its twist does to takings (VIP prices, hot tips) and to how much one pair of hands gets through. */
export const BRANCH_TARGET_MULT: Record<BranchId, number> = { beach: 1.38, kyoto: 1.7, rooftop: 1.5, amphawa: 1, isekai: 0.9 };
/** What customers pay over the dish price, tip and combo alike. The star target does not follow it. */
export const BRANCH_PAY_MULT: Record<BranchId, number> = { beach: 1, kyoto: 1, rooftop: 1, amphawa: 1.1, isekai: 1 };
/** Amphawa's boats arrive oftener than the other branches' customers (the target is still set on the usual pace). */
export const BRANCH_SPAWN_MULT: Record<BranchId, number> = { beach: 1, kyoto: 1, rooftop: 1, amphawa: 0.85, isekai: 1 };
/** Branches with no boss yet: the main shop's never visit the isekai inn (the owner's rule), so its boss levels are ordinary rounds. */
const NO_BOSS: readonly BranchId[] = ['isekai'];
/** Patience and the time between customers shrink by this share a level, down to the floors. */
const STEP = 0.004;
const PATIENCE_FLOOR = 0.85;
const SPAWN_FLOOR = 0.8;

const round5 = (n: number) => Math.round(n / 5) * 5;
const round2 = (n: number) => Math.round(n * 100) / 100;

export const menuSize = (level: number): number => Math.min(9, 3 + Math.floor((level - 1) / 3));

function raw(b: BranchId, level: number): Omit<BranchLevelSpec, 'targetCoins'> & { targetCoins: number } {
  const main = getLevelSpec(BRANCH_START_EQUIV[b]);
  const k = level - 1;
  const patienceSec = round2(main.patienceSec * Math.max(PATIENCE_FLOOR, 1 - STEP * k));
  const spawnSec = round2(main.spawnIntervalSec * Math.max(SPAWN_FLOOR, 1 - STEP * k));
  const maxDishes: 1 | 2 = level >= 8 ? 2 : 1;
  const menu = BRANCHES[b].unlockOrder.slice(0, menuSize(level));
  const boss = NO_BOSS.includes(b) ? null : bossKind(level);
  const seconds = boss ? BOSS_SECONDS : BRANCH_SECONDS;
  const avgDish = menu.reduce((s, id) => s + branchDish(b, id).price, 0) / menu.length;
  const avgOrder = avgDish * (1 + maxDishes) / 2;
  // the target is set on the usual spawn pace; a branch that spawns oftener (Amphawa) does not chase its own boats
  const targetCoins = round5(BRANCH_TARGET_RATIO * BRANCH_TARGET_MULT[b] * (BRANCH_SECONDS / spawnSec) * avgOrder);
  const spawnSecOut = round2(spawnSec * BRANCH_SPAWN_MULT[b]);
  return { branch: b, level, seconds, targetCoins, patienceSec, spawnSec: spawnSecOut, maxDishes, menu, boss };
}

const cache = new Map<BranchId, number[]>();
/** Cheap new dishes can lower the average order; the target still never goes down. */
function monotonicTarget(b: BranchId, level: number): number {
  const arr = cache.get(b) ?? [];
  cache.set(b, arr);
  for (let l = arr.length + 1; l <= level; l++) arr[l - 1] = Math.max(raw(b, l).targetCoins, l > 1 ? arr[l - 2] : 0);
  return arr[level - 1];
}

export function branchLevelSpec(b: BranchId, level: number): BranchLevelSpec {
  return { ...raw(b, level), targetCoins: monotonicTarget(b, level) };
}
