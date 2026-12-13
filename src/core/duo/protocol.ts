import type { PartnerAnim } from './half';
import type { ChefConfig } from '../chef';
import type { DuoRound } from './menu';
import type { DuoRun } from './progress';
import type { DuoOrder } from './round';
import type { Standing } from './tournament';

/**
 * Everything the two phones say to each other (spec "Messages"). Guest intents carry `n`, a running
 * count; the host's STATE carries `ack`, the last guest `n` it has applied.
 */
export type DuoMsg =
  | { type: 'HELLO'; name: string; avatar: string | null; chef: ChefConfig; version: string }
  | { type: 'READY' }
  /** This phone surrenders the round (the round ends only once both phones have sent it). */
  | { type: 'SURRENDER' }
  /** Heartbeat, so a quiet partner is not taken for a dropped one. */
  | { type: 'PING' }
  | { type: 'TOURNAMENT_INIT'; run: DuoRun }
  | { type: 'ROUND_START'; round: DuoRound; seed: number }
  | { type: 'STATE'; seq: number; ack: number; orders: DuoOrder[]; tray: (string | null)[]; score: number; timeLeft: number; ended: boolean }
  | { type: 'TRAY_PUSH'; part: string; n: number }
  | { type: 'TRAY_POP'; slot: number; n: number }
  | { type: 'ORDER_SERVED'; orderId: number; dishId: string; n: number }
  | { type: 'PARTNER_ANIM'; anim: PartnerAnim }
  | { type: 'ROUND_END'; table: Standing[] }
  | { type: 'PAUSE' }
  | { type: 'RESUME' }
  | { type: 'BOT_TAKEOVER'; seat: 'p1' | 'p2' };

/** The channel between the two phones (Supabase Realtime in the game, an in-memory pair in tests). */
export interface DuoLink {
  send(m: DuoMsg): void;
  onMessage(fn: (m: DuoMsg) => void): void;
  /** Called when the partner's presence comes or goes. */
  onPeer(fn: (present: boolean) => void): void;
  close(): void;
}

/** Whether version `a` is older than `b` ("0.7.9" < "0.8.0"). */
export function olderVersion(a: string, b: string): boolean {
  const pa = a.split('.').map(Number);
  const pb = b.split('.').map(Number);
  for (let i = 0; i < Math.max(pa.length, pb.length); i++) {
    const d = (pa[i] ?? 0) - (pb[i] ?? 0);
    if (d !== 0) return d < 0;
  }
  return false;
}
