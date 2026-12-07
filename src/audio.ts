import { zzfx, ZZFX } from 'zzfx';

// Original sfx designed in ZzFX's parameter format.
const SOUNDS = {
  tap: [0.6, 0, 520, 0, 0.01, 0.03, 1, 1.5],
  sizzle: [0.3, 0.1, 200, 0.02, 0.2, 0.2, 4, 0, 0, 0, 0, 0, 0, 2],
  flip: [0.7, 0, 380, 0, 0.02, 0.06, 0, 1.8, 0, 22],
  ready: [0.6, 0, 880, 0, 0.04, 0.12, 1, 1.4, 0, 0, 220, 0.05],
  serve: [0.8, 0, 660, 0, 0.03, 0.1, 1, 1.2, 0, 0, 330, 0.04],
  coin: [0.8, 0, 1046, 0, 0.02, 0.18, 1, 1.6, 0, 0, 523, 0.05],
  reject: [0.6, 0, 180, 0, 0.04, 0.12, 2, 1, -8],
  angry: [0.6, 0, 140, 0.02, 0.1, 0.2, 3, 0.8, -4],
  trash: [0.5, 0.1, 100, 0, 0.05, 0.15, 4, 1, -2],
  win: [1, 0, 523, 0.05, 0.2, 0.4, 1, 1.5, 0, 0, 262, 0.1, 0.1],
  lose: [0.8, 0, 300, 0.05, 0.2, 0.4, 2, 1, -6, 0, -60, 0.1],
  tick: [0.5, 0, 1200, 0, 0.01, 0.04, 1, 2],
  go: [0.9, 0, 660, 0.02, 0.12, 0.25, 1, 1.3, 0, 0, 440, 0.06],
  // the shop phone: a fast trill
  ring: [0.45, 0, 1250, 0, 0.32, 0.04, 0, 1, 0, 0, 0, 0, 0, 0, 22],
} satisfies Record<string, number[]>;

export type SfxName = keyof typeof SOUNDS;

let muted = false;

export function setMuted(m: boolean): void {
  muted = m;
}

export function sfx(name: SfxName): void {
  if (muted || ZZFX.audioContext.state !== 'running') return;
  try {
    zzfx(...SOUNDS[name]);
  } catch {
    // Audio is a nice-to-have; never break the game over it.
  }
}

/** iOS only starts audio from inside a user gesture. Call from a tap handler. */
export function unlockAudio(): void {
  const ctx = ZZFX.audioContext;
  if (ctx.state === 'running') return;
  // some browsers (the Messenger in-app browser on iPhone) refuse to start audio: play on in silence
  ctx.resume().catch(() => {});
  // Play a silent buffer so iOS fully unlocks output.
  try {
    const src = ctx.createBufferSource();
    src.buffer = ctx.createBuffer(1, 1, 22050);
    src.connect(ctx.destination);
    src.start(0);
  } catch {
    // no audio device: nothing to unlock
  }
}

export function suspendAudio(): void {
  ZZFX.audioContext.suspend().catch(() => {});
}
