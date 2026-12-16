import { bossLoop, type BossKind } from '../boss';
import type { BranchId } from './data';

/** How a branch's own boss orders, waits and pays. Lists hold one value per time round; the last one repeats. */
export interface BranchBossRule {
  /** In the picture keys (`br_<branch>_boss_<name>_<mood>`) and the texts (`branch.boss.<name>.*`). */
  name: 'tycoon' | 'lady' | 'tour' | 'chef';
  /** Dishes that fill the boss up. */
  dishes: number[];
  /** His patience, as a share of an ordinary order of the same dishes. */
  patience: number[];
  /** Time between the other customers is multiplied by this while he is here (bigger = a calmer round). */
  crowd: number[];
  /** Dishes ordered together. */
  atOnce: number;
  /** His tip is multiplied by this. */
  tip: number;
  /** ... and by this too while his bar is over half. */
  quickTip: number;
  /** Too slow: the same dishes again, or one dish more (never more than he came for). */
  late: 'same' | 'more';
  /** A dish he had to wait for twice still tips. */
  lateTip: boolean;
  /** Goes through the whole menu before a dish comes back, the ones with more parts first. */
  varied: boolean;
}

/** Branches whose bosses are their own people; the others keep the main shop's, dish after dish. */
const BOSSES: Partial<Record<BranchId, Record<BossKind, BranchBossRule>>> = {
  amphawa: {
    sumo: { name: 'tycoon', dishes: [3, 3, 4], patience: [3, 2.6], crowd: [1.8, 1.8, 2], atOnce: 1, tip: 2.5, quickTip: 1, late: 'same', lateTip: true, varied: false },
    eater: { name: 'lady', dishes: [5], patience: [1.2, 1.1], crowd: [1, 1.1, 1], atOnce: 1, tip: 1, quickTip: 2, late: 'same', lateTip: false, varied: false },
    influencer: { name: 'tour', dishes: [6], patience: [1.8, 1.6, 1.4], crowd: [2.25, 2.35, 2.25], atOnce: 3, tip: 1, quickTip: 1, late: 'same', lateTip: true, varied: false },
    rival: { name: 'chef', dishes: [4, 4, 5], patience: [1.8], crowd: [1.5, 1.55, 1.9], atOnce: 1, tip: 1, quickTip: 1, late: 'more', lateTip: true, varied: true },
  },
};

export const bossRule = (b: BranchId, kind: BossKind): BranchBossRule | null => BOSSES[b]?.[kind] ?? null;

/** A rule's value on `level`: one per time the bosses have come round, the last one for good. */
export const perLoop = (list: readonly number[], level: number): number => list[Math.min(bossLoop(level), list.length - 1)];
