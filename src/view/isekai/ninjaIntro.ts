import type Phaser from 'phaser';
import { BossIntro, type BossIntroOpts } from '../bossIntro';
import { NinjaAct, type ActCtx } from './act';

/** The ninja's entrance, on the shared boss-intro frame (bars, zoom, name card): his sign in the smoke. */
export function ninjaIntro(
  scene: Phaser.Scene,
  ctx: ActCtx,
  texts: BossIntroOpts['texts'],
  short: boolean,
  done: () => void,
): BossIntro {
  return new BossIntro(scene, {
    act: new NinjaAct(ctx),
    art: 'br_isekai_boss_ninja_seal',
    boss: 'ninja',
    texts,
    short,
    done,
  });
}
