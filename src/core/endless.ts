import { getLevelSpec, type LevelSpec } from './levels';

/** Rounds of open-shop play per step up in difficulty. */
export const ENDLESS_ROUNDS_PER_STEP = 3;

/**
 * Open-shop round: the challenge difficulty curve climbs slowly with rounds played, never past the
 * highest unlocked challenge level; every menu item unlocked in challenge is on sale. No target.
 */
export function endlessSpec(roundsPlayed: number, highestUnlocked: number): LevelSpec {
  const top = Math.max(1, highestUnlocked);
  const level = Math.min(top, 1 + Math.floor(Math.max(0, roundsPlayed) / ENDLESS_ROUNDS_PER_STEP));
  return { ...getLevelSpec(level), menu: getLevelSpec(top).menu, targetCoins: 0 };
}
