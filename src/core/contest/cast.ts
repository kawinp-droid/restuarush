import type { ContestMode } from './progress';

/**
 * The All Star cast and arena (docs/art-request-16-allstar.md). The contest's code names its
 * pictures by the normal keys; `castKey` turns them into the All Star ones, and `resolveArt` falls
 * back along `artChain` to the normal picture until the new art is in the build.
 */

const CHEFS = ['fr', 'jp', 'th'] as const;
const TEAM = ['tm1', 'tm2', 'tm3', 'tm4'] as const;

/** Normal key -> All Star key, for the keys that differ. */
const AS_KEY: Record<string, string> = {
  contest_bg: 'allstar_bg',
  contest_player: 'as_player',
  contest_player_cook: 'as_player_cook',
  cut_player_trophy: 'as_player_trophy',
  cut_player_shock: 'as_player_shock',
  trophy: 'as_trophy',
  champion_frame: 'as_champion_frame',
  avatar_contest_champion: 'avatar_allstar_champion',
  ...Object.fromEntries(TEAM.flatMap((t) => [[t, `as_${t}`], [`${t}_cook`, `as_${t}_cook`]])),
  ...Object.fromEntries(CHEFS.flatMap((c) => ['walk', 'idle', 'angry'].map((m) => [`chef_${c}_${m}`, `as_chef_${c}_${m}`]))),
  ...Object.fromEntries(CHEFS.flatMap((c) => ['clap', 'point'].map((m) => [`cut_chef_${c}_${m}`, `as_chef_${c}_${m}`]))),
};

/** All Star key -> what to show while it is missing (tried in order; the last is a normal key). */
const FALLBACK: Record<string, string[]> = {
  ...Object.fromEntries(Object.entries(AS_KEY).map(([normal, as]) => [as, [normal]])),
  as_player_cook: ['as_player', 'contest_player_cook'],
  ...Object.fromEntries(TEAM.map((t) => [`as_${t}_cook`, [`as_${t}`, `${t}_cook`]])),
  as_player_intro: ['as_player', 'contest_player'],
  ...Object.fromEntries(TEAM.map((t) => [`as_${t}_intro`, [`as_${t}`, t]])),
  as_bg_gate: ['cut_bg_door'],
  as_bg_runway: ['cut_bg_lineup'],
  as_bg_spot: ['cut_bg_spotlight'],
  as_bg_judges: ['cut_bg_stage'],
  as_bg_ceremony: ['cut_bg_ceremony'],
  as_bg_frame: ['cut_bg_frame'],
  as_badge: ['as_trophy', 'trophy'],
};

/** Every All Star picture (the art request's sets A-G). */
export const ALLSTAR_ART_KEYS: readonly string[] = [
  'allstar_bg',
  ...CHEFS.flatMap((c) => ['walk', 'idle', 'angry'].map((m) => `as_chef_${c}_${m}`)),
  'as_player', ...TEAM.map((t) => `as_${t}`),
  'as_player_intro', ...TEAM.map((t) => `as_${t}_intro`),
  'as_player_cook', ...TEAM.map((t) => `as_${t}_cook`),
  'as_bg_gate', 'as_bg_runway', 'as_bg_spot', 'as_bg_judges', 'as_bg_ceremony', 'as_bg_frame',
  'as_player_trophy', 'as_player_shock',
  ...CHEFS.flatMap((c) => [`as_chef_${c}_clap`, `as_chef_${c}_point`]),
  'as_trophy', 'as_champion_frame', 'avatar_allstar_champion', 'as_badge',
];

/** The picture key for `key` in `mode`. */
export const castKey = (mode: ContestMode, key: string): string => (mode === 'allStar' ? AS_KEY[key] ?? key : key);

/** `key`, then what stands in for it while it is missing. */
export const artChain = (key: string): string[] => [key, ...(FALLBACK[key] ?? [])];

/** The first picture of `key`'s chain that `has` (the last of the chain when none is). */
export function resolveArt(key: string, has: (k: string) => boolean): string {
  const chain = artChain(key);
  return chain.find(has) ?? chain[chain.length - 1];
}

/** The i18n key of a teammate's or head chef's name (or a head chef's cuisine) in `mode`. */
export const castName = (mode: ContestMode, kind: 'tm' | 'chef' | 'chefFrom', id: string): `contest.${string}` =>
  mode === 'allStar' ? `contest.as.${kind}.${id}` : `contest.${kind}.${id}`;
