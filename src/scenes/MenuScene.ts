import Phaser from 'phaser';
import { setMuted } from '../audio';
import { getSave, updateSave } from '../saveStore';
import { burgerStack } from '../view/items';
import { W } from '../view/layout';
import { button, COLORS, INK, nightBg, text, TXT } from '../view/ui';

export class MenuScene extends Phaser.Scene {
  constructor() {
    super('Menu');
  }

  create(): void {
    const save = getSave();
    setMuted(save.muted);
    nightBg(this, 450);

    coinBadge(this, save.coins);

    const burger = burgerStack(this, 260, { bun: true, patty: true, toppings: ['lettuce', 'tomato', 'onion'] });
    burger.setPosition(W / 2, 470);
    this.tweens.add({ targets: burger, y: 450, duration: 900, yoyo: true, repeat: -1, ease: 'Sine.InOut' });
    const title = text(this, W / 2, 570, 'Restuarush', 100, TXT.pink, true).setStroke(INK, 14);
    title.setShadow(0, 8, '#000000', 0, true, true);
    this.tweens.add({ targets: title, scale: 1.04, duration: 1100, yoyo: true, repeat: -1, ease: 'Sine.InOut' });
    text(this, W / 2, 660, 'ร้านเบอร์เกอร์แข่งกับเวลา', 38, TXT.soft);

    button(this, W / 2, 800, 'เล่น', () => this.scene.start('LevelMap'), { w: 380, h: 120, size: 56 });
    button(this, W / 2, 950, 'อัพเกรด', () => this.scene.start('Shop', { from: 'Menu' }), { w: 380, fill: COLORS.mustard });
    const sound = button(this, W / 2, 1080, save.muted ? 'เสียง: ปิด' : 'เสียง: เปิด', () => {
      const s = updateSave((d) => ({ ...d, muted: !d.muted }));
      setMuted(s.muted);
      (sound.getData('label') as Phaser.GameObjects.Text).setText(s.muted ? 'เสียง: ปิด' : 'เสียง: เปิด');
    }, { w: 380, h: 84, size: 34, fill: 0xffffff });
  }
}

export function coinBadge(scene: Phaser.Scene, coins: number): Phaser.GameObjects.Text {
  const g = scene.add.graphics().setDepth(100);
  g.fillStyle(COLORS.ink, 1).fillRoundedRect(W - 254, 16, 228, 78, 39);
  g.fillStyle(COLORS.panel, 1).fillRoundedRect(W - 250, 20, 220, 70, 35);
  g.lineStyle(2, COLORS.lavender, 0.6).strokeRoundedRect(W - 244, 26, 208, 58, 29);
  scene.add.image(W - 210, 55, 'coin').setDisplaySize(52, 52).setDepth(101);
  return text(scene, W - 120, 55, String(coins), 36, TXT.gold, true).setDepth(101);
}
