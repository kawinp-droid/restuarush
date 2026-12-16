import Phaser from 'phaser';
import { BossIntro, type BossIntroOpts } from '../bossIntro';
import { DragonAct, type ActCtx } from './act';

/** How much bigger than himself his shadow looks overhead (his own fall pose, tinted black). */
const SHADOW = 2.2;

/** The dragon's entrance on the shared boss-intro frame: a giant shadow overhead, a stumble, a face-plant. */
export function dragonIntro(
  scene: Phaser.Scene,
  ctx: ActCtx,
  texts: BossIntroOpts['texts'],
  short: boolean,
  done: () => void,
): BossIntro {
  // his shadow is his own falling pose, made giant and blacked out, behind the cast but over the back wall
  const shadow = scene.add.image(ctx.x, ctx.y, 'br_isekai_boss_dragon_fall').setDisplaySize(276 * SHADOW, 236 * SHADOW)
    .setTintFill(0x1a0a20).setDepth(9.6).setVisible(false);
  return new BossIntro(scene, {
    act: new DragonAct(ctx, shadow),
    art: 'br_isekai_boss_dragon_menu',
    boss: 'dragon',
    texts,
    short,
    done,
  });
}
