import type { Course } from './menu';
import type { ContestRound } from './progress';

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
 * served, or after three lost hats. Tuned with tests/core/contest/contestHuman.ts together with
 * PATIENCE_ROUND so a course takes about a minute and only a good player gets through round 5.
 */
export const QUOTA: Record<ContestRound, Record<Course, number>> = {
  1: { appetizer: 10, main: 10, dessert: 8 },
  2: { appetizer: 12, main: 10, dessert: 10 },
  3: { appetizer: 12, main: 12, dessert: 10 },
  4: { appetizer: 14, main: 12, dessert: 12 },
  5: { appetizer: 15, main: 12, dessert: 12 },
};
/** A head chef's patience per ticket, by course. */
export const PATIENCE_SEC: Record<Course, number> = { appetizer: 40, main: 60, dessert: 50 };
/** Patience shrinks each round (x the course's PATIENCE_SEC). */
export const PATIENCE_ROUND: Record<ContestRound, number> = { 1: 0.8, 2: 0.65, 3: 0.5, 4: 0.42, 5: 0.38 };
/** Cooking spots per cook station. */
export const SLOTS_PER_STATION = 2;
/** Ready pieces of one part that may wait on the pass. */
export const SHELF_CAP = 3;
/** A teammate waits this long before starting each part (the player is quicker). */
export const TEAM_DELAY_SEC = 1.0;
