import Phaser from 'phaser';
import { setMuted } from '../audio';
import { getSave, updateSave } from '../saveStore';
import { burgerStack } from '../view/items';
import { H, W } from '../view/layout';
import { button, COLORS, text } from '../view/ui';

export class MenuScene extends Phaser.Scene {
  constructor() {
    super('Menu');
  }

  create(): void {
    const save = getSave();
    setMuted(save.muted);
    const g = this.add.graphics();
    g.fillStyle(0xffe2b0, 1);
    for (let x = 0; x < W; x += 80) g.fillRect(x, 0, 40, H);

    coinBadge(this, save.coins);

    const burger = burgerStack(this, 260, { bun: true, patty: true, toppings: ['lettuce', 'tomato', 'onion'] });
    burger.setPosition(W / 2, 470);
    this.tweens.add({ targets: burger, y: 450, duration: 900, yoyo: true, repeat: -1, ease: 'Sine.InOut' });
    text(this, W / 2, 560, 'Restuarush', 100, '#e94f37', true).setStroke('#3b2414', 10);
    text(this, W / 2, 650, 'ร้านเบอร์เกอร์แข่งกับเวลา', 38);

    button(this, W / 2, 800, 'เล่น', () => this.scene.start('LevelMap'), { w: 380, h: 120, size: 56 });
    button(this, W / 2, 950, 'อัพเกรด', () => this.scene.start('Shop', { from: 'Menu' }), { w: 380, fill: COLORS.mustard, color: '#3b2414' });
    const sound = button(this, W / 2, 1080, save.muted ? 'เสียง: ปิด' : 'เสียง: เปิด', () => {
      const s = updateSave((d) => ({ ...d, muted: !d.muted }));
      setMuted(s.muted);
      (sound.getData('label') as Phaser.GameObjects.Text).setText(s.muted ? 'เสียง: ปิด' : 'เสียง: เปิด');
    }, { w: 380, h: 84, size: 34, fill: 0xffffff, color: '#3b2414' });
  }
}

export function coinBadge(scene: Phaser.Scene, coins: number): Phaser.GameObjects.Text {
  const g = scene.add.graphics().setDepth(100);
  g.fillStyle(COLORS.ink, 1).fillRoundedRect(W - 250, 26, 220, 70, 35);
  g.fillStyle(0xffffff, 1).fillRoundedRect(W - 250, 20, 220, 70, 35);
  g.lineStyle(4, COLORS.ink, 1).strokeRoundedRect(W - 250, 20, 220, 70, 35);
  scene.add.image(W - 210, 55, 'coin').setDisplaySize(50, 50).setDepth(101);
  return text(scene, W - 120, 55, String(coins), 36, '#3b2414', true).setDepth(101);
}
