import Phaser from 'phaser';
import type { PizzaPrep } from '../core/assembly';
import type { Oven } from '../core/stations';
import type { KitchenStats, PizzaSteps, PizzaTopping } from '../core/types';
import { makeDraggable, makeSource, type DropTarget } from './drag';
import { pizzaImage } from './items';
import { fit } from './art';
import { BOARD_R, boardAt, OVEN_DOUBLE, ovenAt, ovenSize, pizzaTiles, ROW_D_Y } from './layout';
import { bar, COLORS, tile } from './ui';

export interface OvenHandlers {
  /** Dough pulled from its tile and dropped on `t` (a pizza board, `prep<i>`). */
  onDoughDrop: (t: DropTarget) => boolean;
  /** A topping pulled from its tile and dropped on `t` (a pizza board, `prep<i>`). */
  onToppingDrop: (tp: PizzaTopping, t: DropTarget) => boolean;
  /** Sauce or cheese pulled from its tray and dropped on `t` (from levels 30 and 35). */
  onLayerDrop: (layer: 'sauce' | 'cheese', t: DropTarget) => boolean;
  /** A tile was tapped instead of dragged. */
  onTileTap: (tile: Phaser.GameObjects.Container) => void;
  prepTargets: () => DropTarget[];
  /** Burger plates: cheese, pepperoni and mushroom may go on a burger too (the critic's odd dishes). */
  plateTargets: () => DropTarget[];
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

  constructor(private scene: Phaser.Scene, private getPreps: () => PizzaPrep[], private ovens: Oven[], private stats: KitchenStats, private steps: PizzaSteps, h: OvenHandlers) {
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

    // dough, then sauce and cheese when the level asks for them, then the toppings
    const odd = () => [...h.prepTargets(), ...h.plateTargets()];
    const row: { name: string; ghost: string; size: number; onDrop: (t: DropTarget) => boolean; targets?: () => DropTarget[] }[] = [
      { name: 'dough', ghost: 'pizza_raw_dough', size: 90, onDrop: h.onDoughDrop },
      ...(steps.sauce ? [{ name: 'sauce', ghost: 'tray_sauce', size: 64, onDrop: (t: DropTarget) => h.onLayerDrop('sauce', t) }] : []),
      ...(steps.cheese ? [{ name: 'cheese', ghost: 'tray_cheese', size: 64, onDrop: (t: DropTarget) => h.onLayerDrop('cheese', t), targets: odd }] : []),
      { name: 'pepperoni', ghost: 'pepperoni', size: 52, onDrop: (t: DropTarget) => h.onToppingDrop('pepperoni', t), targets: odd },
      { name: 'mushroom', ghost: 'mushroom', size: 56, onDrop: (t: DropTarget) => h.onToppingDrop('mushroom', t), targets: odd },
    ];
    const { xs, size: tileSize } = pizzaTiles(row.length);
    row.forEach(({ name, ghost, size, onDrop, targets }, i) => {
      const t = tile(scene, xs[i], ROW_D_Y, name, () => undefined, tileSize).setDepth(30);
      makeSource(scene, t, {
        ghost: (gx, gy) => fit(scene.add.image(gx, gy, scene.textures.exists(ghost) ? ghost : name), size, size), targets: targets ?? h.prepTargets, onDrop, onTap: () => h.onTileTap(t),
      });
      this.tiles[name] = t;
    });
  }

  /** The pizza picture under the toppings: baked, or raw at the step it has reached. */
  private baseKey(p: PizzaPrep): string {
    if (p.baked) return 'pizza_base';
    // a level without the sauce step: the dough comes ready with sauce and cheese, still raw
    if (!this.steps.sauce) return 'pizza_raw_cheese';
    return p.cheese ? 'pizza_raw_cheese' : p.sauce ? 'pizza_raw_sauce' : 'pizza_raw_dough';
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
      const key = `${p.hasBase}|${p.sauce}|${p.cheese}|${p.baked}|${p.toppings.join()}`;
      if (key === this.prepKeys[i]) return;
      this.prepKeys[i] = key;
      this.prepImgs[i]?.destroy();
      const img = p.hasBase ? pizzaImage(this.scene, BOARD_R * 1.6, p.toppings, 1, this.baseKey(p)) : null;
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
