import type Phaser from 'phaser';
import { H, W } from './layout';

/**
 * The game is designed at 1280x720 and drawn with Phaser's EXPAND scale mode: a screen wider (or
 * taller) than 16:9 shows more world around the design instead of black bars. The camera keeps the
 * design centred; backgrounds bleed past its edges and edge UI is pinned to the visible edges.
 */
export const BLEED = 640;
/** A rectangle covering every visible pixel on any screen shape. */
export const FULL = { x: -BLEED, y: -BLEED, w: W + 2 * BLEED, h: H + 2 * BLEED } as const;

/** Visible world area right now. */
export function edges(scene: Phaser.Scene): { left: number; right: number; top: number; bottom: number } {
  const dx = Math.max(0, scene.scale.width - W) / 2;
  const dy = Math.max(0, scene.scale.height - H) / 2;
  return { left: -dx, right: W + dx, top: -dy, bottom: H + dy };
}

/** Centre the 1280x720 design on screen, now and whenever the screen changes size. */
export function centerView(scene: Phaser.Scene): void {
  const apply = (): void => {
    const cam = scene.cameras.main;
    cam.setSize(scene.scale.width, scene.scale.height);
    const e = edges(scene);
    cam.setScroll(e.left, e.top);
  };
  apply();
  scene.scale.on('resize', apply);
  scene.events.once('shutdown', () => scene.scale.off('resize', apply));
}
