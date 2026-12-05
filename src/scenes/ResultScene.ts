import Phaser from 'phaser';
import { text } from '../view/ui';

export class ResultScene extends Phaser.Scene {
  constructor() {
    super('Result');
  }

  create(data: { level: number; coins: number; stars: number }): void {
    text(this, 360, 640, `ด่าน ${data.level}: ${data.coins} เหรียญ, ${data.stars} ดาว`, 40);
  }
}
