import Phaser from 'phaser';
import { t } from '../i18n';
import { button, COLORS, panel, text, TXT } from './ui';

type Pt = { x: number; y: number };

export interface TutShow {
  title: string;
  text: string;
  at: Pt;
  /** Drag destination: the hand slides from `at` to here. */
  to?: Pt;
  /** Food is cooking: the hand rests, nothing to do yet. */
  waiting: boolean;
  /** Information step: shows a "Got it" button. */
  info: boolean;
  bubbleX: number;
  bubbleW: number;
}

const HAND = 'tut_hand';
/** Fingertip position inside the hand texture. */
const TIP = { x: 30, y: 4 };

/** Cartoon pointing glove, drawn once into a texture (original art). */
function ensureHand(scene: Phaser.Scene): void {
  if (scene.textures.exists(HAND)) return;
  const g = scene.make.graphics({ x: 0, y: 0 }, false);
  const ink = COLORS.ink;
  const outline = (draw: (pad: number) => void) => { g.fillStyle(ink, 1); draw(4); g.fillStyle(0xffffff, 1); draw(0); };
  outline((p) => g.fillRoundedRect(20 - p, 2 - p, 22 + 2 * p, 58 + 2 * p, 11 + p)); // index finger
  outline((p) => g.fillRoundedRect(8 - p, 40 - p, 62 + 2 * p, 52 + 2 * p, 18 + p)); // palm
  outline((p) => g.fillEllipse(10, 66, 22 + 2 * p, 34 + 2 * p)); // thumb
  g.fillStyle(0xffffff, 1).fillRoundedRect(24, 30, 14, 30, 6); // join finger and palm
  g.fillStyle(0xf1e8ff, 1).fillRoundedRect(14, 80, 52, 10, 5); // cuff shade
  g.lineStyle(3, ink, 0.55);
  g.lineBetween(44, 52, 44, 66).lineBetween(56, 52, 56, 66); // folded fingers
  g.fillStyle(COLORS.tomato, 1).fillRoundedRect(10, 88, 58, 12, 6); // cuff
  g.generateTexture(HAND, 80, 104);
  g.destroy();
}

/**
 * The tutorial's on-screen parts: a bubble with the instruction and a hand showing what to tap or drag.
 * Taps go through to the kitchen; only the bubble's buttons are interactive.
 */
export class TutorialView {
  private hand: Phaser.GameObjects.Image;
  private ring: Phaser.GameObjects.Graphics;
  private bubble: Phaser.GameObjects.Container | null = null;
  private key = '';
  private anim: { stop(): unknown }[] = [];
  private gen = 0;
  private ripple: Phaser.Time.TimerEvent | null = null;

  constructor(private scene: Phaser.Scene, private onSkip: () => void, private onNext: () => void) {
    ensureHand(scene);
    this.ring = scene.add.graphics().setDepth(158);
    this.hand = scene.add.image(0, 0, HAND).setOrigin(TIP.x / 80, TIP.y / 104).setDepth(160).setVisible(false);
  }

  show(s: TutShow): void {
    const key = JSON.stringify(s);
    if (key === this.key) return;
    const textChanged = !this.key || JSON.parse(this.key).text !== s.text || JSON.parse(this.key).info !== s.info;
    this.key = key;
    if (textChanged) this.drawBubble(s.title, s.text, s.bubbleX, s.bubbleW, s.info ? [t('tut.next'), this.onNext] : null);
    this.point(s);
  }

  /** Tutorial finished: praise and a button to start the real round. */
  showDone(onGo: () => void): void {
    this.key = 'done';
    this.stopAnim();
    this.hand.setVisible(false);
    this.drawBubble(t('tut.doneTitle'), t('tut.doneBody'), 830, 640, [t('game.letsGo'), onGo], false);
  }

  /** Nothing to point at for a moment (between dishes). */
  hide(): void {
    this.stopAnim();
    this.hand.setVisible(false);
    this.bubble?.destroy();
    this.bubble = null;
    this.key = '';
  }

  destroy(): void {
    this.stopAnim();
    this.hand.destroy();
    this.ring.destroy();
    this.bubble?.destroy();
    this.bubble = null;
  }

  /** The player touched something else: wiggle the hand towards the right place. */
  nudge(): void {
    if (!this.hand.visible) return;
    this.scene.tweens.add({ targets: this.hand, angle: { from: -8, to: 8 }, duration: 70, yoyo: true, repeat: 2, onComplete: () => this.hand.setAngle(this.hand.flipY ? 14 : -14) });
  }

  private drawBubble(title: string, body: string, x: number, w: number, action: [string, () => void] | null, skip = true): void {
    this.bubble?.destroy();
    const head = text(this.scene, 0, 0, title, 32, TXT.pink, true).setOrigin(0.5, 0);
    const msg = text(this.scene, 0, 0, body, 26, TXT.main).setOrigin(0.5, 0).setAlign('center').setWordWrapWidth(w - 50);
    const btnH = 64;
    const rows = action || skip ? btnH + 18 : 0;
    const h = 26 + head.height + 4 + msg.height + 14 + rows;
    const top = 82;
    const parts: Phaser.GameObjects.GameObject[] = [panel(this.scene, 0, h / 2, w, h, COLORS.nightDeep)];
    head.setY(18);
    msg.setY(18 + head.height + 4);
    parts.push(head, msg);
    const by = h - btnH / 2 - 16;
    if (action) parts.push(button(this.scene, skip ? w / 2 - 130 : 0, by, action[0], action[1], { w: 210, h: btnH, size: 28, fill: COLORS.lettuce }));
    if (skip) {
      const sx = action ? -w / 2 + 110 : 0;
      const sk = text(this.scene, sx, by - 4, t('tut.skip'), 24, TXT.soft).setInteractive({ useHandCursor: true });
      sk.on('pointerup', () => this.onSkip());
      parts.push(sk);
    }
    this.bubble = this.scene.add.container(x, top, parts).setDepth(155);
    this.bubble.setScale(0.9).setAlpha(0);
    this.scene.tweens.add({ targets: this.bubble, scale: 1, alpha: 1, duration: 180, ease: 'Back.Out' });
  }

  private stopAnim(): void {
    for (const a of this.anim) a.stop();
    this.anim = [];
    this.ripple?.remove(false);
    this.ripple = null;
    this.ring.clear();
    this.gen++;
    this.scene.tweens.killTweensOf(this.hand);
  }

  private point(s: TutShow): void {
    this.stopAnim();
    // the bottom row is near the screen edge: point down at it from above instead
    const down = s.at.y > 560;
    const dy = down ? -1 : 1;
    const h = this.hand.setVisible(true).setFlipY(down).setOrigin(TIP.x / 80, down ? 1 - TIP.y / 104 : TIP.y / 104);
    h.setAngle(down ? 14 : -14).setScale(1).setPosition(s.at.x + 6, s.at.y + 10 * dy);
    if (s.waiting) {
      // nothing to press yet: rest the hand and let it breathe
      h.setAlpha(0.45);
      this.anim.push(this.scene.tweens.add({ targets: h, scale: 0.92, duration: 700, yoyo: true, repeat: -1, ease: 'Sine.InOut' }));
      return;
    }
    h.setAlpha(1);
    if (s.to) {
      const to = s.to;
      this.anim.push(this.scene.tweens.chain({
        targets: h,
        loop: -1,
        tweens: [
          { x: s.at.x + 6, y: s.at.y + 10 * dy, alpha: 1, scale: 1, duration: 1 },
          { scale: 0.85, duration: 160 },
          { x: to.x + 6, y: to.y + 10 * dy, duration: 900, ease: 'Sine.InOut' },
          { scale: 1, alpha: 0, duration: 260, delay: 120 },
          { alpha: 0, duration: 260 },
        ],
      }));
      return;
    }
    this.anim.push(this.scene.tweens.add({ targets: h, x: s.at.x + 14, y: s.at.y + 24 * dy, duration: 420, yoyo: true, repeat: -1, ease: 'Sine.InOut' }));
    const gen = this.gen;
    const pulse = (): void => {
      const ring = this.ring;
      this.scene.tweens.addCounter({
        from: 18, to: 60, duration: 600,
        onUpdate: (tw) => {
          if (gen !== this.gen) return;
          const r = tw.getValue() ?? 0;
          ring.clear().lineStyle(5, 0xffffff, 1 - (r - 18) / 42).strokeCircle(s.at.x, s.at.y, r);
        },
        onComplete: () => { if (gen === this.gen) ring.clear(); },
      });
    };
    pulse();
    this.ripple = this.scene.time.addEvent({ delay: 900, loop: true, callback: pulse });
  }
}
