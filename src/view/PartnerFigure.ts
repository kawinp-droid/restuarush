import Phaser from 'phaser';
import type { PartnerAnim } from '../core/duo/half';
import type { ChefConfig } from '../core/chef';
import { avatarFace, defaultAvatar } from './avatar';
import { PARTNER_MOTION } from './partnerMotion';
import { text, TXT } from './ui';

/**
 * The duo partner standing behind the counter. This first version is the partner's profile picture;
 * the modular chef avatar will be another `PartnerFigure` with the same three calls.
 */
export interface PartnerFigure {
  setProfile(p: { name: string; avatar: string | null; chef?: ChefConfig }): void;
  setState(s: PartnerAnim): void;
  destroy(): void;
}

const R = 62;

export function createProfileFigure(scene: Phaser.Scene, x: number, y: number): PartnerFigure {
  const root = scene.add.container(x, y);
  const body = scene.add.container(0, 0);
  root.add(body);
  const warn = scene.add.graphics();
  const name = text(scene, 0, R + 22, '', 22, TXT.main, true).setStroke('#2a1430', 6);
  root.add(name);
  let face: Phaser.GameObjects.Container | null = null;
  let state: PartnerAnim | null = null;
  let bob: Phaser.Tweens.Tween | null = null;
  let shake: Phaser.Tweens.Tween | null = null;
  let key = '';

  return {
    setProfile(p) {
      const k = `${p.name}|${p.avatar}`;
      if (k === key) return;
      key = k;
      face?.destroy();
      face = avatarFace(scene, p.avatar ?? defaultAvatar(p.name || 'duo'), 0, 0, R, 0xffffff);
      body.removeAll(false);
      body.add([face, warn]);
      name.setText(p.name);
    },
    setState(s) {
      if (s === state) return;
      state = s;
      const m = PARTNER_MOTION[s];
      bob?.stop();
      shake?.stop();
      body.setPosition(0, 0);
      bob = m.bob ? scene.tweens.add({ targets: body, y: -m.bob, duration: 260, yoyo: true, repeat: -1, ease: 'Sine.inOut' }) : null;
      shake = m.shake ? scene.tweens.add({ targets: body, x: { from: -5, to: 5 }, duration: 60, yoyo: true, repeat: -1 }) : null;
      warn.clear();
      if (m.tint !== null) warn.fillStyle(m.tint, 0.38).fillCircle(0, 0, R + 2);
    },
    destroy() {
      bob?.stop();
      shake?.stop();
      root.destroy();
    },
  };
}
