import Phaser from 'phaser';
import type { PizzaPrep } from '../core/assembly';
import type { Oven } from '../core/stations';
import type { KitchenStats, PizzaTopping } from '../core/types';
import { makeDraggable, type DropTarget } from './drag';
import { pizzaImage } from './items';
import { fit } from './art';
import { DOUGH_X, MUSHROOM_X, OVEN, PEPPERONI_X, PIZZA_PREP, ROW_D_Y } from './layout';
import { bar, COLORS, tile } from './ui';

export interface OvenHandlers {
  onTapDough: () => void;
  onTapTopping: (t: PizzaTopping) => void;
  /** Prep dropped somewhere (oven or trash). */
  onPrepDrop: (t: DropTarget) => boolean;
  /** Pizza from the oven dropped on a customer or trash. */
  onPizzaDrop: (t: DropTarget) => boolean;
  targets: () => DropTarget[];
}

export class OvenView {
  readonly prepC: Phaser.GameObjects.Container;
  private prepKey = '';
  private prepImg: Phaser.GameObjects.Container | null = null;
  private outC: Phaser.GameObjects.Container;
  private outKey = '';
  private g: Phaser.GameObjects.Graphics;
  readonly tiles: Record<string, Phaser.GameObjects.Container> = {};

  constructor(private scene: Phaser.Scene, private getPrep: () => PizzaPrep, private oven: Oven, private stats: KitchenStats, h: OvenHandlers) {
    const board = scene.add.graphics().setDepth(29);
    board.fillStyle(COLORS.ink, 1).fillCircle(PIZZA_PREP.x, PIZZA_PREP.y + 4, 75);
    board.fillStyle(0x8a5a3a, 1).fillCircle(PIZZA_PREP.x, PIZZA_PREP.y + 4, 72);
    board.fillStyle(COLORS.wood, 1).fillCircle(PIZZA_PREP.x, PIZZA_PREP.y, 72);
    board.lineStyle(3, 0xe0b080, 1).strokeCircle(PIZZA_PREP.x, PIZZA_PREP.y, 60);
    this.prepC = scene.add.container(PIZZA_PREP.x, PIZZA_PREP.y).setSize(130, 130).setDepth(40);
    this.prepC.setInteractive({ useHandCursor: true });
    makeDraggable(scene, this.prepC, { canDrag: () => getPrep().hasBase, targets: h.targets, onDrop: h.onPrepDrop });

    fit(scene.add.image(OVEN.x, OVEN.y, 'oven'), 160, 140).setDepth(30);
    this.g = scene.add.graphics().setDepth(32);
    this.outC = scene.add.container(OVEN.x, OVEN.y + 6).setSize(100, 100).setDepth(41);
    this.outC.setInteractive({ useHandCursor: true });
    makeDraggable(scene, this.outC, {
      canDrag: () => oven.phase === 'done' || oven.phase === 'burnt', targets: h.targets, onDrop: h.onPizzaDrop,
    });

    this.tiles.dough = tile(scene, DOUGH_X, ROW_D_Y, 'dough', h.onTapDough).setDepth(30);
    this.tiles.pepperoni = tile(scene, PEPPERONI_X, ROW_D_Y, 'pepperoni', () => h.onTapTopping('pepperoni')).setDepth(30);
    this.tiles.mushroom = tile(scene, MUSHROOM_X, ROW_D_Y, 'mushroom', () => h.onTapTopping('mushroom')).setDepth(30);
  }

  sync(): void {
    const p = this.getPrep();
    const key = `${p.hasBase}|${p.topping}`;
    if (key !== this.prepKey) {
      this.prepKey = key;
      this.prepImg?.destroy();
      this.prepImg = p.hasBase ? pizzaImage(this.scene, 120, p.topping) : null;
      if (this.prepImg) this.prepC.add(this.prepImg);
    }
    const o = this.oven;
    const outKey = `${o.phase}|${o.topping}`;
    if (outKey !== this.outKey) {
      this.outKey = outKey;
      this.outC.removeAll(true);
      if (o.phase === 'baking' || o.phase === 'done') {
        const img = pizzaImage(this.scene, 84, o.topping);
        if (o.phase === 'baking') img.setAlpha(0.6);
        this.outC.add(img);
      } else if (o.phase === 'burnt') {
        this.outC.add(fit(this.scene.add.image(0, 0, 'pizza_burnt'), 84, 84));
      }
    }
    this.g.clear();
    if (o.phase === 'baking') bar(this.g, OVEN.x, OVEN.y + 74, 110, 10, o.t / this.stats.ovenBakeSec, COLORS.mustard);
    if (o.phase === 'done') {
      const left = this.stats.ovenBurnSec - o.t;
      bar(this.g, OVEN.x, OVEN.y + 74, 110, 10, left / this.stats.ovenBurnSec, left < 1.5 ? COLORS.tomato : COLORS.lettuce);
    }
  }
}
