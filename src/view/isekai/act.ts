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
  c: { setAlpha(a: number): unknown };
  who: () => ActBody | null;
  x: number;
  y: number;
  fx: IsekaiFx | null;
  puffSound?: () => void;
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
