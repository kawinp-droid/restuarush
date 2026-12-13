import Phaser from 'phaser';
import { avatarArt } from '../core/avatars';
import { DEFAULT_CHEF, type ChefConfig } from '../core/chef';
import { resolveArt } from '../core/contest/cast';
import { chefPortrait } from './chef';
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
function roundTexture(scene: Phaser.Scene, id: string | null, cfg?: ChefConfig): string {
  // the modular chef pictures: own chef, and the champion portraits from their trophy poses
  if (id === 'chef' && scene.textures.exists(`mc_${(cfg ?? DEFAULT_CHEF).gender}_stand`)) {
    return chefPortrait(scene, cfg ?? DEFAULT_CHEF, 'stand');
  }
  if (id === 'contest_champion' && scene.textures.exists(`mc_${(cfg ?? DEFAULT_CHEF).gender}_trophy`)) {
    return chefPortrait(scene, cfg ?? DEFAULT_CHEF, 'trophy', true);
  }
  if (id === 'allstar_champion' && scene.textures.exists(`mc_${(cfg ?? DEFAULT_CHEF).gender}_as_trophy`)) {
    return chefPortrait(scene, cfg ?? DEFAULT_CHEF, 'as_trophy', true);
  }
  const art = resolveArt(avatarArt(id), (k) => scene.textures.exists(k));
  if (!scene.textures.exists(art)) return placeholderTexture(scene);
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

/** A gold disc with a cup, for a picture whose art is not in the build yet. */
function placeholderTexture(scene: Phaser.Scene): string {
  const key = 'avatar_round_placeholder';
  if (scene.textures.exists(key)) return key;
  const canvas = scene.textures.createCanvas(key, TEX, TEX)!;
  const ctx = canvas.getContext();
  const c = TEX / 2;
  ctx.fillStyle = '#ffd23f';
  ctx.beginPath(); ctx.arc(c, c, c, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#2a1430';
  ctx.fillRect(c - 44, c - 50, 88, 56);
  ctx.fillRect(c - 10, c + 6, 20, 26);
  ctx.fillRect(c - 36, c + 32, 72, 16);
  ctx.lineWidth = 12; ctx.strokeStyle = '#2a1430';
  ctx.beginPath(); ctx.arc(c - 50, c - 26, 18, 0, Math.PI * 2); ctx.stroke();
  ctx.beginPath(); ctx.arc(c + 50, c - 26, 18, 0, Math.PI * 2); ctx.stroke();
  canvas.refresh();
  return key;
}

/** A round portrait with a ring, centred on (x, y). `cfg` is the chef to show for the chef/champion pictures. */
export function avatarFace(scene: Phaser.Scene, id: string | null, x: number, y: number, r: number, ring = COLORS.ink, cfg?: ChefConfig): Phaser.GameObjects.Container {
  const g = scene.add.graphics();
  g.fillStyle(ring, 1).fillCircle(0, 0, r + 3);
  const img = scene.add.image(0, 0, roundTexture(scene, id, cfg)).setDisplaySize(r * 2, r * 2);
  return scene.add.container(x, y, [g, img]);
}
