import type { DuoRound } from './menu';

/** A tournament in progress, kept on the host's save. */
export interface DuoRun { round: DuoRound; total: number; seed: number; aiAlive: string[]; withBot: boolean; solo: boolean }
