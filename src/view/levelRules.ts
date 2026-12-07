import Phaser from 'phaser';
import { STAR_RATIOS } from '../core/config';
import { getLevelSpec } from '../core/levels';
import { bossKind, targetFor } from '../core/boss';
import { RUSH_FROM_LEVEL } from '../core/round';
import { getSave } from '../saveStore';
import { t, type TextKey } from '../i18n';
import { FULL } from './screen';
import { H, W } from './layout';
import { button, COLORS, panel, text, TXT } from './ui';

/** Name of the popup's backdrop: a scene can look it up to know the popup is open. */
export const RULES_NAME = 'levelRules';

/**
 * Before a challenge level: what each star asks for, with Start and Back.
 * Covers the scene underneath; `onStart` runs on Start, Back just closes it.
 */
export function showLevelRules(scene: Phaser.Scene, level: number, onStart: () => void): void {
  const target = targetFor(getLevelSpec(level));
  const boss = bossKind(level);
  const name = boss ? t(`boss.${boss}` as TextKey) : '';
  const best = getSave().stars[level] ?? 0;
  const two = Math.ceil(target * STAR_RATIOS[1]);
  const parts: Phaser.GameObjects.GameObject[] = [];
  const dim = scene.add.rectangle(FULL.x, FULL.y, FULL.w, FULL.h, 0x000000, 0.55).setOrigin(0).setInteractive().setName(RULES_NAME);
  parts.push(dim, panel(scene, W / 2, H / 2, 860, 560));
  parts.push(text(scene, W / 2, H / 2 - 222, boss ? t('rules.bossTitle', { n: level, name }) : t('rules.title', { n: level }), 46, boss ? TXT.gold : TXT.main, true));
  if (boss) {
    // the boss's face in the corner and what he is like, under the title
    parts.push(scene.add.image(W / 2 + 340, H / 2 - 196, `boss_${boss}_ok`).setDisplaySize(120, 120 * (scene.textures.getFrame(`boss_${boss}_ok`).height / scene.textures.getFrame(`boss_${boss}_ok`).width)));
    parts.push(text(scene, W / 2, H / 2 - 172, t(`boss.${boss}.rule` as TextKey), 24, TXT.soft, true));
  }
  const rows: [number, string][] = [
    [1, boss ? t('rules.boss.one', { name }) : t('rules.one', { n: target.toLocaleString() })],
    [2, t('rules.two', { n: two.toLocaleString() })],
    [3, t('rules.three')],
  ];
  rows.forEach(([n, line], i) => {
    const y = H / 2 - 128 + i * 88;
    for (let k = 0; k < 3; k++) {
      parts.push(scene.add.image(W / 2 - 360 + k * 38, y, k < n ? 'star_on' : 'star_off').setDisplaySize(40, 40).setAlpha(k < n ? 1 : 0.35));
    }
    const done = best >= n;
    parts.push(text(scene, W / 2 - 230, y, line, 32, done ? TXT.good : TXT.main, true).setOrigin(0, 0.5));
    if (done) parts.push(text(scene, W / 2 + 370, y, '✓', 40, TXT.good, true));
    if (n === 3 && level >= RUSH_FROM_LEVEL && !boss) parts.push(text(scene, W / 2 - 230, y + 38, t('rules.rushNote'), 22, TXT.soft).setOrigin(0, 0.5));
  });
  const close = () => parts.forEach((p) => p.destroy());
  parts.push(button(scene, W / 2 - 170, H / 2 + 196, t('common.back'), close, { w: 260, h: 88, size: 36, fill: 0xffffff }));
  parts.push(button(scene, W / 2 + 170, H / 2 + 196, t('rules.start'), () => { close(); onStart(); }, { w: 300, h: 88, size: 40, fill: COLORS.lettuce }));
  parts.forEach((p, i) => (p as unknown as Phaser.GameObjects.Components.Depth).setDepth?.(200 + i));
}
