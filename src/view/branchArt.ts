import type Phaser from 'phaser';
import type { BranchId } from '../core/branch/data';
import { ALL_BRANCH_KEYS, branchArtKeys, branchCutKeys, leavesBranch } from './branchArtKeys';
import { RASTER, fit } from './art';
import { FONT, INK } from './ui';
import { chefTextureForKey } from './chef';
import { getSave } from '../saveStore';

/** Trays cut to a plain dish of food while the kitchen is drawn (BranchScene) start with this; they go with the branch's pictures. */
export const CELL_KEY = 'br_cell_';
export { ALL_BRANCH_KEYS, branchArtKeys, branchCutKeys, leavesBranch };

const isBackground = (key: string): boolean => key.endsWith('_bg') || key.startsWith('cut_ext_') || key.startsWith('cut_arrive_');

function tint(key: string): number {
  if (isBackground(key)) return 0x3a3150;
  if (key.includes('_dish_')) return 0xffb3c7;
  if (key.includes('_station_')) return 0xc9c3d6;
  if (key.includes('_cust_') || key.startsWith('cut_player_')) return 0xb8e0ff;
  return 0xffe08a;
}

/** Load a branch's kitchen and cutscene pictures, then call `done` (at once if all are in). */
export function loadBranchArt(scene: Phaser.Scene, b: BranchId, done: (ok: boolean) => void): void {
  const keys = [...branchArtKeys(b), ...branchCutKeys(b)];
  const missing = keys.filter((k) => RASTER[k] && !scene.textures.exists(k));
  if (missing.length === 0) return done(true);
  let failed = 0;
  const onError = (): void => { failed++; };
  scene.load.on('loaderror', onError);
  for (const k of missing) scene.load.image(k, `assets/${k}.webp`);
  scene.load.once('complete', () => {
    scene.load.off('loaderror', onError);
    done(failed === 0);
  });
  scene.load.start();
}

/** Free every branch picture (phones have little graphics memory). */
export function dropBranchArt(scene: Phaser.Scene): void {
  for (const key of ALL_BRANCH_KEYS) if (scene.textures.exists(key)) scene.textures.remove(key);
  for (const key of scene.textures.getTextureKeys()) if (key.startsWith(CELL_KEY)) scene.textures.remove(key);
}

/** Free the branch pictures after `scene` closes, when the next screen is not a branch screen. */
export function dropBranchArtWhenLeaving(scene: Phaser.Scene, next: string): void {
  if (leavesBranch(next)) scene.events.once('shutdown', () => dropBranchArt(scene));
}

/** Readable name for a placeholder box. */
function label(key: string): string {
  return key.replace(/^br_[a-z]+_/, '').replace(/^(dish|part|tray|station|cust)_/, '').replace(/_/g, ' ');
}

/** The picture `key` fitted in a w×h box (a background covers it), or a labelled box while it is not in. */
export function branchImage(scene: Phaser.Scene, x: number, y: number, key: string, w: number, h: number): Phaser.GameObjects.Image | Phaser.GameObjects.Container {
  const drawKey = chefTextureForKey(scene, key, getSave().chef) ?? key;
  if (scene.textures.exists(drawKey)) {
    const img = scene.add.image(x, y, drawKey);
    if (isBackground(key)) return img.setScale(Math.max(w / img.width, h / img.height));
    return fit(img, w, h);
  }
  const c = scene.add.container(x, y);
  const g = scene.add.graphics();
  const fill = tint(key);
  g.fillStyle(fill, 0.92).fillRoundedRect(-w / 2, -h / 2, w, h, Math.min(18, w / 6, h / 6));
  g.lineStyle(3, 0x2a1430, 0.5).strokeRoundedRect(-w / 2, -h / 2, w, h, Math.min(18, w / 6, h / 6));
  const size = Math.max(12, Math.min(24, Math.floor(Math.min(w / 5, h / 3))));
  const txt = scene.add.text(0, 0, label(key), {
    fontFamily: FONT, fontSize: `${size}px`, color: fill === 0x3a3150 ? '#ffffff' : INK, align: 'center', wordWrap: { width: w - 8 },
  }).setOrigin(0.5).setVisible(w >= 50 && h >= 30 && !isBackground(key));
  c.add([g, txt]);
  c.setSize(w, h);
  return c;
}
