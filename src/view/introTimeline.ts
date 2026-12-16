/** One moment of a boss's entrance. Everything runs 0..1 (`done` aside), so the scene only has to draw it. */
export interface IntroFrame {
  /** How far the boat has sailed in: 0 off the left edge, 1 moored. */
  boat: number;
  dim: number;
  /** The black bars above and below. */
  bars: number;
  zoom: number;
  card: number;
  done: boolean;
}

/** Seconds: the full entrance, and the one for a level whose boss was seen before. */
export const INTRO_FULL = 5;
export const INTRO_SHORT = 2;

const clamp = (v: number): number => Math.max(0, Math.min(1, v));
/** 0 before `from`, 1 after `to`, easing in between. */
const ramp = (t: number, from: number, to: number): number => {
  const p = clamp((t - from) / (to - from));
  return p * p * (3 - 2 * p);
};
/** Fast at first and slow at the end, the way a boat comes to its mooring. */
const glide = (t: number, to: number): number => 1 - (1 - clamp(t / to)) ** 3;

/** Read from the round's clock and not tweens, so a phone that sleeps through it lands at the end, and skipping is just asking for the last frame. */
export function introFrame(t: number, short: boolean): IntroFrame {
  const end = short ? INTRO_SHORT : INTRO_FULL;
  if (t >= end) return { boat: 1, dim: 0, bars: 0, zoom: 0, card: 0, done: true };
  if (short) {
    const out = 1 - ramp(t, 1.7, end);
    return { boat: glide(t, 0.9), dim: 0.6 * ramp(t, 0, 0.4) * out, bars: 0, zoom: 0, card: ramp(t, 0.6, 1) * out, done: false };
  }
  const out = 1 - ramp(t, 4.5, end);
  return {
    boat: glide(t, 1.6),
    dim: (0.4 * ramp(t, 0, 0.6) + 0.6 * ramp(t, 1.6, 2.6)) * out,
    bars: ramp(t, 1.6, 2.4) * out,
    zoom: ramp(t, 1.6, 2.6) * out,
    card: ramp(t, 2.6, 3) * out,
    done: false,
  };
}

/** How far a boss of the inn is through his own entrance: 0 not here yet, 1 at the counter (before the card comes up). */
export const actAt = (t: number, short: boolean): number => clamp(t / (short ? 0.95 : 2.4));
