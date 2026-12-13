import type Phaser from 'phaser';
import { sfx } from '../audio';
import { t, type TextKey } from '../i18n';
import { getSave, updateSave } from '../saveStore';
import { fit } from './art';
import { chefTexture } from './chef';
import { H, W } from './layout';
import { FULL } from './screen';
import { burst, button, COLORS, panel, text, TXT } from './ui';

const tx = (k: string) => t(k as TextKey);

/** The one-time "make your chef" invitation on the home screen (marks seen; `onClose` runs either way). */
export function showChefIntro(scene: Phaser.Scene, onMake: () => void, onClose: () => void): void {
  updateSave((s) => ({ ...s, chefSeen: true }));
  sfx('win');
  const layer = scene.add.container(0, 0).setDepth(300);
  const dim = scene.add.rectangle(FULL.x, FULL.y, FULL.w, FULL.h, 0x000000, 0.65).setOrigin(0).setInteractive();
  layer.add([dim, panel(scene, W / 2, H / 2, 860, 520, 0x3a1d2e)]);
  layer.add(text(scene, W / 2, H / 2 - 212, tx('chef.popupTitle'), 48, TXT.gold, true).setStroke('#2a1430', 10));
  const pic = scene.add.image(W / 2, H / 2 - 30, chefTexture(scene, getSave().chef, 'stand'));
  fit(pic, 230, 280);
  layer.add(pic);
  layer.add(text(scene, W / 2, H / 2 + 128, tx('chef.popupBody'), 25, '#ffffff', true).setAlign('center').setWordWrapWidth(760).setLineSpacing(6));
  const close = (go: boolean) => {
    layer.destroy();
    if (go) onMake();
    else onClose();
  };
  layer.add(button(scene, W / 2 + 160, H / 2 + 208, tx('chef.popupMake'), () => close(true), { w: 280, h: 80, size: 32, fill: COLORS.lettuce }));
  layer.add(button(scene, W / 2 - 160, H / 2 + 208, tx('chef.popupLater'), () => close(false), { w: 240, h: 80, size: 30, fill: 0xffffff }));
  burst(scene, W / 2, H / 2 - 150, 20);
}
