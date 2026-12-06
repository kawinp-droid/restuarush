import Phaser from 'phaser';
import { centerView, edges, FULL } from '../view/screen';
import { playMusic } from '../music';
import { sfx } from '../audio';
import { claimReward, dayKey, refreshDaily, type Mission } from '../core/missions';
import { highestUnlockedLevel } from '../core/save';
import type { MenuId, OrderItem } from '../core/types';
import { getSave, updateSave } from '../saveStore';
import { fit } from '../view/art';
import { itemIcon } from '../view/items';
import { W } from '../view/layout';
import { bar, burst, button, COLORS, panel, text, TXT } from '../view/ui';
import { coinBadge } from './MenuScene';
import { t, type TextKey } from '../i18n';

const FOOD_ITEM: Record<MenuId, OrderItem> = {
  burger: { kind: 'burger', toppings: ['lettuce', 'tomato'] }, fries: { kind: 'fries' }, soda: { kind: 'soda' },
  pizza: { kind: 'pizza', toppings: ['pepperoni'] }, icecream: { kind: 'icecream', scoops: 2 }, chicken: { kind: 'chicken' },
};
const OTHER_ICON = { customers: 'customer_2_happy', coins: 'coin', rounds: 'star_on' } as const;

/** Today's three missions, each with its progress and a claim button once done. */
export class MissionsScene extends Phaser.Scene {
  constructor() {
    super('Missions');
  }

  create(): void {
    playMusic('menu');
    centerView(this);
    // a new day brings new missions
    const save = updateSave((d) => ({ ...d, daily: refreshDaily(d.daily, dayKey(new Date()), highestUnlockedLevel(d)) }));
    const L = edges(this).left;
    const bg = this.add.graphics();
    bg.fillGradientStyle(0x3d2c74, 0x3d2c74, COLORS.nightDeep, COLORS.nightDeep, 1).fillRect(FULL.x, FULL.y, FULL.w, FULL.h);
    bg.fillStyle(COLORS.nightDeep, 1).fillRect(FULL.x, FULL.y, FULL.w, 100 - FULL.y);
    bg.fillStyle(COLORS.mustard, 1).fillRect(FULL.x, 98, FULL.w, 3);
    text(this, L + 180, 52, t('missions.title'), 44, '#ffffff', true).setOrigin(0, 0.5);
    button(this, L + 90, 50, t('common.back'), () => this.scene.start('Menu'), { w: 130, h: 70, size: 30, fill: 0xffffff });
    coinBadge(this, save.coins);

    save.daily!.missions.forEach((m, i) => this.card(m, i, 206 + i * 158));
    text(this, W / 2, 672, t('missions.note'), 24, TXT.soft);
  }

  private card(m: Mission, i: number, y: number): void {
    const cx = W / 2;
    const done = m.progress >= m.target;
    panel(this, cx, y, 1000, 136, m.claimed ? COLORS.nightDeep : COLORS.panel);
    const ix = cx - 420;
    if (m.kind in FOOD_ITEM) {
      const icon = itemIcon(this, FOOD_ITEM[m.kind as MenuId], 84);
      icon.setPosition(ix, y);
    } else {
      fit(this.add.image(ix, y, OTHER_ICON[m.kind as keyof typeof OTHER_ICON]), 92, 92);
    }
    text(this, cx - 350, y - 30, t(`missions.${m.kind}` as TextKey, { n: m.target }), 34, m.claimed ? TXT.soft : TXT.main, true).setOrigin(0, 0.5);
    const g = this.add.graphics();
    bar(g, cx - 110, y + 30, 480, 22, m.progress / m.target, done ? COLORS.lettuce : COLORS.mustard);
    text(this, cx + 180, y + 30, `${m.progress}/${m.target}`, 28, done ? TXT.good : TXT.main, true);

    this.add.image(cx + 236, y, 'coin').setDisplaySize(44, 44);
    text(this, cx + 288, y, `+${m.reward}`, 30, TXT.gold, true);
    const label = t(m.claimed ? 'missions.claimed' : 'missions.claim');
    const claim = button(this, cx + 412, y, label, () => this.claim(i, claim), { w: 140, h: 76, size: 30, fill: COLORS.lettuce, disabled: !done || m.claimed });
    if (done && !m.claimed) this.tweens.add({ targets: claim, scale: 1.06, duration: 500, yoyo: true, repeat: -1, ease: 'Sine.InOut' });
  }

  private claim(i: number, at: Phaser.GameObjects.Container): void {
    const d = getSave().daily;
    const got = d && claimReward(d, i);
    if (!got) return;
    updateSave((s) => ({ ...s, daily: got.daily, coins: s.coins + got.coins }));
    sfx('coin');
    burst(this, at.x, at.y, 18);
    this.time.delayedCall(250, () => this.scene.restart());
  }
}
