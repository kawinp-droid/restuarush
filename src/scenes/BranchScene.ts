import Phaser from 'phaser';
import { isekaiSfx, loadIsekaiSounds, sfx, unlockAudio } from '../audio';
import type { IsekaiSfx } from '../audioSamples';
import { BRANCHES, binOpen, branchPart, branchRecipe, ICE, ICE_ART, isPart, itemArt, binArt, machineArt, stationsFor, type BranchId, type StationDef } from '../core/branch/data';
import { BoatLanes, LANES } from '../view/boatLanes';
import { BossRow, bubbleRow, menuCard, pairMenuX } from '../view/bubbleRow';
import { bossRule, type BranchBossRule } from '../core/branch/bosses';
import { DRIFT_DROP_PAD, DRIFT_END_X, DRIFT_START_X, DRIFT_TRAVEL_MULT } from '../core/branch/gimmicks';
import { dishesToGuide, endPractice, guideStep, guideTipId, practiceOrder, practiceTick, restoreKitchen, snapKitchen, type GuideAt, type KitchenSnap } from '../core/branch/guide';
import {
  abandonRound, addToPlate, binPlate, blendTakes, boatMates, createKitchen, dishOfParts, load, moorBoss, outputOf, plateDish, plateRuined, roundStars, serve, serveFromSlot, serveItem, soloDish, take, tickKitchen, trash,
  PLATE_MAX, type Kitchen, type KitchenEvent, type Order,
} from '../core/branch/kitchen';
import { GUESTS as ISEKAI_GUESTS, guestCards, guestWho, type GuestId, type GuestMoment } from '../core/branch/isekai/guests';
import { branchLevelSpec } from '../core/branch/levels';
import { bossTipId, seeBranchTip, setBranchStars, touchBranch } from '../core/branch/progress';
import { branchStats } from '../core/branch/upgrades';
import { branchSongFile } from '../core/branch/songs';
import { t, type TextKey } from '../i18n';
import { syncShop } from '../net/ranking';
import { musicJingle, playSong, setMusicTempo, stopMusic } from '../music';
import { LAST_CALL_SEC, lastCall } from '../core/lastCall';
import { getSave, updateSave } from '../saveStore';
import { branchImage, dropBranchArtWhenLeaving } from '../view/branchArt';
import { GUESTS, rideMood, type RideMood } from '../view/branchArtKeys';
import { fit } from '../view/art';
import { BossIntro } from '../view/bossIntro';
import { BoatAct } from '../view/introAct';
import { FadeAct, type ActBody } from '../view/isekai/act';
import { dragonIntro } from '../view/isekai/dragonIntro';
import { ninjaIntro } from '../view/isekai/ninjaIntro';
import { pirateIntro } from '../view/isekai/pirateIntro';
import { slimeIntro } from '../view/isekai/slimeIntro';
import { ShowStage } from '../view/isekai/showStage';
import { place as showPlace, pose as showPose, restless as showRestless, showBar, SHOW_ART, type Flash as ShowFlash } from '../view/isekai/showView';
import { branchLayout, type Bin, type BranchGeo, type BranchLayout } from '../view/branchLayout';
import { drawGuestIcon, guestList } from '../view/guestIcons';
import { makeSource, type DropTarget } from '../view/drag';
import { recipeCard } from '../view/recipeCard';
import { TutorialView } from '../view/TutorialView';
import { block, stretchPanel, tray, type Box } from '../view/StationZones';
import { H, W } from '../view/layout';
import { centerView, edges, FULL } from '../view/screen';
import { IsekaiFx, type Aura } from '../view/isekaiFx';
import { bar, burst, button, COLORS, panel, shade, text, TXT, wrapWords } from '../view/ui';

const tx = (k: string, vars?: Record<string, string | number>) => t(k as TextKey, vars);

export interface BranchSceneData { branch: BranchId; level: number }

/** A round's state before a mid-round tutorial replay, restored when the replay ends. */
type RoundSnap = KitchenSnap & { fanTarget: string | null; fanBase: Record<string, number> };

type Obj = Phaser.GameObjects.GameObject & Phaser.GameObjects.Components.Transform;

// ---- layout (1280×720 design; the kitchen row is in view/branchLayout) ----
const HUD_H = 64;

/** A finger that wobbles less than this while tapping still taps (phones). */
const TAP_SLOP = 44;
const spotX = (spot: number, wave: boolean): number => (wave ? 120 + spot * 190 : 190 + spot * 260);

/** The plate table: the main shop's steel counter. */
const TABLE = { art: 'counter_green', color: 0x92d6a4 };
/** The inn's own sounds: a quirk at work, somebody remarkable walking in, and its machines. */
const MOMENT_SFX: Record<GuestMoment, IsekaiSfx> = {
  power: 'powerup', boost: 'sparkle', slash: 'slash', revive: 'truck', bless: 'bless', curse: 'curse', wandSoon: 'wand', wand: 'wand',
};
const ENTER_SFX: Partial<Record<GuestId, IsekaiSfx>> = { knight: 'clank', demon: 'dark' };
const LOAD_SFX: Record<string, IsekaiSfx> = { dragon: 'flame', mimic: 'chomp', potion: 'potion' };
/** Each station's counter block, in the main shop's colours (docs/art-request-02). */
const COUNTER_OF: Record<StationDef['kind'], { art: string; color: number }> = {
  grill: { art: 'counter_steel', color: 0x9a94b8 },
  oven: { art: 'counter_wood', color: 0xd99a62 },
  batch: { art: 'counter_yellow', color: 0xf0bf55 },
  blend: { art: 'counter_blue', color: 0x8fcfee },
  fill: { art: 'counter_blue', color: 0x8fcfee },
  shelf: { art: 'counter_wood', color: 0xd99a62 },
};
/** The kitchen floor takes a colour of its branch. */
const FLOOR_TINT: Record<BranchId, number> = { beach: 0xffe6c2, kyoto: 0xe8d6c8, rooftop: 0xc4bcdc, amphawa: 0xd6ecc8, isekai: 0xd9ccec };

interface SlotView { st: StationDef; i: number; x: number; y: number; r: number; sig: string; pic: Obj | null; ring: Phaser.GameObjects.Graphics }
interface PlateView { x: number; y: number; w: number; sig: string; layer: Phaser.GameObjects.Container; steam: Phaser.GameObjects.Text }
const GROUP_STYLES = ['awning', 'long', 'row'] as const;
/** Where a pair's riders sit in each picture, stern to bow (fractions of the hull's width). */
const GROUP_FRACS: readonly [number, number][] = [[0.41, 0.69], [0.48, 0.64], [0.46, 0.67]];
/** How wide each pair's picture is drawn: they stand tall, and their roofs stay clear of the menus. */
const GROUP_W: readonly number[] = [410, 440, 430];
/** Solo rider pictures: how wide one is drawn, and where its rider sits across it. */
const SOLO_W = 450;
const SOLO_RIDER = 0.39;
const SOLO_BUBBLE_Y = 196;
const PAIR_BUBBLE_Y = 168;
/** A branch boss's own boat, moored in front of the shop: how wide it is drawn, and the least room his menu and his
 *  face keep clear of the other menus. */
const BOSS_W = 350;
const BOSS_CLEAR = 200;
/** His menu hangs between the clock strip and his umbrella: a little smaller than a boat's, so both stay clear. */
const BOSS_MENU = { y: 118, scale: 0.9, bar: 169 };
/** A show cast member's menu: a little smaller, so his patience bar sits clear below it. */
const SHOW_BUBBLE_SCALE = 0.85;
/** How long a dish keeps him smiling, and a spent bar keeps him cross (ms). */
const BOSS_HAPPY_MS = 700;
const BOSS_CROSS_MS = 900;
/** Round over and he is still hungry: how long he glares before he sails off, and how fast he goes (px/s²). */
const OUTRO_GLARE = 0.6;
const OUTRO_PUSH = 1100;

/** A face held for a moment: a branch boss's smile/cross, or a show cast member's eat/wrong/right flash. */
type FeelMood = 'happy' | 'angry' | 'eat' | 'wrong' | 'right' | 'order';
interface OrderView { o: Order; c: Phaser.GameObjects.Container; badge: Phaser.GameObjects.Container | null; who: Obj | null; mood: string; bubble: Phaser.GameObjects.Container; bubbleSig: string; patience: Phaser.GameObjects.Graphics; boat: Obj | null; leaving: boolean; departing: boolean; depSpeed: number; flash: { mood: FeelMood; ms: number } | null }

/** A branch kitchen: one level of one branch. */
export class BranchScene extends Phaser.Scene {
  private b: BranchId = 'beach';
  private level = 1;
  private k!: Kitchen;
  private slots: SlotView[] = [];
  private plates: PlateView[] = [];
  private orders = new Map<number, OrderView>();
  private fanHome = { x: 0, y: 0 };
  private fanTarget: string | null = null;
  private fanBase: Record<string, number> = {};
  private fanTween: Phaser.Tweens.Tween | null = null;
  private hullByKey = new Map<number, Phaser.GameObjects.Image>();
  private hullSpeed = new Map<number, number>();
  /** Pairs whose orders are over, and the mood their boat sails off in. */
  private donePairs = new Map<number, RideMood>();
  private seats = new Map<number, { x: number; seat: number; groupSize: number; driverX: number }>();
  private lanes = new BoatLanes();
  private boatGroups: { centerX: number; w: number; style: number; key: number; anchor: number }[] = [];
  /** Per pair key: the furthest anchor its tour boat has reached, so its hull never jumps back. */
  private groupAnchors = new Map<number, number>();
  private hud!: { coins: Phaser.GameObjects.Text; time: Phaser.GameObjects.Text; bar: Phaser.GameObjects.Graphics; timeBar: Phaser.GameObjects.Graphics; lastNum: Phaser.GameObjects.Text };
  /** Whole seconds left at the last frame, for the end-of-round countdown (-1 before the first). */
  private lastSec = -1;
  private pauseLayer: Phaser.GameObjects.Container | null = null;
  private tipLayer: Phaser.GameObjects.GameObject[] | null = null;
  private finished = false;
  private startIn = 0;
  /** Hands-on first cook of new dishes, before the round (core/branch/guide). */
  /** Up-and-down positions of this branch (branchLayout). */
  private g!: BranchGeo;
  private guide: { view: TutorialView; list: string[]; dish: string; orderId: number; done: () => void; ending: boolean; snap: RoundSnap | null } | null = null;
  private fanImg: Phaser.GameObjects.Image | null = null;
  private fanGuide: { snap: RoundSnap } | null = null;
  private fanGuideView: TutorialView | null = null;
  private lay!: BranchLayout;
  /** This level's boss, when the branch has its own (core/branch/bosses). */
  private rule: BranchBossRule | null = null;
  private row = new BossRow();
  private intro: BossIntro | null = null;
  /** A shudder through the screen during an entrance (the pirates' ship coming to a stop); set by the act, spent here frame by frame. */
  private quake = 0;
  private outro: { v: OrderView; t: number; speed: number; then: () => void } | null = null;
  private pauseBtn!: Phaser.GameObjects.Container;
  /** The isekai branch's effects; null in the other shops. */
  private fx: IsekaiFx | null = null;
  /** A boss level of the inn: how the cast is drawn and counted; null elsewhere. */
  private stage: ShowStage | null = null;
  /** Each station's machine pictures, for the effects that move them. */
  private machinePics = new Map<string, Phaser.GameObjects.Image[]>();

  constructor() {
    super('Branch');
  }

  init(data: BranchSceneData): void {
    this.b = data.branch;
    this.level = Math.max(1, Math.floor(data.level || 1));
    this.lastSec = -1;
    this.slots = [];
    this.plates = [];
    this.orders = new Map();
    this.hullByKey = new Map();
    this.hullSpeed = new Map();
    this.donePairs = new Map();
    this.fanTarget = null;
    this.fanTween = null;
    this.fanImg = null;
    this.fanGuide = null;
    this.fanGuideView = null;
    this.seats = new Map();
    this.lanes = new BoatLanes();
    this.boatGroups = [];
    this.groupAnchors = new Map();
    this.pauseLayer = null;
    this.tipLayer = null;
    this.guide = null;
    this.finished = false;
    this.row = new BossRow();
    this.intro = null;
    this.outro = null;
    this.fx = null;
    this.stage = null;
    this.machinePics = new Map();
  }

  create(): void {
    centerView(this);
    // a tap is a tap until the finger moves this far (then it is a drag)
    this.input.dragDistanceThreshold = 12;
    const spec = branchLevelSpec(this.b, this.level);
    this.k = createKitchen(spec, branchStats(getSave(), this.b), (Date.now() ^ (this.level * 7919)) >>> 0);
    this.rule = spec.boss ? bossRule(this.b, spec.boss) : null;
    this.lanes = new BoatLanes(!!this.rule);
    updateSave((s) => touchBranch(s, this.b, Date.now()));
    playSong(branchSongFile(this.b));
    if (this.b === 'isekai') void loadIsekaiSounds();

    const { left, right } = edges(this);
    this.lay = branchLayout(this.b, Math.min(this.k.plates.length, this.b === 'amphawa' ? 3 : 4), left, right, Object.fromEntries(Object.entries(this.k.stations).map(([id, a]) => [id, a.length])));
    this.g = this.lay.geo;
    if (this.b === 'isekai') {
      this.fx = new IsekaiFx(this, this.g.bubbleY, HUD_H + 10);
      this.events.once('shutdown', () => this.fx?.destroy());
      if (this.k.show) {
        this.stage = new ShowStage(this, this.g.counterY, spec.menu);
        this.events.once('shutdown', () => this.stage?.destroy());
      }
    }
    this.buildRoom();
    this.buildHud();
    this.buildStations();
    this.buildPlates();
    this.buildFan();
    this.showTips(() => this.startGuides(() => this.startIntro(() => this.countIn())));
  }

  // ---------------- building ----------------

  private buildHud(): void {
    const L = edges(this).left;
    const g = this.add.graphics().setDepth(50);
    g.fillStyle(COLORS.nightDeep, 0.85).fillRect(FULL.x, FULL.y, FULL.w, HUD_H - FULL.y);
    const pause = this.add.container(L + 44, HUD_H / 2).setDepth(51).setSize(80, 60);
    const pg = this.add.graphics();
    pg.fillStyle(0xffffff, 1).fillRoundedRect(-30, -24, 60, 48, 14);
    pg.fillStyle(COLORS.ink, 1).fillRect(-11, -12, 8, 24).fillRect(3, -12, 8, 24);
    pause.add(pg);
    pause.setInteractive({ useHandCursor: true }).on('pointerup', () => this.pause(t('game.paused')));
    this.pauseBtn = pause;
    const name = tx(`branch.name.${this.b}`);
    text(this, L + 96, HUD_H / 2, `${name} · ${t('game.levelLabel', { n: this.level })}`, 26, '#ffffff', true).setOrigin(0, 0.5).setDepth(51);
    const coins = text(this, 760, HUD_H / 2, '0', 30, TXT.gold, true).setDepth(52);
    const b = this.add.graphics().setDepth(51);
    const time = text(this, edges(this).right - 70, HUD_H / 2, '', 32, '#ffffff', true).setDepth(51);
    const timeBar = this.add.graphics().setDepth(50);
    const lastNum = text(this, W / 2, H / 2 + 40, '', 220, '#ffffff', true).setDepth(145).setAlpha(0).setStroke('#2a1430', 14);
    this.hud = { coins, time, bar: b, timeBar, lastNum };
  }

  /** The branch's view on the wall, the shop counter the customers stand behind, the kitchen floor. */
  private buildRoom(): void {
    const bg = branchImage(this, W / 2, this.g.counterY / 2 + 20, `br_${this.b}_bg`, FULL.w, this.g.counterY + 40);
    if (this.b === 'amphawa' && bg instanceof Phaser.GameObjects.Image) {
      // The picture's own bare planks across its foot (below 61% of its height) are the kitchen
      // floor: scale it so that deck's top edge lands exactly on the shop counter line and its foot
      // on the screen's foot. Width takes what is left (a hair of stretch on very wide screens).
      const deckTop = bg.height * 0.6105;
      const sy = (H - this.g.counterY) / (bg.height - deckTop);
      const scr = edges(this);
      const sx = Math.max(sy, (scr.right - scr.left) / bg.width);
      bg.setScale(sx, sy);
      bg.y = this.g.counterY - (deckTop - bg.height / 2) * sy;
    }
    const strip = (key: string, y: number, h: number, depth: number): Phaser.GameObjects.Image[] => {
      if (!this.textures.exists(key)) return [];
      return [-W, 0, W].map((dx) => this.add.image(dx, y, key).setOrigin(0).setDisplaySize(W, h).setFlipX(dx !== 0).setDepth(depth));
    };
    // the counter is drawn over the customers so their bodies tuck behind it
    strip('counter', this.g.counterY, this.g.kitchenY - this.g.counterY + 10, 20);
    if (this.b !== 'amphawa') {
      for (const img of strip('bg_kitchen', this.g.kitchenY + 8, H - this.g.kitchenY - 8, 1)) img.setTint(FLOOR_TINT[this.b]);
    }
  }

  /** A station's counter block, like the main shop's. */
  private counterBlock(box: Box, c: { art: string; color: number }, depth = 2): void {
    if (this.textures.exists(c.art)) stretchPanel(this, c.art, box, 0.55, [56, 56, 48, 78], depth);
    else block(this.add.graphics().setDepth(depth), box, c.color);
  }

  /** One plain wooden counter under the whole kitchen: nothing on it competes with the food. */
  private oneCounter(): void {
    const scr = edges(this);
    const g = this.add.graphics().setDepth(2);
    const x = scr.left - 4, w = scr.right - scr.left + 8, y = this.g.blockTop;
    g.fillStyle(0x6f4c43, 1).fillRect(x, y, w, H - y);
    g.fillStyle(0x8d6555, 1).fillRect(x, y, w, 10);
    g.fillStyle(0x4a3033, 0.55).fillRect(x, y + 10, w, 4);
    for (const ly of [548, 640]) g.fillStyle(0x5f4039, 1).fillRect(x, ly, w, 3);
  }

  private buildStations(): void {
    if (this.g.plain) this.oneCounter();
    const used = stationsFor(this.b, this.k.spec.menu);
    // a station that shares its partner's picture cooks on the same top
    let lastSurface = this.g.slotY;
    for (const stand of this.lay.stations) {
      const st = stand.st;
      const on = used.has(st.id);
      if (!stand.machine && !stand.machines.length) for (const sp of stand.slots) sp.y = lastSurface;
      const boxes = stand.machine ? [stand.machine] : stand.machines;
      const pics: Phaser.GameObjects.GameObject[] = [];
      // Amphawa's floor is the pier deck in its background picture: no counter block behind its
      // stations (the tall pastel panels read as stray tray pictures behind the machines)
      // (a plain kitchen stands on one counter instead, see oneCounter)
      if (this.b !== 'amphawa' && !this.g.plain) this.counterBlock([stand.x, this.g.blockTop, stand.w, this.g.blockBottom - this.g.blockTop], COUNTER_OF[st.kind]);
      // Amphawa's vintage sheet comes in 1/2/3 sizes: grill stations pick by spot count, and a
      // two-machine boiler is one wide divided pot instead of the same pot drawn twice
      const variantKey = (n: number): string => {
        const v = `br_amphawa_machine_${st.id}_${Math.min(3, Math.max(1, n))}`;
        return this.b === 'amphawa' && this.textures.exists(v) ? v : machineArt(this.b, st.id);
      };
      const wideBoiler = this.b === 'amphawa' && st.id === 'boiler' && boxes.length > 1 && this.textures.exists(`br_amphawa_machine_boiler_${boxes.length}`);
      // Amphawa's boiler, coconut jar and dessert case sit low: their bases drop behind the tray row;
      // the griddle and charcoal brick stoves drop a little so they clear the counter line above
      const boilerDy = this.b !== 'amphawa' ? 0
        : st.id === 'boiler' ? 88
        : st.id === 'coconut_jar' || st.id === 'dessert_case' ? 128
        : st.id === 'griddle' || st.id === 'charcoal' ? 34 : 0;
      // the jar and the case have no trays under them: their pictures grow into that room
      const lowBig = this.b === 'amphawa' && (st.id === 'coconut_jar' || st.id === 'dessert_case');
      if (wideBoiler) {
        const x0 = boxes[0].x - boxes[0].w / 2, x1 = boxes[boxes.length - 1].x + boxes[boxes.length - 1].w / 2;
        const wy = boxes[0].y + boilerDy;
        const pic = branchImage(this, (x0 + x1) / 2, wy, `br_amphawa_machine_boiler_${boxes.length}`, x1 - x0, boxes[0].h).setDepth(21);
        pics.push(pic);
        if (pic instanceof Phaser.GameObjects.Image) {
          const top = wy + boxes[0].h / 2 - pic.displayHeight;
          pic.setY(top + pic.displayHeight / 2);
          lastSurface = Math.max(top + pic.displayHeight * 0.32, this.g.machineTop + 40);
          for (const sp of stand.slots) sp.y = lastSurface;
        }
      }
      for (const m of wideBoiler ? [] : boxes) {
        // the machine stands on the floor, as big as it fits, its foot on the floor line
        const artKey = stand.machine && (st.id === 'griddle' || st.id === 'charcoal') ? variantKey(stand.slots.length) : machineArt(this.b, st.id);
        const my = m.y + boilerDy;
        const artW = lowBig ? m.w * 1.15 : m.w;
        const artH = lowBig ? m.h * 1.5 : m.h;
        const pic = branchImage(this, m.x, my, artKey, artW, artH).setDepth(21);
        let top = my - artH / 2;
        if (pic instanceof Phaser.GameObjects.Image) {
          top = my + artH / 2 - pic.displayHeight;
          pic.setY(top + pic.displayHeight / 2);
          // the food cooks on the machine's top, whatever height the picture came out
          const surface = top + pic.displayHeight * 0.32;
          const mine = stand.machine ? stand.slots : stand.slots.filter((sp) => Math.abs(sp.x - m.x) < m.w / 2);
          lastSurface = Math.max(surface, this.g.machineTop + 40);
          for (const sp of mine) sp.y = lastSurface;
          this.machinePics.set(st.id, [...(this.machinePics.get(st.id) ?? []), pic]);
        }
        pics.push(pic);
      }
      const sy = stand.slots[0]?.y ?? this.g.slotY;
      const cx = stand.x + stand.w / 2;
      if (!this.g.plain) text(this, cx, this.g.machineBottom - 12, tx(`branch.station.${st.id}`), this.g.label, '#ffffff', true).setStroke('#2a1430', 5).setDepth(26);
      for (const bin of stand.bins) this.buildBin(bin, binOpen(this.b, st.id, bin.item, this.k.spec.menu));
      if (!on) {
        for (const pic of pics) (pic as unknown as Phaser.GameObjects.Components.Alpha).setAlpha(0.45);
        if (this.textures.exists('lock')) fit(this.add.image(cx, sy, 'lock'), 56, 56).setDepth(24);
        continue;
      }
      // made before the spots so a spot on the machine still takes its own tap
      // tapping a drink machine itself fills its first free cup, like the main shop's soda machine
      const m = boxes[0];
      if (st.kind === 'fill' && m) {
        const zone = this.add.zone(cx, m.y + boilerDy, stand.w, m.h).setInteractive({ useHandCursor: true });
        zone.on('pointerup', () => {
          const v = this.slots.find((x) => x.st === st && this.slotPhase(x) === 'empty');
          if (v) this.tapSlot(v);
        });
      }
      const step = stand.slots.length > 1 ? stand.slots[1].x - stand.slots[0].x : stand.w - 16;
      // a drink pot or a dessert case is a picture first: a small badge on it, not a disc that hides it
      const cap = st.kind === 'fill' || st.kind === 'shelf' ? 34 : this.g.slotR;
      const r = Math.min(cap, step / 2 - 4);
      stand.slots.forEach((spot, i) => {
        const ring = this.add.graphics().setDepth(23);
        const view: SlotView = { st, i, x: spot.x, y: spot.y, r, sig: '', pic: null, ring };
        this.slots.push(view);
        // the whole column of the machine above and below the spot takes its tap, so it is easy to hit;
        // a badge spot (fill/shelf) instead takes its tap around the badge itself, which can sit below
        // the machine column (Amphawa's low jar and dessert case, dropped 128px)
        const soft = cap === 34;
        const zone = this.add.zone(spot.x, soft ? spot.y : (this.g.machineTop + this.g.machineBottom) / 2, Math.max(r * 2 + 8, step - 4), soft ? Math.max(r * 2 + 8, 160) : this.g.machineBottom - this.g.machineTop).setInteractive({ useHandCursor: true });
        makeSource(this, zone, {
          ghost: (gx, gy) => this.ghostOf(this.slotPart(view) ?? '', gx, gy),
          canDrag: () => this.live() && this.slotPhase(view) === 'ready',
          // a drink or plain dessert that is a dish by itself goes straight to the customer too
          targets: () => [...this.plateTargets(), ...(this.soloAt(view) ? this.orderTargets() : [])],
          onDrop: (tgt) => (tgt.id.startsWith('order:') ? this.slotToOrder(view, Number(tgt.id.split(':')[1])) : this.slotToPlate(view, Number(tgt.id.split(':')[1]))),
          onTap: () => this.tapSlot(view),
          tapSlop: TAP_SLOP,
        });
      });
    }
  }

  /** Amphawa's woven fan (upgrade): rests above the trash can; drag it onto the griddle or the
   *  charcoal grill and that stove's food cooks faster (cook time x0.65) until it is moved again. */
  private buildFan(): void {
    if (this.b !== 'amphawa' || !this.k.stats.fan || !this.textures.exists('br_amphawa_fan')) return;
    this.fanBase = { ...this.k.stats.cookMult };
    const trash = this.lay.table.trash;
    this.fanHome = { x: trash.x, y: trash.y - trash.h / 2 - 52 };
    const img = this.add.image(this.fanHome.x, this.fanHome.y, 'br_amphawa_fan').setDepth(40);
    this.fanImg = img;
    fit(img, 86, 102);
    img.setInteractive({ draggable: true, useHandCursor: true });
    this.input.setDraggable(img);
    img.on('dragstart', () => {
      this.fanTween?.stop();
      img.setAngle(0).setDepth(60);
    });
    img.on('drag', (_p: Phaser.Input.Pointer, dragX: number, dragY: number) => img.setPosition(dragX, dragY));
    img.on('dragend', () => this.dropFan(img));
  }

  private dropFan(img: Phaser.GameObjects.Image): void {
    if (this.fanTarget) {
      this.k.stats.cookMult[this.fanTarget] = this.fanBase[this.fanTarget] ?? 1;
      this.fanTarget = null;
    }
    const stand = this.lay.stations.find(
      (s) => (s.st.id === 'griddle' || s.st.id === 'charcoal') && img.x >= s.x && img.x <= s.x + s.w && img.y >= this.g.machineTop && img.y <= this.g.machineBottom,
    );
    if (stand) {
      this.fanTarget = stand.st.id;
      this.k.stats.cookMult[stand.st.id] = (this.fanBase[stand.st.id] ?? 1) * 0.65;
      img.setPosition(stand.x + stand.w / 2, this.g.machineTop - 34);
      this.fanTween = this.tweens.add({ targets: img, angle: { from: -10, to: 10 }, duration: 260, yoyo: true, repeat: -1, ease: 'Sine.InOut' });
      sfx('sizzle');
    } else {
      img.setPosition(this.fanHome.x, this.fanHome.y);
    }
    img.setDepth(40);
    if (this.fanGuide && this.fanTarget) this.finishFanGuide(false);
  }

  private buildPlates(): void {
    const tb = this.lay.table;
    const blockTop = Math.min(this.g.blockTop, tb.top - 12);
    // a plate tray raised over the shop counter is drawn in front of it, as the machines are
    const up = blockTop < this.g.blockTop ? 19 : 0;
    // Amphawa's plates sit straight on the deck: no counter block or empty tray inset behind them
    if (this.b !== 'amphawa' && !this.g.plain) {
      this.counterBlock([tb.x, blockTop, tb.w, this.g.blockBottom - blockTop], TABLE, 2 + up);
      // the plates sit on a tray inset in the counter, as in the main shop
      const box: Box = [tb.x + 8, tb.top, tb.w - 16, tb.bottom - tb.top];
      if (this.textures.exists('tray')) stretchPanel(this, 'tray', box, 0.5, [52, 52, 50, 56], 3 + up).setTint(shade(TABLE.color, 1.45));
      else tray(this.add.graphics().setDepth(3 + up), box, TABLE.color);
    }
    const step = tb.plates.length > 1 ? Math.abs(tb.plates[1].x - tb.plates[0].x) || 186 : 186;
    // a shorter plate tray (two rows of sauce trays below) takes smaller plates
    const rowH = (tb.bottom - tb.top) / (tb.plates.length > 2 && !this.g.plain ? 2 : 1);
    // Amphawa's plates run wider than their spacing (they overlap a little), so the dish on them reads on a phone.
    const pw = this.b === 'amphawa' ? Math.min(132, rowH * 1.6) : Math.min(170, step - (this.g.plain ? 6 : 14), rowH * 1.6);
    tb.plates.forEach((spot, i) => {
      if (i >= this.k.plates.length) return;
      const { x, y } = spot;
      if (this.textures.exists('plate')) fit(this.add.image(x, y + 10, 'plate'), pw, pw * 0.54).setDepth(4 + up);
      else this.add.graphics().setDepth(4 + up).fillStyle(0xffffff, 1).fillEllipse(x, y + 10, pw, pw * 0.5);
      const layer = this.add.container(x, y).setDepth(5 + up);
      const steam = text(this, x + pw / 2 - 12, y - 44, '♨', 30, '#ffffff', true).setVisible(false).setDepth(6 + up);
      const view: PlateView = { x, y, w: pw, sig: '', layer, steam };
      this.plates.push(view);
      const zone = this.add.zone(x, y - 10, pw, 110).setInteractive({ useHandCursor: true });
      makeSource(this, zone, {
        ghost: (gx, gy) => this.plateGhost(i, gx, gy),
        canDrag: () => this.live() && this.k.plates[i].parts.length > 0,
        targets: () => [...this.orderTargets(), this.binTarget()],
        onDrop: (tgt) => this.dropPlate(i, tgt),
        onTap: () => this.tapPlate(i),
        tapSlop: TAP_SLOP,
      });
    });
    // the sauce box: one steel box of small pots in front of the table
    if (tb.bins.length && !this.g.plain) {
      const xs = tb.bins.map((b) => b.x);
      const ys = tb.bins.map((b) => b.y);
      const half = tb.binW / 2 + 6;
      const g = this.add.graphics().setDepth(3 + up);
      const x0 = Math.min(...xs) - half, x1 = Math.max(...xs) + half;
      const y0 = Math.min(...ys) - tb.bins[0].h / 2 - 6, y1 = Math.max(...ys) + tb.bins[0].h / 2 + 6;
      g.fillStyle(COLORS.ink, 0.9).fillRoundedRect(x0 - 2, y0 - 2, x1 - x0 + 4, y1 - y0 + 4, 14);
      g.fillStyle(0xc9c5d8, 1).fillRoundedRect(x0, y0, x1 - x0, y1 - y0, 12);
    }
    for (const bin of tb.bins) this.buildBin(bin, true);
    const t = tb.trash;
    if (this.textures.exists('trash_can')) fit(this.add.image(t.x, t.y, 'trash_can'), tb.binW, Math.min(t.h, 130)).setDepth(25);
    else text(this, t.x, t.y, '🗑', 40, '#ffffff').setDepth(25);
  }

  /** A tray picture made fat: it fills its slot's width, stretched up to half as wide again as drawn. */
  private fatTray(pic: Phaser.GameObjects.GameObject, w: number, h: number): Phaser.GameObjects.GameObject {
    if (!(pic instanceof Phaser.GameObjects.Image)) return pic;
    const f = pic.frame;
    const sh = h / f.height;
    pic.setDisplaySize(Math.min(w, f.width * sh * 1.5), h);
    return pic;
  }

  /** A square tray with its name under it, all of it on screen. */
  private buildCell(bin: Bin, on: boolean): void {
    const it = bin.item, w = Math.min(bin.w, 124), nameH = 24, h = bin.h - nameH;
    const top = bin.y - bin.h / 2, cy = top + h / 2;
    const key = binArt(this.b, it);
    const pic = this.add.image(bin.x, cy, key).setDepth(26);
    // the tray keeps its shape, give or take a fifth
    pic.setDisplaySize(Math.min(w, (pic.width * h * 1.2) / pic.height), h);
    const label = text(this, bin.x, top + h + 12, tx(`branch.part.${it}`), 17, '#ffffff', true).setDepth(27);
    if (label.width > bin.w + 6) label.setScale((bin.w + 6) / label.width);
    if (!on) { pic.setAlpha(0.35); label.setAlpha(0.4); return; }
    const zone = this.add.zone(bin.x, bin.y, bin.w, bin.h).setInteractive({ useHandCursor: true });
    this.binSource(zone, bin);
  }

  /** One bin of an item: a tray picture or the ice bucket stands as it is, anything else sits in a pot. */
  private buildBin(bin: Bin, on: boolean): void {
    const it = bin.item;
    const w = bin.w;
    const key = binArt(this.b, it);
    if (this.g.plain) return this.buildCell(bin, on);
    const small = bin.h < this.g.binH;
    const standing = key.includes('_tray_') || key.includes('_bin_') || it === ICE;
    if (!standing) {
      const g = this.add.graphics().setDepth(25);
      // no tray picture yet (docs/art-request-15): a steel tray like the `*_trays` sheet, the item inside
      g.fillStyle(COLORS.ink, 0.85).fillRoundedRect(bin.x - w / 2 - 2, bin.y - bin.h / 2 - 2, w + 4, bin.h + 4, 10);
      g.fillStyle(0xd9d5ea, 1).fillRoundedRect(bin.x - w / 2, bin.y - bin.h / 2, w, bin.h, 8);
      g.fillStyle(0xf3f1fa, 1).fillRoundedRect(bin.x - w / 2 + 5, bin.y - bin.h / 2 + 5, w - 10, bin.h - 14, 6);
      g.fillStyle(0xa8a2c2, 1).fillRoundedRect(bin.x - w / 2, bin.y + bin.h / 2 - 9, w, 9, { tl: 0, tr: 0, bl: 8, br: 8 });
    }
    const pic = standing
      ? this.fatTray(branchImage(this, bin.x, bin.y, key, w + 4, bin.h).setDepth(26), w + 4, bin.h)
      : branchImage(this, bin.x, bin.y - (small ? 6 : 8), key, w - (small ? 10 : 6), bin.h - (small ? 16 : 22)).setDepth(26);
    const name = it === ICE ? tx('branch.part.ice') : tx(`branch.part.${it}`);
    // Amphawa's top sauce row (190 tall) spills down behind the bottom row: its labels sit at
    // the top of their own pots instead of the foot, where the bottom row would cover them.
    // kept clear of the screen's foot so the letters (and their stroke) are never cut in half
    const labelY = this.b === 'amphawa' && bin.h === 190 ? bin.y - bin.h / 2 + 20 : Math.min(bin.y + bin.h / 2 - (small ? 7 : 12), H - 36);
    const label = text(this, bin.x, labelY, name, this.b === 'beach' ? (small ? 12 : 13) : (small ? 15 : 17), '#ffffff', true)
      .setStroke('#2a1430', 4).setWordWrapWidth(w + 6).setAlign('center').setDepth(27);
    if (!on) {
      (pic as unknown as Phaser.GameObjects.Components.Alpha).setAlpha(0.45);
      label.setAlpha(0.5);
      return;
    }
    this.binSource(this.add.zone(bin.x, bin.y, w, bin.h).setInteractive({ useHandCursor: true }), bin);
  }

  private binSource(zone: Phaser.GameObjects.Zone, bin: Bin): void {
    const it = bin.item;
    makeSource(this, zone, {
      ghost: (gx, gy) => this.ghostOf(it, gx, gy),
      canDrag: () => this.live(),
      targets: () => [...this.slotTargets(it), ...(this.isPlatePart(it) ? this.plateTargets() : []), ...(this.isPlatePart(it) && soloDish(this.k, it) ? this.orderTargets() : [])],
      onDrop: (tgt) => this.dropItem(it, tgt),
      onTap: () => this.tapItem(it, bin.x),
      tapSlop: TAP_SLOP,
    });
  }

  // ---------------- helpers ----------------

  private live(): boolean {
    return !this.finished && !this.pauseLayer && !this.tipLayer && !this.intro && this.startIn <= 0;
  }

  private slotOf(v: SlotView) {
    return this.k.stations[v.st.id][v.i];
  }

  private slotPhase(v: SlotView) {
    return this.slotOf(v).phase;
  }

  private slotPart(v: SlotView): string | null {
    return this.slotOf(v).part;
  }

  private isPlatePart(it: string): boolean {
    if (!isPart(this.b, it)) return false;
    const p = branchPart(this.b, it);
    return p.from === 'tray' || p.from === 'pot';
  }

  private ghostOf(item: string, x: number, y: number): Phaser.GameObjects.Image {
    const key = item && this.textures.exists(itemArt(this.b, item)) ? itemArt(this.b, item) : '__WHITE';
    const img = this.add.image(x, y, key);
    const s = Math.min(90 / img.width, 80 / img.height);
    return img.setScale(s);
  }

  private plateGhost(i: number, x: number, y: number): Phaser.GameObjects.Image {
    const dish = this.plateLooksDone(this.k.plates[i].parts);
    const key = dish ? `br_${this.b}_dish_${dish}` : '';
    if (key && this.textures.exists(key)) {
      const img = this.add.image(x, y, key);
      return img.setScale(Math.min(130 / img.width, 110 / img.height));
    }
    return this.ghostOf(this.k.plates[i].parts[0] ?? '', x, y);
  }

  private slotTargets(item: string): DropTarget[] {
    return this.slots
      .filter((v) => this.takes(v, item))
      .map((v) => ({ id: `slot:${this.slots.indexOf(v)}`, bounds: () => new Phaser.Geom.Rectangle(v.x - v.r - 4, v.y - v.r - 4, v.r * 2 + 8, v.r * 2 + 8) }));
  }

  /** A station spot would take `item` dropped on it now. */
  private takes(v: SlotView, item: string): boolean {
    if (v.st.kind === 'blend') return blendTakes(this.k, v.st.id, v.i, item);
    return this.slotPhase(v) === 'empty' && v.st.kind !== 'fill' && v.st.kind !== 'shelf' && outputOf(this.k, v.st.id, item) !== null;
  }

  private plateTargets(): DropTarget[] {
    return this.plates.map((p, i) => ({ id: `plate:${i}`, bounds: () => new Phaser.Geom.Rectangle(p.x - p.w / 2, p.y - 70, p.w, 120) }));
  }

  /** The branch's own boss, moored in his boat. */
  private moored(v: OrderView): boolean {
    return !!this.rule && v.o.kind === 'boss';
  }

  /** Somebody in a boss show at the inn (the boss himself or his cast). */
  private inShow(o: Order): boolean {
    return !!this.k.show && !!o.cast;
  }

  /** Boats pass behind a moored boss: a menu always belongs to its own boat, then the boss comes before the boats behind him. */
  private bossTargets(): DropTarget[] {
    const box = (x: number, y: number, w: number, h: number) => new Phaser.Geom.Rectangle(x - w / 2, y, w, h);
    const foot = this.g.custY + 120;
    return [...this.orders.values()].filter((v) => !v.leaving).flatMap((v): DropTarget[] => {
      const id = `order:${v.o.id}`;
      const on = (b: () => Phaser.Geom.Rectangle) => () => (v.c.active ? b() : null);
      if (this.moored(v)) {
        return [{ id, rank: 1, bounds: on(() => box(v.c.x, this.g.bubbleY - 60, Math.max(BOSS_W, menuCard(v.o.dishes.length, true).w), foot - this.g.bubbleY + 60)) }];
      }
      const card = menuCard(v.o.dishes.length, true);
      return [
        { id, rank: 2, bounds: on(() => box(v.c.x + v.bubble.x, v.bubble.y - card.h / 2, card.w * v.bubble.scaleX, card.h)) },
        { id, rank: 0, bounds: on(() => box(v.c.x, v.bubble.y, this.seats.has(v.o.id) ? 130 : 260, foot - v.bubble.y)) },
      ];
    });
  }

  private orderTargets(): DropTarget[] {
    if (this.k.show) {
      const name = this.k.show.name;
      return [...this.orders.values()].filter((v) => !v.leaving && this.inShow(v.o) && v.o.dishes.length > 0).map((v) => {
        const p = showPlace(name, v.o.spot, v.o.cast!.role);
        return {
          id: `order:${v.o.id}`,
          bounds: (): Phaser.Geom.Rectangle | null => {
            if (!v.c.active) return null;
            // the dragon's card is a single sign, whatever is left of his nine
            const card = name === 'dragon' ? { w: 112, h: 106 } : menuCard(Math.max(1, v.o.dishes.length), true);
            const left = Math.min(v.c.x - p.w / 2, v.c.x + p.menuX - card.w / 2);
            const right = Math.max(v.c.x + p.w / 2, v.c.x + p.menuX + card.w / 2);
            const top = Math.min(p.menuY - card.h / 2, this.g.custY - p.h / 2);
            return new Phaser.Geom.Rectangle(left, top, right - left, this.g.counterY + 30 - top);
          },
        };
      });
    }
    if (this.rule) return this.bossTargets();
    return [...this.orders.values()].filter((v) => !v.leaving).map((v) => ({
      id: `order:${v.o.id}`,
      // the whole customer and their order bubble (beside the head on a boat) take the plate;
      // a boat moves under the finger, so its drop zone gets DRIFT_DROP_PAD of slack all round
      bounds: () => {
        if (!v.c.active) return null;
        const pad = v.boat ? DRIFT_DROP_PAD : 0;
        const padY = v.boat ? 30 : 0;
        if (this.seats.has(v.o.id)) {
          // a tour rider's menu is on their own side: the zone is the two of them, not their boatmate's
          const b = v.bubble.getBounds();
          const lo = Math.min(v.c.x - 115, b.left) - pad, hi = Math.max(v.c.x + 115, b.right) + pad;
          return new Phaser.Geom.Rectangle(lo, this.g.bubbleY - 60 - padY, hi - lo, this.g.custY + 120 - this.g.bubbleY + 60 + padY * 2);
        }
        return new Phaser.Geom.Rectangle(v.c.x - 115 - pad, this.g.bubbleY - 60 - padY, (v.boat ? 115 + 90 + v.bubble.getBounds().width : 230) + pad * 2, this.g.custY + 120 - this.g.bubbleY + 60 + padY * 2);
      },
    }));
  }

  private binTarget(): DropTarget {
    const t = this.lay.table.trash;
    return { id: 'bin', bounds: () => new Phaser.Geom.Rectangle(t.x - this.lay.table.binW / 2 - 6, t.y - t.h / 2, this.lay.table.binW + 12, t.h) };
  }

  /** The plate a part should go to: one it completes or fits, else any plate with room. */
  private bestPlate(part: string): number {
    const k = this.k;
    const fits = (i: number): boolean => {
      const parts = [...k.plates[i].parts, part];
      return k.spec.menu.some((d) => {
        const need = [...BRANCHES[this.b].dishes.find((x) => x.id === d)!.parts];
        return parts.every((p) => {
          const j = need.indexOf(p);
          if (j < 0) return false;
          need.splice(j, 1);
          return true;
        });
      });
    };
    const ok = (i: number): boolean => k.plates[i].parts.length < PLATE_MAX && !plateRuined(k, i);
    const order = k.plates.map((_, i) => i).filter(ok);
    return order.find((i) => k.plates[i].parts.length > 0 && fits(i)) ?? order.find((i) => k.plates[i].parts.length === 0) ?? -1;
  }

  // ---------------- actions ----------------

  /**
   * A tapped tray or pot item goes where it is most likely wanted: a blender jug waiting for it, a plate
   * it adds to, an empty spot that cooks it, then an empty plate.
   */
  private tapItem(it: string, fromX?: number): void {
    if (!this.live()) return;
    const half = this.slots.find((v) => this.slotPhase(v) === 'filling' && this.takes(v, it));
    if (half) {
      this.loadSlot(half, it);
      return;
    }
    const who = this.isPlatePart(it) ? this.wants(soloDish(this.k, it)) : null;
    if (who !== null) {
      this.after(serveItem(this.k, it, who), who);
      return;
    }
    const plate = this.isPlatePart(it) ? this.bestPlate(it) : -1;
    if (plate >= 0 && this.k.plates[plate].parts.length > 0 && this.putOnPlate(plate, it)) return;
    // an item stocked in two bins (Amphawa's pork) goes to the empty spot nearest the bin tapped
    const ready = this.slots.filter((v) => this.takes(v, it));
    const slot = fromX === undefined ? ready[0] : ready.sort((a, b) => Math.abs(a.x - fromX) - Math.abs(b.x - fromX))[0];
    if (slot) {
      this.loadSlot(slot, it);
      return;
    }
    if (plate >= 0 && this.putOnPlate(plate, it)) return;
    sfx('reject');
  }

  private dropItem(it: string, tgt: DropTarget): boolean {
    if (!this.live()) return false;
    const [kind, n] = tgt.id.split(':');
    if (kind === 'slot') return this.loadSlot(this.slots[Number(n)], it);
    if (kind === 'plate') return this.putOnPlate(Number(n), it);
    if (kind === 'order') return this.after(serveItem(this.k, it, Number(n)), Number(n));
    return false;
  }

  private loadSlot(v: SlotView, input: string): boolean {
    if (!load(this.k, v.st.id, v.i, input)) {
      sfx('reject');
      return false;
    }
    const own = this.b === 'isekai' ? LOAD_SFX[v.st.id] : undefined;
    if (own) isekaiSfx(own);
    else sfx(v.st.kind === 'grill' ? 'sizzle' : 'tap');
    this.machineFx(v);
    return true;
  }

  private machineFx(v: SlotView): void {
    if (!this.fx) return;
    const near = [...(this.machinePics.get(v.st.id) ?? [])].sort((a, b) => Math.abs(a.x - v.x) - Math.abs(b.x - v.x))[0];
    this.fx.machine(v.st.id, v, near ?? null);
  }

  private putOnPlate(p: number, part: string): boolean {
    if (!addToPlate(this.k, p, part)) {
      sfx('reject');
      return false;
    }
    sfx('tap');
    if (plateRuined(this.k, p)) {
      sfx('angry');
      this.toast(tx('branch.hint.ruined'), TXT.bad, 560);
    }
    return true;
  }

  private tapSlot(v: SlotView): void {
    if (!this.live()) return;
    const ph = this.slotPhase(v);
    if (v.st.kind === 'fill' && ph === 'empty') {
      this.loadSlot(v, v.st.makes[v.i % v.st.makes.length]);
      return;
    }
    if (ph === 'burnt') {
      trash(this.k, v.st.id, v.i);
      sfx('trash');
      return;
    }
    if (ph === 'ready') {
      const who = this.wants(this.soloAt(v));
      if (who !== null) {
        this.slotToOrder(v, who);
        return;
      }
      const part = this.slotPart(v)!;
      const p = this.bestPlate(part);
      if (p < 0 || !this.slotToPlate(v, p)) sfx('reject');
      return;
    }
    sfx('reject');
  }

  private slotToPlate(v: SlotView, p: number): boolean {
    if (!this.live()) return false;
    const part = this.slotPart(v);
    const plate = this.k.plates[p];
    if (!part || this.slotPhase(v) !== 'ready' || !plate || plate.parts.length >= PLATE_MAX || plateRuined(this.k, p)) return false;
    take(this.k, v.st.id, v.i);
    return this.putOnPlate(p, part);
  }

  /** The dish a station spot's ready part is by itself (a drink, plain soft serve), or null. */
  private soloAt(v: SlotView): string | null {
    const part = this.slotPhase(v) === 'ready' ? this.slotPart(v) : null;
    return part ? soloDish(this.k, part) : null;
  }

  /** The most impatient customer on screen who wants `dish`, or null. */
  private wants(dish: string | null): number | null {
    if (!dish) return null;
    const o = [...this.k.orders].filter((x) => x.dishes.includes(dish) && this.orders.has(x.id)).sort((a, b) => a.patience - b.patience)[0];
    return o ? o.id : null;
  }

  private slotToOrder(v: SlotView, orderId: number): boolean {
    if (!this.live()) return false;
    return this.after(serveFromSlot(this.k, v.st.id, v.i, orderId), orderId);
  }

  /** Events of a serve; a refused one shakes the customer. */
  private after(ev: KitchenEvent[], orderId: number): boolean {
    if (ev.length === 0) {
      sfx('reject');
      const v = this.orders.get(orderId);
      if (v) this.tweens.add({ targets: v.c, x: v.c.x + 8, duration: 40, yoyo: true, repeat: 2 });
      return false;
    }
    this.handle(ev);
    return ev.some((e) => e.type === 'served');
  }

  private tapPlate(i: number): void {
    if (!this.live()) return;
    if (plateRuined(this.k, i)) {
      binPlate(this.k, i);
      sfx('trash');
      return;
    }
    const dish = plateDish(this.k, i);
    if (!dish) {
      sfx('reject');
      return;
    }
    // the most impatient customer who wants it
    const want = [...this.k.orders].filter((o) => o.dishes.includes(dish) && this.orders.has(o.id)).sort((a, b) => a.patience - b.patience)[0];
    if (!want) {
      sfx('reject');
      return;
    }
    this.serveTo(i, want.id);
  }

  private dropPlate(i: number, tgt: DropTarget): boolean {
    if (!this.live()) return false;
    if (tgt.id === 'bin') {
      binPlate(this.k, i);
      sfx('trash');
      return true;
    }
    return this.serveTo(i, Number(tgt.id.split(':')[1]));
  }

  private serveTo(plate: number, orderId: number): boolean {
    const ev = serve(this.k, plate, orderId);
    if (ev.length === 0) {
      sfx('reject');
      const v = this.orders.get(orderId);
      if (v) this.tweens.add({ targets: v.c, x: v.c.x + 8, duration: 40, yoyo: true, repeat: 2 });
      return false;
    }
    this.handle(ev);
    return ev.some((e) => e.type === 'served');
  }

  // ---------------- the round ----------------

  private showTips(done: () => void): void {
    const save = getSave().branches[this.b];
    const used = stationsFor(this.b, this.k.spec.menu);
    // drink machines and blenders serve straight to the customer since v0.7.0: their card shows once more
    const tipId = (s: { id: string; kind: string }): string => (s.kind === 'fill' || s.kind === 'blend' ? `${s.id}:2` : s.id);
    const kinds = BRANCHES[this.b].stations.filter((s) => used.has(s.id) && !save.tips.includes(tipId(s)));
    const first = !save.tips.includes('_gimmick');
    const list: { id: string; title: string; body: string; guest?: GuestId }[] = [];
    if (first) list.push({ id: '_gimmick', title: tx(`branch.name.${this.b}`), body: `${tx(`branch.gimmick.${BRANCHES[this.b].gimmick}`)}\n${tx('branch.hint.drag')}` });
    // the woven fan's effect is shown once, the first round it is owned
    if (this.b === 'amphawa' && this.k.stats.fan && !save.tips.includes('fan')) list.push({ id: 'fan', title: tx('branch.upg.fan'), body: tx('branch.tip.fan') });
    for (const s of kinds) list.push({ id: tipId(s), title: tx('branch.tip.title', { station: tx(`branch.station.${s.id}`) }), body: tx(`branch.tip.${s.kind}`) });
    // the inn's own customers are introduced once each, on the first level they come to
    if (this.k.gimmick.kind === 'guests') for (const g of guestCards(this.k.spec.level, save.tips)) list.push({ id: `guest:${g}`, title: tx(`branch.guest.${g}`), body: tx(`branch.quirk.${g}`), guest: g });
    const next = (): void => {
      const tip = list.shift();
      if (!tip) {
        this.tipLayer = null;
        done();
        return;
      }
      const bg = this.add.graphics().setDepth(140);
      bg.fillStyle(0x000000, 0.6).fillRect(FULL.x, FULL.y, FULL.w, FULL.h);
      bg.setInteractive(new Phaser.Geom.Rectangle(FULL.x, FULL.y, FULL.w, FULL.h), Phaser.Geom.Rectangle.Contains);
      const card = panel(this, W / 2, 330, 860, 320, 0x3a1d2e).setDepth(141);
      const title = text(this, W / 2, 212, tip.title, 38, TXT.gold, true).setStroke('#2a1430', 8).setDepth(142);
      const body = text(this, W / 2, 320, tip.body, 26, '#ffffff', true).setAlign('center').setLineSpacing(8).setDepth(142);
      const extra: Obj[] = [];
      if (tip.guest) {
        // the customer on the left, who they are beside them
        body.setFontSize(30).setWordWrapCallback(wrapWords(500)).setX(W / 2 + 120);
        title.setX(W / 2 + 120);
        extra.push((branchImage(this, W / 2 - 290, 322, `${guestWho(tip.guest)}_happy`, 220, 270) as Obj & Phaser.GameObjects.Components.Depth).setDepth(142));
        extra.push(drawGuestIcon(this, W / 2 - 196, 218, tip.guest, 60).setDepth(143));
      } else body.setWordWrapWidth(780);
      const ok = button(this, tip.guest ? W / 2 + 120 : W / 2, 440, tx('branch.tip.ok'), () => {
        unlockAudio();
        sfx('tap');
        for (const o of this.tipLayer ?? []) o.destroy();
        updateSave((sv) => seeBranchTip(sv, this.b, tip.id));
        next();
      }, { w: 280, h: 72, size: 30, fill: COLORS.lettuce }).setDepth(142);
      this.tipLayer = [bg, card, title, body, ok, ...extra];
    };
    if (list.length === 0) done();
    else next();
  }

  // ---------------- first cook of a new dish ----------------

  private startGuides(done: () => void, onlyDish?: string, snap?: RoundSnap): void {
    const list = onlyDish ? [onlyDish] : dishesToGuide(this.k.spec.menu, getSave().branches[this.b].tips);
    if (list.length === 0) {
      done();
      return;
    }
    const view = new TutorialView(this, () => this.skipGuides(), () => undefined);
    this.guide = { view, list, dish: '', orderId: -1, done, ending: false, snap: snap ?? null };
    this.nextGuide();
  }

  private nextGuide(): void {
    const g = this.guide!;
    const dish = g.list.shift();
    if (!dish) {
      g.view.destroy();
      const snap = g.snap;
      this.guide = null;
      if (snap) this.restoreRound(snap);
      else endPractice(this.k);
      this.draw();
      g.done();
      return;
    }
    const o = practiceOrder(this.k, dish);
    Object.assign(g, { dish, orderId: o.id, ending: false });
    this.addOrder(o.id);
  }

  /** Skip: every dish on this menu counts as learnt (a replay teaches nothing new to save). */
  private skipGuides(): void {
    const g = this.guide;
    if (!g || g.ending) return;
    if (!g.snap) updateSave((sv) => this.k.spec.menu.reduce((acc, d) => seeBranchTip(acc, this.b, guideTipId(d)), sv));
    this.leave(g.orderId, false);
    g.list = [];
    g.view.hide();
    this.nextGuide();
  }

  /** The round as it is now, to put back after a mid-round tutorial replay (the rng sequence is not rewound). */
  private snapRound(): RoundSnap {
    return { ...snapKitchen(this.k), fanTarget: this.fanTarget, fanBase: { ...this.fanBase } };
  }

  /** Put the snapshotted round back and rebuild its order views where they were left. */
  private restoreRound({ fanTarget, fanBase, ...kitchen }: RoundSnap): void {
    const k = this.k;
    restoreKitchen(k, kitchen);
    const at = new Map([...this.orders.values()].filter((v) => !v.leaving).map((v) => [v.o.id, v.c.x]));
    for (const v of this.orders.values()) {
      this.fx?.clear(v.o.id);
      v.c.destroy();
    }
    this.orders.clear();
    for (const o of k.orders) {
      this.addOrder(o.id);
      const v = this.orders.get(o.id);
      const x = at.get(o.id);
      if (v && x !== undefined) v.c.x = x;
    }
    this.fanBase = { ...fanBase };
    this.fanTarget = fanTarget;
    if (this.fanImg) {
      this.fanTween?.stop();
      this.fanTween = null;
      if (fanTarget) {
        const stand = this.lay.stations.find((x) => x.st.id === fanTarget);
        if (stand) {
          this.fanImg.setPosition(stand.x + stand.w / 2, (this.g.machineTop + this.g.machineBottom) / 2);
          this.dropFan(this.fanImg);
        } else this.fanImg.setPosition(this.fanHome.x, this.fanHome.y);
      } else this.fanImg.setPosition(this.fanHome.x, this.fanHome.y);
      this.fanImg.setAngle(0).setDepth(40);
    }
  }

  /** Pause-menu replay: teach one dish hands-on, then put the round back exactly as it was. */
  private replayDish(dish: string): void {
    if (this.guide || this.fanGuide || this.finished || this.tipLayer) return;
    const snap = this.snapRound();
    this.pauseLayer?.destroy();
    this.pauseLayer = null;
    this.startGuides(() => this.pause(t('game.paused')), dish, snap);
  }

  /** Pause-menu fan replay (fan owned only): show dragging the fan onto a stove, then put the round back. */
  private replayFan(): void {
    if (this.guide || this.fanGuide || this.finished || this.tipLayer || !this.fanImg) return;
    const snap = this.snapRound();
    this.pauseLayer?.destroy();
    this.pauseLayer = null;
    this.fanGuide = { snap };
    const view = new TutorialView(this, () => this.finishFanGuide(true), () => undefined);
    this.fanGuideView = view;
    const stand = this.lay.stations.find((s) => s.st.id === 'griddle')!;
    view.show({
      title: tx('branch.upg.fan'),
      text: tx('branch.tip.fan'),
      at: { x: this.fanImg.x, y: this.fanImg.y },
      to: { x: stand.x + stand.w / 2, y: (this.g.machineTop + this.g.machineBottom) / 2 },
      waiting: false,
      info: false,
      bubbleX: W - 340,
      bubbleW: 600,
    });
  }

  private finishFanGuide(skipped: boolean): void {
    const fg = this.fanGuide;
    if (!fg) return;
    this.fanGuide = null;
    this.fanGuideView?.destroy();
    this.fanGuideView = null;
    const reopen = (): void => {
      this.restoreRound(fg.snap);
      this.draw();
      this.pause(t('game.paused'));
    };
    if (skipped) reopen();
    else {
      this.toast(tx('branch.pause.fanDone'), TXT.good, 330);
      this.time.delayedCall(900, reopen);
    }
  }

  private stepGuide(): void {
    const g = this.guide!;
    if (g.ending) return;
    const s = guideStep(this.k, g.orderId);
    const dishName = tx(`branch.dish.${g.dish}`);
    if (!s) {
      g.ending = true;
      updateSave((sv) => seeBranchTip(sv, this.b, guideTipId(g.dish)));
      g.view.hide();
      this.toast(tx('branch.guide.done', { dish: dishName }), TXT.good, 330);
      this.time.delayedCall(1500, () => this.nextGuide());
      return;
    }
    // a whole drink out of a blender has its dish's name
    const name = (it?: string) => (!it ? '' : it === ICE ? tx('branch.part.ice') : isPart(this.b, it) && branchPart(this.b, it).dishPic ? tx(`branch.dish.${BRANCHES[this.b].dishes.find((d) => d.parts.includes(it))!.id}`) : tx(`branch.part.${it}`));
    g.view.show({
      title: g.snap ? dishName : tx('branch.guide.title', { dish: dishName }),
      text: tx(s.text, { item: name(s.item), station: s.station ? tx(`branch.station.${s.station}`) : '' }),
      at: this.guidePoint(s.at),
      to: s.to ? this.guidePoint(s.to) : undefined,
      waiting: s.waiting,
      info: false,
      bubbleX: W - 340,
      bubbleW: 600,
    });
  }

  private guidePoint(at: GuideAt): { x: number; y: number } {
    if ('bin' in at) {
      const bin = [...this.lay.stations.flatMap((st) => st.bins), ...this.lay.table.bins].find((x) => x.item === at.bin);
      return bin ? { x: bin.x, y: Math.min(bin.y - bin.h * 0.2, H - 70) } : { x: W / 2, y: H - 70 };
    }
    if ('slot' in at) {
      const v = this.slots.find((x) => x.st.id === at.slot.station && x.i === at.slot.i);
      return v ? { x: v.x, y: v.y } : { x: W / 2, y: this.g.slotY };
    }
    if ('plate' in at) {
      const p = this.plates[at.plate];
      return { x: p.x, y: p.y };
    }
    const v = this.orders.get(at.order);
    if (!v) return { x: W / 2, y: this.g.custY };
    // on a boat there is no drawn customer to point at: point at the order bubble beside it
    if (this.k.gimmick.kind === 'drift' && v.o.kind !== 'boss') return { x: v.c.x + v.bubble.x, y: v.bubble.y };
    return { x: v.c.x, y: this.g.custY };
  }

  /** A boss show at the inn: he makes his entrance before the round; the clock waits for him. */
  private startShowIntro(then: () => void): boolean {
    const show = this.k.show;
    if (!show || !this.stage) return false;
    const o = moorBoss(this.k);
    if (!o) {
      then();
      return true;
    }
    this.addOrder(o.id);
    const v = this.orders.get(o.id)!;
    this.tweens.killTweensOf(v.c);
    v.c.setAlpha(0).setY(0);
    v.bubble.setVisible(false);
    v.patience.setVisible(false);
    this.pauseBtn.setVisible(false);
    this.quake = 0;
    const say = (key: string) => tx(`branch.boss.${show.name}.${key}`);
    const id = bossTipId(this.level);
    const p = this.stage.placeOf(show.name, o);
    const ctx = {
      c: v.c,
      who: (): ActBody | null => {
        const w = this.orders.get(o.id)?.who;
        return w instanceof Phaser.GameObjects.Image ? w : null;
      },
      x: this.orderX(o),
      y: this.stage.aimY(p),
      fx: this.fx,
      puffSound: () => isekaiSfx('smoke'),
      squelchSound: () => isekaiSfx('squelch'),
      roarSound: () => isekaiSfx('roar'),
      bellSound: () => isekaiSfx('bell'),
      splashSound: () => isekaiSfx('splash'),
      shake: () => { this.quake = 1; },
      counterY: this.g.counterY,
    };
    const texts = { title: say('title'), name: say('name'), quote: say('quote'), hint: say('hint'), skip: tx('branch.boss.skip') };
    const short = getSave().branches[this.b].tips.includes(id);
    const done = () => {
      this.intro = null;
      updateSave((s) => seeBranchTip(s, this.b, id));
      this.pauseBtn.setVisible(true);
      const now = this.orders.get(o.id);
      if (now) {
        now.patience.setVisible(true);
        now.bubble.setVisible(true);
        this.tweens.add({ targets: now.bubble, scale: { from: 0.3, to: SHOW_BUBBLE_SCALE }, duration: 250, ease: 'Back.out' });
      }
      if (show.name === 'pirates') {
        // the crew comes aboard the counter now the ship has moored and her captain is ashore
        this.syncShow();
        for (const v of this.orders.values()) {
          if (v.o.cast?.role === 'crew' && this.fx) this.fx.puff({ x: v.c.x, y: this.g.custY }, `show-${v.o.id}`);
        }
        isekaiSfx('bell');
      }
      then();
    };
    this.intro = show.name === 'ninja'
      ? ninjaIntro(this, ctx, texts, short, done)
      : show.name === 'slime'
        ? slimeIntro(this, ctx, texts, short, done)
        : show.name === 'dragon'
          ? dragonIntro(this, ctx, texts, short, done)
          : show.name === 'pirates'
            ? pirateIntro(this, ctx, texts, short, done)
            : new BossIntro(this, {
              act: new FadeAct(ctx),
              art: `br_isekai_boss_${SHOW_ART[show.name]}_in`,
              boss: show.name,
              texts,
              short,
              done,
            });
    this.draw();
    this.intro.update(0);
    return true;
  }

  /** A branch boss sails in before the round; the clock waits for him. */
  private startIntro(then: () => void): void {
    if (this.startShowIntro(then)) return;
    const o = this.rule && moorBoss(this.k);
    if (!this.rule || !o) {
      then();
      return;
    }
    this.addOrder(o.id);
    const v = this.orders.get(o.id)!;
    this.tweens.killTweensOf(v.c);
    v.c.setAlpha(1).setY(0);
    v.bubble.setVisible(false);
    v.patience.setVisible(false);
    this.pauseBtn.setVisible(false);
    const say = (k: string) => tx(`branch.boss.${this.rule!.name}.${k}`);
    const id = bossTipId(this.level);
    this.intro = new BossIntro(this, {
      act: new BoatAct(this, { boat: v.c, x: this.orderX(o), w: BOSS_W, waterY: this.g.counterY, left: edges(this).left }), art: `${o.who}_ok`, boss: this.rule.name,
      texts: { title: say('title'), name: say('name'), quote: say('quote'), hint: say('hint'), skip: tx('branch.boss.skip') },
      short: getSave().branches[this.b].tips.includes(id),
      done: () => {
        this.intro = null;
        updateSave((s) => seeBranchTip(s, this.b, id));
        this.pauseBtn.setVisible(true);
        v.patience.setVisible(true);
        v.bubble.setVisible(true);
        this.tweens.add({ targets: v.bubble, scale: { from: 0.3, to: BOSS_MENU.scale }, duration: 250, ease: 'Back.out' });
        then();
      },
    });
    this.draw();
    this.intro.update(0);
  }

  private countIn(): void {
    this.startIn = 1.2;
    const goal = this.k.show
      ? tx(`branch.boss.${this.k.show.name}.goal`, { n: this.k.show.total })
      : this.rule
        ? tx('branch.boss.goal', { name: tx(`branch.boss.${this.rule.name}.name`), n: this.k.boss!.total })
        : tx('branch.rules.one', { n: this.k.target });
    const menu = this.k.spec.menu.map((d) => tx(`branch.dish.${d}`)).join(' · ');
    const go = text(this, W / 2, 300, `${goal}\n${menu}`, 36, TXT.gold, true)
      .setStroke('#2a1430', 10).setAlign('center').setWordWrapWidth(1000).setDepth(150);
    sfx('go');
    this.tweens.add({ targets: go, scale: { from: 0.7, to: 1 }, duration: 300, ease: 'Back.out' });
    this.tweens.add({ targets: go, alpha: 0, delay: 1600, duration: 400, onComplete: () => go.destroy() });
  }

  update(_t: number, dms: number): void {
    const dt = dms / 1000;
    if (this.outro) {
      this.sailOff(dt, dms);
      return;
    }
    if (this.finished || this.pauseLayer || this.tipLayer) return;
    if (this.intro) {
      this.draw(dms);
      this.intro.update(dt);
      // the intro puts the camera where it wants it every frame, so a shudder is laid over that here
      if (this.quake > 0) {
        const cam = this.cameras.main;
        const amp = 5 * this.quake;
        cam.scrollX += (Math.random() * 2 - 1) * amp;
        cam.scrollY += (Math.random() * 2 - 1) * amp;
        this.quake = Math.max(0, this.quake - dt / 0.43);
      }
      return;
    }
    if (this.guide || this.fanGuide) {
      if (this.guide) {
        practiceTick(this.k, dt);
        this.stepGuide();
      }
      this.draw(dms);
      return;
    }
    if (this.startIn > 0) {
      this.startIn -= dt;
      this.draw(dms);
      return;
    }
    this.handle(tickKitchen(this.k, dt));
    this.draw(dms);
  }

  private handle(events: KitchenEvent[]): void {
    for (const e of events) {
      switch (e.type) {
        case 'arrive': {
          this.addOrder(e.orderId);
          const g = this.orders.get(e.orderId)?.o.guest;
          const enter = g && ENTER_SFX[g.id];
          if (enter) isekaiSfx(enter);
          break;
        }
        case 'paid':
          sfx('coin');
          this.float(e.orderId, `+${e.coins}`, TXT.gold);
          this.leave(e.orderId, true);
          break;
        case 'served': sfx('serve'); this.bossFeels(e.orderId, 'happy'); break;
        case 'left':
          sfx('angry');
          if (e.fine) this.float(e.orderId, tx('branch.fine', { n: e.fine }), TXT.bad);
          this.leave(e.orderId, false);
          break;
        case 'fine': sfx('reject'); this.float(e.orderId, tx('branch.fine', { n: e.coins }), TXT.bad); break;
        case 'hotTip': this.float(e.orderId, tx('branch.hot', { n: e.coins }), TXT.pink, -40); break;
        case 'course': sfx('coin'); this.float(e.orderId, `+${e.coins}`, TXT.gold); this.bossFeels(e.orderId, 'eat'); break;
        case 'bossFull':
          if (e.coins > 0) this.float(e.orderId, `+${e.coins}`, TXT.good, -40);
          this.bossFeels(e.orderId, 'eat');
          if (!this.k.show) this.leave(e.orderId, true);
          break;
        case 'bossHungry': sfx('angry'); this.bossFeels(e.orderId, 'angry'); break;
        case 'show': {
          // the dragon tasting a wrong dish, or his fire when the secret is found
          if (e.what === 'wrong' || e.what === 'right') {
            this.bossFeels(e.orderId, e.what);
            if (e.what === 'right') {
              const v = this.orders.get(e.orderId);
              if (this.fx && v) {
                // fire breathes out from him and sweeps across the kitchen
                for (const [dx, dy] of [[0, -36], [-190, -18], [190, -18]]) {
                  this.fx.flames({ x: v.c.x + dx, y: this.g.custY - 48 + dy }, `show-${v.o.id}`);
                }
              }
              this.cameras.main.shake(260, 0.004);
              isekaiSfx('roar');
              isekaiSfx('flame');
            }
            break;
          }
          // a fed crewman walks out and the next comes aboard: smoke where he stood and where his replacement sits, and the ship's bell
          if (e.what === 'crew') {
            const at = new Map<number, number>();
            for (const v of this.orders.values()) if (this.inShow(v.o)) at.set(v.o.id, v.c.x);
            this.syncShow();
            if (this.fx) {
              for (const v of this.orders.values()) {
                if (this.inShow(v.o) && !at.has(v.o.id)) this.fx.puff({ x: v.c.x, y: this.g.custY }, `show-${v.o.id}`);
              }
              for (const [id, x] of at) {
                if (!this.orders.has(id)) this.fx.puff({ x, y: this.g.custY }, `show-${id}`);
              }
            }
            isekaiSfx('bell');
            break;
          }
          // smoke over the whole cast, then the new bodies in it (a split, the goblins or the change into a man)
          const at = new Map<number, number>();
          if (this.fx) for (const v of this.orders.values()) if (this.inShow(v.o)) at.set(v.o.id, v.c.x);
          this.syncShow();
          if (this.fx) {
            const done = new Set<number>();
            for (const v of this.orders.values()) {
              if (this.inShow(v.o) && !done.has(v.o.id)) {
                // the king changes in a flash of light; everyone else comes or goes in smoke
                if (e.what === 'transform' && v.o.cast?.role === 'boss') this.fx.shine({ x: v.c.x, y: this.g.custY - 37 }, `show-${v.o.id}`);
                else this.fx.puff({ x: v.c.x, y: this.g.custY }, `show-${v.o.id}`);
                done.add(v.o.id);
              }
            }
            for (const [id, x] of at) if (!done.has(id)) this.fx.puff({ x, y: this.g.custY }, `show-${id}`);
          }
          isekaiSfx(e.what === 'transform' ? 'morph' : e.what === 'summon' || this.k.show?.name === 'slime' ? 'squelch' : 'smoke');
          break;
        }
        case 'ready':
          if (this.b === 'isekai' && e.station === 'cauldron') {
            isekaiSfx('bubble');
            const pot = this.slots.find((s) => s.st.id === e.station && s.i === e.slot);
            if (pot) this.machineFx(pot);
          } else sfx('ready');
          break;
        case 'guest': isekaiSfx(MOMENT_SFX[e.what]); this.guestFx(e.orderId, e.what); break;
        case 'burnt': sfx('angry'); break;
        case 'waveSoon': this.toast(tx('branch.waveSoon'), TXT.gold, 300); break;
        case 'wave': this.cameras.main.shake(300, 0.004); this.toast(tx('branch.wave'), TXT.pink, 300); break;
        case 'end': this.finish(); break;
        default: break;
      }
    }
  }

  /** The cast on screen follows the cast in the kitchen: bodies arrive and vanish at a phase change. */
  private syncShow(): void {
    if (!this.k.show) return;
    const alive = new Set(this.k.orders.map((o) => o.id));
    for (const o of this.k.orders) if (o.cast && !this.orders.has(o.id)) this.addOrder(o.id);
    for (const [id, v] of [...this.orders]) {
      if (v.o.cast && !alive.has(id)) {
        this.fx?.clear(id);
        v.c.destroy();
        this.orders.delete(id);
      }
    }
  }

  private guestFx(id: number, what: GuestMoment): void {
    const v = this.orders.get(id);
    if (!this.fx || !v) return;
    this.drawOrder(v); // the picture they change into is the one the effect plays on
    const at = (o: OrderView): { x: number; y: number } => ({ x: o.c.x, y: this.g.custY });
    const rest = [...this.orders.values()].filter((x) => x !== v && !x.leaving && x.o.kind !== 'boss');
    this.fx.moment(what, at(v), rest.map(at), id, v.who instanceof Phaser.GameObjects.Image ? v.who : null);
  }

  /** A fighter who changed burns; the demon's mist reaches whoever stands next to him; a wizard about to change his mind shakes his wand. */
  private drawAuras(dtMs: number): void {
    if (!this.fx) return;
    const here = [...this.orders.values()].filter((v) => !v.leaving && v.o.kind !== 'boss');
    const list: Aura[] = [];
    for (const v of here) {
      const at = { x: v.c.x, y: this.g.custY };
      if (v.o.guest?.powered) list.push({ orderId: v.o.id, kind: 'fire', at });
      if (v.o.guest?.wandIn !== undefined && !v.o.guest.changed) list.push({ orderId: v.o.id, kind: 'wand', at });
      if (here.some((d) => d.o.guest?.id === 'demon' && Math.abs(d.o.spot - v.o.spot) <= 1)) list.push({ orderId: v.o.id, kind: 'mist', at });
    }
    this.fx.auras(list, dtMs);
  }

  private bossFeels(id: number, mood: FeelMood): void {
    const v = this.orders.get(id);
    if (v && (this.moored(v) || this.inShow(v.o))) v.flash = { mood, ms: mood === 'angry' ? BOSS_CROSS_MS : BOSS_HAPPY_MS };
  }

  // ---------------- drawing ----------------

  private frameDt = 16.7;

  /** The time left as a strip under the HUD, and the end-of-round countdown, as in the main shop. */
  private drawTimeBar(left: number): void {
    const { left: L, right: R } = edges(this);
    const g = this.hud.timeBar.clear();
    g.fillStyle(COLORS.nightDeep, 0.85).fillRect(L, HUD_H + 1, R - L, 8);
    g.fillStyle(left <= LAST_CALL_SEC ? COLORS.tomato : left <= 20 ? COLORS.mustard : COLORS.lettuce, 1)
      .fillRect(L, HUD_H + 1, (R - L) * Phaser.Math.Clamp(1 - this.k.time / this.k.seconds, 0, 1), 8);
    const beat = lastCall(this.lastSec, left);
    this.lastSec = left;
    if (beat.hurry) setMusicTempo(1.25);
    if (beat.tick) {
      const { time } = this.hud;
      sfx('tick');
      this.tweens.killTweensOf(time);
      this.tweens.add({ targets: time.setScale(1), scale: 1.3, duration: 110, yoyo: true, ease: 'Quad.Out' });
    }
    if (beat.big) {
      const n = this.hud.lastNum;
      this.tweens.killTweensOf(n);
      n.setText(String(left)).setAlpha(0.35).setScale(1.2);
      this.tweens.add({ targets: n, alpha: 0, scale: 0.9, duration: 900 });
    }
  }

  private draw(dtMs = 16.7): void {
    this.frameDt = dtMs;
    this.computeSeats();
    const k = this.k;
    this.hud.coins.setText(`${k.coins} / ${k.target}`);
    const left = Math.max(0, Math.ceil(k.seconds - k.time));
    this.hud.time.setText(`${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}`).setColor(left <= LAST_CALL_SEC ? TXT.bad : '#ffffff');
    this.drawTimeBar(left);
    this.hud.bar.clear();
    bar(this.hud.bar, 560, HUD_H / 2 + 20, 400, 8, Math.min(1, k.coins / Math.max(1, k.target)), COLORS.lettuce);
    if (this.k.show && this.stage) {
      this.stage.syncSign(this.k.show, tx('branch.boss.served', { n: this.k.show.served, of: this.k.show.total }));
    }
    for (const v of this.slots) this.drawSlot(v);
    this.plates.forEach((v, i) => this.drawPlate(v, i));
    for (const v of this.orders.values()) {
      this.drawOrder(v);
      if (v.c.active) this.followRide(v);
    }
    this.layoutBubbles();
    this.syncBoatHull();
    this.drawAuras(dtMs);
  }

  /** Amphawa drift customers: two orders in one boat (Order.boat, set as it comes in) ride the tour
   *  boat with the boatman rowing at the stern; everyone else rides solo in a normal boat. */
  private computeSeats(): void {
    this.seats.clear();
    this.boatGroups = [];
    if (this.k.gimmick.kind !== 'drift') return;
    const act = [...this.orders.values()].filter((v) => !v.leaving && v.o.kind !== 'boss');
    const byPair = new Map<number, OrderView[]>();
    for (const v of act) {
      const key = v.o.boat;
      byPair.set(key, [...(byPair.get(key) ?? []), v]);
    }
    const DX = 125;
    const groups: { anchor: number; members: OrderView[]; style: number }[] = [];
    for (const [k, members] of byPair) {
      if (members.length < 2) continue;
      const sorted = [...members].sort((a, b) => a.o.id - b.o.id);
      groups.push({ anchor: this.orderX(sorted[0].o), members: sorted, style: k });
    }
    groups.sort((a, b) => a.anchor - b.anchor);
    for (const { anchor, members, style } of groups) {
      const half = (members.length - 1) * DX;
      // the hull rides at its true anchor with no screen clamping: it sails in from off the left
      // edge and out off the right at the boats' own pace, instead of flashing in, parking at
      // the edge while the anchor catches up, then flowing away
      let a = anchor;
      // never jump back: hold the furthest anchor reached instead
      a = Math.max(a, this.groupAnchors.get(style) ?? a);
      this.groupAnchors.set(style, a);
      const lo = a - half - 285, hi = a + 130;
      const centerX = (lo + hi) / 2;
      const w = GROUP_W[style % GROUP_W.length] * LANES[this.lanes.of(style)].scale;
      // where each pair's two riders sit in its picture, as a fraction of the hull from the stern
      const frac = GROUP_FRACS[style % GROUP_FRACS.length];
      members.forEach((v, i) => this.seats.set(v.o.id, { x: centerX + (frac[i] - 0.5) * w, seat: i, groupSize: members.length, driverX: 0 }));
      this.boatGroups.push({ centerX, w, style: style % GROUP_FRACS.length, key: style, anchor });
    }
    for (const key of [...this.groupAnchors.keys()]) if (!groups.some((g) => g.style === key)) this.groupAnchors.delete(key);
  }

  /** Drift menus float above the boats, never on them: a pair's menus sit outside its two riders,
   *  and the row is pushed apart so no two menus (and no menu and boat) ever overlap. */
  private layoutBubbles(): void {
    if (this.k.gimmick.kind !== 'drift') return;
    const scr = edges(this);
    const items = [...this.orders.values()]
      .filter((v) => !v.leaving && v.o.kind !== 'boss' && v.bubble.list.length > 0)
      .map((v) => {
        const w = menuCard(v.o.dishes.length, true).w + 3; // + the card's outline
        const seat = this.seats.get(v.o.id);
        const want = seat ? pairMenuX(seat.seat, seat.x, w) : v.c.x;
        return { v, w, want, y: seat || this.rule ? PAIR_BUBBLE_Y : SOLO_BUBBLE_Y };
      });
    if (this.rule) {
      const boss = [...this.orders.values()].find((v) => this.moored(v) && !v.leaving);
      // one width for the whole round, however many of his dishes are still on the card
      const clear = Math.max(menuCard(this.rule.atOnce, true).w + 90, BOSS_CLEAR);
      const spots = this.row.step(items.map((it) => ({ id: it.v.o.id, w: it.w, want: it.want })), boss ? { x: this.orderX(boss.o), w: clear } : null, scr.left, scr.right, this.frameDt / 1000);
      items.forEach((it, i) => it.v.bubble.setPosition(spots[i].x - it.v.c.x, it.y).setScale(spots[i].s, 1));
      return;
    }
    const xs = bubbleRow(items, scr.left, scr.right);
    items.forEach((it, i) => it.v.bubble.setPosition(xs[i] - it.v.c.x, it.y));
  }

  /** One ready-made boat per pair, keyed by the pair so its hull can sail away after completion:
   *  its riders are part of the picture, so there is nothing to hide behind a hull. */
  private syncBoatHull(): void {
    if (this.k.gimmick.kind !== 'drift') return;
    const scr = edges(this);
    const dtSec = this.frameDt / 1000;
    const seen = new Set<number>();
    for (const g of this.boatGroups) {
      seen.add(g.key);
      const key = `br_amphawa_boat_${GROUP_STYLES[g.style]}_${rideMood(g.anchor)}`;
      const img = this.textures.get(key).getSourceImage();
      const h = (g.w * img.height) / img.width;
      const lane = LANES[this.lanes.of(g.key)];
      const y = this.boatY() + 44 * this.g.boatScale - lane.lift - h / 2;
      let hull = this.hullByKey.get(g.key);
      if (!hull) {
        const made = branchImage(this, g.centerX, y, key, g.w, h);
        if (!(made instanceof Phaser.GameObjects.Image)) continue;
        hull = made.setDepth(lane.depth + 1).setAlpha(0);
        this.tweens.add({ targets: hull, alpha: 1, duration: 250 });
        this.hullByKey.set(g.key, hull);
      }
      hull.setTexture(key).setVisible(true).setPosition(g.centerX, y).setDisplaySize(g.w, h);
      this.hullSpeed.delete(g.key);
    }
    for (const [key, hull] of [...this.hullByKey]) {
      if (seen.has(key)) continue;
      const bye = this.donePairs.get(key);
      if (bye) {
        hull.setTexture(hull.texture.key.replace(/_[a-z]+$/, `_${bye}`));
        // served in full: the boat itself sails away fast (its bubble is already gone)
        const speed = Math.min(320, (this.hullSpeed.get(key) ?? this.cruiseSpeed()) + 200 * dtSec);
        this.hullSpeed.set(key, speed);
        hull.setDepth(LANES[this.lanes.of(key)].depth + 2).setPosition(hull.x + speed * dtSec, hull.y);
        if (hull.x - hull.displayWidth / 2 > scr.right + 40) {
          hull.destroy();
          this.hullByKey.delete(key);
          this.hullSpeed.delete(key);
          this.donePairs.delete(key);
        }
      } else {
        hull.destroy();
        this.hullByKey.delete(key);
        this.hullSpeed.delete(key);
      }
    }
    for (const key of [...this.donePairs.keys()]) if (!this.hullByKey.has(key) && !seen.has(key)) this.donePairs.delete(key);
  }

  /** The steady speed every boat paddles at on this level (see DRIFT_TRAVEL_MULT). */
  private cruiseSpeed(): number {
    return (DRIFT_END_X - DRIFT_START_X) / (this.k.spec.patienceSec * this.k.stats.patienceMult * DRIFT_TRAVEL_MULT);
  }

  private drawSlot(v: SlotView): void {
    const s = this.slotOf(v);
    const sig = `${s.part}|${s.phase}|${s.portions}|${s.got.join(',')}`;
    const g = v.ring;
    g.clear();
    const fill = s.phase === 'burnt' ? 0x3a2a2a : s.phase === 'ready' ? 0xd8ffd8 : s.phase === 'filling' ? 0xe6f4ff : 0x5a5470;
    // a pot or a dessert case keeps its picture: the spot on it is a light badge, not a lid
    const soft = v.st.kind === 'fill';
    if (this.g.plain && s.phase === 'empty') {
      g.fillStyle(0xffffff, 0.12).fillCircle(v.x, v.y, v.r - 6);
      g.lineStyle(3, 0xffffff, 0.55).strokeCircle(v.x, v.y, v.r - 6);
    } else {
      g.fillStyle(COLORS.ink, soft ? 0.16 : 0.5).fillCircle(v.x, v.y + 4, v.r + 2);
      g.fillStyle(fill, soft ? 0.55 : 0.95).fillCircle(v.x, v.y, v.r);
      g.lineStyle(3, 0xffffff, 0.35).strokeCircle(v.x, v.y, v.r - 3);
    }
    const st = v.st;
    if (s.phase === 'cooking' || s.phase === 'ready') {
      const total = st.cookSec * (this.k.stats.cookMult[st.id] ?? 1);
      const burn = st.burnSec === null ? null : st.burnSec * this.k.stats.burnMult;
      let frac = 0;
      let color: number = COLORS.lettuce;
      if (s.phase === 'cooking') frac = Math.min(1, s.t / total);
      else if (burn !== null && (st.kind === 'grill' || st.kind === 'oven')) {
        frac = Math.min(1, s.t / burn);
        color = COLORS.tomato;
      }
      if (frac > 0) {
        g.lineStyle(7, color, 1).beginPath();
        g.arc(v.x, v.y, v.r - 4, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * frac);
        g.strokePath();
      }
    }
    if (sig === v.sig) return;
    v.sig = sig;
    v.pic?.destroy();
    v.pic = null;
    const faded = (key: string, x: number, size: number): Obj => {
      const img = branchImage(this, x, 0, key, size, size);
      (img as unknown as Phaser.GameObjects.Components.Alpha).setAlpha(0.35);
      return img as Obj;
    };
    if (s.phase === 'empty') {
      // a drink tap shows what it pours; an empty jug shows it wants ice
      const hint = st.kind === 'fill' ? itemArt(this.b, st.makes[v.i % st.makes.length]) : st.kind === 'blend' ? ICE_ART.scoop : '';
      if (hint) v.pic = this.add.container(v.x, v.y, [faded(hint, 0, v.r * 1.5)]).setDepth(24);
      // a case's food that no dish on the menu needs yet
      else if (st.kind === 'shelf' && this.textures.exists('lock')) v.pic = fit(this.add.image(v.x, v.y, 'lock'), v.r * 1.3, v.r * 1.3).setDepth(24) as Obj;
      return;
    }
    if (s.phase === 'filling') {
      // what is in the jug, and a faded picture of what it still needs (ice, or a "+" for a flavour)
      const c = this.add.container(v.x, v.y).setDepth(24);
      const got = s.got[0];
      c.add(branchImage(this, -v.r * 0.3, 0, itemArt(this.b, got), v.r * 1.2, v.r * 1.2) as Obj);
      if (got === ICE) c.add(text(this, v.r * 0.45, -v.r * 0.35, '+', 30, TXT.gold, true).setStroke('#2a1430', 6));
      else c.add(faded(ICE_ART.scoop, v.r * 0.45, v.r * 0.9));
      v.pic = c;
      return;
    }
    const c = this.add.container(v.x, v.y).setDepth(24);
    c.add(branchImage(this, 0, 0, itemArt(this.b, s.part!), v.r * 1.7, v.r * 1.7) as Obj);
    if (s.phase === 'burnt') c.add(text(this, 0, 0, '🔥', 34, '#ffffff'));
    if (st.kind === 'batch' && s.phase === 'ready') c.add(text(this, v.r - 6, v.r - 10, `×${s.portions}`, 20, '#ffffff', true).setStroke('#2a1430', 5));
    if (s.phase === 'ready' && st.kind !== 'shelf') this.tweens.add({ targets: c, scale: { from: 1.15, to: 1 }, duration: 200 });
    v.pic = c;
  }

  private drawPlate(v: PlateView, i: number): void {
    const p = this.k.plates[i];
    v.steam.setVisible(p.hotLeft !== null);
    if (p.hotLeft !== null) v.steam.setAlpha(0.6 + 0.4 * Math.sin(this.time.now / 150));
    const ruined = plateRuined(this.k, i);
    const dish = this.plateLooksDone(p.parts);
    const sig = `${p.parts.join(',')}|${ruined}|${dish}`;
    if (sig === v.sig) return;
    v.sig = sig;
    v.layer.removeAll(true);
    if (dish) {
      v.layer.add(branchImage(this, 0, -14, `br_${this.b}_dish_${dish}`, v.w * (this.g.plain ? 0.8 : 0.95), 104) as Obj);
      burst(this, v.x, v.y, 8);
    } else {
      const n = p.parts.length;
      p.parts.forEach((part, j) => {
        const x = (j - (n - 1) / 2) * Math.min(34, (v.w - 60) / Math.max(1, n - 1));
        v.layer.add(branchImage(this, x, -6 - j * 4, itemArt(this.b, part), 60, 52) as Obj);
      });
      if (ruined) v.layer.add(text(this, 0, 0, '✕', 64, TXT.bad, true).setStroke('#2a1430', 8));
    }
  }

  /**
   * The dish a plate shows as finished. Some dishes are inside bigger ones (shoyu ramen in tonkotsu):
   * while a customer waits for the bigger one and nobody wants the smaller, the plate shows its parts
   * (still being made) instead of the smaller dish's picture.
   */
  private plateLooksDone(parts: readonly string[]): string | null {
    const dish = dishOfParts(this.k, parts);
    if (!dish) return null;
    const wanted = this.k.orders.flatMap((o) => o.dishes);
    if (wanted.includes(dish)) return dish;
    const fitsIn = (d: string): boolean => {
      const rest = [...BRANCHES[this.b].dishes.find((x) => x.id === d)!.parts];
      return rest.length > parts.length && parts.every((q) => { const j = rest.indexOf(q); if (j < 0) return false; rest.splice(j, 1); return true; });
    };
    return wanted.some(fitsIn) ? null : dish;
  }

  /** Amphawa: the middle of a boat's hull, in its order's container. The hull sits on the water
   *  at the bottom of the band (just above the counter), below the stilt houses in the picture. */
  private boatY(): number {
    return this.g.counterY - 14;
  }

  private moodKey(o: Order, mood: 'happy' | 'wait1' | 'wait2' | 'angry'): string {
    if (o.kind === 'critic') return `critic_${mood === 'happy' ? 'happy' : mood === 'angry' ? 'angry' : 'ok'}`;
    if (o.kind === 'boss') return `${o.who}_${mood === 'happy' ? 'happy' : mood === 'angry' ? 'angry' : 'ok'}`;
    return `${o.who}_${mood}`;
  }

  private orderX(o: Order): number {
    if (this.inShow(o)) return showPlace(this.k.show!.name, o.spot, o.cast!.role).x;
    if (this.k.gimmick.kind === 'drift' && o.kind !== 'boss') return o.x;
    if (this.k.gimmick.kind === 'drift') return o.x;
    return spotX(o.spot, this.k.gimmick.kind === 'wave' && this.waveLayout());
  }

  /** The beach spreads its customers over six spots once the wave has come. */
  private waveLayout(): boolean {
    return this.k.orders.some((o) => o.spot >= 4) || [...this.orders.values()].some((v) => v.o.spot >= 4);
  }

  private addOrder(id: number): void {
    const o = this.k.orders.find((x) => x.id === id);
    if (!o) return;
    const drift = this.k.gimmick.kind === 'drift';
    // a drift customer's container holds only their menu, over every boat; the boat is drawn in its own lane
    const c = this.add.container(drift && o.kind !== 'boss' ? DRIFT_START_X : this.orderX(o), 0).setDepth(drift && o.kind !== 'boss' ? 9.5 : 10);
    let boat: Obj | null = null;
    // a solo rider arrives as a finished boat picture; a paired one rides in the shared picture
    // (syncBoatHull), so only the solo picture goes in the order's own container
    if (drift && o.kind !== 'boss') {
      const key = `br_amphawa_guest_${((o.id - 1) % GUESTS.length) + 1}_${rideMood(o.x)}`;
      const img = this.textures.get(key).getSourceImage();
      const lane = LANES[this.lanes.of(o.boat)];
      const w = SOLO_W * this.g.boatScale * lane.scale;
      const h = (w * img.height) / img.width;
      // the rider is drawn left of the picture's middle: shift it so they sit over the container's x
      boat = branchImage(this, DRIFT_START_X, this.boatY() + 44 * this.g.boatScale - lane.lift - h / 2, key, w, h).setDepth(lane.depth) as Obj;
      // one boat per customer: a tour rider's own picture never shows, they are in the shared one
      (boat as unknown as Phaser.GameObjects.Components.Visible).setVisible(boatMates(this.k, o).length < 2);
      c.once('destroy', () => boat?.destroy());
    }
    const patience = this.add.graphics();
    const own = !!this.rule && o.kind === 'boss';
    const sp = this.inShow(o) ? showPlace(this.k.show!.name, o.spot, o.cast!.role) : null;
    const bubble = this.add.container(sp ? sp.menuX : 0, sp ? sp.menuY : own ? BOSS_MENU.y : this.g.bubbleY).setScale(sp ? SHOW_BUBBLE_SCALE : own ? BOSS_MENU.scale : 1);
    c.add([patience, bubble]);
    // a quirk's badge sits at the head of the patience bar, below every menu
    const badge = o.guest ? drawGuestIcon(this, -138, this.g.bubbleY + 62, o.guest.id, 40) : null;
    if (badge) c.add(badge);
    const v: OrderView = { o, c, badge, who: null, mood: '', bubble, bubbleSig: '', patience, boat, leaving: false, departing: false, depSpeed: 0, flash: null };
    this.orders.set(id, v);
    if (!drift || o.kind === 'boss') {
      // a show's cast arrives in its smoke puff instead of a fade: no tween is left half-done behind them
      if (this.inShow(o)) c.setAlpha(1).setY(0);
      else {
        c.setAlpha(0).setY(30);
        this.tweens.add({ targets: c, alpha: 1, y: 0, duration: 250 });
      }
    }
    if (o.kind === 'critic') this.toast(t('tip.critic.title'), TXT.gold, 300);
  }

  /** A cast member's picture for the pose the moment calls for; crew with one picture keep it as it is. */
  private personShow(v: OrderView, poseKey: string | null): Obj | null {
    if (!this.stage || !this.inShow(v.o)) return null;
    const key = poseKey ? `${v.o.who}_${poseKey}` : v.o.who;
    return this.stage.person(v, key, this.stage.placeOf(this.k.show!.name, v.o));
  }

  /** The customer's picture; in a boat they sit behind its hull, low enough that it hides their legs. */
  private person(v: OrderView, mood: 'happy' | 'wait1' | 'wait2' | 'angry'): Obj | null {
    if (this.k.gimmick.kind === 'drift' && v.o.kind !== 'boss') return null;
    if (this.moored(v)) {
      const pic = branchImage(this, 0, 0, this.moodKey(v.o, mood), BOSS_W, 165) as Obj;
      if (pic instanceof Phaser.GameObjects.Image) pic.setScale(BOSS_W / pic.width).setY(this.boatY() + 44 * this.g.boatScale - pic.displayHeight / 2);
      v.c.addAt(pic, 0);
      return pic;
    }
    const paired = this.seats.has(v.o.id);
    const seated = !!v.boat || paired;
    const tall = seated ? (v.boat && !paired ? 212 : 195) * this.g.boatScale : 205;
    const who = branchImage(this, 0, this.g.custY, this.moodKey(v.o, mood), 260, tall) as Obj;
    // every picture is drawn at the same height; fitting a box would shrink the wide ones
    if (who instanceof Phaser.GameObjects.Image) who.setScale(tall / who.height);
    // in a boat they sit down in it: the waist (about 60% down a seated picture) at the hull's rim,
    // and the picture is cut off inside the hull so no leg pokes out under the boat
    if (seated && who instanceof Phaser.GameObjects.Image) {
      // the boat hull is drawn over the person (solo: in their container; tour: the front layer
      // at depth 11), so the waist sits at the rim and only the boss/solo crop is needed
      // (the awning boat's hull sits lower in its picture than the classic one's)
      const rim = v.boat && !paired ? this.boatY() + (v.o.id % 2 ? -26 : -14) * this.g.boatScale : this.boatY() - 26 * this.g.boatScale;
      const top = rim - who.displayHeight * 0.6;
      who.setY(top + who.displayHeight / 2);
      if (v.boat && !paired) who.setCrop(0, 0, who.frame.width, Math.max(1, (rim + 36 - top) / who.scaleY));
    }
    v.c.addAt(who, 0);
    return who;
  }

  /** A solo boat's rider shows how they feel: the same boat, drawn in another mood. */
  private setRide(v: OrderView, mood: RideMood): void {
    if (v.boat instanceof Phaser.GameObjects.Image) v.boat.setTexture(v.boat.texture.key.replace(/_[a-z]+$/, `_${mood}`));
  }

  /** A solo boat keeps under its order's menu (its rider sits left of the picture's middle). */
  private followRide(v: OrderView): void {
    if (v.boat instanceof Phaser.GameObjects.Image) v.boat.setX(v.c.x + (0.5 - SOLO_RIDER) * v.boat.displayWidth).setAlpha(v.c.alpha);
  }

  private drawOrder(v: OrderView): void {
    if (v.departing) {
      // served in full: bubble gone, the boat itself accelerates away out of the scene
      const dtSec = this.frameDt / 1000;
      v.depSpeed = Math.min(320, v.depSpeed + 200 * dtSec);
      v.c.x += v.depSpeed * dtSec;
      if (v.c.x > edges(this).right + 340) {
        v.c.destroy();
        this.orders.delete(v.o.id);
      }
      return;
    }
    if (v.leaving) return;
    const o = v.o;
    const frac = o.patience / o.patienceMax;
    const x = this.orderX(o);
    if (this.k.gimmick.kind === 'drift' && o.kind !== 'boss') {
      // glide to the assigned seat in the tour boat (close together, front passenger at the bow);
      // a solo boat follows at its own place in the queue (the core keeps arrival order), sailing
      // in from off the left edge at the common speed instead of flashing to a clamped spot
      const seat = this.seats.get(o.id);
      let targetX = seat ? seat.x : x;
      // boats only ever sail left to right: a seat behind the boat (a pair forming astern) holds
      // it where it is instead of reversing it back toward the start; it moves on once clear
      targetX = Math.max(targetX, v.c.x);
      const f = Math.min(1, (this.frameDt / 1000) * 4);
      v.c.x += (targetX - v.c.x) * f;
    }
    else if (Math.abs(v.c.x - x) > 1) v.c.x += (x - v.c.x) * 0.2;
    if (v.flash && (v.flash.ms -= this.frameDt) <= 0) v.flash = null;
    const show = this.inShow(o) ? this.k.show! : null;
    const sFlash: ShowFlash | null = v.flash ? (v.flash.mood === 'happy' ? 'eat' : v.flash.mood) : null;
    const sPose = show ? showPose(show, o, sFlash) : null;
    const mood = show
      ? `${sPose ?? ''}|${sFlash ?? ''}`
      : v.flash
        ? v.flash.mood
        : o.guest?.powered
          ? 'angry'
          : this.k.gimmick.kind === 'drift' && o.kind !== 'boss'
            ? o.x < 580
              ? 'wait1'
              : o.x < 960
                ? 'wait2'
                : 'angry'
            : frac > 0.6
              ? 'wait1'
              : frac > 0.3
                ? 'wait2'
                : 'angry';
    if (mood !== v.mood) {
      v.mood = mood;
      v.who?.destroy();
      v.who = show ? this.personShow(v, sPose) : this.person(v, mood as 'happy' | 'wait1' | 'wait2' | 'angry');
      this.setRide(v, rideMood(o.x));
    }
    if (show && v.who instanceof Phaser.GameObjects.Image) {
      // one picture only: a shake instead of a face when patience runs out
      v.who.setX(showRestless(o) ? Math.sin(this.time.now / 45) * 3 : 0);
    }
    // the dragon's order is one hidden dish: a sign with a question mark, whatever is left of his menu
    const hidden = show?.name === 'dragon';
    const sig = hidden ? (o.dishes.length > 0 ? '?' : '') : o.dishes.join(',');
    if (sig !== v.bubbleSig) {
      v.bubbleSig = sig;
      v.bubble.removeAll(true);
      const n = o.dishes.length;
      if (hidden) {
        if (n > 0) {
          const g = this.add.graphics();
          g.fillStyle(0xffc0d0, 0.96).fillRoundedRect(-54, -52, 108, 104, 18);
          g.lineStyle(3, COLORS.ink, 0.6).strokeRoundedRect(-54, -52, 108, 104, 18);
          v.bubble.add(g);
          v.bubble.add(text(this, 0, -3, '?', 72, TXT.gold, true).setStroke('#2a1430', 9));
        }
      } else if (n > 0) {
        // on a boat the order bubble is bigger: the boats move, and the dish has to be read at a glance
        const big = !!v.boat || this.seats.has(o.id) || this.moored(v) || !!show;
        const { w, h, step } = menuCard(n, big);
        const g = this.add.graphics();
        g.fillStyle(o.kind === 'critic' ? 0xffe08a : o.kind === 'boss' ? 0xffc0d0 : 0xffffff, 0.96).fillRoundedRect(-w / 2, -h / 2, w, h, 16);
        g.lineStyle(3, COLORS.ink, 0.6).strokeRoundedRect(-w / 2, -h / 2, w, h, 16);
        v.bubble.add(g);
        o.dishes.forEach((d, i) => v.bubble.add(branchImage(this, (i - (n - 1) / 2) * step, -2, `br_${this.b}_dish_${d}`, big ? 84 : 68, big ? 80 : 64) as Obj));
        if (o.kind === 'boss' && o.coursesLeft > 0) v.bubble.add(text(this, w / 2 + (big ? 30 : 6), big ? -20 : -30, `×${o.coursesLeft}`, big ? 36 : 22, TXT.gold, true).setStroke('#2a1430', 5));
      }
      // on a boat the order sits beside the head, ahead of the boat, not above it, as close to the head as
      // it fits; boats come closer together now, so alternate bubbles stagger a little and stay readable
    }
    v.patience.clear();
    if (show) {
      if (o.dishes.length > 0) {
        const b = showBar(showPlace(show.name, o.spot, o.cast!.role));
        bar(v.patience, b.x, b.y, 120, 10, frac, frac > 0.3 ? COLORS.lettuce : COLORS.tomato);
      }
    } else if (!(this.k.gimmick.kind === 'drift' && o.kind !== 'boss')) {
      // in a boat the bar sits under the order beside the head, off the face
      const [bx, by, bw] = v.boat ? [v.bubble.x - 50, v.bubble.y + 50, 100] : this.moored(v) ? [0, BOSS_MENU.bar, 130] : [-60, this.g.bubbleY + 46, 120];
      bar(v.patience, bx, by, bw, 10, frac, frac > 0.3 ? COLORS.lettuce : COLORS.tomato);
    }
  }

  private leave(id: number, happy: boolean): void {
    const v = this.orders.get(id);
    if (!v || this.inShow(v.o)) return;
    v.leaving = true;
    this.fx?.clear(id);
    v.bubble.setVisible(false);
    v.badge?.setVisible(false);
    v.patience.clear();
    v.who?.destroy();
    v.who = this.person(v, happy ? 'happy' : 'angry');
    this.setRide(v, happy ? 'happy' : 'angry');
    if (happy) burst(this, v.c.x, this.g.custY - 40, 10);
    if (happy && this.moored(v)) {
      // full: he sails on, behind the menus of the boats still waiting
      v.departing = true;
      v.depSpeed = 60;
      v.c.setDepth(9);
      return;
    }
    const drift = this.k.gimmick.kind === 'drift' && v.o.kind !== 'boss';
    if (happy && drift) {
      // served in full: only the bubble goes — the boat itself accelerates away out of the scene
      // (a pair's hull sails with it, see syncBoatHull)
      v.departing = true;
      v.depSpeed = this.cruiseSpeed();
      if (v.boat instanceof Phaser.GameObjects.Image) v.boat.setDepth(LANES[this.lanes.of(v.o.boat)].depth + 2);
      if (this.seats.has(id)) this.donePairs.set(v.o.boat, this.donePairs.get(v.o.boat) ?? 'happy');
      return;
    }
    // a tour boat that goes unserved still sails out of the scene; it never vanishes mid-water
    if (drift && this.seats.has(id)) this.donePairs.set(v.o.boat, 'angry');
    this.tweens.add({
      targets: v.c, alpha: 0, delay: 450, duration: 350, ...(drift ? { x: v.c.x + 160 } : { y: 30 }),
      onComplete: () => { v.c.destroy(); this.orders.delete(id); },
    });
  }

  private float(orderId: number, msg: string, color: string, dy = 0): void {
    const v = this.orders.get(orderId);
    const x = v ? v.c.x : W / 2;
    const w = text(this, x, this.g.custY - 70 + dy, msg, 34, color, true).setStroke('#2a1430', 8).setDepth(60);
    this.tweens.add({ targets: w, y: w.y - 60, alpha: 0, duration: 1000, onComplete: () => w.destroy() });
  }

  private toast(msg: string, color: string, y: number): void {
    const w = text(this, W / 2, y, msg, 36, color, true).setStroke('#2a1430', 8).setDepth(80);
    this.tweens.add({ targets: w, alpha: 0, delay: 1300, duration: 500, onComplete: () => w.destroy() });
  }

  // ---------------- pause and the end ----------------

  /** Freezes the round; used by the pause button and when the app is backgrounded. */
  pause(title: string): void {
    if (this.finished || this.pauseLayer || this.intro) return;
    const bg = this.add.graphics();
    bg.fillStyle(0x000000, 0.6).fillRect(FULL.x, FULL.y, FULL.w, FULL.h);
    bg.setInteractive(new Phaser.Geom.Rectangle(FULL.x, FULL.y, FULL.w, FULL.h), Phaser.Geom.Rectangle.Contains);
    // buttons on the left, the level's recipes on the right (v0.7.0)
    const X = 300;
    const card = panel(this, X, H / 2, 500, 400);
    const head = text(this, X, H / 2 - 150, title, 48, '#ffffff', true);
    // with the woven fan bought, its how-to sits between resume and leave (and replays the same way)
    const fanOn = this.b === 'amphawa' && !!this.k.stats.fan;
    const resume = button(this, X, fanOn ? H / 2 - 75 : H / 2 - 60, t('game.resume'), () => {
      this.pauseLayer?.destroy();
      this.pauseLayer = null;
    }, { w: 380, h: fanOn ? 72 : 84, size: 36, fill: COLORS.lettuce });
    const fanBtn = fanOn ? button(this, X, H / 2 + 8, tx('branch.pause.fan'), () => this.replayFan(), { w: 380, h: 68, size: 30, fill: COLORS.mustard }) : null;
    const quit = button(this, X, fanOn ? H / 2 + 78 : H / 2 + 35, tx('branch.pause.leave'), () => {
      abandonRound(this.k);
      this.go('BranchMap', { branch: this.b });
    }, { w: 380, h: fanOn ? 68 : 76, size: 30, fill: COLORS.tomato });
    const note = text(this, X, fanOn ? H / 2 + 135 : H / 2 + 115, tx('branch.pause.leaveNote'), 18, TXT.soft).setWordWrapWidth(460).setAlign('center');
    const replayHint = text(this, X, fanOn ? H / 2 + 174 : H / 2 + 168, tx('branch.pause.replayHint'), 19, TXT.gold, true).setWordWrapWidth(460).setAlign('center');
    const name = (it: string): string => (it === ICE ? tx('branch.part.ice') : isPart(this.b, it) && branchPart(this.b, it).dishPic ? tx(`branch.dish.${BRANCHES[this.b].dishes.find((d) => d.parts.includes(it))!.id}`) : tx(`branch.part.${it}`));
    const rows = this.k.spec.menu.map((d) => ({
      id: d,
      items: branchRecipe(this.b, d).map((it) => ({ pic: itemArt(this.b, it), name: name(it) })),
      dish: { pic: `br_${this.b}_dish_${d}`, name: tx(`branch.dish.${d}`) },
    }));
    // tapping a recipe replays that dish's hands-on tutorial, then returns here with the round untouched
    const recipes = recipeCard(this, 900, H / 2, 680, H - 40, tx('branch.pause.recipes'), rows, (x, y, k, w, h) => branchImage(this, x, y, k, w, h), (d) => this.replayDish(d));
    this.pauseLayer = this.add.container(0, 0, [bg, card, head, resume, ...(fanBtn ? [fanBtn] : []), quit, note, replayHint, ...recipes]).setDepth(200);
    // the inn: who has been met so far, as a second page in the recipes' place
    const tips = getSave().branches[this.b].tips;
    const met = this.k.gimmick.kind === 'guests' ? ISEKAI_GUESTS.filter((g) => tips.includes(`guest:${g.id}`)).map((g) => g.id) : [];
    if (met.length === 0) return;
    const pages = [this.add.container(0, 0, recipes), this.add.container(0, 0, guestList(this, 900, H / 2, 680, H - 40, tx('branch.pause.guests'), met)).setVisible(false)];
    const flip = button(this, X, H / 2 + 262, tx('branch.pause.showGuests'), () => {
      for (const p of pages) p.setVisible(!p.visible);
      replayHint.setVisible(pages[0].visible);
      (flip.getData('label') as Phaser.GameObjects.Text).setText(tx(pages[0].visible ? 'branch.pause.showGuests' : 'branch.pause.showRecipes'));
    }, { w: 380, h: 72, size: 30, fill: COLORS.indigo });
    this.pauseLayer.add([...pages, flip]);
  }

  private go(scene: string, data: object): void {
    dropBranchArtWhenLeaving(this, scene);
    this.scene.start(scene, data);
  }

  private finish(): void {
    if (this.finished) return;
    this.finished = true;
    const k = this.k;
    const stars = roundStars(k);
    const coins = k.coins;
    updateSave((sv) => {
      const rec = setBranchStars(sv, this.b, this.level, stars);
      return { ...rec, coins: rec.coins + coins, syncPending: true };
    });
    void syncShop();
    stopMusic();
    const hungry = this.rule && k.boss?.phase !== 'full' ? [...this.orders.values()].find((v) => this.moored(v) && !v.leaving) : undefined;
    if (!hungry) {
      this.showResult(stars, coins);
      return;
    }
    // saved already; he shows what he thinks of it before the score does
    sfx('angry');
    this.bossFeels(hungry.o.id, 'angry');
    hungry.flash!.ms = Infinity;
    this.outro = { v: hungry, t: 0, speed: 0, then: () => this.showResult(stars, coins) };
  }

  /** The round is over and the boss leaves hungry; then the score. */
  private sailOff(dt: number, dms: number): void {
    const out = this.outro!;
    const { c, bubble, patience } = out.v;
    const x = c.x;
    this.draw(dms);
    out.t += dt;
    if (out.t > OUTRO_GLARE) {
      bubble.setVisible(false);
      patience.setVisible(false);
      out.speed += OUTRO_PUSH * dt;
    }
    c.x = x + out.speed * dt;
    if (c.x - BOSS_W / 2 <= edges(this).right) return;
    this.outro = null;
    out.then();
  }

  private showResult(stars: number, coins: number): void {
    const k = this.k;
    if (!musicJingle(stars > 0 ? 'win' : 'end')) sfx(stars > 0 ? 'win' : 'lose');
    const items: Phaser.GameObjects.GameObject[] = [];
    const bg = this.add.graphics().setDepth(190);
    bg.fillStyle(0x000000, 0.55).fillRect(FULL.x, FULL.y, FULL.w, FULL.h);
    bg.setInteractive(new Phaser.Geom.Rectangle(FULL.x, FULL.y, FULL.w, FULL.h), Phaser.Geom.Rectangle.Contains);
    items.push(bg, panel(this, W / 2, H / 2, 760, 500).setDepth(191));
    items.push(text(this, W / 2, H / 2 - 190, tx('branch.result.title', { name: tx(`branch.name.${this.b}`), n: this.level }), 40, TXT.gold, true).setDepth(192));
    for (let i = 0; i < 3; i++) {
      const s = this.add.image(W / 2 + (i - 1) * 110, H / 2 - 90, i < stars ? 'star_on' : 'star_off').setDisplaySize(96, 96).setDepth(192);
      if (i < stars) this.tweens.add({ targets: s, scale: { from: 0, to: s.scale }, delay: 200 + i * 250, duration: 300, ease: 'Back.out' });
      items.push(s);
    }
    items.push(text(this, W / 2, H / 2 + 10, k.show ? `+${coins}  (${tx('branch.boss.coins', { n: k.target })})` : `+${coins}  (${tx('branch.rules.one', { n: k.target })})`, 32, '#ffffff', true).setDepth(192));
    if (k.show && k.boss) {
      const name = k.show.name;
      const full = k.boss.phase === 'full';
      const left = k.show.total - k.show.served;
      const line = tx(full ? 'branch.boss.full' : `branch.boss.${name}.hungry`, { name: tx(`branch.boss.${name}.name`), n: left });
      items.push(text(this, W / 2, H / 2 + 58, line, 28, full ? TXT.good : TXT.bad, true).setDepth(192));
    } else if (this.rule && k.boss) {
      const full = k.boss.phase === 'full';
      const left = k.orders.find((o) => o.kind === 'boss')?.coursesLeft ?? k.boss.total;
      const line = tx(full ? 'branch.boss.full' : 'branch.boss.hungry', { name: tx(`branch.boss.${this.rule.name}.name`), n: left });
      items.push(text(this, W / 2, H / 2 + 58, line, 28, full ? TXT.good : TXT.bad, true).setDepth(192));
    }
    if (stars > 0) burst(this, W / 2, H / 2 - 90, 18);
    const y = H / 2 + 140;
    button(this, W / 2 - 240, y, tx('branch.result.map'), () => this.go('BranchMap', { branch: this.b }), { w: 210, h: 80, size: 30, fill: 0xffffff }).setDepth(192);
    button(this, W / 2, y, t('result.retry' as TextKey), () => this.scene.restart({ branch: this.b, level: this.level }), { w: 210, h: 80, size: 30, fill: COLORS.mustard }).setDepth(192);
    if (stars > 0) button(this, W / 2 + 240, y, t('result.next' as TextKey), () => this.scene.restart({ branch: this.b, level: this.level + 1 }), { w: 210, h: 80, size: 30, fill: COLORS.lettuce }).setDepth(192);
  }
}

