import Phaser from 'phaser';
import type { PartnerAnim } from '../core/duo/half';
import { chefKey, type ChefConfig, type ChefPose } from '../core/chef';
import { chefTexture } from './chef';
import type { PartnerFigure } from './PartnerFigure';
import { text, TXT } from './ui';

/** How much of the chef picture shows above the counter: the upper body, big enough to read.
 *  The root sits 45px below the counter top and the order cards end at y190, so a 230px figure
 *  tops out just under them (its foot hides behind the counter) and never covers the menu. */
const CROP = 0.58;
const SHOW_H = 230;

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

  const rebuild = () => {
    const pose = poseFor(state ?? 'IDLE', opts.mode);
    const texKey = chefTexture(scene, cfg, pose);
    const frame = scene.textures.getFrame(texKey);
    pic?.destroy();
    pic = scene.add.image(0, 0, texKey).setOrigin(0.5, 1);
    if (frame) {
      pic.setCrop(0, 0, frame.cutWidth, Math.round(frame.cutHeight * CROP));
      pic.setScale(SHOW_H / (frame.cutHeight * CROP));
    }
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
