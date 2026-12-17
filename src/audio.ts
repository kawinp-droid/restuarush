import { zzfx, ZZFX } from 'zzfx';
import { createSampler, type IsekaiSfx } from './audioSamples';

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
  // the isekai branch, until (and whenever) its files are not there: quieter than the alerts above
  powerup: [0.45, 0, 130, 0.12, 0.35, 0.3, 2, 1.4, 9, 0, 130, 0.12, 0, 0.2],
  clank: [0.35, 0.02, 1400, 0, 0.02, 0.2, 1, 0.6, -2, 0, -420, 0.03, 0, 0.1, 60],
  sparkle: [0.35, 0, 1180, 0.01, 0.12, 0.35, 0, 1.2, 0, 0, 390, 0.07, 0.09],
  slash: [0.4, 0.02, 900, 0.01, 0.04, 0.12, 3, 1.6, -38, 0, 0, 0, 0, 0.6],
  truck: [0.4, 0, 310, 0.02, 0.28, 0.12, 2, 0.5, 0, 0, 0, 0, 0.19],
  bless: [0.4, 0, 784, 0.04, 0.2, 0.45, 0, 1, 0, 0, 392, 0.12],
  curse: [0.4, 0, 260, 0.02, 0.22, 0.35, 2, 1.2, -3, 0, -70, 0.12, 0, 0.3],
  wand: [0.35, 0, 980, 0.01, 0.12, 0.22, 0, 1.6, 8, 0, 240, 0.05, 0.06],
  dark: [0.45, 0, 70, 0.12, 0.3, 0.4, 2, 1.6, -0.5, 0, 0, 0, 0, 0.2, 6],
  bubble: [0.45, 0.05, 260, 0.01, 0.1, 0.12, 0, 1, 14, 0, 160, 0.06, 0.07],
  flame: [0.35, 0.1, 120, 0.05, 0.18, 0.25, 4, 0.6, 2, 0, 0, 0, 0, 1.6],
  chomp: [0.45, 0.03, 190, 0, 0.04, 0.09, 2, 1.8, -9, 0, -60, 0.05, 0.1, 0.4],
  potion: [0.35, 0.03, 420, 0.01, 0.14, 0.1, 0, 1, 10, 0, 90, 0.05, 0.05],
  // its bosses: a puff of smoke, a slime landing, the king's change, the dragon's fire, the ship's bell and the quay
  smoke: [0.4, 0.05, 90, 0.01, 0.06, 0.3, 4, 0.4, -2, 0, 0, 0, 0, 2],
  squelch: [0.45, 0.05, 170, 0, 0.05, 0.14, 0, 1.4, 12, -4, 90, 0.04, 0, 0.4],
  morph: [0.4, 0, 440, 0.05, 0.4, 0.4, 0, 1.2, 4, 0, 220, 0.12, 0.08],
  roar: [0.5, 0.05, 75, 0.06, 0.45, 0.45, 2, 1.8, -0.6, 0, 0, 0, 0, 1.2, 4],
  bell: [0.4, 0, 620, 0.01, 0.12, 0.7, 0, 1, 0, 0, 0, 0, 0.3, 0, 30],
  splash: [0.35, 0.1, 240, 0.02, 0.12, 0.4, 4, 0.3, -1, 0, 0, 0, 0, 1.4],
  // the pirates' ship: the ground shaking as she comes, and her bow going through the wall
  rumble: [0.55, 0.1, 38, 0.15, 0.5, 0.6, 4, 0.5, 0, 0, 0, 0, 0, 3, 5],
  crash: [0.6, 0.1, 55, 0, 0.12, 0.6, 4, 1.8, -0.8, 0, 0, 0, 0, 2.2, 0, 0.3],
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

/** The recorded sounds sit under the alerts, like their synth versions. */
const SAMPLE_GAIN = 0.16;

const isekai = createSampler({
  fetch: async (url) => {
    const res = await fetch(`${import.meta.env.BASE_URL}${url}`);
    return res.ok ? res.arrayBuffer() : null;
  },
  decode: (data) => ZZFX.audioContext.decodeAudioData(data),
  start: (buffer) => {
    // the same context as every other sound: pausing the app silences these too
    const ctx = ZZFX.audioContext;
    const src = ctx.createBufferSource();
    const gain = ctx.createGain();
    src.buffer = buffer;
    gain.gain.value = SAMPLE_GAIN;
    src.connect(gain).connect(ctx.destination);
    src.start();
  },
  synth: sfx,
  now: () => performance.now() / 1000,
  muted: () => muted || ZZFX.audioContext.state !== 'running',
});

/** Only the isekai branch asks for these. Never rejects. */
export const loadIsekaiSounds = (): Promise<void> => isekai.load();

export function isekaiSfx(name: IsekaiSfx): void {
  try {
    isekai.play(name);
  } catch {
    // like sfx: never break the game over a sound
  }
}
