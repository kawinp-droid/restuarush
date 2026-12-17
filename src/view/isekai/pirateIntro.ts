import Phaser from 'phaser';
import { BossIntro, type BossIntroOpts } from '../bossIntro';
import { PirateAct, type ActCtx, type ActShip, type ActSmoke } from './act';

/** The whole ship fills the screen behind the customers, sailing in and moored alike. */
const SHIP_W = 1540;
const SHIP_H = (SHIP_W * 440) / 1500;
/** Over the room's picture, under the kitchen floor and the counter. */
const SHIP_DEPTH = 0.5;
/** The smoke behind the captain (and over the ship), and the veil before him: both under the counter. */
const SMOKE_BACK = 9.7;
const SMOKE_FRONT = 10.6;
const MID = 640;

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
    // a fixed scatter: no two frames, and no two entrances, need to agree on a random number
    const rnd = (k: number): number => { const v = Math.sin((i + 1) * 127.1 * k) * 43758.5; return v - Math.floor(v); };
    return {
      img: scene.add.image(0, 0, 'isk_billow').setDepth(depth).setTint(colors[i % colors.length]).setAlpha(0),
      x: MID + (((i % n) + 0.5 + (row % 2) * 0.5) / n - 0.5) * 1760 + (rnd(1) - 0.5) * 60,
      y: foot - 70 - (row / Math.max(1, rows - 1)) * 270 + (rnd(2) - 0.5) * 40,
      size: size * (0.85 + rnd(3) * 0.4),
      late: rnd(4) * 0.35,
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

/** The pirate captain's entrance on the shared boss-intro frame: his ship glides in, and he walks out of the smoke on her deck. */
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
    act: new PirateAct(ctx, ship, theSmoke(scene, foot), { x: MID, y: ship.y }),
    art: 'br_isekai_boss_captain_in',
    boss: 'pirates',
    texts,
    short,
    done,
  });
}
