import { mergeContest } from './contest/progress';
import { mergeDuo } from './duo/progress';
import type { SaveData } from './save';

/** What to do with this device's save and the one in the cloud. */
export type SyncAction = 'push' | 'pull' | 'ask' | 'none';

/** Any played level or Endless round: something a player would be sad to lose. */
export function hasProgress(save: SaveData): boolean {
  return Object.values(save.stars).some((s) => (s ?? 0) > 0) || save.endless.rounds > 0;
}

/**
 * `syncedAt` is the `savedAt` both sides last agreed on. A side whose `savedAt` moved on has
 * changed since. When both changed, never pick silently unless this device has nothing to lose.
 */
export function resolveSync(local: SaveData, cloud: SaveData | null): SyncAction {
  if (!cloud) return 'push';
  const localChanged = local.syncedAt === null || local.savedAt !== local.syncedAt;
  const cloudChanged = cloud.savedAt !== local.syncedAt;
  if (!localChanged && !cloudChanged) return 'none';
  if (!cloudChanged) return 'push';
  if (!localChanged) return 'pull';
  return hasProgress(local) ? 'ask' : 'pull';
}

/** The save as just pushed or pulled: both sides now agree on its `savedAt`. */
export function markSynced(save: SaveData): SaveData {
  return { ...save, syncedAt: save.savedAt };
}

/** Fields that record syncing itself, not play. */
const BOOKKEEPING = new Set(['savedAt', 'syncedAt', 'syncPending']);
const content = (s: SaveData): string => JSON.stringify(s, (k, v) => (BOOKKEEPING.has(k) ? undefined : v));

/** `next` stamped with `now` when its play content differs from `prev`; otherwise `prev`'s stamp. */
export function stampSave(prev: SaveData, next: SaveData, now: number): SaveData {
  const savedAt = content(prev) === content(next) ? prev.savedAt : now;
  return next.savedAt === savedAt ? next : { ...next, savedAt };
}

/** `kept` (the save the player picked) with the other side's contest win, best time and intro kept. */
export function withContestFrom(kept: SaveData, other: SaveData): SaveData {
  return { ...kept, contest: mergeContest(kept.contest, other.contest), duo: mergeDuo(kept.duo, other.duo) };
}
