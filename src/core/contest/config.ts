import type { Course } from './menu';
import type { ContestRound } from './progress';

/** Seconds a stage (one course) may last; it ends sooner once the quota is served. */
export const STAGE_SEC = 150;
/** Mistakes allowed per stage (shown as chef hats); they come back every stage. */
export const HATS = 3;
/** Most head-chef tickets open at once. */
export const MAX_TICKETS = 3;
/** Seconds between one ticket and the next. */
export const TICKET_GAP_SEC = 4;
/** A head chef's walk in to the pass; his patience waits until he is there. */
export const CHEF_WALK_SEC = 1.2;
/** How long the "Yes, Chef!!" bubbles stay up. */
export const YES_CHEF_SEC = 0.5;
/** Plates to serve per stage, by round. */
export const QUOTA: Record<ContestRound, number> = { 1: 6, 2: 6, 3: 7, 4: 7, 5: 8 };
/** A head chef's patience per ticket, by course. */
export const PATIENCE_SEC: Record<Course, number> = { appetizer: 40, main: 60, dessert: 50 };
/** Cooking spots per cook station. */
export const SLOTS_PER_STATION = 2;
/** Ready pieces of one part that may wait on the pass. */
export const SHELF_CAP = 3;
/** A teammate waits this long before starting each part (the player is quicker). */
export const TEAM_DELAY_SEC = 1.0;
