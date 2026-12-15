import Phaser from 'phaser';
import { fit } from './art';
import { levelWindow, scrollBounds, tileXY } from './levelGrid';
import { edges } from './screen';
import { COLORS, shade, text } from './ui';

export interface LevelTilesOpts {
  /** Levels shown: 1..shown. */
  shown: number;
  /** Highest level that can be opened. */
  unlocked: number;
  /** Stars earned on a level. */
  stars: (level: number) => number;
  /** Tile face colour for a level (boss pink in branches, plain elsewhere). */
  color: (level: number, open: boolean, stars: number) => number;
  /** The main shop's white highlight strip on open tiles. */
  highlight?: boolean;
  /** An open tile was tapped. */
  onOpen: (level: number) => void;
}

interface PoolTile {
  c: Phaser.GameObjects.Container;
  g: Phaser.GameObjects.Graphics;
  label: Phaser.GameObjects.Text;
  stars: Phaser.GameObjects.Image[];
  lock: Phaser.GameObjects.Image;
  level: number;
}

const SIZE = 128;

/**
 * The scrolling level grid, virtualised: a small pool of tiles is recycled to whichever levels
 * are near the viewport, so a save with hundreds of unlocked levels costs the same handful of
 * game objects as a new one. Drag with `dragBy`; taps arrive through `onOpen`.
 */
export class LevelTiles {
  readonly list: Phaser.GameObjects.Container;
  private readonly minY: number;
  private pool: PoolTile[] = [];

  constructor(private scene: Phaser.Scene, private opts: LevelTilesOpts) {
    this.list = scene.add.container(0, 0);
    const { minY, startY } = scrollBounds(opts.shown, opts.unlocked);
    this.minY = minY;
    this.list.y = startY;
    scene.scale.on('resize', this.refresh);
    scene.events.once('shutdown', () => scene.scale.off('resize', this.refresh));
    this.refresh();
  }

  /** Scroll by a drag delta, then recycle the pool onto the rows now in view. */
  dragBy(dy: number): void {
    this.list.y = Phaser.Math.Clamp(this.list.y + dy, this.minY, 0);
    this.refresh();
  }

  /** Lay pool tiles over the levels near the viewport; free the rest. */
  refresh = (): void => {
    const e = edges(this.scene);
    const { first, last } = levelWindow(this.opts.shown, this.list.y, e.top, e.bottom);
    const needed = new Set<number>();
    for (let l = first; l <= last; l++) needed.add(l);
    const free: PoolTile[] = [];
    for (const t of this.pool) {
      if (!needed.has(t.level)) {
        t.level = 0;
        t.c.setVisible(false);
        free.push(t);
      } else {
        needed.delete(t.level);
      }
    }
    for (const level of needed) {
      const tile = free.pop() ?? this.makeTile();
      this.lay(tile, level);
    }
  };

  private makeTile(): PoolTile {
    const g = this.scene.add.graphics();
    const label = text(this.scene, 0, -12, '', 52, '#ffffff', true);
    const stars = [0, 1, 2].map((i) => this.scene.add.image((i - 1) * 34, 36, 'star_off').setDisplaySize(32, 32));
    const lock = fit(this.scene.add.image(0, -4, 'lock'), 56, 56);
    const c = this.scene.add.container(0, 0, [g, label, ...stars, lock]).setSize(SIZE, SIZE + 6).setVisible(false);
    const tile: PoolTile = { c, g, label, stars, lock, level: 0 };
    c.setInteractive({ useHandCursor: true });
    c.on('pointerup', () => {
      if (tile.level > 0 && tile.level <= this.opts.unlocked) this.opts.onOpen(tile.level);
    });
    this.list.add(c);
    this.pool.push(tile);
    return tile;
  }

  private lay(tile: PoolTile, level: number): void {
    const open = level <= this.opts.unlocked;
    const stars = open ? this.opts.stars(level) : 0;
    const f = this.opts.color(level, open, stars);
    const g = tile.g;
    g.clear();
    g.fillStyle(COLORS.ink, 1).fillRoundedRect(-SIZE / 2 - 3, -SIZE / 2 - 3, SIZE + 6, SIZE + 14, 28);
    g.fillStyle(shade(f, 0.6), 1).fillRoundedRect(-SIZE / 2, -SIZE / 2 + 8, SIZE, SIZE, 26);
    g.fillStyle(f, 1).fillRoundedRect(-SIZE / 2, -SIZE / 2, SIZE, SIZE, 26);
    if (open && this.opts.highlight) g.fillStyle(0xffffff, 0.3).fillRoundedRect(-SIZE / 2 + 14, -SIZE / 2 + 8, SIZE - 28, 12, 6);
    g.lineStyle(3, shade(f, 1.5), open ? 1 : 0.4).strokeRoundedRect(-SIZE / 2 + 3, -SIZE / 2 + 3, SIZE - 6, SIZE - 6, 23);
    tile.label.setText(String(level)).setVisible(open);
    tile.stars.forEach((img, i) => img.setVisible(open).setTexture(i < stars ? 'star_on' : 'star_off'));
    tile.lock.setVisible(!open);
    const { x, y } = tileXY(level);
    tile.c.setPosition(x, y).setVisible(true);
    tile.level = level;
  }
}
