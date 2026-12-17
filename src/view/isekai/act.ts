import type { IsekaiFx } from '../isekaiFx';
import type { IntroAct } from '../introAct';
import { actAt, type IntroFrame } from '../introTimeline';
import { FOOT } from './showView';

/** The boss's drawn body, as far as an entrance needs it. */
export interface ActBody {
  texture: { key: string };
  setTexture(key: string): unknown;
  setTint(color: number): unknown;
  clearTint(): unknown;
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
  roarSound?: () => void;
  bellSound?: () => void;
  splashSound?: () => void;
  rumbleSound?: () => void;
  crashSound?: () => void;
  /** The whole screen shakes this hard (0..1) for a moment. */
  shake?: (hard: number) => void;
  /** The counter line on screen (the waterline the pirates' ship moors at). */
  counterY?: number;
}

/** The pirates' ship, as far as their entrance needs her: she stays behind the counter for the whole round. */
export interface ActShip {
  displayWidth: number;
  setPosition(x: number, y: number): unknown;
  /** Nobody aboard any more. */
  empty(): void;
}

/** Bricks and plaster flying off the wall at every blow, and dust off the ceiling: drawn from the act's clock, `sec` being all of it. */
export interface ActRubble {
  set(t: number, sec: number): void;
  destroy(): void;
}

/** The bank of smoke on the pirates' deck: how thick it is behind and before whoever walks out of it (0..1). */
export interface ActSmoke {
  set(back: number, front: number, t: number): void;
  destroy(): void;
}

/** The dragon's shadow overhead: one dark picture the entrance moves about and takes away. */
export interface ActShadow {
  setPosition(x: number, y: number): unknown;
  setAlpha(a: number): unknown;
  setAngle(a: number): unknown;
  setVisible(v: boolean): unknown;
  destroy?(): unknown;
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

/** One moment of the dragon's entrance: his shadow sweeps overhead, falters, and he drops face first. */
export interface DragonFrame {
  /** The dragon himself at the counter: 0 while only his shadow is about. */
  alpha: number;
  /** Height above his place, in pixels: he drops onto it. */
  lift: number;
  /** Face down (the fall pose). */
  fall: boolean;
  /** The thud is due now. */
  land: boolean;
  /** The shadow, from the dragon's place: where it is and how dark. */
  shadowX: number;
  shadowY: number;
  shadowAngle: number;
  shadowAlpha: number;
}

export const DRAGON_SHADOW_ALPHA = 0.55;
const DRAGON_FLY = 0.55;
const DRAGON_FLUTTER = 0.7;
const DRAGON_LAND = 0.9;
const DRAGON_SWEEP = 520;
const DRAGON_HIGH = -140;
const DRAGON_DROP = 190;

export function dragonFrame(p: number): DragonFrame {
  const q = clamp(p);
  const away: DragonFrame = { alpha: 0, lift: 0, fall: false, land: false, shadowX: 0, shadowY: DRAGON_HIGH, shadowAngle: 0, shadowAlpha: 0 };
  if (q < DRAGON_FLY) {
    // the giant shadow sweeps right, left and back to the middle above the shop
    const u = q / DRAGON_FLY;
    return {
      ...away,
      shadowX: DRAGON_SWEEP * Math.sin(u * 3 * Math.PI),
      shadowY: DRAGON_HIGH + 12 * Math.sin(u * 6 * Math.PI),
      shadowAngle: 10 * Math.cos(u * 3 * Math.PI),
      shadowAlpha: DRAGON_SHADOW_ALPHA * Math.min(1, 0.4 + q / 0.1),
    };
  }
  if (q < DRAGON_FLUTTER) {
    // loses his balance: shakes above the middle, tipping to and fro
    const v = (q - DRAGON_FLY) / (DRAGON_FLUTTER - DRAGON_FLY);
    return {
      ...away,
      shadowX: 64 * Math.sin(v * 6 * Math.PI) * (1 - 0.5 * v),
      shadowY: DRAGON_HIGH - 14 * Math.sin(v * Math.PI),
      shadowAngle: 26 * Math.sin(v * 7 * Math.PI) * v,
      shadowAlpha: DRAGON_SHADOW_ALPHA,
    };
  }
  if (q < DRAGON_LAND) {
    // falls face first onto his place, faster and faster, while the shadow fades
    const w = (q - DRAGON_FLUTTER) / (DRAGON_LAND - DRAGON_FLUTTER);
    return {
      alpha: clamp(w / 0.12),
      lift: DRAGON_DROP * (1 - w * w),
      fall: true,
      land: false,
      shadowX: 0,
      shadowY: DRAGON_HIGH,
      shadowAngle: 0,
      shadowAlpha: DRAGON_SHADOW_ALPHA * (1 - w),
    };
  }
  return { alpha: 1, lift: 0, fall: true, land: true, shadowX: 0, shadowY: DRAGON_HIGH, shadowAngle: 0, shadowAlpha: 0 };
}

/** The dragon: his shadow passes back and forth overhead, he loses his balance and drops face first. */
export class DragonAct implements IntroAct {
  readonly focus: { x: number; y: number };
  private landed = false;

  constructor(private ctx: ActCtx, private shadow: ActShadow | null = null) {
    this.focus = { x: ctx.x, y: ctx.y };
  }

  update(_f: IntroFrame, t: number, short: boolean): void {
    const { ctx } = this;
    const fr = dragonFrame(actAt(t, short));
    ctx.c.setAlpha(fr.alpha);
    ctx.c.setY(-fr.lift);
    const body = ctx.who();
    if (body) body.setTexture(body.texture.key.replace(/_(menu|fall)$/, fr.fall ? '_fall' : '_menu'));
    if (this.shadow) {
      this.shadow.setPosition(ctx.x + fr.shadowX, ctx.y + fr.shadowY);
      this.shadow.setAlpha(fr.shadowAlpha);
      this.shadow.setAngle(fr.shadowAngle);
      this.shadow.setVisible(fr.shadowAlpha > 0.01);
    }
    if (fr.land && !this.landed) {
      this.landed = true;
      // a wide cloud of dust where he hits the floor, and a grumble about it
      for (const dx of [-96, 0, 96]) ctx.fx?.puff({ x: ctx.x + dx, y: ctx.y + 64 }, `intro-${dx}`);
      ctx.roarSound?.();
    }
  }

  end(): void {
    const { ctx } = this;
    ctx.c.setAlpha(1);
    ctx.c.setY(0);
    const body = ctx.who();
    if (body) body.setTexture(body.texture.key.replace(/_fall$/, '_menu'));
    this.shadow?.destroy?.();
    this.shadow = null;
  }
}

/** One moment of the pirate captain's entrance, from how far he is through it. */
export interface PirateFrame {
  /** The ship's way from off the left edge to where she stays. */
  sail: number;
  /** Blows she has struck against the left wall from outside; the last one lets her in. */
  rams: number;
  /** Blows her bow has struck against the right wall so far. */
  hits: number;
  /** How hard the room shakes. */
  rumble: number;
  smoke: number;
  /** Everybody has left the ship, behind the smoke. */
  empty: boolean;
  /** The captain's walk from the wreckage to the middle of the shop. */
  walk: number;
  /** How much of him shows at all, and how much of that is him and not his shadow. */
  shade: number;
  light: number;
  /** Out of the smoke: the pose, then the card. */
  out: boolean;
}

/** She rams the left wall from outside, unseen, and breaks through it at the last blow. */
export const PIRATE_RAMS = [0.06, 0.115, 0.17] as const;
const PIRATE_IN = PIRATE_RAMS[2];
/** How far the last blow throws her into the shop. */
const PIRATE_BURST = 0.2;
/** She strikes the right wall, and is driven a little further in with every blow; `PIRATE_STOP`: she has come to rest. */
export const PIRATE_HITS = [0.37, 0.425, 0.475, 0.525] as const;
const PIRATE_STOP = 0.59;
/** How far along she is at the first blow. */
const PIRATE_WALL = 0.9;
const PIRATE_EMPTY = 0.6;
const PIRATE_WALK = [0.62, 0.9] as const;
const between = (p: number, from: number, to: number): number => clamp((p - from) / (to - from));
const soft = (v: number): number => v * v * (3 - 2 * v);

export function pirateFrame(p: number): PirateFrame {
  const q = clamp(p);
  const hits = PIRATE_HITS.filter((h) => q >= h).length;
  // each blow drives her in, then she sticks until the next
  const last = PIRATE_HITS[hits - 1] ?? 0;
  const next = PIRATE_HITS[hits] ?? PIRATE_STOP;
  const driven = hits === 0 ? 0 : (hits - 1 + (1 - (1 - between(q, last, next)) ** 2)) / PIRATE_HITS.length;
  const rams = PIRATE_RAMS.filter((h) => q >= h).length;
  const ram = rams === 0 ? 0 : 1 - between(q, PIRATE_RAMS[rams - 1], PIRATE_RAMS[rams - 1] + 0.05);
  const quake = hits === 0 ? Math.max(0.45 * soft(between(q, 0, 0.12)), ram) : 1 - 0.5 * between(q, last, next);
  const burst = 1 - (1 - between(q, PIRATE_IN, PIRATE_IN + 0.05)) ** 3;
  const crossing = PIRATE_BURST * burst + (PIRATE_WALL - PIRATE_BURST) * between(q, PIRATE_IN + 0.02, PIRATE_HITS[0]) ** 1.15;
  return {
    sail: hits === 0 ? crossing : q >= PIRATE_STOP ? 1 : PIRATE_WALL + (1 - PIRATE_WALL) * driven,
    rams,
    hits,
    rumble: quake * (1 - soft(between(q, PIRATE_STOP - 0.02, 0.66))),
    smoke: between(q, PIRATE_HITS[0], PIRATE_STOP) * (1 - soft(between(q, 0.85, 1))),
    empty: q >= PIRATE_EMPTY,
    walk: between(q, ...PIRATE_WALK),
    shade: soft(between(q, PIRATE_WALK[0], 0.7)),
    light: soft(between(q, 0.83, 0.94)),
    out: q >= PIRATE_WALK[1],
  };
}

/** The shadow's colour on its way to the full picture (a tint multiplies, so dark is a silhouette and white is him). */
const shadowTint = (light: number): number => {
  const c = [0x1c, 0x16, 0x2c].map((v) => Math.round(v + (255 - v) * light));
  return (c[0] << 16) | (c[1] << 8) | c[2];
};

/**
 * The room quakes, the ship rams her way in through the left wall with everybody aboard and grinds into the right wall; bricks fly and smoke
 * piles up until nothing else is left to see, and out of it, to the middle of the shop, walks the captain.
 */
export class PirateAct implements IntroAct {
  readonly focus: { x: number; y: number };
  private blows = 0;
  private growl = 0;
  private emptied = false;
  private out = false;

  /** `at`: the middle of the ship where she stays, and of the shop. */
  constructor(private ctx: ActCtx, private ship: ActShip, private smoke: ActSmoke, private rubble: ActRubble, private at: { x: number; y: number }) {
    this.focus = { x: at.x, y: ctx.y };
  }

  lead(short: boolean): number {
    return short ? 2.9 : 9.8;
  }

  update(f: IntroFrame, t: number, short: boolean): void {
    const { ctx, ship, at } = this;
    const sec = (short ? 0.95 : 2.4) + this.lead(short);
    const fr = pirateFrame(t / sec);
    const waterY = ctx.counterY ?? ctx.y + 99;
    ship.setPosition(at.x - ship.displayWidth * (1 - fr.sail), at.y + Math.sin(t * 2.1) * 3 * (1 - fr.walk));
    if (fr.rumble > 0) ctx.shake?.(fr.rumble);
    if (fr.rumble > 0.1 && t >= this.growl) {
      this.growl = t + 0.9;
      ctx.rumbleSound?.();
    }
    if (fr.rams + fr.hits > this.blows) {
      this.blows = fr.rams + fr.hits;
      ctx.crashSound?.();
      ctx.puffSound?.();
    }
    if (fr.empty) this.leave();
    this.smoke.set(fr.smoke, fr.smoke * (1 - 0.8 * fr.walk), t);
    this.rubble.set(t, sec);

    const body = ctx.who();
    if (fr.out && !this.out) {
      this.out = true;
      body?.setTexture(body.texture.key.replace(/_ok$/, '_in'));
    }
    if (fr.light >= 1) body?.clearTint();
    else body?.setTint(shadowTint(fr.light));
    // he comes up from the wreckage on the right, growing, and dips at every step; his feet stay behind the counter
    const size = 0.6 + 0.4 * fr.walk;
    const step = Math.abs(Math.sin(fr.walk * Math.PI * 5)) * 9;
    ctx.c.setScale(size);
    // behind the card he goes to his seat
    ctx.c.setX(f.card >= 1 ? ctx.x : at.x + 250 * (1 - fr.walk));
    ctx.c.setY((waterY + FOOT) * (1 - size) - step);
    ctx.c.setAlpha(fr.shade);
  }

  private leave(): void {
    if (this.emptied) return;
    this.emptied = true;
    this.ship.empty();
  }

  /** The empty ship stays behind the counter for the whole round (also when the entrance is skipped). */
  end(): void {
    const { ctx } = this;
    this.leave();
    this.ship.setPosition(this.at.x, this.at.y);
    this.smoke.destroy();
    this.rubble.destroy();
    ctx.c.setAlpha(1);
    ctx.c.setScale(1);
    ctx.c.setX(ctx.x);
    ctx.c.setY(0);
    const body = ctx.who();
    body?.clearTint();
    body?.setTexture(body.texture.key.replace(/_in$/, '_ok'));
  }
}

/** Anybody else: he simply fades in at his place. */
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
