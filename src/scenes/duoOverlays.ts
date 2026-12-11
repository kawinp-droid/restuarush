import Phaser from 'phaser';
import { t } from '../i18n';
import { H, W } from '../view/layout';
import { FULL } from '../view/screen';
import { button, COLORS, panel, text, TXT } from '../view/ui';

/** "อัปเดตเกมก่อนนะ": this phone is older than the partner's; reload to get the new version. */
export function versionOverlay(scene: Phaser.Scene): Phaser.GameObjects.Container {
  const c = scene.add.container(0, 0).setDepth(500);
  const shade = scene.add.rectangle(FULL.x, FULL.y, FULL.w, FULL.h, 0x120e24, 0.82).setOrigin(0).setInteractive();
  c.add([shade, panel(scene, W / 2, H / 2, 640, 320, COLORS.panel), text(scene, W / 2, H / 2 - 80, t('duo.update'), 44, TXT.gold, true),
    text(scene, W / 2, H / 2 - 16, t('duo.updateSub'), 24, TXT.soft),
    button(scene, W / 2, H / 2 + 80, t('duo.reload'), () => location.reload(), { w: 280, h: 84, size: 36, fill: COLORS.lettuce })]);
  return c;
}
