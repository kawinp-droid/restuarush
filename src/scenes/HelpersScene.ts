import Phaser from 'phaser';
import { centerView, edges, FULL } from '../view/screen';
import { playMusic } from '../music';
import { sfx } from '../audio';
import { HELPER_SPOTS, HELPER_WAGE, helperUnlock, hireHelper, hiredToday, type HelperSpot } from '../core/helpers';
import { dayKey } from '../core/missions';
import { highestUnlockedLevel } from '../core/save';
import { getSave, updateSave } from '../saveStore';
import { fit, RASTER } from '../view/art';
import { itemIcon } from '../view/items';
import { W } from '../view/layout';
import { burst, button, COLORS, pressPop, shade, text, TXT } from '../view/ui';
import { coinBadge } from './MenuScene';
import { t, type TextKey } from '../i18n';
import type { OrderItem } from '../core/types';

const CARD_W = 360;
const CARD_H = 470;
const CARD_Y = 430;

const ICON: Record<HelperSpot, OrderItem> = { drinks: { kind: 'soda' }, fries: { kind: 'fries' }, server: { kind: 'burger', toppings: [] } };

/** Hire a helper for today at one of the small stations. */
export class HelpersScene extends Phaser.Scene {
  constructor() {
    super('Helpers');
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
    text(this, L + 180, 52, t('helpers.title'), 44, '#ffffff', true).setOrigin(0, 0.5);
    button(this, L + 90, 50, t('common.back'), () => this.scene.start('Menu'), { w: 130, h: 70, size: 30, fill: 0xffffff });
    coinBadge(this, save.coins);
    text(this, W / 2, 140, t('helpers.note'), 24, TXT.soft, true);
    HELPER_SPOTS.forEach((spot, i) => this.card(spot, W / 2 + (i - 1) * (CARD_W + 30)));
  }

  private card(spot: HelperSpot, x: number): void {
    const save = getSave();
    const day = dayKey(new Date());
    const working = hiredToday(save.helpers, day).includes(spot);
    const locked = highestUnlockedLevel(save) < helperUnlock(spot);
    const wage = HELPER_WAGE[spot];
    const afford = save.coins >= wage;
    const fill = working ? COLORS.lettuce : COLORS.panel;
    const g = this.add.graphics();
    g.fillStyle(COLORS.ink, 1).fillRoundedRect(-CARD_W / 2 - 3, -CARD_H / 2 - 3, CARD_W + 6, CARD_H + 6, 22);
    g.fillStyle(fill, 1).fillRoundedRect(-CARD_W / 2, -CARD_H / 2, CARD_W, CARD_H, 20);
    g.lineStyle(2, shade(fill, 1.5), 1).strokeRoundedRect(-CARD_W / 2 + 4, -CARD_H / 2 + 4, CARD_W - 8, CARD_H - 8, 17);
    const top = -CARD_H / 2;
    const parts: Phaser.GameObjects.GameObject[] = [g];
    // the helper's portrait once the art is in, the station's food until then
    parts.push(RASTER[`helper_${spot}`] ? fit(this.add.image(0, top + 110, `helper_${spot}`), 180, 180) : itemIcon(this, ICON[spot], 150).setPosition(0, top + 110));
    parts.push(text(this, 0, top + 230, t(`helper.${spot}` as TextKey), 32, TXT.main, true));
    parts.push(text(this, 0, top + 290, t(`helper.${spot}.job` as TextKey), 22, working ? TXT.main : TXT.soft, true).setWordWrapWidth(CARD_W - 40).setAlign('center'));
    if (working) parts.push(text(this, 0, top + 400, t('helpers.working'), 32, TXT.main, true));
    else if (locked) parts.push(text(this, 0, top + 400, t('helpers.locked', { n: helperUnlock(spot) }), 28, TXT.soft, true));
    else {
      parts.push(this.add.image(-70, top + 400, 'coin').setDisplaySize(40, 40));
      parts.push(text(this, -40, top + 400, String(wage), 36, afford ? TXT.gold : TXT.bad, true).setOrigin(0, 0.5));
      parts.push(text(this, 34, top + 404, t('helpers.perDay'), 22, TXT.soft, true).setOrigin(0, 0.5));
    }
    const c = this.add.container(x, CARD_Y, parts).setSize(CARD_W, CARD_H);
    if (locked || (!working && !afford)) c.setAlpha(0.6);
    if (working || locked) return;
    c.setInteractive({ useHandCursor: true });
    c.on('pointerdown', () => pressPop(this, c, 0.96));
    c.on('pointerup', () => {
      const next = hireHelper(getSave(), spot, dayKey(new Date()), highestUnlockedLevel(getSave()));
      if (!next) { sfx('reject'); return; }
      updateSave(() => next);
      sfx('coin');
      burst(this, c.x, c.y, 18);
      this.time.delayedCall(200, () => this.scene.restart());
    });
  }
}
