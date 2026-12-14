import Phaser from 'phaser';
import { panel, text, TXT } from './ui';

/** One thing in a recipe: its picture key and name. */
export interface RecipeItem { pic: string; name: string }
/** "a + b + c = dish". */
export interface RecipeRow { items: readonly RecipeItem[]; dish: RecipeItem; /** Dish id, for a tappable row (tutorial replay). */ id?: string }
export type DrawPic = (x: number, y: number, key: string, w: number, h: number) => Phaser.GameObjects.GameObject;

/**
 * The pause screen's recipe list (v0.7.0): one row per dish on the menu, its items joined by "+" and
 * "=" the finished dish. Rows shrink to fit `h`; returns the objects to put in the pause layer.
 */
export function recipeCard(scene: Phaser.Scene, cx: number, cy: number, w: number, maxH: number, title: string, rows: readonly RecipeRow[], pic: DrawPic, onDish?: (id: string) => void): Phaser.GameObjects.GameObject[] {
  // a short menu gets a short card
  const h = Math.min(maxH, 80 + 84 * rows.length);
  const out: Phaser.GameObjects.GameObject[] = [panel(scene, cx, cy, w, h, 0x2a1d3e)];
  const top = cy - h / 2;
  out.push(text(scene, cx, top + 30, title, 26, TXT.gold, true));
  const rowH = Math.min(84, (h - 66) / Math.max(1, rows.length));
  const icon = rowH * 0.62;
  const labels = rowH >= 56;
  const step = Math.min(92, (w - 250) / Math.max(1, ...rows.map((r) => r.items.length)));
  const left = cx - w / 2 + 24;
  rows.forEach((r, i) => {
    const y = top + 60 + rowH * i + rowH / 2 - (labels ? 7 : 0);
    r.items.forEach((it, j) => {
      const x = left + step * j + step / 2;
      out.push(pic(x, y, it.pic, icon, icon));
      if (labels) out.push(text(scene, x, y + icon / 2 + 8, it.name, 12, '#ffffff', true).setWordWrapWidth(step + 4).setAlign('center').setStroke('#1c1230', 3));
      if (j < r.items.length - 1) out.push(text(scene, x + step / 2, y, '+', 22, TXT.soft, true));
    });
    const ex = left + step * r.items.length + 10;
    out.push(text(scene, ex, y, '=', 26, TXT.gold, true));
    out.push(pic(ex + 22 + icon / 2, y, r.dish.pic, icon * 1.15, icon * 1.15));
    const room = cx + w / 2 - 16 - (ex + 30 + icon * 1.15);
    const name = text(scene, ex + 30 + icon * 1.15, y, r.dish.name, 17, '#ffffff', true).setOrigin(0, 0.5).setWordWrapWidth(room);
    // Thai names have no spaces to wrap at: shrink one that still does not fit
    if (name.width > room) name.setScale(room / name.width);
    out.push(name);
    if (onDish && r.id) {
      const zone = scene.add.zone(cx, y, w - 16, rowH).setInteractive({ useHandCursor: true });
      zone.on('pointerup', () => onDish(r.id!));
      out.push(zone);
    }
  });
  return out;
}
