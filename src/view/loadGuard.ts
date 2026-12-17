import Phaser from 'phaser';
import { StallClock } from './stallClock';

/** A picture whose download stands still this long is asked for again (index.html gives up after 15 s). */
const STALL_MS = 8000;

/**
 * A phone changing cells can leave a download open for ever, and Phaser waits for it for ever.
 * When nothing at all has arrived for a while, drop the open downloads and ask again: Phaser tries
 * each file three times, then reports it as failed. Slow but moving downloads are never touched.
 */
export function guardLoads(game: Phaser.Game): void {
  const clock = new StallClock(STALL_MS);
  setInterval(() => {
    const open: Phaser.Loader.File[] = [];
    let mark = '';
    for (const scene of game.scene.scenes) {
      const load = scene.load;
      if (!load?.isLoading()) continue;
      const files = load.inflight.entries.filter((f) => f.state === Phaser.Loader.FILE_LOADING);
      open.push(...files);
      mark += `${load.list.size}/${load.inflight.size}/${files.reduce((n, f) => n + Math.max(0, f.bytesLoaded), 0)};`;
    }
    const loading = open.length > 0 && !document.hidden;
    if (!clock.tick(Date.now(), loading ? mark : null)) return;
    for (const f of open) {
      f.xhrLoader?.abort();
      f.onError(undefined as never, undefined as never);
    }
  }, 1000);
}
