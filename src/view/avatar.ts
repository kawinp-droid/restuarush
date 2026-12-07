import Phaser from 'phaser';
import { avatarArt } from '../core/avatars';
import { COLORS } from './ui';

/** Size of the round picture textures, in pixels. */
const TEX = 192;

/** Default picture for a shop that never picked one: a customer chosen by its id. */
export function defaultAvatar(seed: string): string {
  let h = 0;
  for (let i = 0; i < seed.length; i++) h = (h * 31 + seed.charCodeAt(i)) >>> 0;
  return `customer_${(h % 5) + 1}`;
}

/**
 * The character's head and shoulders drawn once into a round canvas texture, so it needs no
 * mask (masks do not nest inside the ranking's clipped list).
 */
function roundTexture(scene: Phaser.Scene, id: string | null): string {
  const art = avatarArt(id);
  const key = `avatar_round_${art}`;
  if (scene.textures.exists(key)) return key;
  const frame = scene.textures.getFrame(art);
  const canvas = scene.textures.createCanvas(key, TEX, TEX);
  if (!frame || !canvas) return art;
  const ctx = canvas.getContext();
  const side = Math.min(frame.cutWidth, frame.cutHeight) * 0.72;
  const sx = frame.cutX + (frame.cutWidth - side) / 2;
  const sy = frame.cutY + frame.cutHeight * 0.06;
  ctx.save();
  ctx.beginPath();
  ctx.arc(TEX / 2, TEX / 2, TEX / 2, 0, Math.PI * 2);
  ctx.clip();
  ctx.fillStyle = '#f4f1ff';
  ctx.fillRect(0, 0, TEX, TEX);
  ctx.drawImage(frame.source.image as CanvasImageSource, sx, sy, side, side, 0, 0, TEX, TEX);
  ctx.restore();
  canvas.refresh();
  return key;
}

/** A round portrait with a ring, centred on (x, y). */
export function avatarFace(scene: Phaser.Scene, id: string | null, x: number, y: number, r: number, ring = COLORS.ink): Phaser.GameObjects.Container {
  const g = scene.add.graphics();
  g.fillStyle(ring, 1).fillCircle(0, 0, r + 3);
  const img = scene.add.image(0, 0, roundTexture(scene, id)).setDisplaySize(r * 2, r * 2);
  return scene.add.container(x, y, [g, img]);
}
