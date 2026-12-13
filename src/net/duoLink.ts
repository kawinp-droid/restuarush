import type { DuoLink, DuoMsg } from '../core/duo/protocol';
import { client, rankingEnabled, userId, withTimeout } from './ranking';

/** Room-code letters: no 0/O, 1/I/L, so a code read aloud or off a screen is never mistaken. */
export const ROOM_ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
const CODE_LEN = 4;
const JOIN_WAIT_MS = 4000;

export function makeRoomCode(rng: () => number): string {
  let s = '';
  for (let i = 0; i < CODE_LEN; i++) s += ROOM_ALPHABET[Math.floor(rng() * ROOM_ALPHABET.length)];
  return s;
}

/** What the guest typed, uppercased and trimmed; null unless it is 4 room-code characters. */
export function normalizeCode(input: string): string | null {
  const c = input.trim().toUpperCase();
  return c.length === CODE_LEN && [...c].every((ch) => ROOM_ALPHABET.includes(ch)) ? c : null;
}

/**
 * Whether this phone may take the room, from how many others are in it. A room is two phones. Creating a
 * room someone is already in counts as full, so the creator draws a new code.
 */
export function roomVerdict(othersPresent: number, creating: boolean): 'ok' | 'full' | 'notFound' {
  if (othersPresent >= 2 || (creating && othersPresent >= 1)) return 'full';
  if (!creating && othersPresent === 0) return 'notFound';
  return 'ok';
}

/**
 * Join the room's Realtime channel (Broadcast for messages, Presence for who is there). The phone looks
 * at who is present first and only then shows itself, so a turned-away phone never appears in the room.
 */
export async function openDuoLink(code: string, creating: boolean): Promise<DuoLink | 'full' | 'notFound' | 'offline'> {
  if (!rankingEnabled()) return 'offline';
  try {
    const sb = await client();
    const uid = await userId(sb);
    const ch = sb.channel(`duo_${code}`, { config: { broadcast: { self: false }, presence: { key: uid } } });
    const msgFns: ((m: DuoMsg) => void)[] = [];
    const peerFns: ((present: boolean) => void)[] = [];
    const others = () => Object.keys(ch.presenceState()).filter((k) => k !== uid).length;
    let joined = false;
    let peer = false;
    let firstSync: () => void = () => undefined;
    const synced = new Promise<void>((res) => (firstSync = res));
    ch.on('broadcast', { event: 'm' }, ({ payload }) => msgFns.forEach((fn) => fn(payload as DuoMsg)));
    ch.on('presence', { event: 'sync' }, () => {
      firstSync();
      if (!joined) return;
      const now = others() > 0;
      if (now !== peer) {
        peer = now;
        peerFns.forEach((fn) => fn(now));
      }
    });
    const status = await new Promise<string>((res) => ch.subscribe((s) => (s === 'SUBSCRIBED' || s === 'CHANNEL_ERROR' || s === 'TIMED_OUT') && res(s)));
    if (status !== 'SUBSCRIBED') {
      void sb.removeChannel(ch);
      return 'offline';
    }
    await Promise.race([synced, new Promise((res) => setTimeout(res, JOIN_WAIT_MS))]);
    const verdict = roomVerdict(others(), creating);
    if (verdict !== 'ok') {
      void sb.removeChannel(ch);
      return verdict;
    }
    joined = true;
    peer = others() > 0;
    await withTimeout(ch.track({ at: Date.now() }));
    // Closing the app removes this phone from the room at once instead of leaving a ghost
    // presence behind; when both phones do it, the room pool is simply gone.
    let closed = false;
    const close = (): void => {
      if (closed) return;
      closed = true;
      window.removeEventListener('pagehide', close);
      void sb.removeChannel(ch);
    };
    window.addEventListener('pagehide', close);
    return {
      send: (m) => void ch.send({ type: 'broadcast', event: 'm', payload: m }),
      onMessage: (fn) => void msgFns.push(fn),
      onPeer: (fn) => void peerFns.push(fn),
      close,
    };
  } catch {
    return 'offline';
  }
}
