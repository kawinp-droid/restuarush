import { AS_COMPONENTS, AS_DISHES, COMPONENTS, DISHES, type ChefId } from '../core/contest/menu';
import { TEAMMATES } from '../core/contest/teammates';
import { ALLSTAR_ART_KEYS } from '../core/contest/cast';
import { t, type TextKey } from '../i18n';

const CHEFS: ChefId[] = ['fr', 'jp', 'th'];
const MOODS = ['walk', 'idle', 'angry'] as const;

/** Every contest picture (docs/art-request-12-chef-contest.md). Missing ones show as labelled boxes. */
export const CONTEST_ART_KEYS: readonly string[] = [
  'contest_bg',
  ...CHEFS.flatMap((c) => MOODS.map((m) => `chef_${c}_${m}`)),
  ...TEAMMATES.map((m) => m.id),
  'contest_player',
  'station_protein', 'station_sauce', 'station_veg', 'station_pastry', 'contest_plate',
  ...COMPONENTS.map((c) => `comp_${c.id}`),
  ...DISHES.map((d) => `dish_${d.id}`),
  'dish_mystery', 'contest_counter',
  'contest_player_cook', ...TEAMMATES.map((m) => `${m.id}_cook`),
  'hat', 'trophy', 'champion_frame', 'avatar_contest_champion',
  // cutscenes
  ...['door', 'lineup', 'stage', 'spotlight', 'ceremony', 'frame'].map((b) => `cut_bg_${b}`),
  'cut_player_trophy', 'cut_player_shock',
  ...CHEFS.flatMap((c) => [`cut_chef_${c}_clap`, `cut_chef_${c}_point`]),
  // All Star (docs/art-request-16-allstar.md): each falls back to the picture above until it is in
  ...ALLSTAR_ART_KEYS,
  // All Star's own menu (sets I and J)
  ...AS_COMPONENTS.map((c) => `comp_${c.id}`),
  ...AS_DISHES.map((d) => `dish_${d.id}`),
];

/** Pictures the shop and the profile use too: they stay loaded after the contest. */
const KEEP = new Set(['trophy', 'champion_frame', 'avatar_contest_champion', 'as_trophy', 'as_champion_frame', 'avatar_allstar_champion']);
export const keepOnDrop = (key: string): boolean => KEEP.has(key);

const tx = (k: string): string => t(k as TextKey);

/** What a placeholder box says for `key`. */
export function artLabel(key: string): string {
  let m: RegExpExecArray | null;
  if ((m = /^comp_(.+)$/.exec(key))) return tx(`contest.part.${m[1]}`);
  if ((m = /^dish_(.+)$/.exec(key))) return tx(`contest.dish.${m[1]}`);
  if ((m = /^chef_(fr|jp|th)_(\w+)$/.exec(key))) return `${tx(`contest.chef.${m[1]}`)} (${tx(`contest.art.${m[2]}`)})`;
  if ((m = /^cut_chef_(fr|jp|th)_(\w+)$/.exec(key))) return `${tx(`contest.chef.${m[1]}`)} (${tx(`contest.art.${m[2]}`)})`;
  if (key.startsWith('cut_')) return tx(`contest.art.${key}`);
  if ((m = /^station_(\w+)$/.exec(key))) return tx(`contest.station.${m[1]}`);
  if (/^tm\d$/.test(key)) return tx(`contest.tm.${key}`);
  const fixed: Record<string, string> = {
    contest_bg: 'contest.art.bg', contest_counter: 'contest.art.bg', contest_player: 'contest.art.player', contest_plate: 'contest.art.plate', hat: 'contest.art.hat',
    trophy: 'contest.art.trophy', champion_frame: 'contest.art.frame', avatar_contest_champion: 'contest.art.avatar',
  };
  return fixed[key] ? tx(fixed[key]) : key;
}

/** The screens that share the contest pictures; leaving them frees the pictures. */
const CONTEST_SCENES = new Set(['Contest', 'ContestHub', 'Cutscene']);
export const leavesContest = (nextScene: string): boolean => !CONTEST_SCENES.has(nextScene);
