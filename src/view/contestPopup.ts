import type Phaser from 'phaser';
import { sfx } from '../audio';
import { t, type TextKey } from '../i18n';
import { updateSave } from '../saveStore';
import { contestImage, loadContestArt } from './contestArt';
import { H, W } from './layout';
import { FULL } from './screen';
import { burst, button, COLORS, panel, text, TXT } from './ui';

const tx = (k: string) => t(k as TextKey);

/** The one-time invitation to the chef contest (after 500 stars). Marks it seen; `onClose` runs after either button. */
export function showContestIntro(scene: Phaser.Scene, onGo: () => void, onClose: () => void): void {
  updateSave((s) => ({ ...s, contest: { ...s.contest, seen: true } }));
  sfx('win');
  const layer = scene.add.container(0, 0).setDepth(300);
  const dim = scene.add.rectangle(FULL.x, FULL.y, FULL.w, FULL.h, 0x000000, 0.65).setOrigin(0).setInteractive();
  layer.add([dim, panel(scene, W / 2, H / 2, 1080, 560, 0x3a1d2e)]);
  layer.add(text(scene, W / 2, H / 2 - 222, tx('contest.intro.title'), 52, TXT.gold, true).setStroke('#2a1430', 10));
  // the menu does not preload contest art: show boxes, then swap in the chefs once they are loaded
  const keys = (['fr', 'jp', 'th'] as const).map((c) => `chef_${c}_idle`);
  const draw = () => keys.map((k, i) => contestImage(scene, W / 2 - 160 + i * 160, H / 2 - 80, k, 120, 150) as unknown as Phaser.GameObjects.GameObject);
  const boxes = draw();
  layer.add(boxes);
  loadContestArt(scene, keys, () => {
    if (!layer.active) return;
    const pics = draw();
    boxes.forEach((b, i) => { layer.addAt(pics[i], layer.getIndex(b)); b.destroy(); });
  });
  layer.add(text(scene, W / 2, H / 2 + 60, tx('contest.intro.body'), 24, '#ffffff', true).setAlign('center').setWordWrapWidth(980).setLineSpacing(6));
  layer.add(text(scene, W / 2, H / 2 + 140, tx('contest.intro.reward'), 22, TXT.gold, true).setAlign('center'));
  const close = (go: boolean) => {
    layer.destroy();
    if (go) onGo();
    else onClose();
  };
  layer.add(button(scene, W / 2 + 160, H / 2 + 220, tx('contest.intro.go'), () => close(true), { w: 280, h: 80, size: 32, fill: COLORS.lettuce }));
  layer.add(button(scene, W / 2 - 160, H / 2 + 220, tx('contest.intro.later'), () => close(false), { w: 240, h: 80, size: 30, fill: 0xffffff }));
  burst(scene, W / 2, H / 2 - 222, 20);
}
