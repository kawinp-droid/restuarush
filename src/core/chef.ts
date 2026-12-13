/**
 * "My chef" (modular character, spec docs/superpowers/specs/2026-12-11-v080-my-chef-design.md):
 * the player's own chef — gender and hairstyle (hair/eye colour locked to the default palette
 * for now) — composited from a bald body
 * (grey irises recoloured to the eye colour) plus a tinted hair part, and shown everywhere the
 * fixed girl used to appear. Pure data only; the drawing lives in view/chef.ts.
 */

export interface ChefConfig {
  gender: 'f' | 'm';
  /** 0..7: ponytail, bob, twin tails, long straight, spiky, side part, messy wavy, crew cut. */
  hairStyle: number;
  hairColor: string;
  eyeColor: string;
}

export const HAIR_COLORS = [
  '#232323', '#8a5a33', '#e8c872', '#ff7fb2', '#d64541', '#4a7fd6', '#8a63d6', '#cfd3da',
] as const;
export const EYE_COLORS = [
  '#6b4026', '#1c1c22', '#3f6fd8', '#3f9e63', '#8a4fd3', '#d64541', '#e0a83c', '#9aa0a8',
] as const;

/** Colours locked to the untinted original sheet look (white = no tint: silver hair, grey eyes as drawn). */
export const DEFAULT_CHEF: ChefConfig = { gender: 'f', hairStyle: 0, hairColor: '#ffffff', eyeColor: '#ffffff' };

const isObj = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);

/** The finished-image hairstyles offered per gender (the rest keep the layered bald+hair art
 *  in the build as fallback, but are no longer selectable). */
export const STYLE_OPTIONS: Record<ChefConfig['gender'], readonly number[]> = { f: [0, 1], m: [4, 7] };

/** A random offered chef (the four finished styles), colours locked to the default untinted look.
 *  Used for the solo duo bot partner, drawn from the All Star cast of looks. `exclude` drops one
 *  gender+style combo (the player's own look) so the bot never arrives as the player's twin. */
export function randomChefCfg(rng: () => number = Math.random, exclude?: { gender: ChefConfig['gender']; hairStyle: number }): ChefConfig {
  const all = (['f', 'm'] as const).flatMap((g) => STYLE_OPTIONS[g].map((s) => ({ gender: g, hairStyle: s })));
  const option = exclude ? all.filter((o) => !(o.gender === exclude.gender && o.hairStyle === exclude.hairStyle)) : all;
  const pool = option.length > 0 ? option : all;
  const pick = pool[Math.min(pool.length - 1, Math.max(0, Math.floor(rng() * pool.length)))];
  return { ...pick, hairColor: DEFAULT_CHEF.hairColor, eyeColor: DEFAULT_CHEF.eyeColor };
}

/** A shop's chef config, field by field (other shops' rows are untrusted: colours must be palette swatches). */
export function parseChef(raw: unknown): ChefConfig {
  const out: ChefConfig = { ...DEFAULT_CHEF };
  if (!isObj(raw)) return out;
  if (raw.gender === 'f' || raw.gender === 'm') out.gender = raw.gender;
  out.hairStyle = STYLE_OPTIONS[out.gender][0];
  if (typeof raw.hairStyle === 'number' && Number.isInteger(raw.hairStyle) && STYLE_OPTIONS[out.gender].includes(raw.hairStyle)) {
    out.hairStyle = raw.hairStyle;
  }
  // Hair/eye colours are locked to the default (main-picture) palette for now: stored colours
  // from older saves are ignored so every chef uses the original look until colour picking returns.
  return out;
}

/** Short stable hash of a config, for texture cache keys. */
export function chefKey(cfg: ChefConfig): string {
  const s = `${cfg.gender}${cfg.hairStyle}${cfg.hairColor}${cfg.eyeColor}`;
  let h = 5381;
  for (let i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) >>> 0;
  return `${cfg.gender}${cfg.hairStyle}-${h.toString(36)}`;
}

/** Every pose the modular bodies were drawn in. */
export type ChefPose =
  | 'stand' | 'cook' | 'trophy' | 'shock'
  | 'suitcase' | 'wow' | 'cheer'
  | 'as_stand' | 'as_intro' | 'as_cook' | 'as_trophy' | 'as_shock';
export const CHEF_POSES: readonly ChefPose[] = [
  'stand', 'cook', 'trophy', 'shock', 'suitcase', 'wow', 'cheer',
  'as_stand', 'as_intro', 'as_cook', 'as_trophy', 'as_shock',
];

/** The body texture key for a pose (public/assets/<key>.webp, cut by scripts/cut-chef.py). */
export const chefBodyKey = (cfg: ChefConfig, pose: ChefPose): string => `mc_${cfg.gender}_${pose}`;

/** The picture each pose replaces when no modular body is in the build (the original art). */
export const POSE_FALLBACK: Record<ChefPose, string> = {
  stand: 'contest_player',
  cook: 'contest_player_cook',
  trophy: 'cut_player_trophy',
  shock: 'cut_player_shock',
  suitcase: 'cut_player_suitcase',
  wow: 'cut_player_wow',
  cheer: 'cut_player_cheer',
  as_stand: 'as_player',
  as_intro: 'as_player_intro',
  as_cook: 'as_player_cook',
  as_trophy: 'as_player_trophy',
  as_shock: 'as_player_shock',
};

/** Today's picture key -> the pose drawn in its place (both contest cast spellings). */
export const PLAYER_POSE: Record<string, ChefPose> = {
  contest_player: 'stand',
  contest_player_cook: 'cook',
  cut_player_trophy: 'trophy',
  cut_player_shock: 'shock',
  cut_player_suitcase: 'suitcase',
  cut_player_wow: 'wow',
  cut_player_cheer: 'cheer',
  as_player: 'as_stand',
  as_player_cook: 'as_cook',
  as_player_intro: 'as_intro',
  as_player_trophy: 'as_trophy',
  as_player_shock: 'as_shock',
};

/**
 * Where the head sits in each pose's trimmed body picture, as fractions of that picture:
 * `cx` centre x, `top` head top y, `w` head width (the height is about 1.18x the width).
 * Tuned from the cut bodies (scripts/cut-chef.py's skin boxes, hands/trophies discounted);
 * both genders share a pose's box, their heads landed in near-identical places.
 */
export interface HeadAnchor { cx: number; top: number; w: number; rot: number }
export const HEAD_ANCHOR: Record<ChefPose, HeadAnchor> = {
  stand: { cx: 0.47, top: 0.004, w: 0.61, rot: 0 },
  cook: { cx: 0.46, top: 0.008, w: 0.63, rot: 0 },
  trophy: { cx: 0.34, top: 0.0, w: 0.42, rot: -0.08 },
  shock: { cx: 0.51, top: 0.008, w: 0.43, rot: 0 },
  suitcase: { cx: 0.62, top: 0.01, w: 0.4, rot: 0.03 },
  wow: { cx: 0.5, top: 0.004, w: 0.6, rot: 0 },
  cheer: { cx: 0.5, top: 0.02, w: 0.36, rot: 0.04 },
  as_stand: { cx: 0.47, top: 0.004, w: 0.62, rot: 0 },
  as_intro: { cx: 0.55, top: 0.02, w: 0.45, rot: 0.05 },
  as_cook: { cx: 0.45, top: 0.004, w: 0.61, rot: 0 },
  as_trophy: { cx: 0.52, top: 0.008, w: 0.5, rot: -0.05 },
  as_shock: { cx: 0.44, top: 0.008, w: 0.38, rot: 0 },
};

/** Head width of the stand pose each gender's hair was cut from, in that picture's pixels
 *  (the trimmed bodies are 411px wide for both, see scripts/cut-chef.py output). */
export const STAND_HEAD_W: Record<ChefConfig['gender'], number> = { f: 251, m: 251 };

/** Where a hair part's own anchor point sits inside its trimmed picture (fractions):
 *  the spot that belongs on the head's top-centre. The ponytail's mass sits right of centre. */
export const HAIR_ANCHOR: readonly { x: number; y: number }[] = [
  { x: 0.44, y: 0.24 }, // ponytail
  { x: 0.5, y: 0.1 }, // bob
  { x: 0.5, y: 0.12 }, // twin tails
  { x: 0.5, y: 0.06 }, // long straight
  { x: 0.5, y: 0.22 }, // spiky
  { x: 0.5, y: 0.14 }, // side part
  { x: 0.5, y: 0.16 }, // messy wavy
  { x: 0.5, y: 0.18 }, // crew cut
];

/** Finished-image sheets (owner-generated, docs/modular-prompts.md): two hairstyles per gender
 *  drawn complete per pose, silver hair + grey irises for the runtime tint. */
export const FIN_STYLE: Record<ChefConfig['gender'], Partial<Record<number, string>>> = {
  f: { 0: 'ponytail', 1: 'bob' },
  m: { 4: 'spiky', 7: 'crew' },
};
export const FIN_POSES: readonly ChefPose[] = CHEF_POSES;
export const finKey = (cfg: ChefConfig, pose: ChefPose): string | null => {
  const slug = FIN_STYLE[cfg.gender][cfg.hairStyle];
  return slug && FIN_POSES.includes(pose) ? `fin_${cfg.gender}_${pose}_${slug}` : null;
};
export const FIN_KEYS: readonly string[] = (['f', 'm'] as const).flatMap((g) =>
  Object.entries(FIN_STYLE[g]).flatMap(([, slug]) => FIN_POSES.map((p) => `fin_${g}_${p}_${slug}`)),
);

/** Every modular-chef picture file (bodies, hair parts, finished sheets, empty frames). */
export const MC_ART_KEYS: readonly string[] = [
  ...(Object.keys(POSE_FALLBACK) as ChefPose[]).flatMap((p) => [`mc_f_${p}`, `mc_m_${p}`] as const),
  ...([0, 1, 2, 3, 4, 5, 6, 7] as const).flatMap((i) => [`mc_hair_f_${i}`, `mc_hair_m_${i}`] as const),
  ...FIN_KEYS,
  'champion_frame_empty', 'as_champion_frame_empty',
];

/** The keys worth loading at boot (menu badge portrait + champion pictures on the profile).
 *  Hair parts ride along: a composite made before its hair part loads would cache a bald chef. */
export const MC_BOOT_KEYS: readonly string[] = [
  'mc_f_stand', 'mc_m_stand', 'mc_f_trophy', 'mc_m_trophy', 'mc_f_as_trophy', 'mc_m_as_trophy',
  'fin_f_stand_ponytail', 'fin_f_stand_bob', 'fin_m_stand_spiky', 'fin_m_stand_crew',
  'champion_frame_empty', 'as_champion_frame_empty',
  ...([0, 1, 2, 3, 4, 5, 6, 7] as const).flatMap((i) => [`mc_hair_f_${i}`, `mc_hair_m_${i}`] as const),
];
