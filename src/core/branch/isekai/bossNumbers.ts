import { bossLoop, type BossKind } from '../../boss';

/** The inn's own bosses, in the order they come round (levels 10, 20, 30, 40, then 50...). */
export type ShowName = 'ninja' | 'slime' | 'dragon' | 'pirates';
export const SHOW_OF: Record<BossKind, ShowName> = { sumo: 'ninja', eater: 'slime', influencer: 'dragon', rival: 'pirates' };

// Data only. Lists hold one value per time the boss has come round; the last one is the floor, for good.

/** Length of the round: this decides who passes. */
export const SHOW_SECONDS: Record<ShowName, readonly number[]> = { ninja: [65], slime: [35], dragon: [35], pirates: [50] };

/** Patience, as a share of an ordinary order of the same dish. `main` is the boss, `crew` whoever comes along. */
export const SHOW_PATIENCE: Record<ShowName, { main: readonly number[]; crew: readonly number[] }> = {
  ninja: { main: [1.4, 1.25, 1.1], crew: [1.4, 1.25, 1.1] },
  slime: { main: [1.4, 1.25, 1.1], crew: [1.4, 1.25, 1.1] },
  dragon: { main: [1.4, 1.25, 1.1], crew: [1] },
  pirates: { main: [0.8, 0.75, 0.7], crew: [1.4, 1.25, 1.1] },
};

/** The pirates: seconds between one of the crew sitting down and the next, until their three seats are taken. */
export const CREW_EVERY = 2.5;

/** Two stars ask for this share of what the boss pays when every dish arrives at once (three stars: 1.5 times as much). */
export const SHOW_TARGET: Record<ShowName, number> = { ninja: 0.6, slime: 0.65, dragon: 0.6, pirates: 0.5 };

/** What a dish pays, against the price on the menu. */
export const SHOW_PAY: Record<ShowName, number> = { ninja: 2, slime: 2, dragon: 1, pirates: 2 };

/** A list's value on `level`. */
export const onLoop = (list: readonly number[], level: number): number => list[Math.min(bossLoop(level), list.length - 1)];
