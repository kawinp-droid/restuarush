import { artUrl } from './artUrl';
import type Phaser from 'phaser';
import type { ThemeId } from '../core/themes';
import { RASTER } from './art';

/** Theme songs that are in public/audio; a theme missing here plays the usual song. */
const SONGS: Partial<Record<ThemeId, string>> = {};

/** The wall and kitchen pictures of a theme, and its song. The diner uses the original pictures. */
export function themeArt(id: ThemeId): { wall: string; kitchen: string; song: string | null } {
  if (id === 'diner') return { wall: 'bg_wall', kitchen: 'bg_kitchen', song: null };
  return { wall: `bg_wall_${id}`, kitchen: `bg_kitchen_${id}`, song: SONGS[id] ?? null };
}

/** A theme has both its pictures in the game build (docs/art-request-09). */
export function themeReady(id: ThemeId): boolean {
  const art = themeArt(id);
  return id === 'diner' || (!!RASTER[art.wall] && !!RASTER[art.kitchen]);
}

/** Every theme picture key except the diner's, which is always loaded. */
export function isThemeKey(key: string): boolean {
  return /^bg_(wall|kitchen)_/.test(key);
}

/** Both pictures of the theme are loaded now. */
export function themeLoaded(scene: Phaser.Scene, id: ThemeId): boolean {
  const art = themeArt(id);
  return scene.textures.exists(art.wall) && scene.textures.exists(art.kitchen);
}

/**
 * Theme pictures are big (two 1920-wide images each) and phones have little graphics memory:
 * only the theme in use stays loaded. Call from a scene's preload().
 */
export function queueTheme(scene: Phaser.Scene, id: ThemeId, parts: 'wall' | 'all' = 'all'): void {
  if (!themeReady(id) || id === 'diner') return;
  const art = themeArt(id);
  for (const key of parts === 'wall' ? [art.wall] : [art.wall, art.kitchen]) {
    if (!scene.textures.exists(key)) scene.load.image(key, artUrl(key));
  }
}

/** Free every theme picture except those of `keep`. */
export function dropThemes(scene: Phaser.Scene, keep: ThemeId): void {
  const art = themeArt(keep);
  for (const key of scene.textures.getTextureKeys()) {
    if (isThemeKey(key) && key !== art.wall && key !== art.kitchen) scene.textures.remove(key);
  }
}
