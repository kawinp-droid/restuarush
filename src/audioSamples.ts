/**
 * The isekai branch's own sounds: recorded files when they are there, a synth version when they are not
 * (no file yet, offline, a page instead of an mp3). Knows nothing of Web Audio's globals: see `SampleDeps`.
 */
export const ISEKAI_SFX = ['powerup', 'clank', 'sparkle', 'slash', 'truck', 'bless', 'curse', 'wand', 'dark', 'bubble', 'flame', 'chomp', 'potion', 'smoke', 'squelch', 'morph', 'roar', 'bell', 'splash'] as const;
export type IsekaiSfx = (typeof ISEKAI_SFX)[number];

/** The same sound again within this many seconds stays silent. */
const REST_SEC = 0.15;

export interface SampleDeps {
  /** The file's bytes, or null when there is none. */
  fetch(url: string): Promise<ArrayBuffer | null>;
  decode(data: ArrayBuffer): Promise<AudioBuffer>;
  start(buffer: AudioBuffer): void;
  synth(name: IsekaiSfx): void;
  /** Seconds. */
  now(): number;
  muted(): boolean;
}

export function createSampler(deps: SampleDeps): { load(): Promise<void>; play(name: IsekaiSfx): 'sample' | 'synth' | 'skip' } {
  const buffers = new Map<IsekaiSfx, AudioBuffer>();
  const last = new Map<IsekaiSfx, number>();
  let loading: Promise<void> | null = null;
  const loadOne = async (name: IsekaiSfx): Promise<void> => {
    try {
      const data = await deps.fetch(`audio/sfx-isekai-${name}.mp3`);
      if (data) buffers.set(name, await deps.decode(data));
    } catch {
      // the synth version plays instead
    }
  };
  return {
    /** Never rejects. Called again, it only asks for what is still missing. */
    load() {
      loading ??= Promise.all(ISEKAI_SFX.filter((n) => !buffers.has(n)).map(loadOne)).then(() => { loading = null; });
      return loading;
    },
    play(name) {
      if (deps.muted()) return 'skip';
      const now = deps.now();
      // a hair under, so 0.15 s on a float clock counts as 0.15
      if (now - (last.get(name) ?? -Infinity) < REST_SEC - 1e-6) return 'skip';
      last.set(name, now);
      const buffer = buffers.get(name);
      if (!buffer) {
        deps.synth(name);
        return 'synth';
      }
      deps.start(buffer);
      return 'sample';
    },
  };
}
