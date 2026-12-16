import type Phaser from 'phaser';
import { BossIntro, type BossIntroOpts } from '../bossIntro';
import { SlimeAct, type ActCtx } from './act';

/** The slime king's entrance, on the shared boss-intro frame: he bounces in from the left, squashing as he lands. */
export function slimeIntro(
  scene: Phaser.Scene,
  ctx: ActCtx,
  texts: BossIntroOpts['texts'],
  short: boolean,
  done: () => void,
): BossIntro {
  return new BossIntro(scene, {
    act: new SlimeAct(ctx),
    art: 'br_isekai_boss_slime_bounce',
    boss: 'slime',
    texts,
    short,
    done,
  });
}
