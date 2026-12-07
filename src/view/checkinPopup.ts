import Phaser from 'phaser';
import { sfx } from '../audio';
import { CHECKIN_REWARDS, checkinStatus, claimCheckin } from '../core/checkin';
import { dayKey } from '../core/missions';
import { getSave, updateSave } from '../saveStore';
import { t } from '../i18n';
import { FULL } from './screen';
import { H, W } from './layout';
import { burst, button, COLORS, panel, text, TXT } from './ui';

const TILE_W = 118;
const TILE_GAP = 12;

/**
 * The daily check-in: a week of rewards, today's lit up, one button to take it. Shown on the
 * home screen when today's reward is still there; `onClaim` gets the new coin total.
 */
export function showCheckin(scene: Phaser.Scene, onClaim: (coins: number) => void): boolean {
  const today = dayKey(new Date());
  const st = checkinStatus(getSave().checkin, today);
  if (!st.canClaim) return false;
  const parts: Phaser.GameObjects.GameObject[] = [];
  const dim = scene.add.rectangle(FULL.x, FULL.y, FULL.w, FULL.h, 0x000000, 0.6).setOrigin(0).setInteractive();
  parts.push(dim, panel(scene, W / 2, H / 2, 1040, 480));
  parts.push(text(scene, W / 2, H / 2 - 186, t('checkin.title'), 48, TXT.gold, true));
  parts.push(text(scene, W / 2, H / 2 - 134, t('checkin.note'), 24, TXT.soft, true));
  const x0 = W / 2 - (3 * (TILE_W + TILE_GAP));
  CHECKIN_REWARDS.forEach((coins, i) => {
    const day = i + 1;
    const x = x0 + i * (TILE_W + TILE_GAP), y = H / 2 + 6;
    const done = day < st.day, now = day === st.day;
    const g = scene.add.graphics({ x, y });
    const h = day === 7 ? 190 : 170;
    g.fillStyle(COLORS.ink, 1).fillRoundedRect(-TILE_W / 2 - 3, -h / 2 - 3, TILE_W + 6, h + 6, 20);
    g.fillStyle(now ? COLORS.mustard : done ? COLORS.lettuce : 0x3a2f63, 1).fillRoundedRect(-TILE_W / 2, -h / 2, TILE_W, h, 18);
    const tile = scene.add.container(0, 0, [g,
      text(scene, x, y - h / 2 + 26, t('checkin.day', { n: day }), 24, now ? '#2a1430' : TXT.main, true),
      scene.add.image(x, y + 4, 'coin').setDisplaySize(day === 7 ? 70 : 54, day === 7 ? 70 : 54),
      text(scene, x, y + h / 2 - 30, String(coins), 30, now ? '#2a1430' : TXT.gold, true),
    ]);
    if (done) tile.add(text(scene, x + TILE_W / 2 - 18, y - h / 2 + 18, '✓', 34, '#ffffff', true).setStroke('#2a1430', 6));
    if (now) scene.tweens.add({ targets: g, scale: 1.06, duration: 500, yoyo: true, repeat: -1, ease: 'Sine.InOut' });
    parts.push(tile);
  });
  const close = () => parts.forEach((p) => p.destroy());
  parts.push(button(scene, W / 2, H / 2 + 180, t('checkin.claim', { n: CHECKIN_REWARDS[st.day - 1] }), () => {
    const next = claimCheckin(getSave(), today);
    close();
    if (!next) return;
    const s = updateSave(() => next);
    sfx('coin');
    burst(scene, W / 2, H / 2, 30);
    onClaim(s.coins);
  }, { w: 380, h: 88, size: 36, fill: COLORS.lettuce }));
  parts.forEach((p, i) => (p as unknown as Phaser.GameObjects.Components.Depth).setDepth?.(300 + i));
  return true;
}
