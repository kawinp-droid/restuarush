import type Phaser from 'phaser';
import type { GuestMoment } from '../core/branch/isekai/guests';

/** Little moving bits on screen at once, all effects together: phones stay smooth. */
export const MAX_PARTICLES = 80;

export function createBudget(max = MAX_PARTICLES): { take(n: number): number; give(n: number): void } {
  let left = max;
  return {
    take(n) {
      const got = Math.min(n, left);
      left -= got;
      return got;
    },
    give(n) { left = Math.min(max, left + n); },
  };
}

type Pt = { x: number; y: number };
type Thing = Phaser.GameObjects.GameObject;
export type Aura = { orderId: number; kind: 'fire' | 'mist' | 'wand'; at: Pt };

/** Behind the customers, and so behind every menu. */
const BACK = 9.8;
/** Over the customers but under the machines. Used only below the menus, or where a menu is gone or changing. */
const FRONT = 10.5;
/** Over the machines and their food, under the trays and labels. */
const MACHINE = 24.5;
const ADD = 1; // Phaser.BlendModes.ADD (Phaser itself is only a type here, so the budget can be tested)

const between = (a: number, b: number): number => a + Math.random() * (b - a);

interface Bit {
  tex: string; x: number; y: number; depth: number; ms: number; scale: number;
  to: { x?: number; y?: number; scale?: number; angle?: number };
  tint?: number; alpha?: number; delay?: number; ease?: string; owner?: string; add?: boolean;
}

/**
 * The isekai branch's effects (docs/superpowers/specs/2026-12-16-isekai-branch-design.md, "VFX"), all drawn
 * with code. Nothing here is interactive, stops the clock or covers the whole screen; the rules have already
 * happened by the time a picture plays.
 */
export class IsekaiFx {
  private budget = createBudget();
  /** What is on screen for whom, to take away when they go. */
  private owned = new Map<string, Set<Thing>>();
  private auraT = new Map<string, number>();
  private wands = new Map<string, Phaser.GameObjects.Graphics>();

  /** `menuY`: middle of the order menus; `top`: the first free line under the clock strip. */
  constructor(private scene: Phaser.Scene, private menuY: number, private top: number) {
    this.makeTextures();
  }

  /** `body`: the customer's picture, for the moments that happen to the picture itself. */
  moment(what: GuestMoment, at: Pt, others: readonly Pt[], orderId = -1, body: Phaser.GameObjects.Image | null = null): void {
    const own = `${orderId}`;
    switch (what) {
      case 'power': this.power(at, own, body); break;
      case 'boost': this.boost(at, others); break;
      case 'slash': this.slash(at, own); break;
      case 'revive': this.revive(at, own, body); break;
      // these two happen as their customer leaves, so they outlive them
      case 'bless': this.beam(at, 0xffdf70, 700, 'shop'); this.feathers(at, 'shop'); break;
      case 'curse': this.cloud(at, 'shop'); break;
      case 'wandSoon': break; // drawn as an aura, so a pause or a practice round cannot lose it
      case 'wand': this.drop(own); this.smoke(at, own); break;
    }
  }

  /** A ring of smoke around a point: somebody arriving, splitting or vanishing. Behind the body, so faces stay clear. */
  puff(at: Pt, own = 'shop', tint = 0xffffff): void {
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2;
      const x = at.x + Math.cos(a) * 80, y = at.y + Math.sin(a) * 55;
      this.bit({ tex: 'isk_puff', x, y, depth: BACK, ms: 430, scale: 1.05, alpha: 0.9, to: { x: x + Math.cos(a) * 22, y: y + Math.sin(a) * 14, scale: 1.45 }, tint, owner: own, ease: 'Quad.Out' });
    }
  }

  /** A burst of flame outward from a point (the dragon's breath, a fighter's fire). */
  flames(at: Pt, own = 'shop'): void {
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2 + between(-0.15, 0.15);
      this.bit({ tex: 'isk_flame', x: at.x + Math.cos(a) * 24, y: at.y + 20 + Math.sin(a) * 16, depth: FRONT, ms: between(480, 720), scale: between(1.2, 1.8), to: { x: at.x + Math.cos(a) * 120, y: at.y - 10 + Math.sin(a) * 70, scale: 0.25 }, tint: i % 2 ? 0xff7a2c : 0xffd23f, add: true, owner: own });
    }
  }

  /** Water thrown sideways at the waterline (a ship coming alongside). */
  splash(at: Pt, own = 'shop'): void {
    for (let i = 0; i < 10; i++) {
      const side = i % 2 ? 1 : -1;
      const x = at.x + side * between(10, 60);
      this.bit({ tex: 'isk_star', x, y: at.y, depth: FRONT, ms: between(380, 560), scale: between(0.5, 0.9), to: { x: x + side * between(30, 80), y: at.y - between(40, 90), scale: 0.2 }, tint: 0x9fe8ff, owner: own });
    }
  }

  /** A shaft of light and stars: somebody changing before our eyes. */
  shine(at: Pt, own = 'shop', color = 0xbfe8ff): void {
    this.beam(at, color, 700, own);
    for (let i = 0; i < 8; i++) {
      this.bit({ tex: 'isk_star', x: at.x + between(-46, 46), y: at.y + between(-30, 60), depth: BACK, ms: 520, delay: i * 14, scale: 0.6, to: { y: at.y - between(40, 90), scale: 0.1, angle: 90 }, tint: 0xffffff, add: true, owner: own });
    }
  }

  /** Who glows right now: call every frame with the shop as it is. Anyone no longer listed stops at once. */
  auras(list: readonly Aura[], dtMs: number): void {
    const now = new Set(list.map((a) => `${a.orderId}:${a.kind}`));
    for (const key of [...this.auraT.keys()]) {
      if (now.has(key)) continue;
      this.auraT.delete(key);
      this.drop(key);
    }
    for (const a of list) {
      const key = `${a.orderId}:${a.kind}`;
      const every = a.kind === 'fire' ? 70 : a.kind === 'wand' ? 80 : 170;
      let t = (this.auraT.get(key) ?? every) + Math.min(dtMs, 100);
      while (t >= every) {
        t -= every;
        if (a.kind === 'fire') this.flame(a.at, key);
        else if (a.kind === 'wand') this.wandStar(a.at, key);
        else this.mist(a.at, key);
      }
      if (a.kind === 'wand') this.wand(a.at, key);
      this.auraT.set(key, t);
    }
  }

  /** The customer went: nothing of theirs stays behind. */
  clear(orderId: number): void {
    this.drop(`${orderId}`);
    for (const kind of ['fire', 'mist', 'wand']) {
      this.auraT.delete(`${orderId}:${kind}`);
      this.drop(`${orderId}:${kind}`);
    }
  }

  /** A machine at work, at the spot used; `pic`: the machine's picture. */
  machine(station: string, at: Pt, pic: Phaser.GameObjects.Image | null = null): void {
    switch (station) {
      case 'cauldron':
        for (let i = 0; i < 7; i++) this.bit({ tex: 'isk_bubble', x: at.x + between(-40, 40), y: at.y + between(-6, 14), depth: MACHINE, ms: between(300, 480), delay: i * 20, scale: between(0.25, 0.5), to: { y: at.y - between(40, 80), scale: 0.6 }, tint: 0x8dff6a });
        break;
      case 'dragon':
        for (let i = 0; i < 8; i++) this.bit({ tex: 'isk_flame', x: at.x + between(-34, 34), y: at.y + 24, depth: MACHINE, ms: between(280, 450), delay: i * 15, scale: between(0.7, 1.1), to: { y: at.y - between(20, 60), scale: 0.2 }, tint: i % 3 ? 0xff8a2c : 0xffd23f, add: true });
        break;
      case 'mimic':
        for (let i = 0; i < 5; i++) this.bit({ tex: 'isk_puff', x: at.x, y: at.y, depth: MACHINE, ms: 320, scale: 0.2, alpha: 0.7, to: { x: at.x + (i - 2) * 26, y: at.y - 24 + Math.abs(i - 2) * 10, scale: 0.4 }, tint: 0xfff1d8 });
        if (pic && !pic.getData('chomping')) {
          // it snaps shut on its feet, then springs back
          const { y, scaleY, displayHeight } = pic;
          pic.setData('chomping', true);
          this.scene.tweens.add({
            targets: pic, scaleY: scaleY * 0.9, y: y + displayHeight * 0.05, duration: 80, yoyo: true, repeat: 1, ease: 'Sine.Out',
            onComplete: () => pic.setScale(pic.scaleX, scaleY).setY(y).setData('chomping', false),
          });
        }
        break;
      case 'potion':
        for (let i = 0; i < 6; i++) this.bit({ tex: 'isk_star', x: at.x + between(-12, 12), y: at.y, depth: MACHINE, ms: between(300, 480), delay: i * 25, scale: 0.5, to: { x: at.x + between(-46, 46), y: at.y - between(10, 60), scale: 0.1, angle: 120 }, tint: i % 2 ? 0x8fe8ff : 0xffb3e0, add: true });
        break;
      default: break;
    }
  }

  destroy(): void {
    for (const key of [...this.owned.keys()]) this.drop(key);
    this.auraT.clear();
  }

  // ---------------- the moments ----------------

  private power(at: Pt, own: string, body: Phaser.GameObjects.Image | null): void {
    if (body) {
      // white for a blink, on the body only, then the angry picture is what shows
      const flash = this.scene.add.image(body.x, body.y, body.texture.key).setScale(body.scaleX, body.scaleY).setTintFill(0xffffff);
      body.parentContainer?.addAt(flash, body.parentContainer.getIndex(body) + 1);
      this.keep(flash, own);
      const x = body.x;
      this.scene.tweens.add({ targets: [body, flash], x: x + 5, duration: 45, yoyo: true, repeat: 4, onComplete: () => { body.x = x; } });
      this.scene.tweens.add({ targets: flash, alpha: 0, delay: 180, duration: 420, onComplete: () => flash.destroy() });
    }
    for (const [i, color] of [0xffffff, 0xffa23c].entries()) {
      const ring = this.scene.add.graphics({ x: at.x, y: at.y + 10 }).setDepth(BACK).setScale(0.4);
      ring.lineStyle(9, color, 0.9).strokeCircle(0, 0, 120);
      this.keep(ring, own);
      this.scene.tweens.add({ targets: ring, scale: 1.25, alpha: 0, delay: i * 140, duration: 640, ease: 'Quad.Out', onComplete: () => ring.destroy() });
    }
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2;
      this.bit({ tex: 'isk_flame', x: at.x + Math.cos(a) * 30, y: at.y + 30 + Math.sin(a) * 20, depth: BACK, ms: between(500, 780), scale: 1.4, to: { x: at.x + Math.cos(a) * 110, y: at.y - 20 + Math.sin(a) * 60, scale: 0.2 }, tint: i % 2 ? 0xff7a2c : 0xffd23f, add: true, owner: own });
    }
  }

  private boost(at: Pt, others: readonly Pt[]): void {
    for (const o of others) {
      for (let i = 0; i < 5; i++) {
        this.bit({ tex: i % 2 ? 'isk_star' : 'isk_heart', x: at.x + between(-20, 20), y: at.y + between(0, 30), depth: FRONT, ms: 460, delay: i * 45, ease: 'Sine.InOut', scale: 0.8, to: { x: o.x + between(-26, 26), y: o.y + between(0, 40), scale: 0.5 }, tint: i % 2 ? 0xffe46b : 0xff7eb6 });
      }
      // the patience bar lights up pink (drawn round it: it shows through)
      const glow = this.scene.add.graphics().setDepth(FRONT).setAlpha(0);
      glow.lineStyle(5, 0xff8ac4, 1).strokeRoundedRect(o.x - 60 - 66, this.menuY + 46 - 10, 132, 20, 10);
      this.keep(glow, 'shop');
      this.scene.tweens.add({ targets: glow, alpha: 1, delay: 260, duration: 220, yoyo: true, onComplete: () => glow.destroy() });
    }
  }

  private slash(at: Pt, own: string): void {
    const cut = this.scene.add.graphics({ x: at.x, y: at.y + 20 }).setDepth(FRONT).setScale(0.1, 0.1);
    for (const [w, color] of [[12, 0x4fb98a], [5, 0xffffff]] as const) cut.lineStyle(w, color, w === 12 ? 0.8 : 1).lineBetween(-85, 55, 85, -55);
    this.keep(cut, own);
    this.scene.tweens.add({ targets: cut, scale: 1, duration: 110, ease: 'Cubic.Out' });
    this.scene.tweens.add({ targets: cut, alpha: 0, delay: 160, duration: 240, onComplete: () => cut.destroy() });
    // the served dish's menu falls apart behind the one still to come
    for (const side of [-1, 1]) {
      const half = this.scene.add.graphics({ x: at.x + side * 6, y: this.menuY }).setDepth(BACK);
      const r = 14;
      half.fillStyle(0xffffff, 0.96).fillRoundedRect(side < 0 ? -84 : 0, -40, 84, 80, side < 0 ? { tl: r, bl: r, tr: 0, br: 0 } : { tl: 0, bl: 0, tr: r, br: r });
      half.lineStyle(4, 0xc9d6e8, 1).beginPath().arc(0, 0, 30, side < 0 ? Math.PI / 2 : -Math.PI / 2, side < 0 ? Math.PI * 1.5 : Math.PI / 2).strokePath();
      this.keep(half, own);
      this.scene.tweens.add({ targets: half, x: half.x + side * 40, y: half.y + 26, angle: side * 16, alpha: 0, duration: 400, ease: 'Quad.In', onComplete: () => half.destroy() });
    }
  }

  private revive(at: Pt, own: string, body: Phaser.GameObjects.Image | null): void {
    // headlights sweep past, they fade away, and come back in a light from above
    for (const dx of [0, 56]) {
      this.bit({ tex: 'isk_puff', x: at.x - 190 + dx, y: at.y + 40, depth: FRONT, ms: 430, scale: 1, alpha: 0.9, to: { x: at.x + 150 + dx, scale: 1.2 }, tint: 0xfff3b0, add: true, owner: own, ease: 'Linear' });
    }
    if (body) {
      this.scene.tweens.chain({ targets: body, tweens: [{ alpha: 0, delay: 120, duration: 200 }, { alpha: 1, delay: 160, duration: 420 }] });
    }
    this.beam(at, 0xbfe8ff, 620, own, 380);
    for (let i = 0; i < 8; i++) this.bit({ tex: 'isk_star', x: at.x + between(-46, 46), y: at.y + between(-30, 60), depth: BACK, ms: 480, delay: 420 + i * 12, scale: 0.6, to: { y: at.y - between(40, 90), scale: 0.1, angle: 90 }, tint: 0xffffff, add: true, owner: own });
  }

  /** A shaft of light from the top of the room, behind the customer. */
  private beam(at: Pt, color: number, ms: number, own: string, delay = 0): void {
    const foot = at.y + 90;
    const g = this.scene.add.graphics({ x: at.x, y: 0 }).setDepth(BACK).setAlpha(0);
    for (const [w, a] of [[1, 0.3], [0.62, 0.35], [0.3, 0.4]]) {
      g.fillStyle(color, a).fillPoints([{ x: -34 * w, y: this.top }, { x: 34 * w, y: this.top }, { x: 74 * w, y: foot }, { x: -74 * w, y: foot }] as Phaser.Math.Vector2[], true);
    }
    this.keep(g, own);
    this.scene.tweens.add({ targets: g, alpha: 1, delay, duration: ms * 0.3, hold: ms * 0.2, yoyo: true, onComplete: () => g.destroy() });
  }

  private feathers(at: Pt, own: string): void {
    for (let i = 0; i < 8; i++) {
      const x = at.x + between(-58, 58);
      this.bit({ tex: 'isk_feather', x, y: at.y - between(40, 100), depth: FRONT, ms: between(520, 680), scale: between(0.7, 1), to: { x: x + between(-24, 24), y: at.y + between(10, 60), angle: between(-120, 120) }, tint: i % 2 ? 0xffffff : 0xffe9a0, owner: own });
    }
  }

  private cloud(at: Pt, own: string): void {
    const y = at.y - 78;
    for (const [dx, dy, s] of [[-40, 6, 1], [-14, -8, 1.3], [16, -6, 1.2], [42, 6, 1], [0, 8, 1.2]]) {
      this.bit({ tex: 'isk_puff', x: at.x + dx, y: y + dy, depth: FRONT, ms: 700, scale: s * 0.7, alpha: 0.95, to: { y: y + dy - 8, scale: s }, tint: 0x3a3350, owner: own });
    }
    const bolt = this.scene.add.graphics({ x: at.x + 14, y: y + 22 }).setDepth(FRONT).setAlpha(0);
    bolt.lineStyle(6, 0xffe46b, 1).beginPath().moveTo(0, 0).lineTo(-12, 22).lineTo(2, 22).lineTo(-10, 48).strokePath();
    this.keep(bolt, own);
    this.scene.tweens.add({ targets: bolt, alpha: 1, delay: 160, duration: 90, hold: 120, yoyo: true, onComplete: () => bolt.destroy() });
  }

  /** The wand shakes beside the wizard: about to happen. */
  private wand(at: Pt, key: string): void {
    const p = { x: at.x + 74, y: at.y + 24 };
    const there = this.wands.get(key);
    if (there) {
      there.setPosition(p.x, p.y);
      return;
    }
    const wand = this.scene.add.graphics({ x: p.x, y: p.y }).setDepth(FRONT).setAngle(-14);
    this.wands.set(key, wand);
    wand.once('destroy', () => this.wands.delete(key));
    wand.lineStyle(9, 0x2a1430, 1).lineBetween(-16, 24, 8, -14).lineStyle(5, 0xb9845a, 1).lineBetween(-16, 24, 8, -14);
    this.keep(wand, key);
    this.scene.tweens.add({ targets: wand, angle: 14, duration: 125, yoyo: true, repeat: -1 });
  }

  private wandStar(at: Pt, key: string): void {
    const x = at.x + 82, y = at.y + 6;
    this.bit({ tex: 'isk_star', x, y, depth: FRONT, ms: 380, scale: 0.6, to: { x: x + between(-34, 34), y: y + between(-24, 30), scale: 0.1, angle: 120 }, tint: Math.random() < 0.5 ? 0xffe46b : 0xc9a0ff, owner: key });
  }

  /** The one puff that does cover a menu, for the blink in which it becomes another dish. */
  private smoke(at: Pt, own: string): void {
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * Math.PI * 2;
      const r = i === 0 ? 0 : 26;
      const x = at.x + Math.cos(a) * r, y = this.menuY + Math.sin(a) * r * 0.8;
      this.bit({ tex: 'isk_puff', x, y, depth: FRONT, ms: 400, scale: 0.9, alpha: 0.95, to: { x: x + Math.cos(a) * 24, y: y + Math.sin(a) * 18, scale: 1.2 }, tint: i % 2 ? 0x9a62e0 : 0xc9a0ff, owner: own, ease: 'Quad.In' });
    }
  }

  private flame(at: Pt, key: string): void {
    // up both sides of them, where the body does not hide it
    const x = at.x + (Math.random() < 0.5 ? -1 : 1) * between(44, 88);
    const hot = Math.random() < 0.4;
    this.bit({ tex: 'isk_flame', x, y: at.y + between(10, 80), depth: BACK, ms: between(520, 760), scale: hot ? between(0.9, 1.3) : between(1.3, 2), alpha: hot ? 0.9 : 0.6, to: { x: x + (at.x - x) * 0.3, y: at.y - between(20, 80), scale: 0.4 }, tint: hot ? 0xffd23f : 0xff6a1c, owner: key });
  }

  private mist(at: Pt, key: string): void {
    const side = Math.random() < 0.5 ? -1 : 1;
    const y = at.y + between(10, 80);
    this.bit({ tex: 'isk_puff', x: at.x + side * between(10, 50), y, depth: BACK, ms: between(1100, 1500), scale: 0.9, alpha: 0.5, to: { x: at.x + side * between(70, 105), y: y - between(0, 24), scale: 1.6 }, tint: Math.random() < 0.5 ? 0x9a3fd0 : 0x6b2aa0, owner: key });
  }

  // ---------------- the means ----------------

  /** One particle, if there is room for it: it moves, fades and is gone. */
  private bit(b: Bit): void {
    if (this.budget.take(1) === 0) return;
    const img = this.scene.add.image(b.x, b.y, b.tex).setDepth(b.depth).setScale(b.scale).setAlpha(b.delay ? 0 : b.alpha ?? 1);
    if (b.tint !== undefined) img.setTint(b.tint);
    if (b.add) img.setBlendMode(ADD);
    img.once('destroy', () => this.budget.give(1));
    this.keep(img, b.owner ?? 'shop');
    this.scene.tweens.add({
      targets: img, ...b.to, duration: b.ms, delay: b.delay ?? 0, ease: b.ease ?? 'Sine.Out',
      onStart: () => img.setAlpha(b.alpha ?? 1),
      onComplete: () => img.destroy(),
    });
    this.scene.tweens.add({ targets: img, alpha: { from: b.alpha ?? 1, to: 0 }, delay: (b.delay ?? 0) + b.ms * 0.55, duration: b.ms * 0.45 });
  }

  private keep(o: Thing, key: string): void {
    const set = this.owned.get(key) ?? new Set<Thing>();
    this.owned.set(key, set.add(o));
    o.once('destroy', () => {
      set.delete(o);
      if (set.size === 0 && this.owned.get(key) === set) this.owned.delete(key);
    });
  }

  private drop(key: string): void {
    for (const o of [...(this.owned.get(key) ?? [])]) {
      this.scene.tweens.killTweensOf(o);
      o.destroy();
    }
  }

  /** White shapes, tinted where they are used. Made once per game. */
  private makeTextures(): void {
    const make = (key: string, w: number, h: number, draw: (g: Phaser.GameObjects.Graphics) => void): void => {
      if (this.scene.textures.exists(key)) return;
      const g = this.scene.make.graphics({}, false);
      draw(g);
      g.generateTexture(key, w, h);
      g.destroy();
    };
    const pts = (list: readonly (readonly [number, number])[]): Phaser.Math.Vector2[] => list.map(([x, y]) => ({ x, y })) as Phaser.Math.Vector2[];
    make('isk_puff', 64, 64, (g) => { for (let r = 32; r > 4; r -= 4) g.fillStyle(0xffffff, 0.2).fillCircle(32, 32, r); });
    make('isk_bubble', 40, 40, (g) => {
      g.fillStyle(0xffffff, 0.55).fillCircle(20, 20, 17).lineStyle(4, 0xffffff, 1).strokeCircle(20, 20, 17).fillStyle(0xffffff, 1).fillCircle(14, 13, 4);
    });
    make('isk_heart', 36, 34, (g) => {
      g.fillStyle(0xffffff, 1).fillCircle(10.5, 11, 9).fillCircle(25.5, 11, 9).fillPoints(pts([[2.2, 15], [33.8, 15], [18, 32]]), true);
    });
    make('isk_star', 36, 36, (g) => {
      g.fillStyle(0xffffff, 1).fillPoints(pts(Array.from({ length: 8 }, (_, i) => {
        const a = (i * Math.PI) / 4, r = i % 2 ? 5 : 17;
        return [18 + Math.cos(a) * r, 18 + Math.sin(a) * r] as const;
      })), true);
    });
    make('isk_flame', 28, 40, (g) => {
      g.fillStyle(0xffffff, 1).fillPoints(pts([[14, 0], [20, 12], [26, 22], [25, 32], [18, 39], [10, 39], [3, 32], [2, 22], [9, 12]]), true);
    });
    make('isk_feather', 40, 16, (g) => {
      g.fillStyle(0xffffff, 1).fillEllipse(22, 8, 34, 12).lineStyle(2, 0xd8c89a, 1).lineBetween(0, 8, 34, 8);
    });
  }
}
