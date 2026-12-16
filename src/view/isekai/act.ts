import type { IsekaiFx } from '../isekaiFx';
import type { IntroAct } from '../introAct';
import { actAt, type IntroFrame } from '../introTimeline';
import { FOOT } from './showView';

/** The boss's drawn body, as far as an entrance needs it. */
export interface ActBody {
  texture: { key: string };
  setTexture(key: string): unknown;
}

/** The room's backdrop picture, as far as an entrance needs it (the pirates swap it for their empty ship). */
export interface PirateBg {
  setTexture(key: string): unknown;
  setScale(x: number, y?: number): unknown;
  width: number;
  height: number;
  displayWidth: number;
  displayHeight: number;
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
  /** The counter line on screen (the waterline the pirates' ship moors at). */
  counterY?: number;
  /** The room backdrop, for an act that changes the scenery for good. */
  bg?: PirateBg | null;
}

/** The pirates' ship, as far as their entrance needs it (sails in crewed, then is taken away). */
export interface ActShip {
  displayWidth: number;
  displayHeight: number;
  setPosition(x: number, y: number): unknown;
  setVisible(v: boolean): unknown;
  destroy?(): unknown;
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

/** One moment of the pirate captain's entrance, from how far he is through it (see `actAt`). */
export interface PirateFrame {
  /** How far the ship has sailed in (eased 0..1). */
  sail: number;
  /** Moored: the bell and the splash are due. */
  moor: boolean;
  /** The captain's jump from the bow: 0 aboard, 1 ashore. */
  jump: number;
  /** Feet on the ground: the backdrop becomes the empty ship. */
  land: boolean;
}

const PIRATE_MOOR = 0.55;
const PIRATE_JUMP_AT = 0.6;
const PIRATE_LAND = 0.82;

export function pirateFrame(p: number): PirateFrame {
  const q = clamp(p);
  const s = clamp(q / PIRATE_MOOR);
  return {
    sail: 1 - (1 - s) ** 3,
    moor: q >= PIRATE_MOOR,
    jump: clamp((q - PIRATE_JUMP_AT) / (PIRATE_LAND - PIRATE_JUMP_AT)),
    land: q >= PIRATE_LAND,
  };
}

/** The captain's ship sails in behind the shop; he jumps down from the bow, and the empty ship stays as the backdrop. */
export class PirateAct implements IntroAct {
  readonly focus: { x: number; y: number };
  private moored = false;
  private landed = false;
  private swapped = false;
  private aboard = false;

  constructor(private ctx: ActCtx, private ship: ActShip) {
    this.focus = { x: ctx.x, y: ctx.y };
  }

  update(_f: IntroFrame, t: number, short: boolean): void {
    const { ctx, ship } = this;
    const fr = pirateFrame(actAt(t, short));
    const waterY = ctx.counterY ?? ctx.y + 99;
    const w = ship.displayWidth;
    const h = ship.displayHeight;
    // her mooring puts her bow just past the captain's place; she sails in from off the left, bobbing
    const moorX = ctx.x + 90 + 70 - w / 2;
    const shipX = moorX - 900 + 900 * fr.sail;
    const shipY = waterY - h / 2 + 24 + Math.sin(t * 2.1) * 2.5;
    ship.setVisible(!this.landed);
    ship.setPosition(shipX, shipY);
    const bowX = shipX + w / 2 - 70;
    if (fr.moor && !this.moored) {
      this.moored = true;
      ctx.bellSound?.();
      ctx.splashSound?.();
      ctx.fx?.splash({ x: bowX, y: waterY - 12 }, 'intro');
    }
    const body = ctx.who();
    if (!this.aboard) {
      this.aboard = true;
      if (body) body.setTexture(body.texture.key.replace(/_ok$/, '_in'));
    }
    // his feet on the deck: the deck line runs about a fifth down her picture
    const deckOff = shipY + h * 0.2 - (waterY + FOOT);
    if (fr.land) {
      if (!this.landed) this.land(body, waterY);
    } else if (fr.jump > 0) {
      const u = fr.jump;
      ctx.c.setX(bowX + (ctx.x - bowX) * u);
      ctx.c.setY(deckOff * (1 - u) - Math.sin(Math.PI * u) * 120);
    } else {
      ctx.c.setX(bowX);
      ctx.c.setY(deckOff);
    }
    ctx.c.setAlpha(1);
  }

  /** Ashore: his own picture, a puff of dust, and the empty ship takes over the backdrop. */
  private land(body: ActBody | null, waterY: number): void {
    this.landed = true;
    const { ctx } = this;
    ctx.c.setX(ctx.x);
    ctx.c.setY(0);
    if (body) body.setTexture(body.texture.key.replace(/_in$/, '_ok'));
    ctx.fx?.puff({ x: ctx.x, y: waterY + 8 }, 'intro');
    this.ship.setVisible(false);
    this.swapBg();
  }

  /** The empty ship stays behind the counter for the whole round (also when the entrance is skipped). */
  private swapBg(): void {
    if (this.swapped) return;
    this.swapped = true;
    const bg = this.ctx.bg;
    if (!bg) return;
    const w = bg.displayWidth;
    const h = bg.displayHeight;
    bg.setTexture('br_isekai_boss_boat_empty');
    const s = Math.max(w / bg.width, h / bg.height);
    bg.setScale(s, s);
  }

  end(): void {
    const { ctx } = this;
    ctx.c.setAlpha(1);
    ctx.c.setX(ctx.x);
    ctx.c.setY(0);
    const body = ctx.who();
    if (body) body.setTexture(body.texture.key.replace(/_in$/, '_ok'));
    if (!this.landed) this.swapBg();
    this.ship.destroy?.();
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
