import type { CookStation } from '../contest/menu';
import type { DuoAction } from './bot';
import { canTakeFromTray, halfPlateClear, halfStartCook, halfTakeReady, halfTrash, plateAddFromShelf, takeFromTray, takePlate, type HalfState } from './half';
import { serveOrder, trayPop, trayPush, type SharedState } from './round';

/**
 * Apply one action of a half to its own kitchen and the shared round, as the host (or the offline sim)
 * does. Returns false, changing nothing, when the action is not possible now.
 */
export function applyAction(h: HalfState, s: SharedState, a: DuoAction): boolean {
  if (s.ended) return false;
  switch (a.kind) {
    case 'cook':
      return halfStartCook(h, a.station, a.comp);
    case 'trash':
      return halfTrash(h, a.station, a.slot);
    case 'push': {
      if (h.role !== 'A' || !s.tray.includes(null) || h.stations[a.station]?.[a.slot]?.phase !== 'ready') return false;
      const id = halfTakeReady(h, a.station, a.slot);
      return id !== null && trayPush(s, id) >= 0;
    }
    case 'shelf':
      return h.role === 'B' && halfTakeReady(h, a.station as CookStation, a.slot) !== null;
    case 'pop': {
      const part = s.tray[a.slot];
      if (h.role !== 'B' || !part || !canTakeFromTray(h, part)) return false;
      trayPop(s, a.slot);
      return takeFromTray(h, part) !== null;
    }
    case 'plate':
      return plateAddFromShelf(h, a.comp);
    case 'clear':
      if (h.role !== 'B' || h.plate.length === 0) return false;
      halfPlateClear(h);
      return true;
    case 'serve': {
      if (h.role !== 'B') return false;
      const dish = takePlate(h);
      if (!dish) return false;
      serveOrder(s, a.orderId, dish);
      return true;
    }
  }
}
