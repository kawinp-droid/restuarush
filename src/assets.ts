/** Every file in public/assets/*.svg, loaded by key = file name. */
export const ASSET_KEYS = [
  'bun_top', 'bun_bottom', 'lettuce_layer', 'tomato_layer', 'onion_layer',
  'patty_raw', 'patty_side1', 'patty_cooked', 'patty_burnt',
  'grill_slot', 'patty_box', 'plate', 'fryer', 'fries', 'trash',
  'coin', 'star_on', 'star_off', 'lock',
  'customer_1', 'customer_2', 'customer_3', 'customer_4', 'customer_5',
  'face_happy', 'face_ok', 'face_angry', 'sweat',
  'soda_machine', 'soda_cup', 'oven', 'dough', 'pizza_base', 'pizza_burnt', 'pepperoni', 'mushroom',
  'icecream_machine', 'cone_1', 'cone_2', 'cone_3',
  'bg_wall', 'counter', 'bg_kitchen', 'rays', 'spark',
] as const;
export type AssetKey = (typeof ASSET_KEYS)[number];
