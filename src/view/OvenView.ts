import Phaser from 'phaser';
import type { PizzaPrep } from '../core/assembly';
import type { Oven } from '../core/stations';
import type { KitchenStats, PizzaTopping } from '../core/types';
import { makeDraggable, makeSource, type DropTarget } from './drag';
import { pizzaImage } from './items';
import { fit } from './art';
import { DOUGH_X, MUSHROOM_X, OVEN_DOUBLE, ovenAt, ovenSize, PEPPERONI_X, PIZZA_PREP, ROW_D_Y, TILE } from './layout';
import { bar, COLORS, tile } from './ui';

export interface OvenHandlers {
  /** Dough pulled from its tile and dropped on `t` (the pizza board). */
  onDoughDrop: (t: DropTarget) => boolean;
  /** A topping pulled from its tile and dropped on `t` (the pizza board). */
  onToppingDrop: (tp: PizzaTopping, t: DropTarget) => boolean;
  /** A tile was tapped instead of dragged. */
  onTileTap: (tile: Phaser.GameObjects.Container) => void;
  prepTargets: () => DropTarget[];
  /** Prep dropped somewhere (an oven or trash). */
  onPrepDrop: (t: DropTarget) => boolean;
  /** Pizza from oven `i` dropped on a customer or trash. */
  onPizzaDrop: (i: number, t: DropTarget) => boolean;
  targets: () => DropTarget[];
}

/** Pizza board, topping tiles and one or two ovens. */
export class OvenView {
  readonly prepC: Phaser.GameObjects.Container;
  private prepKey = '';
  private prepImg: Phaser.GameObjects.Container | null = null;
  private outs: Phaser.GameObjects.Container[] = [];
  private outKeys: string[] = [];
  private g: Phaser.GameObjects.Graphics;
  private spots = ovenAt(1);
  private size = ovenSize(1);
  readonly tiles: Record<string, Phaser.GameObjects.Container> = {};

  constructor(private scene: Phaser.Scene, private getPrep: () => PizzaPrep, private ovens: Oven[], private stats: KitchenStats, h: OvenHandlers) {
    const { x, y, r } = PIZZA_PREP;
    const board = scene.add.graphics().setDepth(29);
    // an oval board, seen at the same slant as the plates
    const rx = r * 1.14, ry = r * 0.8;
    board.fillStyle(COLORS.ink, 1).fillEllipse(x, y + 6, rx * 2 + 6, ry * 2 + 6);
    board.fillStyle(0x8a5a3a, 1).fillEllipse(x, y + 6, rx * 2, ry * 2);
    board.fillStyle(COLORS.wood, 1).fillEllipse(x, y, rx * 2, ry * 2);
    board.lineStyle(3, 0xe0b080, 1).strokeEllipse(x, y, rx * 2 - 22, ry * 2 - 18);
    this.prepC = scene.add.container(x, y).setSize(r * 2 - 10, r * 2 - 10).setDepth(40);
    this.prepC.setInteractive({ useHandCursor: true });
    makeDraggable(scene, this.prepC, { canDrag: () => getPrep().hasBase, targets: h.targets, onDrop: h.onPrepDrop });

    this.spots = ovenAt(ovens.length);
    this.size = ovenSize(ovens.length);
    this.g = scene.add.graphics().setDepth(32);
    // the second oven upgrade turns the oven into one two-deck oven
    if (ovens.length > 1) fit(scene.add.image(OVEN_DOUBLE.x, OVEN_DOUBLE.y, 'oven_double'), OVEN_DOUBLE.w, OVEN_DOUBLE.h).setDepth(30);
    ovens.forEach((oven, i) => {
      const p = this.spots[i];
      if (ovens.length === 1) fit(scene.add.image(p.x, p.y, 'oven'), this.size.w, this.size.h).setDepth(30);
      const out = scene.add.container(p.x, p.y + 6).setSize(this.size.pizza + 16, this.size.pizza + 16).setDepth(41);
      out.setInteractive({ useHandCursor: true });
      makeDraggable(scene, out, {
        canDrag: () => oven.phase === 'done' || oven.phase === 'burnt', targets: h.targets, onDrop: (t) => h.onPizzaDrop(i, t),
      });
      this.outs.push(out);
      this.outKeys.push('');
    });

    const source = (name: string, x: number, size: number, onDrop: (t: DropTarget) => boolean) => {
      const t = tile(scene, x, ROW_D_Y, name, () => undefined, TILE).setDepth(30);
      makeSource(scene, t, {
        ghost: (gx, gy) => fit(scene.add.image(gx, gy, name), size, size), targets: h.prepTargets, onDrop, onTap: () => h.onTileTap(t),
      });
      this.tiles[name] = t;
    };
    source('dough', DOUGH_X, 90, h.onDoughDrop);
    source('pepperoni', PEPPERONI_X, 52, (t) => h.onToppingDrop('pepperoni', t));
    source('mushroom', MUSHROOM_X, 56, (t) => h.onToppingDrop('mushroom', t));
  }

  /** The pizza board, where dough and toppings are dropped. */
  prepBounds(): Phaser.Geom.Rectangle {
    const { x, y, r } = PIZZA_PREP;
    return new Phaser.Geom.Rectangle(x - r, y - r, r * 2, r * 2);
  }

  /** Drop zone of oven `i` in world coordinates. */
  ovenBounds(i: number): Phaser.Geom.Rectangle {
    const p = this.spots[i];
    return new Phaser.Geom.Rectangle(p.x - this.size.w / 2, p.y - this.size.h / 2, this.size.w, this.size.h);
  }

  sync(): void {
    const p = this.getPrep();
    const key = `${p.hasBase}|${p.topping}`;
    if (key !== this.prepKey) {
      this.prepKey = key;
      this.prepImg?.destroy();
      this.prepImg = p.hasBase ? pizzaImage(this.scene, PIZZA_PREP.r * 1.7, p.topping) : null;
      if (this.prepImg) this.prepC.add(this.prepImg);
    }
    this.g.clear();
    const barW = this.size.w - 24;
    const barDy = this.size.h / 2 + 8;
    this.ovens.forEach((o, i) => {
      const outKey = `${o.phase}|${o.topping}`;
      const out = this.outs[i];
      if (outKey !== this.outKeys[i]) {
        this.outKeys[i] = outKey;
        out.removeAll(true);
        if (o.phase === 'baking' || o.phase === 'done') {
          const img = pizzaImage(this.scene, this.size.pizza, o.topping);
          if (o.phase === 'baking') img.setAlpha(0.6);
          out.add(img);
        } else if (o.phase === 'burnt') {
          out.add(fit(this.scene.add.image(0, 0, 'pizza_burnt'), this.size.pizza, this.size.pizza));
        }
      }
      const { x, y } = this.spots[i];
      if (o.phase === 'baking') bar(this.g, x, y + barDy, barW, 10, o.t / this.stats.ovenBakeSec, COLORS.mustard);
      if (o.phase === 'done') {
        const left = this.stats.ovenBurnSec - o.t;
        bar(this.g, x, y + barDy, barW, 10, left / this.stats.ovenBurnSec, left < 1.5 ? COLORS.tomato : COLORS.lettuce);
      }
    });
  }
}
