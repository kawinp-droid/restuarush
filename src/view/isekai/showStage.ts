import Phaser from 'phaser';
import type { Order } from '../../core/branch/kitchen';
import type { BossShow } from '../../core/branch/isekai/show';
import type { ShowName } from '../../core/branch/isekai/bossNumbers';
import { branchImage } from '../branchArt';
import { W } from '../layout';
import { FOOT, place, showCenterY, type Place } from './showView';
import { text } from '../ui';

type Obj = Phaser.GameObjects.GameObject & Phaser.GameObjects.Components.Transform;

/** The bits of an order view the stage draws into. */
export interface ShowViewLike {
  o: Order;
  c: Phaser.GameObjects.Container;
  who: Obj | null;
}

/**
 * How a boss level of the inn is drawn: the cast at the counter (places and poses from `showView`),
 * and the count of dishes served along the top. The scene owns the orders; this only draws them.
 */
export class ShowStage {
  private sign: Phaser.GameObjects.Text;
  private signSig = '';

  constructor(private scene: Phaser.Scene, private counterY: number) {
    this.sign = text(scene, W / 2, 88, '', 27, '#ffffff', true).setDepth(51).setStroke('#2a1430', 6);
  }

  placeOf(name: ShowName, o: Order): Place {
    return place(name, o.spot, o.cast?.role ?? 'boss');
  }

  /** Draws one cast member by his full picture key, feet behind the counter. Clones are a touch faint. */
  person(v: ShowViewLike, key: string, p: Place): Obj {
    const pic = branchImage(this.scene, 0, 0, key, p.w, p.h) as Obj;
    const h = pic instanceof Phaser.GameObjects.Image ? pic.displayHeight : p.h;
    pic.setY(showCenterY(this.counterY, h));
    if (v.o.cast?.role === 'clone' && pic instanceof Phaser.GameObjects.Image) pic.setAlpha(0.82);
    v.c.addAt(pic, 0);
    return pic;
  }

  /** The served count along the top (the dragon's row of nine comes with his rules). */
  syncSign(show: BossShow, label: string): void {
    const sig = `${show.name}|${show.served}|${show.total}`;
    if (sig === this.signSig) return;
    this.signSig = sig;
    this.sign.setText(show.name === 'dragon' ? '' : label);
  }

  /** Centre height for aim/puffs, before a picture exists (the boss's place height). */
  aimY(p: Place): number {
    return showCenterY(this.counterY, p.h);
  }

  destroy(): void {
    this.sign.destroy();
  }
}

export { FOOT };
