import Phaser from 'phaser';
import { BossIntro, type BossIntroOpts } from '../bossIntro';
import { PIRATE_HITS, PIRATE_RAMS, PirateAct, type ActCtx, type ActRubble, type ActShip, type ActSmoke } from './act';

/** The whole ship fills the screen behind the customers, sailing in and moored alike. */
const SHIP_W = 1540;
const SHIP_H = (SHIP_W * 440) / 1500;
/** Over the room's picture, under the kitchen floor and the counter. */
const SHIP_DEPTH = 0.5;
/** The smoke behind the captain (and over the ship), and the veil before him: both under the counter. */
const SMOKE_BACK = 9.7;
const SMOKE_FRONT = 10.6;
const MID = 640;
/** Rubble flies over the smoke; the ceiling's dust falls before everything behind the counter. */
const RUBBLE = 10.8;
/** Pieces that come out towards the camera, over the kitchen. */
const RUBBLE_NEAR = 26;

/** A fixed scatter: no two frames, and no two entrances, need to agree on a random number. */
const scatter = (i: number, k: number): number => { const v = Math.sin((i + 1) * 127.1 * k) * 43758.5; return v - Math.floor(v); };

/** One billow: a heap of round puffs, lit from above and darker underneath, soft only at its rim. Made once per game. */
function makeBillow(scene: Phaser.Scene): void {
  if (scene.textures.exists('isk_billow')) return;
  const g = scene.make.graphics({}, false);
  const lumps = [[100, 112, 62], [58, 120, 42], [144, 118, 44], [76, 78, 44], [124, 74, 46], [100, 56, 34]];
  for (const [x, y, r] of lumps) for (let i = 0; i < 5; i++) g.fillStyle(0xcfcbd2, 0.22).fillCircle(x, y + 6, r + 8 - i * 4);
  for (const [x, y, r] of lumps) for (let i = 0; i < 6; i++) g.fillStyle(0xffffff, 0.2).fillCircle(x - r * 0.08, y - r * 0.12, r * (0.92 - i * 0.11));
  g.generateTexture('isk_billow', 200, 200);
  g.destroy();
}

function theShip(scene: Phaser.Scene, top: number): ActShip & { y: number } {
  const ship = scene.add.image(MID - SHIP_W, top, 'br_isekai_boss_boat_crewed').setOrigin(0.5, 0).setDepth(SHIP_DEPTH).setDisplaySize(SHIP_W, SHIP_H);
  return {
    displayWidth: SHIP_W,
    y: top,
    setPosition: (x, y) => ship.setPosition(x, y),
    // both pictures are drawn from the top of the mast, at one width
    empty: () => { ship.setTexture('br_isekai_boss_boat_empty').setScale(SHIP_W / ship.width); },
  };
}

/** Billows right across the ship, drawn from the act's own clock: a phone that sleeps through them wakes up to a clear deck. */
function theSmoke(scene: Phaser.Scene, foot: number): ActSmoke {
  makeBillow(scene);
  const bank = (n: number, rows: number, size: number, depth: number, colors: readonly number[]) => Array.from({ length: n * rows }, (_, i) => {
    const row = Math.floor(i / n);
    const rnd = (k: number): number => scatter(i, k);
    const x = MID + (((i % n) + 0.5 + (row % 2) * 0.5) / n - 0.5) * 1760 + (rnd(1) - 0.5) * 60;
    return {
      img: scene.add.image(0, 0, 'isk_billow').setDepth(depth).setTint(colors[i % colors.length]).setAlpha(0),
      x,
      y: foot - 70 - (row / Math.max(1, rows - 1)) * 270 + (rnd(2) - 0.5) * 40,
      size: size * (0.85 + rnd(3) * 0.4),
      // it pours out of the hole on the right, from the floor up, and reaches the left last
      late: Phaser.Math.Clamp((1240 - x) / 1500, 0, 0.6) + (row / rows) * 0.14 + rnd(4) * 0.1,
      turn: rnd(5) * 6.28,
    };
  });
  const back = bank(13, 4, 1.9, SMOKE_BACK, [0xffffff, 0xd9d2c6, 0xf1ece2, 0xc4bcae]);
  const front = bank(9, 2, 1.7, SMOKE_FRONT, [0xffffff, 0xe3dccf]);
  const draw = (list: typeof back, thick: number, t: number): void => {
    for (const b of list) {
      const a = Phaser.Math.Clamp((thick - b.late) / (1 - b.late), 0, 1);
      b.img.setVisible(a > 0).setAlpha(a)
        .setPosition(b.x + Math.sin(t * 0.9 + b.turn) * 26, b.y + (1 - a) * 34 + Math.cos(t * 0.7 + b.turn) * 10)
        .setScale(b.size * (0.6 + 0.4 * a));
    }
  };
  return {
    set: (b, f, t) => { draw(back, b, t); draw(front, f, t); },
    destroy: () => { for (const b of [...back, ...front]) b.img.destroy(); },
  };
}

/** Broken brick, plaster and stone, outlined like the rest of the inn's pictures. Made once per game. */
function makeChunks(scene: Phaser.Scene): void {
  if (scene.textures.exists('isk_chunk0')) return;
  const shapes: [number, number, number[][]][] = [
    [0xb5563a, 0xd67a55, [[6, 14], [40, 6], [54, 16], [50, 38], [14, 44], [5, 34]]],
    [0xeadfc8, 0xfff7e6, [[8, 20], [26, 5], [50, 14], [54, 34], [30, 44], [10, 38]]],
    [0x8d8478, 0xb0a799, [[10, 10], [34, 5], [53, 22], [44, 42], [20, 45], [5, 28]]],
    [0x9c4630, 0xc2664a, [[5, 18], [30, 8], [44, 20], [36, 42], [12, 40]]],
  ];
  shapes.forEach(([dark, light, pts], i) => {
    const g = scene.make.graphics({}, false);
    const poly = pts.map(([x, y]) => new Phaser.Geom.Point(x, y));
    g.fillStyle(dark, 1).fillPoints(poly, true);
    g.fillStyle(light, 1).fillPoints(pts.map(([x, y]) => new Phaser.Geom.Point(x * 0.72 + 6, y * 0.6 + 5)), true);
    g.lineStyle(4, 0x2a1822, 1).strokePoints(poly, true, true);
    g.generateTexture(`isk_chunk${i}`, 60, 50);
    g.destroy();
  });
}

/** What comes off either wall at each blow, flying into the shop, the dust of the left one, and what trickles off the ceiling while the room shakes. */
function theRubble(scene: Phaser.Scene, foot: number): ActRubble {
  makeChunks(scene);
  makeBillow(scene);
  const PER_HIT = 15;
  const bits = PIRATE_HITS.flatMap((hit, h) => Array.from({ length: PER_HIT }, (_, n) => {
    const i = h * PER_HIT + n;
    const rnd = (k: number): number => scatter(i, k);
    const near = n % 5 === 0;
    return {
      img: scene.add.image(0, 0, `isk_chunk${i % 4}`).setDepth(near ? RUBBLE_NEAR : RUBBLE).setVisible(false),
      from: hit, late: rnd(1) * 0.25,
      x: 1090 + h * 40 + rnd(2) * 110, y: foot - 250 + rnd(3) * 190,
      vx: -(60 + rnd(4) * (near ? 520 : 420)), vy: -(120 + rnd(5) * 360), g: 1000,
      spin: (rnd(6) - 0.5) * 12, size: near ? 1.1 + rnd(7) * 0.6 : 0.4 + rnd(7) * 0.6,
    };
  }));
  // the left wall: a few bricks at the first blows, and half the wall at the one that lets her in
  const IN = [6, 10, 30];
  const burst = PIRATE_RAMS.flatMap((hit, h) => Array.from({ length: IN[h] }, (_, n) => {
    const i = 400 + h * 40 + n;
    const rnd = (k: number): number => scatter(i, k);
    const near = h === 2 && n % 4 === 0;
    const hard = 0.5 + h * 0.25;
    return {
      img: scene.add.image(0, 0, `isk_chunk${Math.floor(rnd(8) * 4)}`).setDepth(near ? RUBBLE_NEAR : RUBBLE).setVisible(false),
      from: hit, late: rnd(1) * 0.12,
      x: -10 + rnd(2) * 150, y: foot - 250 + rnd(3) * 190,
      vx: (80 + rnd(4) * 640) * hard, vy: -(100 + rnd(5) * 380) * hard, g: 1000,
      spin: (rnd(6) - 0.5) * 12, size: near ? 1.1 + rnd(7) * 0.7 : 0.4 + rnd(7) * 0.6,
    };
  }));
  const dust = PIRATE_RAMS.flatMap((hit, h) => Array.from({ length: [3, 4, 11][h] }, (_, n) => {
    const rnd = (k: number): number => scatter(600 + h * 20 + n, k);
    return {
      img: scene.add.image(0, 0, 'isk_billow').setDepth(SMOKE_FRONT).setTint([0xffffff, 0xe3dccf, 0xc4bcae][n % 3]).setVisible(false),
      from: hit, x: -20 + rnd(1) * 120, y: foot - 40 - rnd(2) * 230, drift: 60 + rnd(3) * (h === 2 ? 260 : 90), size: (h === 2 ? 1.2 : 0.8) + rnd(4) * 0.5, life: h === 2 ? 2 : 1.1,
    };
  }));
  const grit = Array.from({ length: 34 }, (_, n) => {
    const rnd = (k: number): number => scatter(n + 200, k);
    return {
      img: scene.add.image(0, 0, `isk_chunk${n % 3 === 0 ? 2 : 1}`).setDepth(RUBBLE).setVisible(false),
      from: 0.06 + (n / 34) * 0.46, late: 0, x: 40 + rnd(2) * 1200, y: 40,
      vx: (rnd(4) - 0.5) * 30, vy: 20 + rnd(5) * 60, g: 620, spin: (rnd(6) - 0.5) * 8, size: 0.14 + rnd(7) * 0.22,
    };
  });
  const all = [...bits, ...burst, ...grit];
  return {
    set: (t, sec) => {
      for (const b of all) {
        const s = t - b.from * sec - b.late;
        const y = b.y + b.vy * s + (b.g * s * s) / 2;
        b.img.setVisible(s > 0 && y < 800);
        if (b.img.visible) b.img.setPosition(b.x + b.vx * s, y).setRotation(b.spin * s).setScale(b.size);
      }
      for (const d of dust) {
        const p = (t - d.from * sec) / d.life;
        d.img.setVisible(p > 0 && p < 1);
        if (d.img.visible) d.img.setPosition(d.x + d.drift * (1 - (1 - p) ** 2), d.y - 30 * p).setScale(d.size * (0.5 + 0.7 * p)).setAlpha(Math.min(1, p * 8) * (1 - p));
      }
    },
    destroy: () => { for (const b of [...all, ...dust]) b.img.destroy(); },
  };
}

/** The pirate captain's entrance on the shared boss-intro frame: his ship comes through the wall, and he walks out of the smoke. */
export function pirateIntro(
  scene: Phaser.Scene,
  ctx: ActCtx,
  texts: BossIntroOpts['texts'],
  short: boolean,
  done: () => void,
): BossIntro {
  const foot = ctx.counterY ?? ctx.y + 99;
  const ship = theShip(scene, foot + 34 - SHIP_H);
  return new BossIntro(scene, {
    act: new PirateAct(ctx, ship, theSmoke(scene, foot), theRubble(scene, foot), { x: MID, y: ship.y }),
    art: 'br_isekai_boss_captain_in',
    boss: 'pirates',
    texts,
    short,
    done,
  });
}
