import Phaser from 'phaser';
import type { PizzaPrep } from '../core/assembly';
import type { Oven } from '../core/stations';
import type { KitchenStats, PizzaTopping } from '../core/types';
import { makeDraggable, makeSource, type DropTarget } from './drag';
import { pizzaImage } from './items';
import { fit } from './art';
import { BOARD_R, boardAt, DOUGH_X, MUSHROOM_X, OVEN_DOUBLE, ovenAt, ovenSize, PEPPERONI_X, ROW_D_Y, TILE } from './layout';
import { bar, COLORS, tile } from './ui';

export interface OvenHandlers {
  /** Dough pulled from its tile and dropped on `t` (a pizza board, `prep<i>`). */
  onDoughDrop: (t: DropTarget) => boolean;
  /** A topping pulled from its tile and dropped on `t` (a pizza board, `prep<i>`). */
  onToppingDrop: (tp: PizzaTopping, t: DropTarget) => boolean;
  /** A tile was tapped instead of dragged. */
  onTileTap: (tile: Phaser.GameObjects.Container) => void;
  prepTargets: () => DropTarget[];
  /** The pizza on board `i` dropped somewhere (an oven or trash). */
  onPrepDrop: (i: number, t: DropTarget) => boolean;
  /** Pizza from oven `i` dropped on a customer, the trash or an empty board. */
  onPizzaDrop: (i: number, t: DropTarget) => boolean;
  targets: () => DropTarget[];
}

/** One or two pizza boards, topping tiles and one or two ovens. */
export class OvenView {
  readonly prepCs: Phaser.GameObjects.Container[] = [];
  private prepKeys: string[] = [];
  private prepImgs: (Phaser.GameObjects.Container | null)[] = [];
  private boards: { x: number; y: number }[];
  private outs: Phaser.GameObjects.Container[] = [];
  private outKeys: string[] = [];
  private g: Phaser.GameObjects.Graphics;
  private spots = ovenAt(1);
  private size = ovenSize(1);
  readonly tiles: Record<string, Phaser.GameObjects.Container> = {};

  constructor(private scene: Phaser.Scene, private getPreps: () => PizzaPrep[], private ovens: Oven[], private stats: KitchenStats, h: OvenHandlers) {
    const r = BOARD_R;
    const rx = r * 1.14, ry = r * 0.8;
    const board = scene.add.graphics().setDepth(29);
    this.boards = boardAt(getPreps().length);
    this.boards.forEach(({ x, y }, i) => {
      // an oval board, seen at the same slant as the plates
      board.fillStyle(COLORS.ink, 1).fillEllipse(x, y + 6, rx * 2 + 6, ry * 2 + 6);
      board.fillStyle(0x8a5a3a, 1).fillEllipse(x, y + 6, rx * 2, ry * 2);
      board.fillStyle(COLORS.wood, 1).fillEllipse(x, y, rx * 2, ry * 2);
      board.lineStyle(3, 0xe0b080, 1).strokeEllipse(x, y, rx * 2 - 22, ry * 2 - 18);
      const c = scene.add.container(x, y).setSize(rx * 2 - 10, ry * 2).setDepth(40);
      c.setInteractive({ useHandCursor: true });
      makeDraggable(scene, c, { canDrag: () => getPreps()[i].hasBase, targets: h.targets, onDrop: (t) => h.onPrepDrop(i, t) });
      this.prepCs.push(c);
      this.prepKeys.push('');
      this.prepImgs.push(null);
    });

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
        // a done pizza can also rest on an empty board
        canDrag: () => oven.phase === 'done' || oven.phase === 'burnt', targets: () => [...h.targets(), ...h.prepTargets()], onDrop: (t) => h.onPizzaDrop(i, t),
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

  /** Pizza board `i`, where dough and toppings are dropped. */
  prepBounds(i: number): Phaser.Geom.Rectangle {
    const { x, y } = this.boards[i];
    const w = BOARD_R * 2.28, hh = BOARD_R * 1.6;
    return new Phaser.Geom.Rectangle(x - w / 2, y - hh / 2, w, hh);
  }

  /** Drop zone of oven `i` in world coordinates. */
  ovenBounds(i: number): Phaser.Geom.Rectangle {
    const p = this.spots[i];
    return new Phaser.Geom.Rectangle(p.x - this.size.w / 2, p.y - this.size.h / 2, this.size.w, this.size.h);
  }

  sync(): void {
    this.getPreps().forEach((p, i) => {
      const key = `${p.hasBase}|${p.baked}|${p.toppings.join()}`;
      if (key === this.prepKeys[i]) return;
      this.prepKeys[i] = key;
      this.prepImgs[i]?.destroy();
      const img = p.hasBase ? pizzaImage(this.scene, BOARD_R * 1.6, p.toppings) : null;
      this.prepImgs[i] = img;
      if (img) this.prepCs[i].add(img);
    });
    this.g.clear();
    const barW = this.size.w - 24;
    const barDy = this.size.h / 2 + 8;
    this.ovens.forEach((o, i) => {
      const outKey = `${o.phase}|${o.toppings.join()}`;
      const out = this.outs[i];
      if (outKey !== this.outKeys[i]) {
        this.outKeys[i] = outKey;
        out.removeAll(true);
        if (o.phase === 'baking' || o.phase === 'done') {
          const img = pizzaImage(this.scene, this.size.pizza, o.toppings);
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
