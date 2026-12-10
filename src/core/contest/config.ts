import type { Course } from './menu';
import type { ContestMode, ContestRound } from './progress';

/** Champion prize money per real win: `first` the first time in a mode, `again` after that (v0.7.5). */
export interface ContestPrize { first: number; again: number }
export const CONTEST_PRIZE: Record<ContestMode, ContestPrize> = { normal: { first: 20000, again: 10000 }, allStar: { first: 100000, again: 30000 } };

/** Mistakes allowed per stage (shown as chef hats); they come back every stage. */
export const HATS = 3;
/** Most head-chef tickets open at once. */
export const MAX_TICKETS = 3;
/** Seconds between one ticket and the next. */
export const TICKET_GAP_SEC = 3;
/** A head chef's walk in to the pass; his patience waits until he is there. */
export const CHEF_WALK_SEC = 1.2;
/** How long the "Yes, Chef!!" bubbles stay up. */
export const YES_CHEF_SEC = 0.5;
/**
 * Plates to serve per stage, by round and course. There is no time limit: a stage ends when these are
 * served, or after three lost hats. Steps down one plate a round, because the player runs one more
 * station each round. Tuned with tests/core/contest/contestHuman.ts together with PATIENCE_ROUND.
 */
export const QUOTA: Record<ContestRound, Record<Course, number>> = {
  1: { appetizer: 12, main: 11, dessert: 10 },
  2: { appetizer: 11, main: 10, dessert: 9 },
  3: { appetizer: 10, main: 9, dessert: 8 },
  4: { appetizer: 9, main: 8, dessert: 7 },
  5: { appetizer: 8, main: 7, dessert: 6 },
};
/** A head chef's patience per ticket, by course. */
export const PATIENCE_SEC: Record<Course, number> = { appetizer: 40, main: 60, dessert: 50 };
/** Patience by round (x the course's PATIENCE_SEC): it stops shrinking at round 3, as the player takes on more stations. */
export const PATIENCE_ROUND: Record<ContestRound, number> = { 1: 0.8, 2: 0.65, 3: 0.5, 4: 0.5, 5: 0.5 };
/**
 * All Star (docs/superpowers/specs/2026-12-09-allstar-design.md): the numbers from before v0.6.1,
 * tuned so a good player clears round 5 and an average one rarely does.
 */
export const ALLSTAR_QUOTA: Record<ContestRound, Record<Course, number>> = {
  1: { appetizer: 10, main: 10, dessert: 8 },
  2: { appetizer: 12, main: 10, dessert: 10 },
  3: { appetizer: 12, main: 12, dessert: 10 },
  4: { appetizer: 14, main: 12, dessert: 12 },
  5: { appetizer: 15, main: 12, dessert: 12 },
};
export const ALLSTAR_PATIENCE_ROUND: Record<ContestRound, number> = { 1: 0.8, 2: 0.65, 3: 0.5, 4: 0.42, 5: 0.38 };

export const quotaFor = (mode: ContestMode, round: ContestRound, course: Course): number => (mode === 'allStar' ? ALLSTAR_QUOTA : QUOTA)[round][course];
export const patienceRound = (mode: ContestMode, round: ContestRound): number => (mode === 'allStar' ? ALLSTAR_PATIENCE_ROUND : PATIENCE_ROUND)[round];

/** Cooking spots per cook station. */
export const SLOTS_PER_STATION = 2;
/** Ready pieces of one part that may wait on the pass. */
export const SHELF_CAP = 3;
/** A teammate waits this long before starting each part (the player is quicker). */
export const TEAM_DELAY_SEC = 1.0;
