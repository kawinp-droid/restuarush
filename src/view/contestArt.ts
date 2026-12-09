import type Phaser from 'phaser';
import { CONTEST_ART_KEYS, artLabel, keepOnDrop } from './contestArtKeys';
import { RASTER, fit } from './art';
import { FONT, INK } from './ui';

export { CONTEST_ART_KEYS, artLabel, keepOnDrop };

/** Placeholder colour by kind of picture. */
function tint(key: string): number {
  if (key.startsWith('comp_')) return 0xffe08a;
  if (key.startsWith('dish_')) return 0xffb3c7;
  if (key.startsWith('chef_')) return 0xffffff;
  if (key.startsWith('tm') || key === 'contest_player') return 0xb8e0ff;
  if (key.startsWith('station_') || key === 'contest_plate') return 0xc9c3d6;
  if (key === 'contest_bg' || key.startsWith('cut_bg_')) return 0x3a3150;
  return 0xffd23f;
}

/** Load the contest pictures that are in the build (call from preload). */
export function queueContestArt(scene: Phaser.Scene, keys: readonly string[] = CONTEST_ART_KEYS): void {
  for (const key of keys) if (RASTER[key] && !scene.textures.exists(key)) scene.load.image(key, `assets/${key}.webp`);
}

/** Free the contest pictures (phones have little graphics memory), keeping the rewards. */
export function dropContestArt(scene: Phaser.Scene, keys: readonly string[] = CONTEST_ART_KEYS): void {
  for (const key of keys) if (!keepOnDrop(key) && scene.textures.exists(key)) scene.textures.remove(key);
}

/** The picture `key` fitted in a w×h box, or a labelled box while the art is not in yet. */
export function contestImage(scene: Phaser.Scene, x: number, y: number, key: string, w: number, h: number): Phaser.GameObjects.Image | Phaser.GameObjects.Container {
  if (scene.textures.exists(key)) return fit(scene.add.image(x, y, key), w, h);
  const c = scene.add.container(x, y);
  const g = scene.add.graphics();
  const fill = tint(key);
  g.fillStyle(fill, fill === 0x3a3150 ? 1 : 0.92).fillRoundedRect(-w / 2, -h / 2, w, h, Math.min(18, w / 6, h / 6));
  g.lineStyle(3, 0x2a1430, 0.5).strokeRoundedRect(-w / 2, -h / 2, w, h, Math.min(18, w / 6, h / 6));
  const size = Math.max(14, Math.min(28, Math.floor(Math.min(w / 5, h / 3))));
  const label = scene.add.text(0, 0, artLabel(key), {
    fontFamily: FONT, fontSize: `${size}px`, color: fill === 0x3a3150 ? '#ffffff' : INK, align: 'center', wordWrap: { width: w - 8 },
  }).setOrigin(0.5);
  label.setVisible(w >= 60 && h >= 36 && key !== 'contest_bg');
  // a background's name sits at its top, out of the way of the characters
  if (fill === 0x3a3150) label.setY(-h / 2 + 70).setAlpha(0.6);
  c.add([g, label]);
  c.setSize(w, h);
  return c;
}
