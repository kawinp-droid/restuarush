/**
 * Shop themes: each repaints the wall and the kitchen floor and brings its own song.
 * Looks only: no theme changes how the kitchen plays. The old night diner is free and owned from the start.
 */
export const THEMES = [
  { id: 'diner', cost: 0 },
  { id: 'cat', cost: 1500 },
  { id: 'sakura', cost: 2000 },
  { id: 'beach', cost: 2500 },
  { id: 'xmas', cost: 3000 },
] as const;
export type ThemeId = (typeof THEMES)[number]['id'];

export interface ThemeState { owned: ThemeId[]; current: ThemeId }

export const defaultThemes = (): ThemeState => ({ owned: ['diner'], current: 'diner' });

const isTheme = (v: unknown): v is ThemeId => THEMES.some((th) => th.id === v);

interface WithThemes { coins: number; themes: ThemeState }

/** Buy a theme and put it up. Null when already owned or too dear. */
export function buyTheme<T extends WithThemes>(save: T, id: ThemeId): T | null {
  const th = THEMES.find((x) => x.id === id);
  if (!th || save.themes.owned.includes(id) || save.coins < th.cost) return null;
  return { ...save, coins: save.coins - th.cost, themes: { owned: [...save.themes.owned, id], current: id } };
}

/** Put up a theme already owned. */
export function useTheme<T extends WithThemes>(save: T, id: ThemeId): T | null {
  if (!save.themes.owned.includes(id)) return null;
  return { ...save, themes: { ...save.themes, current: id } };
}

export function parseThemes(raw: unknown): ThemeState {
  const out = defaultThemes();
  if (typeof raw !== 'object' || raw === null) return out;
  const r = raw as { owned?: unknown; current?: unknown };
  if (Array.isArray(r.owned)) out.owned = [...new Set<ThemeId>(['diner', ...r.owned.filter(isTheme)])];
  if (isTheme(r.current) && out.owned.includes(r.current)) out.current = r.current;
  return out;
}
