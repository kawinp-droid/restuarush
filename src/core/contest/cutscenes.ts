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

export type CutsceneId = 'opening' | 'elimination' | 'champion' | `branch_${BranchId}`;

const TEAM = ['tm1', 'tm2', 'tm3', 'tm4'];
const CHEFS = ['fr', 'jp', 'th'] as const;

/** A branch's opening: the shop from outside, the player arriving, the first customers, the branch's twist. */
function branchOpening(b: BranchId): Shot[] {
  const people = BRANCHES[b].customers;
  const twist: Record<BranchId, Pick<Shot, 'layers' | 'fx'>> = {
    // the tourists rush in all at once
    beach: { layers: people.map((c, i) => ({ key: `${c}_happy`, from: { x: 1500 + i * 80, y: 420 }, to: { x: 560 + i * 170, y: 420 }, w: 170, h: 220, delay: i * 0.1 })), fx: ['shake', 'confetti'] },
    // a bowl of ramen, steaming
    kyoto: { layers: [{ key: 'br_kyoto_dish_shoyu_ramen', from: { x: 820, y: 520 }, to: { x: 820, y: 380 }, w: 300, h: 260, bob: true }], fx: ['flash', 'confetti'] },
    // the critic walks in with his notebook
    rooftop: { layers: [{ key: 'critic_ok', from: { x: 1500, y: 430 }, to: { x: 860, y: 430 }, w: 230, h: 300, bob: true }], fx: ['shake'] },
    // boats drift in along the canal
    amphawa: {
      layers: [0, 1].flatMap((i) => [
        { key: `br_amphawa_boat_${i ? 'awning' : 'classic'}`, from: { x: 1550 + i * 360, y: 560 }, to: { x: 640 + i * 330, y: 560 }, w: 320, h: 130, delay: i * 0.4 },
        { key: `${people[i]}_happy`, from: { x: 1550 + i * 360, y: 470 }, to: { x: 640 + i * 330, y: 470 }, w: 150, h: 190, delay: i * 0.4 },
      ]),
      fx: ['confetti'],
    },
  };
  return [
    { bg: `cut_ext_${b}`, layers: [], camera: { zoomFrom: 1, zoomTo: 1.15 }, say: { who: '', textKey: 'branch.cut.ext' }, sec: 3 },
    {
      bg: `cut_arrive_${b}`,
      layers: [{ key: 'cut_player_suitcase', from: { x: -200, y: 450 }, to: { x: 420, y: 450 }, w: 260, h: 380 }],
      say: { who: '', textKey: 'branch.cut.arrive' },
      sec: 3,
    },
    {
      bg: `br_${b}_bg`,
      layers: [
        { key: 'cut_player_wow', to: { x: 230, y: 440 }, w: 230, h: 340, bob: true },
        ...people.map((c, i) => ({ key: `${c}_happy`, from: { x: 1450, y: 430 }, to: { x: 520 + i * 190, y: 430 }, w: 170, h: 220, delay: i * 0.5 })),
      ],
      say: { who: '', textKey: 'branch.cut.customers' },
      sec: 3.5,
    },
    {
      bg: `br_${b}_bg`,
      layers: [{ key: 'cut_player_cheer', from: { x: 230, y: 560 }, to: { x: 230, y: 440 }, w: 240, h: 350, bob: true }, ...twist[b].layers],
      say: { who: '', textKey: `branch.cut.gimmick.${b}` },
      fx: twist[b].fx,
      sec: 4,
    },
  ];
}

const BRANCH_CUTS = Object.fromEntries(BRANCH_IDS.map((b) => [`branch_${b}`, branchOpening(b)])) as Record<`branch_${BranchId}`, Shot[]>;

export const isBranchCutscene = (id: CutsceneId): id is `branch_${BranchId}` => id.startsWith('branch_');

export const CUTSCENES: Record<CutsceneId, Shot[]> = {
  ...BRANCH_CUTS,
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
