import Phaser from 'phaser';
import { BossIntro, type BossIntroOpts } from '../bossIntro';
import { PirateAct, type ActCtx } from './act';

/** How wide her picture is drawn behind the shop (the art is 1500x440). */
const SHIP_W = 920;

/** The pirate captain's entrance on the shared boss-intro frame: his crewed ship sails in, he jumps ashore. */
export function pirateIntro(
  scene: Phaser.Scene,
  ctx: ActCtx,
  texts: BossIntroOpts['texts'],
  short: boolean,
  done: () => void,
): BossIntro {
  // the ship herself, crewed, behind the cast but over the back wall; the act sails her in and takes her away
  const ship = scene.add.image(ctx.x - 1200, (ctx.counterY ?? ctx.y + 99) - 111, 'br_isekai_boss_boat_crewed')
    .setDisplaySize(SHIP_W, (SHIP_W * 440) / 1500).setDepth(9.6).setVisible(false);
  return new BossIntro(scene, {
    act: new PirateAct(ctx, ship),
    art: 'br_isekai_boss_captain_in',
    boss: 'pirates',
    texts,
    short,
    done,
  });
}
