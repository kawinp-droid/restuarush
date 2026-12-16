import type { IsekaiFx } from '../isekaiFx';
import type { IntroAct } from '../introAct';
import { actAt, type IntroFrame } from '../introTimeline';

/** The boss's drawn body, as far as an entrance needs it. */
export interface ActBody {
  texture: { key: string };
  setTexture(key: string): unknown;
}

/** What an entrance act moves: the boss's order container and the effects around him. */
export interface ActCtx {
  c: {
    setAlpha(a: number): unknown;
    setX(x: number): unknown;
    setY(y: number): unknown;
    setScale(x: number, y?: number): unknown;
  };
  who: () => ActBody | null;
  x: number;
  y: number;
  fx: IsekaiFx | null;
  puffSound?: () => void;
  squelchSound?: () => void;
}

const clamp = (v: number): number => Math.max(0, Math.min(1, v));

/** One moment of the ninja's entrance, from how far he is through it (see `actAt`). */
export interface NinjaFrame {
  alpha: number;
  /** Still making the hand sign. */
  seal: boolean;
  /** The smoke puff is due now. */
  puff: boolean;
}

export function ninjaFrame(p: number): NinjaFrame {
  const q = clamp(p);
  return { alpha: clamp(q / 0.35), seal: q < 0.55, puff: q >= 0.3 };
}

/** The ninja makes his sign in the smoke, then stands at the counter as himself. */
export class NinjaAct implements IntroAct {
  readonly focus: { x: number; y: number };
  private puffed = false;

  constructor(private ctx: ActCtx) {
    this.focus = { x: ctx.x, y: ctx.y };
  }

  update(_f: IntroFrame, t: number, short: boolean): void {
    const { ctx } = this;
    const fr = ninjaFrame(actAt(t, short));
    ctx.c.setAlpha(fr.alpha);
    const body = ctx.who();
    if (body) body.setTexture(body.texture.key.replace(/_(ok|seal)$/, fr.seal ? '_seal' : '_ok'));
    if (fr.puff && !this.puffed) {
      this.puffed = true;
      ctx.fx?.puff({ x: ctx.x, y: ctx.y + 40 }, 'intro');
      ctx.puffSound?.();
    }
  }

  end(): void {
    this.ctx.c.setAlpha(1);
    const body = this.ctx.who();
    if (body) body.setTexture(body.texture.key.replace(/_seal$/, '_ok'));
  }
}

/** One moment of the slime's entrance: hops in from the left, squashing as it lands. */
export interface SlimeFrame {
  alpha: number;
  /** How far across, 0 off the left and 1 at its place. */
  travel: number;
  /** Height above the floor, in pixels. */
  lift: number;
  scaleX: number;
  scaleY: number;
  /** Which hop it is on; one per landing (the last is the place itself). */
  hop: number;
}

export const SLIME_HOPS = 3;
const SLIME_FROM = 560;
const SLIME_LIFT = 100;

export function slimeFrame(p: number): SlimeFrame {
  const q = clamp(p);
  if (q >= 1) return { alpha: 1, travel: 1, lift: 0, scaleX: 1, scaleY: 1, hop: SLIME_HOPS };
  const phase = q * SLIME_HOPS;
  const hop = Math.min(SLIME_HOPS - 1, Math.floor(phase));
  const air = Math.sin((phase - hop) * Math.PI);
  return {
    alpha: clamp(q / 0.12),
    travel: q,
    lift: air * SLIME_LIFT,
    scaleX: 1.16 - 0.22 * air,
    scaleY: 0.84 + 0.24 * air,
    hop,
  };
}

/** The slime king bounces in: squash on the ground, stretch in the air, a squelch on each landing. */
export class SlimeAct implements IntroAct {
  readonly focus: { x: number; y: number };
  private hop = 0;

  constructor(private ctx: ActCtx) {
    this.focus = { x: ctx.x, y: ctx.y };
  }

  update(_f: IntroFrame, t: number, short: boolean): void {
    const { ctx } = this;
    const fr = slimeFrame(actAt(t, short));
    ctx.c.setAlpha(fr.alpha);
    ctx.c.setX(ctx.x - SLIME_FROM * (1 - fr.travel));
    ctx.c.setY(-fr.lift);
    ctx.c.setScale(fr.scaleX, fr.scaleY);
    const body = ctx.who();
    if (body) body.setTexture(body.texture.key.replace(/_(ok|bounce)$/, fr.hop % 2 === 0 ? '_bounce' : '_ok'));
    if (fr.hop > this.hop) {
      this.hop = fr.hop;
      ctx.squelchSound?.();
    }
  }

  end(): void {
    const { ctx } = this;
    ctx.c.setAlpha(1);
    ctx.c.setX(ctx.x);
    ctx.c.setY(0);
    ctx.c.setScale(1, 1);
    const body = ctx.who();
    if (body) body.setTexture(body.texture.key.replace(/_bounce$/, '_ok'));
  }
}

/** Anybody else, for now: he simply fades in at his place (his own entrance comes with his rules). */
export class FadeAct implements IntroAct {
  readonly focus: { x: number; y: number };

  constructor(private ctx: ActCtx) {
    this.focus = { x: ctx.x, y: ctx.y };
  }

  update(_f: IntroFrame, t: number, short: boolean): void {
    this.ctx.c.setAlpha(clamp(actAt(t, short) / 0.6));
  }

  end(): void {
    this.ctx.c.setAlpha(1);
  }
}
