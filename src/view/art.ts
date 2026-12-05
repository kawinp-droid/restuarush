import type Phaser from 'phaser';
import raster from '../rasterArt.json';

/**
 * Raster sprites cut from the AI sheets (scripts/cut-art.py). Grouped sprites share one canvas
 * (patties, pizzas, cones, a customer's moods); the "body" is the part the game sizes to, so a
 * burnt patty's smoke can rise above its slot without shrinking the patty.
 */
export interface ArtInfo { w: number; h: number; bw: number; bh: number; by: number }

export const RASTER: Record<string, ArtInfo> = raster;

export function bodySize(info: ArtInfo | undefined, w: number, h: number): { w: number; h: number; by: number } {
  if (!info) return { w, h, by: 0.5 };
  return { w: w * info.bw, h: h * info.bh, by: info.by };
}

/** Uniform scale that fits the body of a texture into a boxW x boxH box. */
export function fitScale(info: ArtInfo, boxW: number, boxH: number): number {
  const b = bodySize(info, info.w, info.h);
  return Math.min(boxW / b.w, boxH / b.h);
}

/** Raster keys that have no SVG fallback (customer moods). */
export function rasterKeys(svgKeys: readonly string[]): string[] {
  return Object.keys(RASTER).filter((k) => !svgKeys.includes(k));
}

function infoOf(img: Phaser.GameObjects.Image): ArtInfo {
  const key = img.texture.key;
  const r = RASTER[key];
  // SVG textures and anything the loader rasterised at another size: use the live frame
  return { w: img.frame.width, h: img.frame.height, bw: r?.bw ?? 1, bh: r?.bh ?? 1, by: r?.by ?? 0.5 };
}

/** Keep aspect: scale so the body fits boxW x boxH, centred on the image's position. */
export function fit<T extends Phaser.GameObjects.Image>(img: T, boxW: number, boxH: number): T {
  const info = infoOf(img);
  img.setOrigin(0.5, info.by);
  img.setScale(fitScale(info, boxW, boxH));
  return img;
}

/** Stretch the body to exactly w x h (burger layers), centred on the image's position. */
export function stretch<T extends Phaser.GameObjects.Image>(img: T, w: number, h: number): T {
  const info = infoOf(img);
  const b = bodySize(info, info.w, info.h);
  img.setOrigin(0.5, info.by);
  img.setScale(w / b.w, h / b.h);
  return img;
}

/** Natural body height / width of a texture key (1 when unknown). */
export function bodyAspect(scene: Phaser.Scene, key: string): number {
  const f = scene.textures.getFrame(key);
  const b = bodySize(RASTER[key], f.width, f.height);
  return b.h / b.w;
}

/** Keep aspect and fit the whole canvas (smoke, extra scoops included), centred. */
export function fitWhole<T extends Phaser.GameObjects.Image>(img: T, boxW: number, boxH: number): T {
  img.setOrigin(0.5, 0.5);
  img.setScale(Math.min(boxW / img.frame.width, boxH / img.frame.height));
  return img;
}
