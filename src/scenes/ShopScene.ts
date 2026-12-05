import Phaser from 'phaser';
import { buyUpgrade, highestUnlockedLevel } from '../core/save';
import { isUpgradeVisible, UPGRADES, upgradeCost, type UpgradeId } from '../core/upgrades';
import { sfx } from '../audio';
import { getSave, updateSave } from '../saveStore';
import { H, W } from '../view/layout';
import { button, COLORS, setButtonEnabled, text } from '../view/ui';
import { coinBadge } from './MenuScene';

const ICON: Record<UpgradeId, string> = {
  grillSpeed: 'grill_slot', grillSlots: 'grill_slot', grillBurn: 'patty_cooked', fryerSpeed: 'fryer', fryerPortions: 'fries',
  decor: 'customer_3', sign: 'star_on', sodaSpeed: 'soda_machine', ovenSpeed: 'oven', counter: 'customer_1',
};

export interface ShopData { from: 'Menu' | 'Result'; level?: number }

export class ShopScene extends Phaser.Scene {
  private from: ShopData = { from: 'Menu' };

  constructor() {
    super('Shop');
  }

  init(data: ShopData): void {
    this.from = data?.from ? data : { from: 'Menu' };
  }

  create(): void {
    this.children.removeAll(true);
    const save = getSave();
    const g = this.add.graphics();
    g.fillGradientStyle(0x3d2c74, 0x3d2c74, COLORS.nightDeep, COLORS.nightDeep, 1).fillRect(0, 0, W, H);
    g.fillStyle(COLORS.nightDeep, 0.95).fillRect(0, 0, W, 120);
    g.fillStyle(COLORS.ink, 1).fillRect(0, 118, W, 6);
    g.fillStyle(COLORS.mustard, 1).fillRect(0, 118, W, 3);
    text(this, 180, 60, 'อัพเกรดร้าน', 44, '#ffffff', true).setOrigin(0, 0.5);
    button(this, 90, 60, 'กลับ', () => this.back(), { w: 130, h: 70, size: 30, fill: 0xffffff });
    coinBadge(this, save.coins);

    const top = highestUnlockedLevel(save);
    const visible = UPGRADES.filter((u) => isUpgradeVisible(u, top));
    const rowH = Math.min(108, (H - 160) / Math.max(visible.length, 1));
    visible.forEach((u, i) => {
      const y = 150 + rowH * i + rowH / 2;
      const lvl = save.upgrades[u.id] ?? 0;
      const cost = upgradeCost(u, lvl);
      const rg = this.add.graphics();
      rg.fillStyle(COLORS.ink, 1).fillRoundedRect(17, y - rowH / 2 + 3, W - 34, rowH - 6, 22);
      rg.fillStyle(COLORS.panel, 1).fillRoundedRect(20, y - rowH / 2 + 6, W - 40, rowH - 12, 20);
      rg.fillStyle(0x4a3d88, 1).fillRoundedRect(30, y - rowH / 2 + 14, 92, rowH - 28, 16);
      const icon = this.add.image(76, y, ICON[u.id]);
      icon.setScale(64 / Math.max(icon.width, icon.height));
      text(this, 130, y - 16, u.nameTh, 30, '#ffffff', true).setOrigin(0, 0.5);
      text(this, 130, y + 20, `${u.descTh} · ระดับ ${lvl}/${u.maxLevel}`, 22, '#c9bdf0').setOrigin(0, 0.5);
      if (cost === null) {
        text(this, W - 120, y, 'เต็มแล้ว', 28, '#5ee07a', true);
        return;
      }
      const b = button(this, W - 120, y, `${cost}`, () => {
        const next = buyUpgrade(getSave(), u.id);
        if (!next) { sfx('reject'); return; }
        updateSave(() => next);
        sfx('coin');
        this.create();
      }, { w: 160, h: Math.min(76, rowH - 26), size: 30, fill: COLORS.lettuce });
      const label = b.getData('label') as Phaser.GameObjects.Text;
      label.setX(14);
      b.add(this.add.image(-44, 0, 'coin').setDisplaySize(36, 36));
      setButtonEnabled(b, save.coins >= cost, COLORS.lettuce);
    });
  }

  private back(): void {
    if (this.from.from === 'Result' && this.from.level) this.scene.start('LevelMap');
    else this.scene.start('Menu');
  }
}
