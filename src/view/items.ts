import Phaser from 'phaser';
import type { OrderItem, PizzaTopping, Topping } from '../core/types';

const LAYER: Record<Topping, string> = { lettuce: 'lettuce_layer', tomato: 'tomato_layer', onion: 'onion_layer' };
const STACK_ORDER: Topping[] = ['lettuce', 'tomato', 'onion'];

/**
 * Builds a burger stack in a container, bottom at y=0, width `w`.
 * Missing parts are simply omitted (used both for orders and the plate in progress).
 */
export function burgerStack(scene: Phaser.Scene, w: number, parts: { bun: boolean; patty: boolean; toppings: Topping[] }): Phaser.GameObjects.Container {
  const c = scene.add.container(0, 0);
  const s = w / 100;
  let y = 0;
  const put = (key: string, h: number, overlap: number) => {
    const img = scene.add.image(0, y - (h * s) / 2, key).setDisplaySize(w, h * s);
    c.add(img);
    y -= (h - overlap) * s;
  };
  if (parts.bun) put('bun_bottom', 40, 22);
  if (parts.patty) put('patty_cooked', 50, 26);
  for (const t of STACK_ORDER) if (parts.toppings.includes(t)) put(LAYER[t], 30, 14);
  if (parts.bun) put('bun_top', 40, 0);
  return c;
}

export function pizzaImage(scene: Phaser.Scene, size: number, topping: PizzaTopping | null): Phaser.GameObjects.Container {
  const c = scene.add.container(0, 0, [scene.add.image(0, 0, 'pizza_base').setDisplaySize(size, size)]);
  if (topping) {
    const t = size * 0.26;
    for (const [dx, dy] of [[-0.18, -0.15], [0.2, -0.05], [-0.05, 0.2]]) {
      c.add(scene.add.image(dx * size, dy * size, topping).setDisplaySize(t, t));
    }
  }
  return c;
}

/** Icon for an order item, centered on (0,0), roughly `size` square. */
export function itemIcon(scene: Phaser.Scene, item: OrderItem, size: number): Phaser.GameObjects.Container {
  switch (item.kind) {
    case 'burger': {
      // Stack height in units of width/100: bun bottom 18 + patty 24 + 16 per topping + bun top 40.
      const units = 82 + 16 * item.toppings.length;
      const w = Math.min(size, (size * 100) / units);
      const st = burgerStack(scene, w, { bun: true, patty: true, toppings: item.toppings });
      st.y = (w * units) / 200;
      return scene.add.container(0, 0, [st]);
    }
    case 'fries':
      return scene.add.container(0, 0, [scene.add.image(0, 0, 'fries').setDisplaySize(size * 0.9, size * 0.9)]);
    case 'soda':
      return scene.add.container(0, 0, [scene.add.image(0, 0, 'soda_cup').setDisplaySize(size * 0.85, size * 0.85)]);
    case 'pizza':
      return scene.add.container(0, 0, [pizzaImage(scene, size * 0.9, item.topping)]);
    case 'icecream':
      return scene.add.container(0, 0, [scene.add.image(0, 0, `cone_${item.scoops}`).setDisplaySize(size * 0.7, size * 0.91)]);
  }
}
