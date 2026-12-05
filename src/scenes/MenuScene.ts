import Phaser from 'phaser';
import { ASSET_KEYS } from '../assets';
import { text } from '../view/ui';

export class MenuScene extends Phaser.Scene {
  constructor() {
    super('Menu');
  }

  create(): void {
    text(this, 360, 60, 'เมนู (ชั่วคราว: แกลเลอรีภาพ)', 36);
    ASSET_KEYS.forEach((k, i) => {
      const img = this.add.image(80 + (i % 5) * 140, 180 + Math.floor(i / 5) * 140, k);
      img.setScale(110 / Math.max(img.width, img.height));
    });
  }
}
