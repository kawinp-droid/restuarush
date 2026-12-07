import { stampSave } from './core/cloudSync';
import { loadSave, writeSave, type SaveData } from './core/save';

let current: SaveData | null = null;
const listeners: (() => void)[] = [];

const storage = (): Storage | null => {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
};

export function getSave(): SaveData {
  if (!current) {
    const st = storage();
    current = st ? loadSave(st) : loadSave({ getItem: () => null });
  }
  return current;
}

function write(next: SaveData): SaveData {
  current = next;
  const st = storage();
  if (st) writeSave(st, current);
  return current;
}

/** Change the save; a change to play (not sync bookkeeping) stamps `savedAt` and tells listeners. */
export function updateSave(fn: (s: SaveData) => SaveData): SaveData {
  const prev = getSave();
  const next = write(stampSave(prev, fn(prev), Date.now()));
  if (next.savedAt !== prev.savedAt) for (const l of listeners) l();
  return next;
}

/** Put a whole save in place as it is (a save pulled from the cloud). */
export function replaceSave(data: SaveData): SaveData {
  return write(data);
}

/** Called after each change to play. */
export function onSaveChange(fn: () => void): void {
  listeners.push(fn);
}
