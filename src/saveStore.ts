import { loadSave, writeSave, type SaveData } from './core/save';

let current: SaveData | null = null;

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

export function updateSave(fn: (s: SaveData) => SaveData): SaveData {
  current = fn(getSave());
  const st = storage();
  if (st) writeSave(st, current);
  return current;
}
