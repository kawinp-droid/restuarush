import Phaser from 'phaser';
import type { SaveData } from '../core/save';
import { bestLevel, totalStars } from '../net/rankingRows';
import { t } from '../i18n';
import { avatarFace } from './avatar';
import { FULL } from './screen';
import { H, W } from './layout';
import { button, COLORS, panel, text, TXT } from './ui';

/**
 * This device and the Google account hold different progress: show both and let the player keep
 * one. Nothing is overwritten until a button is pressed.
 */
export function showSavePicker(scene: Phaser.Scene, local: SaveData, cloud: SaveData, pick: (which: 'local' | 'cloud') => void): void {
  const parts: Phaser.GameObjects.GameObject[] = [];
  parts.push(scene.add.rectangle(FULL.x, FULL.y, FULL.w, FULL.h, 0x000000, 0.7).setOrigin(0).setInteractive());
  parts.push(panel(scene, W / 2, H / 2 - 22, 1000, 500));
  parts.push(text(scene, W / 2, H / 2 - 230, t('pick.title'), 44, TXT.gold, true));
  parts.push(text(scene, W / 2, H / 2 - 180, t('pick.note'), 24, TXT.soft, true));
  const card = (s: SaveData, x: number, title: string, fill: number, which: 'local' | 'cloud'): void => {
    const g = scene.add.graphics();
    g.fillStyle(COLORS.ink, 1).fillRoundedRect(x - 213, H / 2 - 143, 426, 346, 22);
    g.fillStyle(0x3a2f63, 1).fillRoundedRect(x - 210, H / 2 - 140, 420, 340, 20);
    parts.push(g);
    parts.push(text(scene, x, H / 2 - 108, title, 30, TXT.main, true));
    parts.push(avatarFace(scene, s.avatar ?? 'customer_1', x - 120, H / 2 - 10, 54, fill));
    parts.push(text(scene, x - 40, H / 2 - 50, s.shopName ?? '-', 28, TXT.main, true).setOrigin(0, 0.5));
    parts.push(text(scene, x - 40, H / 2 - 10, t('pick.stars', { n: totalStars(s), level: bestLevel(s) }), 26, TXT.gold, true).setOrigin(0, 0.5));
    parts.push(text(scene, x - 40, H / 2 + 30, t('pick.coins', { n: s.coins }), 26, TXT.gold, true).setOrigin(0, 0.5));
    parts.push(button(scene, x, H / 2 + 140, t('pick.keep'), () => {
      parts.forEach((p) => p.destroy());
      pick(which);
    }, { w: 300, h: 78, size: 30, fill }));
  };
  card(local, W / 2 - 230, t('pick.local'), COLORS.mustard, 'local');
  card(cloud, W / 2 + 230, t('pick.cloud'), COLORS.sky, 'cloud');
  parts.forEach((p, i) => (p as unknown as Phaser.GameObjects.Components.Depth).setDepth?.(400 + i));
}
