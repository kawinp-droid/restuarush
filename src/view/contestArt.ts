import { artUrl } from './artUrl';
import type Phaser from 'phaser';
import { CONTEST_ART_KEYS, artLabel, keepOnDrop } from './contestArtKeys';
import { RASTER, fit } from './art';
import { FONT, INK } from './ui';
import { resolveArt } from '../core/contest/cast';
import { chefTextureForKey, queueChefArt } from './chef';
import { getSave } from '../saveStore';

export { CONTEST_ART_KEYS, artLabel, keepOnDrop };

const isBackground = (key: string): boolean => key === 'contest_bg' || key === 'allstar_bg' || key.startsWith('cut_bg_') || key.startsWith('as_bg_');

/** The picture in the build that stands for `key` (an All Star key falls back to the normal art). */
const inBuild = (key: string): string => resolveArt(key, (k) => !!RASTER[k]);

/** Placeholder colour by kind of picture. */
function tint(key: string): number {
  if (key.startsWith('comp_')) return 0xffe08a;
  if (key.startsWith('dish_')) return 0xffb3c7;
  if (key.startsWith('chef_')) return 0xffffff;
  if (key.startsWith('tm') || key === 'contest_player') return 0xb8e0ff;
  if (key.startsWith('station_') || key === 'contest_plate') return 0xc9c3d6;
  if (isBackground(key)) return 0x3a3150;
  return 0xffd23f;
}

/** Load the contest pictures that are in the build (call from preload). */
export function queueContestArt(scene: Phaser.Scene, keys: readonly string[] = CONTEST_ART_KEYS): void {
  for (const k of new Set(keys.map(inBuild))) if (RASTER[k] && !scene.textures.exists(k)) scene.load.image(k, artUrl(k));
  queueChefArt(scene);
}

/** Load `keys` now (outside preload) and call `done` once they are in; at once if nothing is missing. */
export function loadContestArt(scene: Phaser.Scene, keys: readonly string[], done: () => void): void {
  const missing = [...new Set(keys.map(inBuild))].filter((k) => RASTER[k] && !scene.textures.exists(k));
  if (missing.length === 0) return done();
  for (const k of missing) scene.load.image(k, artUrl(k));
  scene.load.once('complete', done);
  scene.load.start();
}

/** Free the contest pictures (phones have little graphics memory), keeping the rewards. */
export function dropContestArt(scene: Phaser.Scene, keys: readonly string[] = CONTEST_ART_KEYS): void {
  for (const key of keys) if (!keepOnDrop(key) && scene.textures.exists(key)) scene.textures.remove(key);
}

/**
 * Free the contest pictures once `scene` has closed. Removing them at once would crash:
 * the closing screen still draws them for one more frame.
 */
export function dropContestArtOnClose(scene: Phaser.Scene): void {
  scene.events.once('shutdown', () => dropContestArt(scene));
}

/** The picture `key` fitted in a w×h box, or a labelled box while the art is not in yet. */
export function contestImage(scene: Phaser.Scene, x: number, y: number, wanted: string, w: number, h: number): Phaser.GameObjects.Image | Phaser.GameObjects.Container {
  // the player's own chef stands in for the fixed player pictures (bodies in the build only)
  const key = chefTextureForKey(scene, wanted, getSave().chef) ?? resolveArt(wanted, (k) => scene.textures.exists(k));
  if (scene.textures.exists(key)) {
    const img = scene.add.image(x, y, key);
    // a background covers its whole box (cropped at the edges) instead of fitting inside it
    if (isBackground(key)) return img.setScale(Math.max(w / img.width, h / img.height));
    return fit(img, w, h);
  }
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
