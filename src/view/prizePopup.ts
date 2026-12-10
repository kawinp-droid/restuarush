import Phaser from 'phaser';
import { sfx } from '../audio';
import { CONTEST_PRIZE } from '../core/contest/config';
import { claimPastPrizes, pastPrizes } from '../core/contest/progress';
import { getSave, updateSave } from '../saveStore';
import { t, type TextKey } from '../i18n';
import { FULL } from './screen';
import { H, W } from './layout';
import { burst, button, COLORS, panel, text, TXT } from './ui';

const tx = (k: string, vars?: Record<string, string | number>) => t(k as TextKey, vars);
const n = (v: number): string => v.toLocaleString('en-US');

/**
 * v0.7.5: champions from before the prize money get their first prize once, on the home screen.
 * Returns false when nothing is due; `onClaim` gets the new coin total.
 */
export function showPastPrize(scene: Phaser.Scene, onClaim: (coins: number) => void): boolean {
  const due = pastPrizes(getSave().contest);
  if (due.length === 0) return false;
  const total = due.reduce((s, p) => s + p.coins, 0);
  const parts: Phaser.GameObjects.GameObject[] = [];
  parts.push(scene.add.rectangle(FULL.x, FULL.y, FULL.w, FULL.h, 0x000000, 0.6).setOrigin(0).setInteractive());
  parts.push(panel(scene, W / 2, H / 2, 820, 480));
  parts.push(text(scene, W / 2, H / 2 - 180, tx('contest.pastPrize.title'), 48, TXT.gold, true).setStroke('#2a1430', 8));
  due.forEach((p, i) => {
    const y = H / 2 - 90 + i * 70;
    parts.push(text(scene, W / 2 - 60, y, tx(p.mode === 'allStar' ? 'contest.as.champion' : 'contest.champion'), 30, '#ffffff', true).setOrigin(1, 0.5));
    parts.push(scene.add.image(W / 2 - 10, y, 'coin').setDisplaySize(44, 44));
    parts.push(text(scene, W / 2 + 20, y, `+${n(p.coins)}`, 38, TXT.gold, true).setOrigin(0, 0.5).setStroke('#2a1430', 7));
  });
  parts.push(text(scene, W / 2, H / 2 + 80, tx('contest.pastPrize.note', { normal: n(CONTEST_PRIZE.normal.again), allStar: n(CONTEST_PRIZE.allStar.again) }), 22, TXT.soft, true)
    .setWordWrapWidth(740).setAlign('center'));
  parts.push(button(scene, W / 2, H / 2 + 170, t('checkin.claim', { n: n(total) }), () => {
    parts.forEach((p) => p.destroy());
    const s = updateSave((sv) => claimPastPrizes(sv));
    sfx('coin');
    burst(scene, W / 2, H / 2, 30);
    onClaim(s.coins);
  }, { w: 420, h: 88, size: 34, fill: COLORS.lettuce }));
  parts.forEach((p, i) => (p as unknown as Phaser.GameObjects.Components.Depth).setDepth?.(300 + i));
  return true;
}
