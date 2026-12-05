import Phaser from 'phaser';

export class BootScene extends Phaser.Scene {
  constructor() {
    super('Boot');
  }

  create(): void {
    this.add.text(360, 640, 'Restuarush', { fontSize: '64px', color: '#3b2414' }).setOrigin(0.5);
  }
}
