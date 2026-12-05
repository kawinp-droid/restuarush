import Phaser from 'phaser';
import { centerView, edges } from '../view/screen';
import { playMusic, setMusicMuted } from '../music';
import { setMuted } from '../audio';
import { askShopName } from '../install/nameDialog';
import { syncShop } from '../net/ranking';
import { getSave, updateSave } from '../saveStore';
import { burgerStack } from '../view/items';
import { button, COLORS, INK, nightBg, text, TXT } from '../view/ui';

export class MenuScene extends Phaser.Scene {
  constructor() {
    super('Menu');
  }

  create(): void {
    centerView(this);
    const save = getSave();
    setMuted(save.muted);
    setMusicMuted(save.musicMuted);
    playMusic('menu');
    nightBg(this, 360);

    coinBadge(this, save.coins);
    const nameLabel = shopNameBadge(this, save.shopName, () => this.rename(nameLabel));
    if (save.shopName === null) this.rename(nameLabel);

    const burger = burgerStack(this, 230, { bun: true, patty: true, toppings: ['lettuce', 'tomato', 'onion'] });
    burger.setPosition(330, 520);
    this.tweens.add({ targets: burger, y: 500, duration: 900, yoyo: true, repeat: -1, ease: 'Sine.InOut' });
    const title = text(this, 850, 130, 'Restuarush', 92, TXT.pink, true).setStroke(INK, 14);
    title.setShadow(0, 8, '#000000', 0, true, true);
    this.tweens.add({ targets: title, scale: 1.04, duration: 1100, yoyo: true, repeat: -1, ease: 'Sine.InOut' });
    text(this, 850, 208, 'ร้านเบอร์เกอร์แข่งกับเวลา', 34, TXT.soft);

    button(this, 850, 306, 'Challenge', () => this.scene.start('LevelMap'), { w: 420, h: 96, size: 46 });
    button(this, 850, 420, 'เปิดร้าน', () => this.scene.start('Game', { mode: 'endless' }), { w: 420, h: 96, size: 46, fill: COLORS.lettuce });
    button(this, 745, 532, 'อัพเกรด', () => this.scene.start('Shop', { from: 'Menu' }), { w: 205, h: 84, size: 34, fill: COLORS.mustard });
    button(this, 955, 532, 'Ranking', () => this.scene.start('Ranking'), { w: 205, h: 84, size: 34, fill: COLORS.sky });
    const sound = button(this, 745, 636, save.muted ? 'เสียง: ปิด' : 'เสียง: เปิด', () => {
      const s = updateSave((d) => ({ ...d, muted: !d.muted }));
      setMuted(s.muted);
      (sound.getData('label') as Phaser.GameObjects.Text).setText(s.muted ? 'เสียง: ปิด' : 'เสียง: เปิด');
    }, { w: 205, h: 68, size: 28, fill: 0xffffff });
    const music = button(this, 955, 636, save.musicMuted ? 'เพลง: ปิด' : 'เพลง: เปิด', () => {
      const s = updateSave((d) => ({ ...d, musicMuted: !d.musicMuted }));
      setMusicMuted(s.musicMuted);
      (music.getData('label') as Phaser.GameObjects.Text).setText(s.musicMuted ? 'เพลง: ปิด' : 'เพลง: เปิด');
    }, { w: 205, h: 68, size: 28, fill: 0xffffff });
  }

  private rename(label: Phaser.GameObjects.Text): void {
    void askShopName(getSave().shopName).then((name) => {
      const s = updateSave((d) => (d.shopName === name ? d : { ...d, shopName: name, syncPending: true }));
      if (label.active) label.setText(s.shopName ?? '');
      void syncShop();
    });
  }
}

/** Top-left shop name; tap to rename. */
function shopNameBadge(scene: Phaser.Scene, name: string | null, onTap: () => void): Phaser.GameObjects.Text {
  const L = edges(scene).left;
  const label = text(scene, L + 92, 55, name ?? '', 30, TXT.soft, true).setOrigin(0, 0.5).setDepth(101);
  text(scene, L + 50, 55, '✎', 34, TXT.gold, true).setDepth(101);
  const hit = scene.add.zone(L + 26, 16, 520, 78).setOrigin(0, 0).setInteractive({ useHandCursor: true });
  hit.on('pointerup', onTap);
  return label;
}

export function coinBadge(scene: Phaser.Scene, coins: number): Phaser.GameObjects.Text {
  const R = edges(scene).right;
  const g = scene.add.graphics().setDepth(100);
  g.fillStyle(COLORS.ink, 1).fillRoundedRect(R - 254, 16, 228, 78, 39);
  g.fillStyle(COLORS.panel, 1).fillRoundedRect(R - 250, 20, 220, 70, 35);
  g.lineStyle(2, COLORS.lavender, 0.6).strokeRoundedRect(R - 244, 26, 208, 58, 29);
  scene.add.image(R - 210, 55, 'coin').setDisplaySize(52, 52).setDepth(101);
  return text(scene, R - 120, 55, String(coins), 36, TXT.gold, true).setDepth(101);
}
