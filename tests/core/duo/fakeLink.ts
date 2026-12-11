import type { DuoLink, DuoMsg } from '../../../src/core/duo/protocol';

type Side = 'a' | 'b';

/** Two DuoLinks joined in memory, with a fixed one-way latency. A dropped side sends and receives nothing. */
export function createFakePair(latencySec: number) {
  let now = 0;
  const queue: { to: Side; at: number; msg: DuoMsg }[] = [];
  const handlers: Record<Side, ((m: DuoMsg) => void)[]> = { a: [], b: [] };
  const peers: Record<Side, ((present: boolean) => void)[]> = { a: [], b: [] };
  const down: Record<Side, boolean> = { a: false, b: false };
  const other = (s: Side): Side => (s === 'a' ? 'b' : 'a');
  const link = (side: Side): DuoLink => ({
    send(m) {
      if (down[side] || down[other(side)]) return;
      queue.push({ to: other(side), at: now + latencySec, msg: structuredClone(m) });
    },
    onMessage: (fn) => void handlers[side].push(fn),
    onPeer: (fn) => void peers[side].push(fn),
    close() {
      down[side] = true;
    },
  });
  const presence = (present: boolean) => (['a', 'b'] as Side[]).forEach((s) => peers[s].forEach((fn) => fn(present)));
  return {
    a: link('a'),
    b: link('b'),
    advance(dt: number) {
      now += dt;
      while (queue.length && queue[0].at <= now + 1e-9) {
        const { to, msg } = queue.shift()!;
        if (!down[to]) handlers[to].forEach((fn) => fn(msg));
      }
    },
    drop(side: Side) {
      down[side] = true;
      for (let i = queue.length - 1; i >= 0; i--) if (queue[i].to === side || queue[i].to === other(side)) queue.splice(i, 1);
      presence(false);
    },
    restore(side: Side) {
      down[side] = false;
      presence(true);
    },
  };
}
