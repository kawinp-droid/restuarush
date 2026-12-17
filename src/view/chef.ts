import { artUrl } from './artUrl';
import Phaser from 'phaser';
import {
  chefBodyKey, chefKey, finKey, HAIR_ANCHOR, HEAD_ANCHOR, MC_ART_KEYS, PLAYER_POSE, STAND_HEAD_W, STYLE_OPTIONS,
  type ChefConfig, type ChefPose,
} from '../core/chef';
import { POSE_FALLBACK } from '../core/chef';

/** Modular-chef drawing (spec: approach B, eyes in the body, only the hair layered on top).
 *  Bodies are the bald mc_* pictures; irises are recoloured inside the head's eye box and the
 *  hair part (cut white/grey on the stand pose) is tinted and placed by the pose's head anchor.
 *  Every composite falls back to today's picture while its mc_* art is not in the build. */

const hexRgb = (hex: string): [number, number, number] => [
  parseInt(hex.slice(1, 3), 16), parseInt(hex.slice(3, 5), 16), parseInt(hex.slice(5, 7), 16),
];

/** Load every modular-chef picture that is not in yet (call from preload). */
export function queueChefArt(scene: Phaser.Scene, keys: readonly string[] = MC_ART_KEYS): void {
  for (const k of keys) if (!scene.textures.exists(k)) scene.load.image(k, artUrl(k));
}

function sourceImage(scene: Phaser.Scene, key: string): { img: CanvasImageSource; w: number; h: number } | null {
  const frame = scene.textures.getFrame(key);
  if (!frame) return null;
  return { img: frame.source.image as CanvasImageSource, w: frame.cutWidth, h: frame.cutHeight };
}

/** The partner chef shown beside yours until the duo session carries the partner's own config:
 *  the opposite gender, sharing your hair/eye colours, default hairstyle. */
export function partnerChefCfg(own: ChefConfig): ChefConfig {
  const gender: ChefConfig['gender'] = own.gender === 'f' ? 'm' : 'f';
  return { gender, hairStyle: STYLE_OPTIONS[gender][0], hairColor: own.hairColor, eyeColor: own.eyeColor };
}

/** The tinted hair part on its own canvas, cached per gender/style/colour. */
function tintedHair(scene: Phaser.Scene, cfg: ChefConfig): HTMLCanvasElement | null {
  const key = `mc_hair_${cfg.gender}_${cfg.hairStyle}`;
  const src = scene.textures.exists(key) ? sourceImage(scene, key) : null;
  if (!src) return null;
  const cacheKey = `chefhair_${chefKey(cfg)}`;
  if (scene.textures.exists(cacheKey)) return scene.textures.get(cacheKey).getSourceImage() as HTMLCanvasElement;
  const canvas = document.createElement('canvas');
  canvas.width = src.w;
  canvas.height = src.h;
  const ctx = canvas.getContext('2d')!;
  ctx.drawImage(src.img, 0, 0);
  ctx.globalCompositeOperation = 'multiply';
  ctx.fillStyle = cfg.hairColor;
  ctx.fillRect(0, 0, src.w, src.h);
  ctx.globalCompositeOperation = 'destination-in';
  ctx.drawImage(src.img, 0, 0);
  const tex = scene.textures.createCanvas(cacheKey, src.w, src.h);
  if (tex) {
    tex.getContext().drawImage(canvas, 0, 0);
    tex.refresh();
    return tex.getSourceImage() as HTMLCanvasElement;
  }
  return canvas;
}

/**
 * The composite texture key for `cfg` in `pose` (created once per config+pose), or the pose's
 * original picture key while its mc_* body is not loaded.
 */
/** A finished sheet picture (hair drawn on, silver) recoloured in place: grey irises take the
 *  eye colour and silver hair pixels in the head/side regions take the hair colour. */
function finishedTexture(scene: Phaser.Scene, cfg: ChefConfig, pose: ChefPose, fin: string): string {
  const key = `chef_${chefKey(cfg)}_${pose}`;
  if (scene.textures.exists(key)) return key;
  const src = sourceImage(scene, fin);
  if (!src) return POSE_FALLBACK[pose];
  // Tint on a plain offscreen canvas first, then build the Phaser texture from the finished
  // pixels: mutating a Phaser canvas texture after creation can leave the GPU copy stale
  // (the editor showed the pre-tint irises while the texture's own pixels were correct).
  const off = document.createElement('canvas');
  off.width = src.w;
  off.height = src.h;
  const octx = off.getContext('2d');
  if (!octx) return POSE_FALLBACK[pose];
  // the finished suitcase figures walk left (suitcase trailing right) but the branch cutscene
  // walks them in from the left: mirror that one pose so she pulls it behind her, not ahead
  if (pose === 'suitcase') {
    octx.save();
    octx.translate(src.w, 0);
    octx.scale(-1, 1);
    octx.drawImage(src.img, 0, 0, src.w, src.h);
    octx.restore();
  } else {
    octx.drawImage(src.img, 0, 0, src.w, src.h);
  }
  const img = octx.getImageData(0, 0, src.w, src.h);
  const d = img.data;
  // head box from skin pixels in the top 45% (stride 2), like the cut script's estimate;
  // also remember where skin first appears in each column (below the fringe in that column)
  let hx0 = Infinity, hy0 = Infinity, hx1 = -1, hy1 = -1;
  const firstSkin = new Int32Array(Math.ceil(src.w / 2)).fill(-1);
  for (let y = 0; y < src.h * 0.45; y += 2) {
    for (let x = 0; x < src.w; x += 2) {
      const i = (y * src.w + x) * 4;
      if (d[i + 3] < 128) continue;
      const r = d[i], g = d[i + 1], b = d[i + 2];
      if (r > 150 && g > 90 && b > 60 && r > g + 25 && g > b + 5) {
        hx0 = Math.min(hx0, x); hx1 = Math.max(hx1, x); hy0 = Math.min(hy0, y); hy1 = Math.max(hy1, y);
        if (firstSkin[x >> 1] < 0) firstSkin[x >> 1] = y;
      }
    }
  }
  // white/white is the untinted sentinel (colours locked off): show the sheet exactly as drawn
  const untinted = cfg.hairColor === '#ffffff' && cfg.eyeColor === '#ffffff';
  if (hx1 >= 0 && !untinted) {
    const hw = hx1 - hx0, hh = hy1 - hy0, hcx = (hx0 + hx1) / 2;
    // a narrow eye band only: the fringe hangs into the top of a wide box and would take the eye colour
    const eye = { x0: hcx - hw * 0.22, x1: hcx + hw * 0.22, y0: hy0 + hh * 0.48, y1: hy0 + hh * 0.62 };
    const [hr, hg, hb] = hexRgb(cfg.hairColor);
    const [er, eg, eb] = hexRgb(cfg.eyeColor);
    const allowed = (x: number, y: number) =>
      y < hy0 + hh * 0.3 || (y < src.h * 0.62 && (x < hx0 + hw * 0.12 || x > hx1 - hw * 0.12));
    // hair tint reaches only silver pixels connected to the crown (flood from the top band):
    // shaded sleeves below the bright collar would otherwise take the hair colour too
    const passable = new Uint8Array(src.w * src.h);
    for (let y = 0; y < src.h; y++) {
      for (let x = 0; x < src.w; x++) {
        const p = y * src.w + x;
        const i = p * 4;
        if (d[i + 3] < 200 || !allowed(x, y)) continue;
        const r = d[i], g = d[i + 1], b = d[i + 2];
        const lum = (r + g + b) / 3;
        if (Math.max(r, g, b) - Math.min(r, g, b) < 45 && lum > 90 && lum < 242) passable[p] = 1;
      }
    }
    const seen = new Uint8Array(src.w * src.h);
    const stack: number[] = [];
    for (let y = 0; y < hy0 + hh * 0.3; y++) {
      for (let x = 0; x < src.w; x++) {
        const p = y * src.w + x;
        if (passable[p] && !seen[p]) {
          seen[p] = 1;
          stack.push(p);
        }
      }
    }
    while (stack.length) {
      const p = stack.pop()!;
      const x = p % src.w, y = (p / src.w) | 0;
      const push = (q: number) => {
        if (passable[q] && !seen[q]) {
          seen[q] = 1;
          stack.push(q);
        }
      };
      if (x > 0) push(p - 1);
      if (x < src.w - 1) push(p + 1);
      if (y > 0) push(p - src.w);
      if (y < src.h - 1) push(p + src.w);
    }
    for (let y = 0; y < src.h; y++) {
      for (let x = 0; x < src.w; x++) {
        const p = y * src.w + x;
        const i = p * 4;
        if (d[i + 3] < 200) continue;
        const r = d[i], g = d[i + 1], b = d[i + 2];
        const lum = (r + g + b) / 3;
        const sat = Math.max(r, g, b) - Math.min(r, g, b);
        if (x >= eye.x0 && x <= eye.x1 && y >= eye.y0 && y <= eye.y1) {
          // irises are darker than the silver fringe above them: lum < 185 keeps the fringe out,
          // and below the first skin in the column keeps fringe tips out; the male sheets' irises
          // are saturated brown-red, so the sat cap has to be wide or they keep the sheet colour
          if (sat < 85 && lum > 35 && lum < 185 && y > firstSkin[x >> 1]) {
            const f = Math.min(1.2, Math.max(0.35, lum / 200));
            d[i] = Math.min(255, er * f); d[i + 1] = Math.min(255, eg * f); d[i + 2] = Math.min(255, eb * f);
          }
        } else if (seen[p]) {
          const f = Math.min(1.2, Math.max(0.35, lum / 205));
          d[i] = Math.min(255, hr * f); d[i + 1] = Math.min(255, hg * f); d[i + 2] = Math.min(255, hb * f);
        }
      }
    }
    octx.putImageData(img, 0, 0);
  }
  const canvas = scene.textures.createCanvas(key, src.w, src.h);
  if (!canvas) return POSE_FALLBACK[pose];
  canvas.getContext().drawImage(off, 0, 0);
  canvas.refresh();
  return key;
}

export function chefTexture(scene: Phaser.Scene, cfg: ChefConfig, pose: ChefPose): string {
  const fin = finKey(cfg, pose);
  if (fin && scene.textures.exists(fin)) return finishedTexture(scene, cfg, pose, fin);
  const bodyKey = chefBodyKey(cfg, pose);
  const body = scene.textures.exists(bodyKey) ? sourceImage(scene, bodyKey) : null;
  if (!body) return POSE_FALLBACK[pose];
  // a composite made before the hair part has loaded would cache a bald chef for the whole session
  if (!scene.textures.exists(`mc_hair_${cfg.gender}_${cfg.hairStyle}`)) return POSE_FALLBACK[pose];
  const key = `chef_${chefKey(cfg)}_${pose}`;
  if (scene.textures.exists(key)) return key;
  const canvas = scene.textures.createCanvas(key, body.w, body.h);
  if (!canvas) return POSE_FALLBACK[pose];
  const ctx = canvas.getContext();
  ctx.drawImage(body.img, 0, 0, body.w, body.h);

  const a = HEAD_ANCHOR[pose];
  const headW = a.w * body.w;
  const headH = headW * 1.18;
  const cx = a.cx * body.w;
  const top = a.top * body.h;

  // recoloured irises: grey pixels inside the eye box take the eye colour, shading kept
  const ex = Math.max(0, Math.round(cx - headW * 0.3));
  const ey = Math.max(0, Math.round(top + headH * 0.3));
  const ew = Math.min(body.w - ex, Math.round(headW * 0.6));
  const eh = Math.min(body.h - ey, Math.round(headH * 0.28));
  if (ew > 0 && eh > 0) {
    const data = ctx.getImageData(ex, ey, ew, eh);
    const [er, eg, eb] = hexRgb(cfg.eyeColor);
    for (let i = 0; i < data.data.length; i += 4) {
      const r = data.data[i], g = data.data[i + 1], b = data.data[i + 2];
      const lum = (r + g + b) / 3;
      if (data.data[i + 3] > 200 && Math.max(r, g, b) - Math.min(r, g, b) < 38 && lum > 70 && lum < 235) {
        const f = Math.min(1.2, Math.max(0.35, lum / 200));
        data.data[i] = Math.min(255, er * f);
        data.data[i + 1] = Math.min(255, eg * f);
        data.data[i + 2] = Math.min(255, eb * f);
      }
    }
    ctx.putImageData(data, ex, ey);
  }

  const hair = tintedHair(scene, cfg);
  if (hair) {
    const anchor = HAIR_ANCHOR[cfg.hairStyle];
    const s = headW / STAND_HEAD_W[cfg.gender];
    ctx.save();
    ctx.translate(cx, top - headW * 0.04);
    ctx.rotate(a.rot);
    ctx.scale(s, s);
    ctx.drawImage(hair, -anchor.x * hair.width, -anchor.y * hair.height);
    ctx.restore();
  }
  canvas.refresh();
  return key;
}

/** Head-and-shoulders round portrait (192px) cut from a pose; `disc` paints the champion gold ground. */
export function chefPortrait(scene: Phaser.Scene, cfg: ChefConfig, pose: ChefPose = 'stand', disc = false): string {
  const srcKey = chefTexture(scene, cfg, pose);
  const src = sourceImage(scene, srcKey);
  if (!src) return srcKey;
  const key = `chefport_${chefKey(cfg)}_${pose}${disc ? '_disc' : ''}`;
  if (scene.textures.exists(key)) return key;
  const TEX = 192;
  const canvas = scene.textures.createCanvas(key, TEX, TEX);
  if (!canvas) return srcKey;
  const ctx = canvas.getContext();
  const a = HEAD_ANCHOR[pose];
  const headW = a.w * src.w;
  // tight face crop: side 1.4x head width centred just below eye level, so the portrait
  // shows face and neck only (the 1.7x crop showed shoulders and chest too)
  const side = headW * 1.4;
  const cx = a.cx * src.w;
  const cy = a.top * src.h + headW * 1.18 * 0.47;
  ctx.save();
  ctx.beginPath();
  ctx.arc(TEX / 2, TEX / 2, TEX / 2, 0, Math.PI * 2);
  ctx.clip();
  ctx.fillStyle = disc ? '#ffd23f' : '#f4f1ff';
  ctx.fillRect(0, 0, TEX, TEX);
  ctx.drawImage(src.img, cx - side / 2, cy - side / 2, side, side, 0, 0, TEX, TEX);
  ctx.restore();
  canvas.refresh();
  return key;
}

/** The champion frame picture with this chef's trophy pose inside the empty frame. */
export function chefFrame(scene: Phaser.Scene, cfg: ChefConfig, mode: 'normal' | 'allStar'): string {
  const emptyKey = mode === 'allStar' ? 'as_champion_frame_empty' : 'champion_frame_empty';
  const fallback = mode === 'allStar' ? 'as_champion_frame' : 'champion_frame';
  const empty = scene.textures.exists(emptyKey) ? sourceImage(scene, emptyKey) : null;
  if (!empty) return fallback;
  const key = `chefframe_${chefKey(cfg)}_${mode}`;
  if (scene.textures.exists(key)) return key;
  const trophyKey = chefTexture(scene, cfg, mode === 'allStar' ? 'as_trophy' : 'trophy');
  const trophy = sourceImage(scene, trophyKey);
  const canvas = scene.textures.createCanvas(key, empty.w, empty.h);
  if (!canvas) return fallback;
  const ctx = canvas.getContext();
  ctx.drawImage(empty.img, 0, 0);
  if (trophy) {
    const inner = { x: empty.w * 0.16, y: empty.h * 0.11, w: empty.w * 0.68, h: empty.h * 0.78 };
    const s = Math.min(inner.w / trophy.w, inner.h / trophy.h);
    ctx.drawImage(trophy.img, inner.x + (inner.w - trophy.w * s) / 2, inner.y + inner.h - trophy.h * s - 4, trophy.w * s, trophy.h * s);
  }
  canvas.refresh();
  return key;
}

/**
 * The texture key to draw instead of `wanted` for this scene's own chef (contestImage/branchImage):
 * the modular composite for player pictures, the framed/portrait champion art, else null (draw `wanted`).
 */
export function chefTextureForKey(scene: Phaser.Scene, wanted: string, cfg: ChefConfig): string | null {
  const pose = PLAYER_POSE[wanted];
  if (pose) return scene.textures.exists(chefBodyKey(cfg, pose)) ? chefTexture(scene, cfg, pose) : null;
  if (wanted === 'champion_frame') return chefFrame(scene, cfg, 'normal');
  if (wanted === 'as_champion_frame') return chefFrame(scene, cfg, 'allStar');
  if (wanted === 'avatar_contest_champion') return chefPortrait(scene, cfg, 'trophy', true);
  if (wanted === 'avatar_allstar_champion') return chefPortrait(scene, cfg, 'as_trophy', true);
  return null;
}
