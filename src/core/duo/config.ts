import type { DuoRound } from './menu';

/** ศึกคู่หูดูโอ้ numbers (docs/superpowers/specs/2026-12-11-duo-coop-design.md). */
/** Seconds of play per round. */
export const ROUND_SEC = 180;
/** Most orders open at once. */
export const MAX_ORDERS = 4;
/** Seconds between one order and the next. */
export const ORDER_GAP_SEC = 3;
/** Slots on the shared pass tray. */
export const TRAY_SLOTS = 3;
/** Points per part of a served dish. */
export const POINTS_PER_PART = 10;
/** Up to this much extra (x the dish's points) for patience left. */
export const SPEED_BONUS = 0.5;
/** Points lost for a wrong dish or an order that ran out of patience. */
export const PENALTY = 10;
/** Best place that still goes through, by round (5 teams -> 3 -> 2 -> champion). */
export const QUALIFY: Record<DuoRound, number> = { 1: 3, 2: 2, 3: 1 };
/** An order's patience in seconds, by round. */
export const DUO_PATIENCE_SEC: Record<DuoRound, number> = { 1: 60, 2: 55, 3: 50 };
/** Champion prize money: the first duo win, then each win after. */
export const DUO_PRIZE = { first: 30000, again: 15000 } as const;
/** Playing alone with the bot pays this share of the prize. */
export const SOLO_BOT_PRIZE_MULT = 0.5;
/** No message from the partner for this long pauses the game. */
export const SILENCE_SEC = 3;
/** How long a paused game waits for the partner before the bot takes over. */
export const DROP_WAIT_SEC = 30;
/** Host snapshots per second. */
export const STATE_HZ = 10;
/** The countdown before each round, in seconds. */
export const COUNTDOWN_SEC = 3;
