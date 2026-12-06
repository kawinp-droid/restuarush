import Phaser from 'phaser';
import { centerView, edges, FULL } from '../view/screen';
import { playMusic } from '../music';
import { FRIEND_REWARDS, FRIEND_STEPS, FRIEND_TIP_STEP, friendLevel, REGULARS } from '../core/regulars';
import { getSave } from '../saveStore';
import { fit } from '../view/art';
import { itemIcon } from '../view/items';
import { W } from '../view/layout';
import { button, COLORS, shade, text, TXT } from '../view/ui';
import { coinBadge } from './MenuScene';
import { t, type TextKey } from '../i18n';
import type { MenuId, OrderItem } from '../core/types';

const CARD_W = 290;
const CARD_H = 540;
const CARD_Y = 412;
const PINK = 0xff5fa2;

const favItem = (kind: MenuId): OrderItem => (kind === 'pizza' ? { kind, topping: null } : kind === 'burger' ? { kind, toppings: [] } : kind === 'icecream' ? { kind, scoops: 2 } : { kind });

/** The four regulars: how close you are, what they love and what the next heart pays. */
export class FriendsScene extends Phaser.Scene {
  constructor() {
    super('Friends');
  }

  create(): void {
    playMusic('menu');
    centerView(this);
    const save = getSave();
    const L = edges(this).left;
    const bg = this.add.graphics();
    bg.fillGradientStyle(0x3d2c74, 0x3d2c74, COLORS.nightDeep, COLORS.nightDeep, 1).fillRect(FULL.x, FULL.y, FULL.w, FULL.h);
    bg.fillStyle(COLORS.nightDeep, 1).fillRect(FULL.x, FULL.y, FULL.w, 100 - FULL.y);
    bg.fillStyle(COLORS.mustard, 1).fillRect(FULL.x, 98, FULL.w, 3);
    text(this, L + 180, 52, t('friends.title'), 44, '#ffffff', true).setOrigin(0, 0.5);
    button(this, L + 90, 50, t('common.back'), () => this.scene.start('Menu'), { w: 130, h: 70, size: 30, fill: 0xffffff });
    coinBadge(this, save.coins);

    REGULARS.forEach((r, i) => {
      const x = W / 2 + (i - 1.5) * (CARD_W + 24);
      const points = save.friends[r.id] ?? 0;
      const level = friendLevel(points);
      const met = points > 0;
      const g = this.add.graphics();
      g.fillStyle(COLORS.ink, 1).fillRoundedRect(x - CARD_W / 2 - 3, CARD_Y - CARD_H / 2 - 3, CARD_W + 6, CARD_H + 6, 22);
      g.fillStyle(COLORS.panel, 1).fillRoundedRect(x - CARD_W / 2, CARD_Y - CARD_H / 2, CARD_W, CARD_H, 20);
      g.lineStyle(2, shade(COLORS.panel, 1.5), 1).strokeRoundedRect(x - CARD_W / 2 + 4, CARD_Y - CARD_H / 2 + 4, CARD_W - 8, CARD_H - 8, 17);
      const top = CARD_Y - CARD_H / 2;
      const face = fit(this.add.image(x, top + 118, `${r.art}_${met ? 'happy' : 'ok'}`), 210, 210);
      if (!met) face.setTint(0x6a6090);
      text(this, x, top + 250, t(`regular.${r.id}` as TextKey), 30, TXT.main, true);
      // hearts: one per friendship level
      for (let h = 0; h < 3; h++) {
        text(this, x + (h - 1) * 50, top + 300, h < level ? '♥' : '♡', 44, h < level ? '#ff5fa2' : '#7d73a8', true);
      }
      if (r.favorite) {
        text(this, x - 30, top + 368, t('friends.fav'), 26, TXT.soft, true).setOrigin(1, 0.5);
        this.add.existing(itemIcon(this, favItem(r.favorite), 64).setPosition(x + 20, top + 368));
      } else {
        text(this, x, top + 368, t('friends.delivery'), 20, TXT.soft, true).setWordWrapWidth(CARD_W - 30).setAlign('center');
      }
      const next = level < 3 ? t('friends.next', { n: FRIEND_STEPS[level] - points, coins: FRIEND_REWARDS[level] }) : t('friends.max');
      text(this, x, top + 432, met || level > 0 ? next : t('friends.notYet'), 22, level < 3 ? TXT.gold : '#ff9ccc', true);
      // progress toward the next heart
      const from = level === 0 ? 0 : FRIEND_STEPS[level - 1];
      const frac = level >= 3 ? 1 : (points - from) / (FRIEND_STEPS[level] - from);
      const bw = CARD_W - 60;
      g.fillStyle(COLORS.nightDeep, 1).fillRoundedRect(x - bw / 2, top + 456, bw, 14, 7);
      if (frac > 0) g.fillStyle(PINK, 1).fillRoundedRect(x - bw / 2, top + 456, Math.max(14, bw * frac), 14, 7);
      if (level > 0) text(this, x, top + 500, t('friends.tip', { n: Math.round(FRIEND_TIP_STEP * level * 100) }), 22, '#5ee07a', true);
    });
  }
}
