import type Phaser from 'phaser';
import type { ThemeId } from '../core/themes';

/** Theme songs that are in public/audio; a theme missing here plays the usual song. */
const SONGS: Partial<Record<ThemeId, string>> = {};

/** The wall and kitchen pictures of a theme, and its song. The diner uses the original pictures. */
export function themeArt(id: ThemeId): { wall: string; kitchen: string; song: string | null } {
  if (id === 'diner') return { wall: 'bg_wall', kitchen: 'bg_kitchen', song: null };
  return { wall: `bg_wall_${id}`, kitchen: `bg_kitchen_${id}`, song: SONGS[id] ?? null };
}

/** A theme can be shown once both of its pictures are in the game (docs/art-request-09). */
export function themeReady(scene: Phaser.Scene, id: ThemeId): boolean {
  const art = themeArt(id);
  return scene.textures.exists(art.wall) && scene.textures.exists(art.kitchen);
}
