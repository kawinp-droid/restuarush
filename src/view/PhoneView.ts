import Phaser from 'phaser';
import { sfx } from '../audio';
import { t } from '../i18n';
import { fit } from './art';
import { COLORS, text } from './ui';

const PW = 132, PH = 196;

/**
 * The shop phone ringing with a delivery order, low in the left corner: it shakes and rings until
 * tapped (the ticket then goes up) or until it rings out. A bar under the screen shows the time left.
 */
export class PhoneView {
  readonly box: Phaser.GameObjects.Container;
  private bar: Phaser.GameObjects.Graphics;
  private ringTimer: Phaser.Time.TimerEvent;
  private done = false;

  /** `quiet`: true while the game is paused, when the phone keeps still and silent. */
  constructor(private scene: Phaser.Scene, x: number, y: number, onAnswer: () => void, quiet: () => boolean) {
    const g = scene.add.graphics();
    g.fillStyle(0x000000, 0.3).fillRoundedRect(-PW / 2 + 5, -PH / 2 + 8, PW, PH, 22);
    g.fillStyle(COLORS.ink, 1).fillRoundedRect(-PW / 2, -PH / 2, PW, PH, 22);
    g.fillStyle(0x3b3266, 1).fillRoundedRect(-PW / 2 + 5, -PH / 2 + 5, PW - 10, PH - 10, 18);
    // screen
    g.fillStyle(0xfff4fa, 1).fillRoundedRect(-PW / 2 + 12, -PH / 2 + 22, PW - 24, PH - 44, 10);
    g.fillStyle(COLORS.ink, 1).fillRoundedRect(-14, -PH / 2 + 10, 28, 5, 2);
    const face = fit(scene.add.image(0, -42, 'regular_3_happy'), 62, 62);
    const label = text(scene, 0, 4, t('game.callFrom'), 17, '#d6336c', true).setStroke('#fff4fa', 0);
    const btn = scene.add.graphics();
    btn.fillStyle(COLORS.ink, 1).fillRoundedRect(-50, 24, 100, 38, 19);
    btn.fillStyle(0x3fbf6a, 1).fillRoundedRect(-48, 26, 96, 32, 16);
    const btnText = text(scene, 0, 41, t('game.call'), 20, '#ffffff', true);
    this.bar = scene.add.graphics();
    // sound waves either side
    const waves = scene.add.graphics();
    waves.lineStyle(5, 0xffd23f, 1);
    for (const s of [-1, 1]) for (const r of [18, 32]) {
      waves.beginPath();
      waves.arc(s * (PW / 2 + 6), -PH / 2 + 30, r, s < 0 ? Math.PI * 0.95 : -Math.PI * 0.45, s < 0 ? Math.PI * 1.45 : Math.PI * 0.05);
      waves.strokePath();
    }
    this.box = scene.add.container(x, y, [g, face, label, btn, btnText, this.bar, waves]).setSize(PW, PH).setDepth(62);
    this.box.setInteractive({ useHandCursor: true });
    this.box.on('pointerup', () => {
      if (this.done) return;
      onAnswer();
    });
    this.box.setScale(0);
    scene.tweens.add({ targets: this.box, scale: 1, duration: 260, ease: 'Back.Out' });
    scene.tweens.add({ targets: [g, face, label, btn, btnText], angle: { from: -7, to: 7 }, duration: 70, yoyo: true, repeat: -1, repeatDelay: 380 });
    scene.tweens.add({ targets: waves, alpha: { from: 1, to: 0.2 }, duration: 450, yoyo: true, repeat: -1 });
    sfx('ring');
    this.ringTimer = scene.time.addEvent({ delay: 1000, loop: true, callback: () => { if (!quiet()) sfx('ring'); } });
  }

  /** `frac`: share of the ringing time left. */
  sync(frac: number): void {
    const w = PW - 24;
    this.bar.clear();
    this.bar.fillStyle(COLORS.ink, 1).fillRoundedRect(-w / 2, PH / 2 - 17, w, 9, 4);
    this.bar.fillStyle(frac > 0.35 ? 0x5ee07a : 0xff6b7a, 1).fillRoundedRect(-w / 2, PH / 2 - 17, Math.max(6, w * frac), 9, 4);
  }

  /** Answered: a quick pop away. Rang out: it drops away greyed. */
  close(answered: boolean): void {
    if (this.done) return;
    this.done = true;
    this.ringTimer.remove();
    this.scene.tweens.killTweensOf(this.box);
    if (!answered) this.box.setAlpha(0.6);
    this.scene.tweens.add({
      targets: this.box, scale: answered ? 1.25 : 0.6, alpha: 0, y: this.box.y + (answered ? -20 : 40),
      duration: answered ? 220 : 400, onComplete: () => this.box.destroy(),
    });
  }
}
