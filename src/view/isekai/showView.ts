import type { Cast } from '../../core/branch/isekai/show';
import type { ShowName } from '../../core/branch/isekai/bossNumbers';

/** Where and how the inn's bosses are drawn: plain numbers and picture names, so they can be tested. */

/** What the picture needs to know of an order. */
export interface Seen { dishes: readonly string[]; patience: number; patienceMax: number; cast?: Cast }
export interface ShowState { name: ShowName; phase: number; pause: number; ending: boolean }
/** Something that just happened to them, shown for a moment whatever they feel. */
export type Flash = 'eat' | 'angry' | 'order' | 'wrong' | 'right';

export interface Place {
  x: number;
  /** The most room their picture takes. */
  h: number;
  w: number;
  /** Their menu, from their own middle (x) and on the screen (y), and their patience bar's line. */
  menuX: number;
  menuY: number;
  barY: number;
}

const MID = 640;
const ROW_STEP = 212;
const OVERHEAD = { menuX: 0, menuY: 160, barY: 205 };

export function place(name: ShowName, spot: number, role: string): Place {
  const boss = role === 'boss';
  if (name === 'dragon') return { x: MID, h: 236, w: 290, menuX: 196, menuY: 214, barY: 266 };
  if (name === 'pirates') {
    return boss
      ? { x: 250, h: 226, w: 270, menuX: 186, menuY: 190, barY: 242 }
      : { x: 400 + spot * 225, h: 190, w: 215, ...OVERHEAD };
  }
  return { x: MID + (spot - 2) * ROW_STEP, h: boss ? 196 : 180, w: 210, ...OVERHEAD };
}

const CROSS = 0.3;
const BORED = 0.6;

/** Which picture of theirs to draw; null = they have only the one. */
export function pose(show: ShowState, o: Seen, flash: Flash | null): string | null {
  const role = o.cast!.role;
  if (role === 'crew') return null;
  const left = o.patience / o.patienceMax;
  const cross = flash === 'angry' || (o.dishes.length > 0 && left <= CROSS);
  switch (show.name) {
    case 'ninja':
    case 'pirates':
      // between phases he makes his sign at once, even with the last bite still in his hand
      if (show.name === 'ninja' && role === 'boss' && show.pause > 0 && !show.ending) return 'seal';
      if (flash === 'eat') return 'eat';
      if (o.cast!.full) return 'full';
      return cross ? 'angry' : left <= BORED ? 'wait' : 'ok';
    case 'slime':
      // a person from the moment the last phase opens
      if (show.phase >= 3 && (show.pause <= 0 || show.ending)) return 'human';
      if (flash === 'eat' || flash === 'order') return flash;
      return cross ? 'angry' : 'ok';
    case 'dragon':
      if (flash && flash !== 'angry') return flash === 'order' ? 'menu' : flash;
      if (o.cast!.full) return 'right';
      return cross ? 'sulk' : 'menu';
  }
}

/** Nearly out of patience: somebody with one picture shakes instead of pulling a face. */
export const restless = (o: Seen): boolean => o.dishes.length > 0 && o.patience / o.patienceMax <= CROSS;

/** How much a picture shrinks to fit its place: a whole figure (the king as a person) stands a little taller. */
export const fitTo = (pic: { width: number; height: number }, p: Pick<Place, 'w' | 'h'>): number => Math.min(p.h / pic.height, p.w / pic.width);

/** Their heads are above the counter and the cut foot of their picture behind it. */
export const FOOT = 14;

/** Centre line of a picture whose foot ends `FOOT` below the counter. */
export const showCenterY = (counterY: number, picH: number): number => counterY + FOOT - picH / 2;

/** Where the patience bar goes: centred under the menu card. */
export const showBar = (p: Place): { x: number; y: number } => ({ x: p.menuX - 60, y: p.barY });

/** The dragon's row along the top: the nine dishes, their places, the wrong guesses crossed out. */
export const DRAGON_SLOT = 76;
export const DRAGON_ROW_Y = 100;
export const DRAGON_SLOT_SIZE = { w: 68, h: 62 };

export interface DragonSlot {
  dish: string;
  x: number;
  /** Guessed wrong: crossed out, never to be sent again. */
  crossed: boolean;
  /** The dish he turned out to crave; lit only once he is found (never before). */
  lit: boolean;
}

export function dragonSlots(menu: readonly string[], wrong: readonly string[], found: string | null): DragonSlot[] {
  const list = menu.slice(0, 9);
  return list.map((dish, i) => ({
    dish,
    x: MID + (i - (list.length - 1) / 2) * DRAGON_SLOT,
    crossed: wrong.includes(dish),
    lit: found !== null && found === dish,
  }));
}

/** The picture name behind a show's poses (`pirates` are drawn as the captain). */
export const SHOW_ART: Record<ShowName, string> = { ninja: 'ninja', slime: 'slime', dragon: 'dragon', pirates: 'captain' };
