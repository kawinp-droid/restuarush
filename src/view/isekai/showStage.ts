import Phaser from 'phaser';
import type { Order } from '../../core/branch/kitchen';
import type { BossShow } from '../../core/branch/isekai/show';
import type { ShowName } from '../../core/branch/isekai/bossNumbers';
import { branchImage } from '../branchArt';
import { W } from '../layout';
import { DRAGON_ROW_Y, DRAGON_SLOT_SIZE, FOOT, dragonSlots, place, showCenterY, type Place } from './showView';
import { COLORS, text } from '../ui';

type Obj = Phaser.GameObjects.GameObject & Phaser.GameObjects.Components.Transform;

/** The bits of an order view the stage draws into. */
export interface ShowViewLike {
  o: Order;
  c: Phaser.GameObjects.Container;
  who: Obj | null;
}

/**
 * How a boss level of the inn is drawn: the cast at the counter (places and poses from `showView`),
 * and the count of dishes served along the top — for the dragon, a row of his nine dishes with the
 * wrong guesses crossed out. The scene owns the orders; this only draws them.
 */
export class ShowStage {
  private sign: Phaser.GameObjects.Text;
  private signSig = '';
  private row: Phaser.GameObjects.Container;

  /** `menu`: the branch's dishes in unlock order, for the dragon's row of nine. */
  constructor(private scene: Phaser.Scene, private counterY: number, private menu: readonly string[] = []) {
    this.sign = text(scene, W / 2, DRAGON_ROW_Y, '', 27, '#ffffff', true).setDepth(51).setStroke('#2a1430', 6);
    this.row = scene.add.container(0, 0).setDepth(51).setVisible(false);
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

  /** The top of the screen: the served count for most, the dragon's row of nine for him. */
  syncSign(show: BossShow, label: string): void {
    if (show.name === 'dragon') {
      // what he craves stays hidden until the round is over: the row only ever hears of it once he is found
      const found = show.ending ? (show.secret ?? null) : null;
      const wrong = show.wrong ?? [];
      const sig = `dragon|${wrong.join(',')}|${found ?? ''}`;
      if (sig === this.signSig) return;
      this.signSig = sig;
      this.sign.setText('');
      this.drawRow(wrong, found);
      return;
    }
    const sig = `${show.name}|${show.served}|${show.total}`;
    if (sig === this.signSig) return;
    this.signSig = sig;
    this.sign.setText(label);
    this.row.setVisible(false);
  }

  /** The dragon's nine dishes in one line, the wrong guesses crossed out, the secret lit once found. */
  private drawRow(wrong: readonly string[], found: string | null): void {
    this.row.removeAll(true);
    this.row.setVisible(true);
    const { w, h } = DRAGON_SLOT_SIZE;
    for (const s of dragonSlots(this.menu, wrong, found)) {
      const top = DRAGON_ROW_Y - h / 2;
      const g = this.scene.add.graphics();
      g.fillStyle(s.lit ? 0xfff3c4 : 0xffffff, 0.95).fillRoundedRect(s.x - w / 2, top, w, h, 12);
      g.lineStyle(s.lit ? 5 : 3, s.lit ? 0xffc93c : COLORS.ink, s.lit ? 1 : 0.55).strokeRoundedRect(s.x - w / 2, top, w, h, 12);
      this.row.add(g);
      const pic = branchImage(this.scene, s.x, DRAGON_ROW_Y - 2, `br_isekai_dish_${s.dish}`, w - 12, h - 10);
      if (s.crossed) pic.setAlpha(0.32);
      this.row.add(pic);
      if (s.crossed) {
        const x = this.scene.add.graphics();
        const [x0, y0, x1, y1] = [s.x - 24, DRAGON_ROW_Y - 22, s.x + 24, DRAGON_ROW_Y + 22];
        x.lineStyle(11, 0x2a1430, 0.9).lineBetween(x0, y0, x1, y1).lineBetween(x1, y0, x0, y1);
        x.lineStyle(6, 0xff5a5a, 1).lineBetween(x0, y0, x1, y1).lineBetween(x1, y0, x0, y1);
        this.row.add(x);
      }
    }
  }

  /** Centre height for aim/puffs, before a picture exists (the boss's place height). */
  aimY(p: Place): number {
    return showCenterY(this.counterY, p.h);
  }

  destroy(): void {
    this.sign.destroy();
    this.row.destroy();
  }
}

export { FOOT };
