import Phaser from 'phaser';
import type { PartnerAnim } from '../core/duo/half';
import { chefKey, type ChefConfig, type ChefPose } from '../core/chef';
import { chefTexture } from './chef';
import { fit } from './art';
import type { PartnerFigure } from './PartnerFigure';
import { text, TXT } from './ui';

/** How much of the chef picture shows above the counter: the upper body, big enough to read.
 *  The root sits well below the counter top (its foot hides behind the counter — no floating hem)
 *  and the order cards end at y190, so a 300px figure tops out just under them at y186. */
const CROP = 0.58;
const SHOW_H = 300;

const poseFor = (s: PartnerAnim, mode: 'normal' | 'allStar'): ChefPose => {
  const base = s === 'COOKING' ? 'cook' : s === 'IDLE' ? 'stand' : 'shock';
  return (mode === 'allStar' ? `as_${base}` : base) as ChefPose;
};

/**
 * The duo partner as their modular chef, standing behind the counter: cooking pose while their
 * stations cook, shock when a part is burning/burnt or their plate is ruined. Same three calls
 * as the profile-picture figure, so the match screen swaps one for the other.
 */
export function createChefFigure(
  scene: Phaser.Scene,
  x: number,
  y: number,
  opts: { cfg: ChefConfig; mode: 'normal' | 'allStar' },
): PartnerFigure {
  const root = scene.add.container(x, y);
  const body = scene.add.container(0, 0);
  root.add(body);
  const name = text(scene, 0, 16, '', 22, TXT.main, true).setStroke('#2a1430', 6).setDepth(16);
  root.add(name);
  let cfg = opts.cfg;
  let state: PartnerAnim | null = null;
  let pic: Phaser.GameObjects.Image | null = null;
  let bob: Phaser.Tweens.Tween | null = null;
  let shake: Phaser.Tweens.Tween | null = null;
  let key = '';

  // the upper-body half of a composite, as its own texture: Phaser's setCrop mutates the shared
  // frame size, so cropping in place would corrupt the composite for every other draw of it
  const halfKey = (pose: ChefPose): string => {
    const full = chefTexture(scene, cfg, pose);
    const key = `chefhalf_${chefKey(cfg)}_${pose}`;
    if (scene.textures.exists(key)) return key;
    const frame = scene.textures.getFrame(full);
    if (!frame) return full;
    const h = Math.round(frame.cutHeight * CROP);
    const canvas = scene.textures.createCanvas(key, frame.cutWidth, h);
    if (!canvas) return full;
    canvas.getContext().drawImage(frame.source.image as CanvasImageSource, frame.cutX, frame.cutY, frame.cutWidth, h, 0, 0, frame.cutWidth, h);
    canvas.refresh();
    return key;
  };

  const rebuild = () => {
    const pose = poseFor(state ?? 'IDLE', opts.mode);
    pic?.destroy();
    pic = scene.add.image(0, 0, halfKey(pose)).setOrigin(0.5, 1);
    fit(pic, SHOW_H * 0.62, SHOW_H);
    pic.setOrigin(0.5, 1); // fit() recentres the origin; the figure anchors on its foot again
    body.removeAll(false);
    body.add(pic);
  };

  return {
    setProfile(p) {
      name.setText(p.name);
      const next = p.chef ?? cfg;
      const k = `${p.name}|${chefKey(next)}`;
      if (k === key) return;
      key = k;
      cfg = next;
      rebuild();
    },
    setState(s) {
      if (s === state) return;
      state = s;
      bob?.stop();
      shake?.stop();
      body.setPosition(0, 0);
      rebuild();
      if (s === 'COOKING' || s === 'IDLE') {
        bob = scene.tweens.add({ targets: body, y: s === 'COOKING' ? -4 : -2, duration: 260, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
      }
      if (s === 'BURN_WARN' || s === 'SHOCK') {
        shake = scene.tweens.add({ targets: body, x: { from: -5, to: 5 }, duration: 60, yoyo: true, repeat: -1 });
      }
    },
    destroy() {
      bob?.stop();
      shake?.stop();
      root.destroy();
    },
  };
}
