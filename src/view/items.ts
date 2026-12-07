import Phaser from 'phaser';
import type { OrderItem, PizzaTopping, Topping } from '../core/types';
import { bodyAspect, fit, fitWhole, RASTER, stretch } from './art';

const LAYER: Record<Topping, string> = {
  lettuce: 'lettuce_layer', tomato: 'tomato_layer', onion: 'onion_layer',
  cheese: 'cheese_layer', mushroom: 'mushroom_layer', pepperoni: 'pepperoni_layer', fries: 'fries_layer',
};
/** Bottom to top above the patty: the critic's odd layers sit on the meat, the vegetables on top. */
const STACK_ORDER: Topping[] = ['cheese', 'pepperoni', 'mushroom', 'fries', 'lettuce', 'tomato', 'onion'];

/** Width factor, squash (of the art's own height) and overlap with the next layer, per layer. */
const STYLE: Record<string, { wf: number; sq: number; ov: number }> = {
  bun_bottom: { wf: 1, sq: 0.55, ov: 0.5 },
  patty_cooked: { wf: 0.98, sq: 0.62, ov: 0.45 },
  lettuce_layer: { wf: 1.08, sq: 0.4, ov: 0.55 },
  tomato_layer: { wf: 0.94, sq: 0.38, ov: 0.5 },
  onion_layer: { wf: 0.9, sq: 0.38, ov: 0.5 },
  cheese_layer: { wf: 1.04, sq: 0.45, ov: 0.55 },
  mushroom_layer: { wf: 0.96, sq: 0.5, ov: 0.5 },
  pepperoni_layer: { wf: 0.96, sq: 0.5, ov: 0.5 },
  fries_layer: { wf: 1.02, sq: 0.5, ov: 0.5 },
  bun_top: { wf: 1, sq: 0.82, ov: 0 },
};

/** Order bubbles: thin bun and patty, thick toppings with little overlap, so each topping reads at a glance. */
const BOLD: Record<string, { wf: number; sq: number; ov: number }> = {
  bun_bottom: { wf: 1, sq: 0.42, ov: 0.45 },
  patty_cooked: { wf: 0.98, sq: 0.48, ov: 0.35 },
  lettuce_layer: { wf: 1.08, sq: 0.75, ov: 0.3 },
  tomato_layer: { wf: 0.98, sq: 0.72, ov: 0.3 },
  onion_layer: { wf: 0.96, sq: 0.72, ov: 0.3 },
  cheese_layer: { wf: 1.04, sq: 0.8, ov: 0.35 },
  mushroom_layer: { wf: 0.98, sq: 0.85, ov: 0.3 },
  pepperoni_layer: { wf: 0.98, sq: 0.85, ov: 0.3 },
  fries_layer: { wf: 1.02, sq: 0.85, ov: 0.3 },
  bun_top: { wf: 1, sq: 0.62, ov: 0 },
};

/**
 * Builds a burger stack in a container, bottom at y=0, width `w`; its height is in data 'h'.
 * Missing parts are simply omitted (used both for orders and the plate in progress).
 */
export function burgerStack(scene: Phaser.Scene, w: number, parts: { bun: boolean; patty: boolean; toppings: Topping[] }, bold = false): Phaser.GameObjects.Container {
  const c = scene.add.container(0, 0);
  let y = 0;
  const put = (key: string) => {
    const st = (bold ? BOLD : STYLE)[key];
    const lw = w * st.wf;
    const h = lw * bodyAspect(scene, key) * st.sq;
    c.add(stretch(scene.add.image(0, y - h / 2, key), lw, h));
    y -= h * (1 - st.ov);
  };
  if (parts.bun) put('bun_bottom');
  if (parts.patty) put('patty_cooked');
  for (const t of STACK_ORDER) if (parts.toppings.includes(t)) put(LAYER[t]);
  if (parts.bun) put('bun_top');
  c.setData('h', -y);
  return c;
}

/** Pizza seen from above at `size` wide (the art is a slightly flattened ellipse). */
/** A pizza; `baseKey` swaps the baked base for a raw one (pizza_raw_dough / _sauce / _cheese). */
export function pizzaImage(scene: Phaser.Scene, size: number, toppings: PizzaTopping[], toppingScale = 1, baseKey = 'pizza_base'): Phaser.GameObjects.Container {
  const key = scene.textures.exists(baseKey) ? baseKey : 'pizza_base';
  // fit() centres each picture on its pizza body, so raw and baked line up as they are
  const base = fit(scene.add.image(0, 0, key), size, size);
  const c = scene.add.container(0, 0, [base]);
  if (toppings.length) {
    const t = size * (toppings.length > 1 ? 0.21 : 0.24) * toppingScale;
    const ry = (base.displayHeight * (RASTER[key]?.bh ?? 1)) / size;
    // one topping: three pieces; both: two of each, alternating
    const spots = toppings.length > 1 ? [[-0.22, -0.15], [0.2, -0.13], [0.18, 0.17], [-0.17, 0.18]] : [[-0.2, -0.16], [0.2, -0.08], [-0.02, 0.2]];
    spots.forEach(([dx, dy], i) => c.add(fit(scene.add.image(dx * size, dy * size * ry, toppings[i % toppings.length]), t, t)));
  }
  return c;
}

/** Icon for an order item, centered on (0,0), roughly `size` square. */
export function itemIcon(scene: Phaser.Scene, item: OrderItem, size: number): Phaser.GameObjects.Container {
  switch (item.kind) {
    case 'burger': {
      const st = burgerStack(scene, size * 1.05, { bun: true, patty: true, toppings: item.toppings }, true);
      const h = st.getData('h') as number;
      const s = Math.min(1, (size * 1.08) / h);
      st.setScale(s);
      st.y = (h * s) / 2;
      return scene.add.container(0, 0, [st]);
    }
    case 'fries':
      return scene.add.container(0, 0, [fit(scene.add.image(0, 0, 'fries'), size * 0.9, size * 0.95)]);
    case 'soda':
      return scene.add.container(0, 0, [fit(scene.add.image(0, 0, 'soda_cup'), size * 0.9, size * 0.95)]);
    case 'pizza':
      // bigger toppings than on the real pizza, so pepperoni and mushroom are easy to tell apart
      return scene.add.container(0, 0, [pizzaImage(scene, size * 0.98, item.toppings, 1.45)]);
    case 'icecream':
      return scene.add.container(0, 0, [fitWhole(scene.add.image(0, 0, `cone_${item.scoops}`), size * 0.8, size)]);
    case 'chicken':
      return scene.add.container(0, 0, [fit(scene.add.image(0, 0, 'chicken_fried'), size * 0.95, size * 0.95)]);
  }
}
