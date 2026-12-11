import type { DuoLink, DuoMsg } from '../core/duo/protocol';

/**
 * Dev only (`?duo=fake&seat=p1|p2`): two pages of the same browser talk over a BroadcastChannel instead
 * of Supabase Realtime, so both sides of a duo can be checked and screenshotted on one machine.
 */
export function openFakeDuoLink(room = 'duo_fake'): DuoLink {
  const ch = new BroadcastChannel(room);
  const onMsg: ((m: DuoMsg) => void)[] = [];
  const onPeer: ((present: boolean) => void)[] = [];
  let peer = false;
  ch.onmessage = (e: MessageEvent<{ peer?: 'hi' | 'back' | 'bye'; m?: DuoMsg }>) => {
    const d = e.data;
    if (d.peer === 'bye') {
      peer = false;
      onPeer.forEach((f) => f(false));
      return;
    }
    if (d.peer) {
      if (d.peer === 'hi') ch.postMessage({ peer: 'back' });
      if (!peer) {
        peer = true;
        onPeer.forEach((f) => f(true));
      }
      return;
    }
    if (d.m) onMsg.forEach((f) => f(d.m!));
  };
  setTimeout(() => ch.postMessage({ peer: 'hi' }), 0);
  return {
    send: (m) => ch.postMessage({ m }),
    onMessage: (fn) => void onMsg.push(fn),
    onPeer: (fn) => void onPeer.push(fn),
    close: () => {
      ch.postMessage({ peer: 'bye' });
      ch.close();
    },
  };
}
