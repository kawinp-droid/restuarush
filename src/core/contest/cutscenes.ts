/**
 * The chef contest's cutscenes as data: comic panels that slide in, a camera zoom or pan, and
 * picture layers that move at their own pace over the background (no frame-by-frame animation).
 * Positions are in the 1280×720 design space; `{name}` in a layer key is filled in per play.
 */
export interface Point { x: number; y: number }

export interface Layer {
  key: string;
  /** Where it walks or floats in from (it simply appears at `to` without one). */
  from?: Point;
  to: Point;
  /** Size of the picture's box. */
  w: number;
  h: number;
  /** A gentle up-and-down while it stands. */
  bob?: boolean;
  /** Seconds after the panel opens before it moves in. */
  delay?: number;
  /** Stretched to fill its box (a counter, a floor), not fitted. */
  stretch?: boolean;
}

export type Fx = 'shake' | 'flash' | 'confetti' | 'fireworks' | 'spotlight';

export interface Shot {
  bg: string;
  layers: Layer[];
  /** Zoom of the whole panel over the shot; `panX` slides the background (layers move 1.5× as far). */
  camera?: { zoomFrom: number; zoomTo: number; panX?: number };
  /** A speech box: `who` and `textKey` are i18n keys (`who` empty for a caption). */
  say?: { who: string; textKey: string };
  fx?: Fx[];
  sec: number;
}

import { BRANCHES, BRANCH_IDS, type BranchId } from '../branch/data';
import { castKey } from './cast';

export type CutsceneId = 'opening' | 'elimination' | 'champion' | 'duo_opening' | AllStarCutsceneId | `branch_${BranchId}`;
export type AllStarCutsceneId = 'as_opening' | 'as_elimination' | 'as_champion';

const TEAM = ['tm1', 'tm2', 'tm3', 'tm4'];
const CHEFS = ['fr', 'jp', 'th'] as const;

/** A branch's opening: the shop from outside, the player arriving, the first customers, the branch's twist. */
/**
 * The shop counter across the front of a branch picture, with the kitchen floor below it: customers
 * (pictures cut at the waist) stand behind it, as in the kitchen, instead of floating. Amphawa's
 * kitchen floor is its own wooden pier, so its cutscene gets planks instead of the shop's tiles.
 */
const counter = (b: BranchId): Layer[] => [
  // high enough that the caption box (from y ~560) does not hide it
  { key: 'counter', to: { x: 640, y: 500 }, w: 1500, h: 70, stretch: true },
  { key: b === 'amphawa' ? 'br_amphawa_floor' : 'bg_kitchen', to: { x: 640, y: 628 }, w: 1500, h: 186, stretch: true },
];

/** Amphawa's customers come by boat, each boat as the finished picture the kitchen uses: rider and
 *  boatman are part of it, and the pier's counter is in front, as in the kitchen. */
const byBoat = (i: number, from: Point, to: Point, delay = 0, size = 1): Layer[] => {
  const style = (['awning', 'long', 'row'] as const)[i % 3];
  return [{ key: `br_amphawa_boat_${style}_happy`, from, to, w: 400 * size, h: 190 * size, delay }];
};

function branchOpening(b: BranchId): Shot[] {
    const twist: Record<BranchId, Pick<Shot, 'layers' | 'fx'>> = {
    // the tourists rush in all at once
    beach: { layers: [...BRANCHES[b].customers.map((c, i) => ({ key: `${c}_happy`, from: { x: 1500 + i * 80, y: 420 }, to: { x: 560 + i * 170, y: 420 }, w: 200, h: 260, delay: i * 0.1 })), ...counter(b)], fx: ['shake', 'confetti'] },
    // a bowl of ramen, steaming on the counter
    kyoto: { layers: [...counter(b), { key: 'br_kyoto_dish_shoyu_ramen', from: { x: 820, y: 640 }, to: { x: 820, y: 390 }, w: 300, h: 240 }], fx: ['flash', 'confetti'] },
    // the critic walks in with his notebook
    rooftop: { layers: [{ key: 'critic_ok', from: { x: 1500, y: 420 }, to: { x: 860, y: 420 }, w: 230, h: 300 }, ...counter(b)], fx: ['shake'] },
    // boats drift in along the canal, left to right as in the kitchen (their bows point right), the leader first
    amphawa: { layers: [...[0, 1].flatMap((i) => byBoat(i, { x: -760 + i * 460, y: 390 }, { x: 560 + i * 460, y: 390 }, (1 - i) * 0.4, 1.2)), ...counter(b)], fx: ['confetti'] },
    // a knight in a dented pot, a magical girl and the part-time demon lord, all at the counter
    isekai: { layers: [...[2, 3, 8].map((n, i) => ({ key: `br_isekai_cust_${n}_happy`, from: { x: 1500 + i * 80, y: 410 }, to: { x: 560 + i * 230, y: 410 }, w: 230, h: 290, delay: i * 0.2 })), ...counter(b)], fx: ['confetti'] },
  };
  // the first customer: one person comes up to the counter (by boat at Amphawa), as big as the rooftop's critic
  const first: Layer[] = b === 'amphawa'
    ? [{ key: 'br_amphawa_guest_1_ok', from: { x: -300, y: 384 }, to: { x: 800, y: 384 }, w: 480, h: 224 }, ...counter(b)]
    : [{ key: `${BRANCHES[b].customers[0]}_happy`, from: { x: 1450, y: 420 }, to: { x: 800, y: 420 }, w: 230, h: 300 }, ...counter(b)];
  // isekai's two opening pictures tell their own story (the lorry, the waking up): other words, nobody in front
  const own = b === 'isekai';
  return [
    { bg: `cut_ext_${b}`, layers: [], camera: { zoomFrom: 1, zoomTo: 1.15 }, say: { who: '', textKey: own ? 'branch.cut.ext.isekai' : 'branch.cut.ext' }, sec: 3 },
    {
      bg: `cut_arrive_${b}`,
      layers: own ? [] : [{ key: 'cut_player_suitcase', from: { x: -200, y: 450 }, to: { x: 420, y: 450 }, w: 260, h: 380 }],
      say: { who: '', textKey: own ? 'branch.cut.arrive.isekai' : 'branch.cut.arrive' },
      sec: 3,
    },
    {
      bg: `br_${b}_bg`,
      layers: [...first, { key: 'cut_player_wow', to: { x: 300, y: 500 }, w: 280, h: 420, bob: true }],
      say: { who: '', textKey: 'branch.cut.customers' },
      sec: 3.5,
    },
    {
      bg: `br_${b}_bg`,
      layers: [...twist[b].layers, { key: 'cut_player_cheer', from: { x: 230, y: 600 }, to: { x: 230, y: 470 }, w: 240, h: 350, bob: true }],
      say: { who: '', textKey: `branch.cut.gimmick.${b}` },
      fx: twist[b].fx,
      sec: 4,
    },
  ];
}

const BRANCH_CUTS = Object.fromEntries(BRANCH_IDS.map((b) => [`branch_${b}`, branchOpening(b)])) as Record<`branch_${BranchId}`, Shot[]>;

export const isBranchCutscene = (id: CutsceneId): id is `branch_${BranchId}` => id.startsWith('branch_');

/**
 * All Star's opening (the first time All Star is entered): the arena, the player walking in, each
 * veteran teammate called out in a spotlight, the player's own intro, the legends at the judges'
 * table one by one, then everyone lined up under fireworks. `{shop}` is the shop's name.
 */
const AS_TEAM_INTRO: Shot[] = TEAM.map((tm) => ({
  bg: 'as_bg_spot',
  layers: [{ key: `as_${tm}_intro`, from: { x: 640, y: 560 }, to: { x: 640, y: 420 }, w: 300, h: 420 }],
  camera: { zoomFrom: 1.12, zoomTo: 1 },
  say: { who: '', textKey: `contest.as.cut.${tm}` },
  fx: ['spotlight'],
  sec: 2.2,
}));

const AS_OPENING: Shot[] = [
  // 1. the arena from outside at night
  { bg: 'as_bg_gate', layers: [], camera: { zoomFrom: 1, zoomTo: 1.15 }, say: { who: '', textKey: 'contest.as.cut.o1' }, fx: ['fireworks'], sec: 3 },
  // 2. the player walks up the runway in the new outfit
  {
    bg: 'as_bg_runway',
    layers: [{ key: 'as_player', from: { x: -160, y: 460 }, to: { x: 640, y: 460 }, w: 230, h: 340 }],
    camera: { zoomFrom: 1, zoomTo: 1.08, panX: -30 },
    say: { who: '', textKey: 'contest.as.cut.o2' },
    sec: 2.8,
  },
  // 3-6. the four veterans, one by one
  ...AS_TEAM_INTRO,
  // 7. the player's own intro
  {
    bg: 'as_bg_spot',
    layers: [{ key: 'as_player_intro', from: { x: 640, y: 560 }, to: { x: 640, y: 420 }, w: 300, h: 420 }],
    camera: { zoomFrom: 1.15, zoomTo: 1 },
    say: { who: '', textKey: 'contest.as.cut.you' },
    fx: ['spotlight', 'flash'],
    sec: 2.6,
  },
  // 8. the judges' table lights up: the three legends, one after another
  {
    bg: 'as_bg_judges',
    layers: CHEFS.map((c, i) => ({ key: `as_chef_${c}_idle`, from: { x: 370 + i * 270, y: 820 }, to: { x: 370 + i * 270, y: 380 }, w: 250, h: 360, delay: i * 0.7 })),
    say: { who: '', textKey: 'contest.as.cut.judges' },
    sec: 3.4,
  },
  // 9. all five on the arena floor: fireworks and confetti
  {
    bg: 'allstar_bg',
    layers: ['as_tm1', 'as_tm2', 'as_player', 'as_tm3', 'as_tm4'].map((key, i) => ({ key, to: { x: 260 + i * 190, y: 470 }, w: 160, h: 240, bob: true })),
    say: { who: '', textKey: 'contest.as.cut.go' },
    fx: ['fireworks', 'confetti', 'shake'],
    sec: 3,
  },
];

/**
 * The duo tournament's opening, on the All Star arena pictures: the pair walk the runway
 * together, take their spotlight as a team, and line up side by side. `duo_partner` layers are
 * drawn with the partner's chef (see CutsceneScene); `as_player` layers are your own chef.
 */
const DUO_OPENING: Shot[] = [
  { bg: 'as_bg_gate', layers: [], camera: { zoomFrom: 1, zoomTo: 1.15 }, say: { who: '', textKey: 'duo.cut.o1' }, fx: ['fireworks'], sec: 3 },
  {
    bg: 'as_bg_runway',
    layers: [
      { key: 'as_player', from: { x: -160, y: 460 }, to: { x: 520, y: 460 }, w: 230, h: 340 },
      { key: 'duo_partner', from: { x: -340, y: 460 }, to: { x: 760, y: 460 }, w: 230, h: 340 },
    ],
    camera: { zoomFrom: 1, zoomTo: 1.08, panX: -30 },
    say: { who: '', textKey: 'duo.cut.o2' },
    sec: 2.8,
  },
  {
    bg: 'as_bg_spot',
    layers: [
      { key: 'as_player_intro', from: { x: 480, y: 560 }, to: { x: 480, y: 420 }, w: 300, h: 420 },
      { key: 'duo_partner_intro', from: { x: 800, y: 560 }, to: { x: 800, y: 420 }, w: 300, h: 420 },
    ],
    camera: { zoomFrom: 1.15, zoomTo: 1 },
    say: { who: '', textKey: 'duo.cut.you' },
    fx: ['spotlight', 'flash'],
    sec: 2.6,
  },
  {
    bg: 'allstar_bg',
    layers: [
      { key: 'as_player', to: { x: 520, y: 470 }, w: 200, h: 300, bob: true },
      { key: 'duo_partner', to: { x: 760, y: 470 }, w: 200, h: 300, bob: true },
    ],
    say: { who: '', textKey: 'duo.cut.go' },
    fx: ['fireworks', 'confetti', 'shake'],
    sec: 3,
  },
];

/** A normal cutscene's panels with the All Star cast, arena and ceremony. */
const toAllStar = (shots: Shot[], bg: Record<string, string>, say: Record<string, string>): Shot[] => shots.map((s) => ({
  ...s,
  bg: bg[s.bg] ?? castKey('allStar', s.bg),
  layers: s.layers.map((l) => ({ ...l, key: l.key === '{tm}' ? 'as_{tm}' : castKey('allStar', l.key) })),
  ...(s.say ? { say: { ...s.say, textKey: say[s.say.textKey] ?? s.say.textKey } } : {}),
}));

const BASE: Record<Exclude<CutsceneId, AllStarCutsceneId>, Shot[]> = {
  ...BRANCH_CUTS,
  duo_opening: DUO_OPENING,
  opening: [
    // 1. a spotlight on the kitchen door, the event's name
    { bg: 'cut_bg_door', layers: [], camera: { zoomFrom: 1.2, zoomTo: 1 }, say: { who: '', textKey: 'contest.cut.o1' }, fx: ['spotlight'], sec: 2.5 },
    // 2. the five contestants walk into line
    {
      bg: 'cut_bg_lineup',
      layers: [...TEAM, 'contest_player'].map((key, i) => ({ key, from: { x: -120 - i * 60, y: 470 }, to: { x: 260 + i * 190, y: 470 }, w: 150, h: 230, delay: i * 0.15 })),
      camera: { zoomFrom: 1, zoomTo: 1.05, panX: -30 },
      say: { who: '', textKey: 'contest.cut.o2' },
      sec: 2.5,
    },
    // 3. the three head chefs come out one by one
    {
      bg: 'cut_bg_stage',
      layers: CHEFS.map((c, i) => ({ key: `chef_${c}_idle`, from: { x: 1450, y: 440 }, to: { x: 380 + i * 260, y: 440 }, w: 190, h: 290, delay: i * 0.6 })),
      say: { who: '', textKey: 'contest.cut.o3' },
      sec: 3,
    },
    // 4. a chef points: five rounds, one survivor
    {
      bg: 'cut_bg_stage',
      layers: [{ key: 'cut_chef_fr_point', from: { x: 640, y: 520 }, to: { x: 640, y: 430 }, w: 280, h: 400 }],
      camera: { zoomFrom: 1, zoomTo: 1.15 },
      say: { who: 'contest.chef.fr', textKey: 'contest.cut.o4' },
      sec: 2.5,
    },
    // 5. everyone: Yes, Chef!!
    {
      bg: 'cut_bg_lineup',
      layers: [...TEAM, 'contest_player'].map((key, i) => ({ key, to: { x: 260 + i * 190, y: 470 }, w: 150, h: 230, bob: true })),
      say: { who: '', textKey: 'contest.yesChef' },
      fx: ['shake', 'flash'],
      sec: 2.5,
    },
  ],
  elimination: [
    // the teammate who went home walks out of the kitchen
    {
      bg: 'contest_bg',
      layers: [{ key: '{tm}', from: { x: 640, y: 430 }, to: { x: 1450, y: 430 }, w: 170, h: 260, delay: 0.4 }],
      say: { who: '', textKey: 'contest.cut.e1' },
      sec: 2,
    },
    // and the player takes the station over
    {
      bg: 'contest_bg',
      layers: [{ key: 'cut_player_shock', from: { x: 640, y: 560 }, to: { x: 640, y: 440 }, w: 240, h: 340 }],
      camera: { zoomFrom: 1, zoomTo: 1.1 },
      say: { who: '', textKey: 'contest.cut.e2' },
      fx: ['shake'],
      sec: 2,
    },
  ],
  champion: [
    // 1. a spotlight on the player
    { bg: 'cut_bg_spotlight', layers: [{ key: 'contest_player', to: { x: 640, y: 450 }, w: 200, h: 300, bob: true }], camera: { zoomFrom: 1.25, zoomTo: 1 }, say: { who: '', textKey: 'contest.cut.c1' }, fx: ['spotlight'], sec: 2.5 },
    // 2. the three chefs walk up clapping
    {
      bg: 'cut_bg_ceremony',
      layers: CHEFS.map((c, i) => ({ key: `cut_chef_${c}_clap`, from: { x: 1450 + i * 120, y: 450 }, to: { x: 380 + i * 260, y: 450 }, w: 200, h: 300, delay: i * 0.25, bob: true })),
      say: { who: '', textKey: 'contest.cut.c2' },
      sec: 2.5,
    },
    // 3. the player lifts the cup
    {
      bg: 'cut_bg_ceremony',
      layers: [
        // the picture already has the cup in her hands
        { key: 'cut_player_trophy', from: { x: 640, y: 560 }, to: { x: 640, y: 450 }, w: 260, h: 380 },
      ],
      say: { who: '', textKey: 'contest.cut.c3' },
      fx: ['confetti', 'fireworks'],
      sec: 3,
    },
    // 4. flash: the moment freezes into the champion frame
    { bg: 'cut_bg_frame', layers: [], camera: { zoomFrom: 1.35, zoomTo: 1 }, fx: ['flash'], sec: 2 },
    // 5. the time, the title and the picture
    {
      bg: 'cut_bg_frame',
      layers: [{ key: 'avatar_contest_champion', from: { x: 640, y: 760 }, to: { x: 640, y: 300 }, w: 200, h: 200, bob: true }],
      say: { who: '', textKey: 'contest.cut.c5' },
      fx: ['confetti'],
      sec: 3,
    },
  ],
};

export const CUTSCENES: Record<CutsceneId, Shot[]> = {
  ...BASE,
  as_opening: AS_OPENING,
  as_elimination: toAllStar(BASE.elimination, {}, {}),
  as_champion: toAllStar(BASE.champion, { cut_bg_spotlight: 'as_bg_spot', cut_bg_ceremony: 'as_bg_ceremony', cut_bg_frame: 'as_bg_frame' }, {
    'contest.cut.c2': 'contest.as.cut.c2', 'contest.cut.c3': 'contest.as.cut.c3', 'contest.cut.c5': 'contest.as.cut.c5',
  }),
};

export const isAllStarCutscene = (id: CutsceneId): id is AllStarCutsceneId => id.startsWith('as_');

export const totalSec = (shots: readonly Shot[]): number => shots.reduce((a, s) => a + s.sec, 0);

/** `{name}` in a key or a text, filled in from `vars` (left as it is when missing). */
export const fill = (s: string, vars: Record<string, string>): string => s.replace(/\{(\w+)\}/g, (m, k: string) => vars[k] ?? m);

/** Every picture a cutscene shows, with `vars` filled in (for loading). */
export function cutsceneKeys(id: CutsceneId, vars: Record<string, string> = {}): string[] {
  const keys = new Set<string>();
  for (const s of CUTSCENES[id]) {
    keys.add(fill(s.bg, vars));
    for (const l of s.layers) keys.add(fill(l.key, vars));
  }
  return [...keys];
}
