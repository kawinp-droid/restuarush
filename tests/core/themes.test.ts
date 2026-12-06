import { expect, test } from 'vitest';
import { buyTheme, defaultThemes, parseThemes, THEMES, useTheme } from '../../src/core/themes';
import { defaultSave, loadSave, SAVE_KEY } from '../../src/core/save';

test('the old diner is free and in use; four new themes, each dearer', () => {
  expect(THEMES.map((th) => [th.id, th.cost])).toEqual([['diner', 0], ['cat', 1500], ['sakura', 2000], ['beach', 2500], ['xmas', 3000]]);
  expect(defaultThemes()).toEqual({ owned: ['diner'], current: 'diner' });
  expect(defaultSave().themes).toEqual(defaultThemes());
});

test('buying a theme pays for it and puts it up; using an owned one is free', () => {
  const save = { coins: 2000, themes: defaultThemes() };
  const cat = buyTheme(save, 'cat')!;
  expect(cat.coins).toBe(500);
  expect(cat.themes).toEqual({ owned: ['diner', 'cat'], current: 'cat' });
  expect(buyTheme(cat, 'cat')).toBeNull(); // already owned
  expect(buyTheme(cat, 'xmas')).toBeNull(); // too dear
  const back = useTheme(cat, 'diner')!;
  expect(back.coins).toBe(500);
  expect(back.themes.current).toBe('diner');
  expect(useTheme(back, 'beach')).toBeNull(); // not owned
});

test('a stored theme state is cleaned up, and old saves get the diner', () => {
  expect(parseThemes({ owned: ['cat', 'nope', 'cat'], current: 'cat' })).toEqual({ owned: ['diner', 'cat'], current: 'cat' });
  expect(parseThemes({ owned: ['cat'], current: 'xmas' })).toEqual({ owned: ['diner', 'cat'], current: 'diner' });
  expect(parseThemes(undefined)).toEqual(defaultThemes());
  const store = new Map([[SAVE_KEY, JSON.stringify({ version: 2, coins: 5 })]]);
  expect(loadSave({ getItem: (k: string) => store.get(k) ?? null } as Storage).themes).toEqual(defaultThemes());
});
