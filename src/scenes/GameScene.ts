import Phaser from 'phaser';
import { centerView, edges, FULL } from '../view/screen';
import { musicJingle, playMusic, setKitchenSong, setMusicTempo, stopMusic } from '../music';
import { queueTheme, themeArt, themeLoaded } from '../view/themes';
import { contestImage, queueContestArt } from '../view/contestArt';
import { fit } from '../view/art';
import { createPizzaPrep, createPlate, plateAdd, plateToItem, prepAddBase, prepAddCheese, prepAddSauce, prepAddTopping, type PizzaPrep } from '../core/assembly';
import { MENU_UNLOCK } from '../core/config';
import { shopRecipes } from '../core/recipes';
import { recipeCard } from '../view/recipeCard';
import { itemIcon } from '../view/items';
import { answerCall, rushOn, createRound, plateForPatty, selectPlate, serve, tick, type RoundEvent, type RoundState } from '../core/round';
import { CALL_RING_SEC } from '../core/regulars';
import { PhoneView } from '../view/PhoneView';
import {
  fryerStart, fryerTakePortion, grillFlip, grillPlaceAt, grillTake, grillTrash, iceAddScoop, iceHoldEnd, iceMachinePress, iceScoops, iceTake,
  ovenInsert, ovenTake, ovenTrash, prepRest, prepTake, sodaPress, sodaTake,
} from '../core/stations';
import type { MenuId, OrderItem, PizzaTopping, Topping } from '../core/types';
import { kitchenStats } from '../core/upgrades';
import { applyDecor } from '../core/decor';
import { syncShop } from '../net/ranking';
import { getSave, updateSave } from '../saveStore';
import { highestUnlockedLevel, markOddSeen, markTip, recordEndless, recordRound, type TipId } from '../core/save';
import { oddGuideStep, oddTarget, type OddId } from '../core/oddGuide';
import { addProgress, dayKey, refreshDaily } from '../core/missions';
import { endlessSpec } from '../core/endless';
import { addFriendship, friendLevel, type FriendReward } from '../core/regulars';
import type { Customer } from '../core/customers';
import type { BossKind } from '../core/boss';
import { energyLeft, onLeave, spendEnergy, tired, workingToday, type HelperSpot } from '../core/helpers';
import { RASTER } from '../view/art';
import { ServerView } from '../view/ServerView';
import { sfx, unlockAudio } from '../audio';
import { AssemblyView } from '../view/AssemblyView';
import { CustomerView } from '../view/CustomerView';
import { shake, type DropTarget } from '../view/drag';
import { FryerView } from '../view/FryerView';
import { GrillView } from '../view/GrillView';
import { IceCreamView } from '../view/IceCreamView';
import { OvenView } from '../view/OvenView';
import { SodaView } from '../view/SodaView';
import { drawStationZones, trayRect } from '../view/StationZones';
import {
  BUN_X, coneAt, COUNTER_Y, cupAt, CUSTOMER_Y, customerXs, CHICKEN_X, friedAt, fryerAt, GRILL, H, HUD_H, ICE, KITCHEN_Y, LETTUCE_X, ONION_X, TOMATO_X,
  kw, kx, layoutKitchen, ovenAt, PATTY_BOX_X, POTATO_X, boardAt, plateAt, ROW_C_Y, ROW_D_Y, SODA, TILE, TRASH, W,
} from '../view/layout';
import {
  currentStep, pendingTutorials, practiceTick, TUTORIALS, tutorialRound, tutorialsLearned, type TutAct, type TutorialId, type TutSpot, type TutStep,
} from '../core/tutorial';
import { TutorialView } from '../view/TutorialView';
import { burst, button, COLORS, panel, shade, text, tile, TXT } from '../view/ui';
import { t, type TextKey } from '../i18n';

/** Challenge plays a numbered level; open-shop (endless) plays timed rounds with no target. */
export interface GameData { level?: number; mode?: 'challenge' | 'endless' }

export class GameScene extends Phaser.Scene {
  private level = 1;
  private mode: 'challenge' | 'endless' = 'challenge';
  private endlessRound = 1;
  private s!: RoundState;
  private customers: (CustomerView | null)[] = [];
  private xs: number[] = [];
  private grillV!: GrillView;
  private fryerV!: FryerView;
  private asmV!: AssemblyView;
  private sodaV!: SodaView;
  private iceV!: IceCreamView;
  private ovenV!: OvenView;
  /** The shop theme's pictures and song for this round. */
  private theme = themeArt('diner');
  /** The server helper, when one is hired today. */
  private serverV: ServerView | null = null;
  private trash!: Phaser.GameObjects.Container;
  private timeText!: Phaser.GameObjects.Text;
  private coinText!: Phaser.GameObjects.Text;
  private comboText!: Phaser.GameObjects.Text;
  private finished = false;
  private data0: GameData = {};
  /** A hands-on tutorial is running instead of the real round (see core/tutorial), or a live
   *  odd-dish guide on the real round (see core/oddGuide): `slot` is the customer being guided. */
  private tut:
    | { kind: 'lesson'; id: TutorialId; acked: number; view: TutorialView; done: boolean }
    | { kind: 'odd'; odd: OddId; slot: number; view: TutorialView; done: boolean }
    | null = null;
  private counting = false;
  private pauseLayer: Phaser.GameObjects.Container | null = null;
  /** Helpers who ran out of stamina last round and sit this one out. */
  private leaveList: HelperSpot[] = [];
  /** Each station helper's tags, greyed when they run out of stamina. */
  private badges = new Map<HelperSpot, Phaser.GameObjects.Container[]>();
  /** Helpers already shown as worn out this round. */
  private tiredShown = new Set<HelperSpot>();
  private cdTimer: Phaser.Time.TimerEvent | null = null;
  private cdText!: Phaser.GameObjects.Text;
  private lastNum!: Phaser.GameObjects.Text;
  /** Visible screen edges in world x (wider than 0..W on wide phones). */
  private edgeL = 0;
  private edgeR = W;
  private timeBar!: Phaser.GameObjects.Graphics;
  private roundSec = 1;
  private lastSec = -1;
  private lastCombo = 0;
  private hint: Phaser.GameObjects.Text | null = null;
  /** The rush-hour tag in the top bar, while the rush is on. */
  private rushBadge: Phaser.GameObjects.Container | null = null;
  /** The phone ringing with a delivery order, while it rings. */
  private phone: PhoneView | null = null;

  constructor() {
    super('Game');
  }

  init(data: GameData): void {
    this.data0 = { ...data };
    this.tut = null;
    this.mode = data.mode ?? 'challenge';
    this.level = data.level ?? 1;
    this.finished = false;
    this.counting = false;
    this.pauseLayer = null;
    this.leaveList = [];
    this.badges = new Map();
    this.tiredShown = new Set();
    this.cdTimer = null;
    this.customers = [];
    this.lastSec = -1;
    this.lastCombo = 0;
    this.hint = null;
    this.phone = null;
    this.rushBadge = null;
  }

  protected stats() {
    const save = getSave();
    return applyDecor(kitchenStats(save.upgrades), save.decor.equipped);
  }

  preload(): void {
    queueTheme(this, getSave().themes.current);
    // the chef contest's trophy and champion frame stay in the shop once won
    if (getSave().contest.wins > 0) queueContestArt(this, ['trophy', 'champion_frame']);
  }

  create(): void {
    centerView(this);
    this.input.dragDistanceThreshold = 8;
    const theme = getSave().themes.current;
    this.theme = themeLoaded(this, theme) ? themeArt(theme) : themeArt('diner');
    setKitchenSong(this.theme.song);
    playMusic('kitchen');
    const stats = this.stats();
    const seed = (Date.now() ^ (this.level * 7919)) >>> 0;
    const save = getSave();
    // helpers hired today and not resting, each at the level bought for them with the stamina they have
    // left; one who ran out last round takes this one off
    const working = workingToday(save.helpers, dayKey(new Date()));
    this.leaveList = working.filter((spot) => onLeave(save.helperEnergy, spot));
    const helpers = working.filter((spot) => !this.leaveList.includes(spot)).map((spot) => {
      const level = save.helperLevels[spot] ?? 0;
      return { spot, level, energy: energyLeft(save.helperEnergy, spot, level) };
    });
    if (this.mode === 'endless') {
      const spec = endlessSpec(save.endless.rounds, highestUnlockedLevel(save));
      this.level = spec.level;
      this.endlessRound = save.endless.rounds + 1;
      this.s = createRound(spec.level, stats, seed, { spec, seconds: stats.openSec, scored: false, friends: save.friends, helpers });
    } else {
      this.s = createRound(this.level, stats, seed, { friends: save.friends, helpers });
    }
    // Something new in this kitchen: teach it with a practice round first.
    const pending = pendingTutorials(save.tutorials, this.s.spec, stats);
    if (pending.length > 0) {
      const id = pending[0];
      this.s = tutorialRound(id, this.s.spec.level, stats, seed, this.s.spec);
      this.tut = { kind: 'lesson', id, acked: 0, view: null as unknown as TutorialView, done: false };
    }
    this.roundSec = this.s.timeLeft;
    this.xs = customerXs(stats.customerSlots);
    this.customers = this.s.slots.map(() => null);
    this.drawBackground();
    const view = edges(this);
    layoutKitchen(view.left, view.right);
    drawStationZones(this);
    this.drawHud();

    const targets = () => this.dropTargets();
    this.grillV = new GrillView(this, this.s.grill, stats, {
      targets: () => [...this.dropTargets(), ...this.plateTargets(), ...this.prepTargets()],
      onTapSlot: (i) => { if (this.may('grill')) this.tapGrill(i); },
      onPattyDrop: (i, t) => {
        if (t.id === 'trash') {
          if (!grillTrash(this.s.grill, i)) return false;
          sfx('trash');
          return true;
        }
        // the critic's pizza: a grilled patty as a topping
        const prep = this.prepAt(t);
        if (prep) {
          if (!this.may('meat')) return false;
          if (this.s.grill.slots[i]?.phase === 'done' && prepAddTopping(prep, 'meat', this.s.spec.pizzaSteps) && grillTake(this.s.grill, i)) { sfx('tap'); return true; }
          sfx('reject');
          shake(this, this.ovenV.prepCs[Number(t.id.slice(4))]);
          return false;
        }
        // a grilled patty dropped on a plate
        if (!t.id.startsWith('plate') || !this.may('grill')) return false;
        const pi = Number(t.id.slice(5));
        const plate = this.s.plates[pi];
        if (!plate || plate.patty || !grillTake(this.s.grill, i)) { sfx('reject'); return false; }
        plateAdd(plate, 'patty');
        selectPlate(this.s, pi);
        sfx('tap');
        return true;
      },
    });
    this.fryerV = new FryerView(this, this.s.fryers, stats, {
      // fries may also go into a burger (the critic's odd dish)
      targets: () => [...this.dropTargets(), ...this.plateTargets()],
      fryerTargets: () => this.s.fryers.map((_, i) => ({ id: `fryer${i}`, bounds: () => this.fryerV.fryerBounds(i) })),
      onTileTap: (tl) => this.dragHint(tl),
      onRawDrop: (food, t) => {
        const menu = food === 'fries' ? 'fries' : 'chicken';
        if (!this.may(food === 'fries' ? 'potato' : 'chickenTray') || !this.s.spec.menu.includes(menu) || !t.id.startsWith('fryer')) return false;
        const f = this.s.fryers[Number(t.id.slice(5))];
        if (f && fryerStart(f, food)) { sfx('sizzle'); return true; }
        sfx('reject');
        return false;
      },
      onFriedDrop: (i, t) => {
        const f = this.s.fryers[i];
        if (t.id.startsWith('plate')) {
          const pi = Number(t.id.slice(5));
          if (this.may('oddFries') && f.food === 'fries' && plateAdd(this.s.plates[pi], 'fries')) { fryerTakePortion(f); selectPlate(this.s, pi); sfx('tap'); return true; }
          sfx('reject');
          shake(this, this.asmV.foods[pi]);
          return false;
        }
        return this.may('fries') && this.dropServe(t, { kind: f.food }, () => fryerTakePortion(f));
      },
    });
    this.asmV = new AssemblyView(this, () => this.s.plates, () => this.s.activePlate, {
      targets,
      plateTargets: () => this.plateTargets(),
      grillTargets: () => this.s.grill.slots.map((_, i) => ({ id: `grill${i}`, bounds: () => this.grillSpot(i) })),
      onTileTap: (tl) => this.dragHint(tl),
      onPattyDrop: (t) => {
        if (!this.may('pattyBox') || !t.id.startsWith('grill')) return false;
        if (grillPlaceAt(this.s.grill, Number(t.id.slice(5))) >= 0) { sfx('sizzle'); return true; }
        sfx('reject');
        shake(this, this.asmV.tiles.pattyBox);
        return false;
      },
      onPartDrop: (part: 'bun' | Topping, t) => {
        if (!this.may(part as TutAct) || !t.id.startsWith('plate')) return false;
        const pi = Number(t.id.slice(5));
        if (plateAdd(this.s.plates[pi], part)) { selectPlate(this.s, pi); sfx('tap'); return true; }
        sfx('reject');
        shake(this, this.asmV.foods[pi]);
        return false;
      },
      onSelectPlate: (i) => { if (this.may('selectPlate', true)) selectPlate(this.s, i); },
      onPlateDrop: (i, t) => {
        if (!this.may('plate')) return false;
        if (t.id === 'trash') { this.s.plates[i] = createPlate(); sfx('trash'); return true; }
        const item = plateToItem(this.s.plates[i]);
        if (!item) { this.rejectAt(t); return false; }
        return this.dropServe(t, item, () => { this.s.plates[i] = createPlate(); });
      },
    });
    this.trash = tile(this, TRASH.x, TRASH.y, 'trash', () => undefined, TILE, 0.7, 0xdfe7ea).setDepth(30);

    const has = (m: MenuId) => this.s.spec.menu.includes(m);
    this.sodaV = new SodaView(this, this.s.sodas, stats, {
      targets,
      onTap: () => { if (this.may('soda') && has('soda') && sodaPress(this.s.sodas) >= 0) sfx('tap'); },
      onCupDrop: (i, t) => this.may('cup') && this.dropServe(t, { kind: 'soda' }, () => sodaTake(this.s.sodas[i])),
    });
    this.iceV = new IceCreamView(this, this.s.ices, {
      targets,
      onHoldStart: () => {
        if (!has('icecream') || !this.may('ice')) return;
        // an empty unit starts a new cone (hold to fill); otherwise a waiting cone gets a scoop
        const i = iceMachinePress(this.s.ices);
        if (i >= 0) sfx(this.s.ices[i].holding ? 'tap' : 'ready');
      },
      onHoldEnd: () => {
        const m = this.s.ices.find((x) => x.holding);
        if (!m) return;
        iceHoldEnd(m);
        sfx('ready');
      },
      onConeTap: (i) => { if (has('icecream') && this.may('ice') && iceAddScoop(this.s.ices[i])) sfx('ready'); },
      onConeDrop: (i, t) => {
        const cone = this.s.ices[i].cone;
        if (cone === 0 || !this.may('cone')) return false;
        return this.dropServe(t, { kind: 'icecream', scoops: cone }, () => iceTake(this.s.ices[i]));
      },
    });
    this.ovenV = new OvenView(this, () => this.s.pizzaPreps, this.s.ovens, stats, this.s.spec.pizzaSteps, {
      targets,
      prepTargets: () => this.prepTargets(),
      plateTargets: () => this.plateTargets(),
      onTileTap: (tl) => this.dragHint(tl),
      onDoughDrop: (t) => {
        const prep = this.prepAt(t);
        if (!has('pizza') || !this.may('dough') || !prep) return false;
        if (prepAddBase(prep)) { sfx('tap'); return true; }
        sfx('reject');
        return false;
      },
      onToppingDrop: (tp: PizzaTopping, t) => {
        if (t.id.startsWith('plate')) return this.oddOnPlate(tp === 'pepperoni' ? 'pepperoni' : 'mushroom', t);
        const prep = this.prepAt(t);
        if (!has('pizza') || !this.may(tp as TutAct) || !prep) return false;
        if (prepAddTopping(prep, tp, this.s.spec.pizzaSteps)) { sfx('tap'); return true; }
        sfx('reject');
        shake(this, this.ovenV.prepCs[Number(t.id.slice(4))]);
        return false;
      },
      onLayerDrop: (layer, t) => {
        if (t.id.startsWith('plate')) return layer === 'cheese' && this.oddOnPlate('cheese', t);
        const prep = this.prepAt(t);
        if (!has('pizza') || !this.may(layer) || !prep) return false;
        const steps = this.s.spec.pizzaSteps;
        if (layer === 'sauce' ? prepAddSauce(prep, steps) : prepAddCheese(prep, steps)) { sfx('tap'); return true; }
        sfx('reject');
        shake(this, this.ovenV.prepCs[Number(t.id.slice(4))]);
        return false;
      },
      onPrepDrop: (i, t) => {
        if (!this.may('prep')) return false;
        if (t.id === 'trash') { this.s.pizzaPreps[i] = createPizzaPrep(); sfx('trash'); return true; }
        const prep = this.s.pizzaPreps[i];
        // a baked pizza resting on the board goes to a customer
        if (prep.baked && t.id.startsWith('c')) return this.dropServe(t, { kind: 'pizza', toppings: prep.toppings }, () => prepTake(prep));
        if (t.id.startsWith('oven') && ovenInsert(this.s.ovens[Number(t.id.slice(4))], this.s.pizzaPreps[i], this.s.spec.pizzaSteps)) { sfx('sizzle'); return true; }
        if (t.id.startsWith('c')) this.rejectAt(t);
        else { sfx('reject'); shake(this, this.ovenV.prepCs[i]); }
        return false;
      },
      onPizzaDrop: (i, t) => {
        if (!this.may('pizza')) return false;
        const oven = this.s.ovens[i];
        if (t.id === 'trash') {
          if (!ovenTrash(oven)) return false;
          sfx('trash');
          return true;
        }
        if (oven.phase !== 'done') { this.rejectAt(t); return false; }
        const board = this.prepAt(t);
        if (board) {
          if (prepRest(board, oven)) { sfx('tap'); return true; }
          sfx('reject');
          shake(this, this.ovenV.prepCs[Number(t.id.slice(4))]);
          return false;
        }
        return this.dropServe(t, { kind: 'pizza', toppings: oven.toppings }, () => ovenTake(oven));
      },
    });

    this.lockStations();
    this.drawHelpers();
    this.cdText = text(this, W / 2, H / 2, '', 160, '#ffffff', true).setStroke('#2a1430', 16).setDepth(150).setVisible(false);
    this.lastNum = text(this, W / 2, H / 2 + 40, '', 220, '#ffffff', true).setDepth(45).setAlpha(0).setStroke('#2a1430', 14);
    // practice customers are already standing at the counter
    this.s.slots.forEach((c, i) => { if (c) this.customers[i] = this.customerView(i, c); });
    this.syncAll();
    if (this.tut) {
      this.tut.view = new TutorialView(this, () => this.endTutorial(), () => { if (this.tut?.kind === 'lesson') this.tut.acked++; });
      this.syncTutorial();
    } else if (this.leaveList.length > 0) {
      this.leavePopup(() => this.startCountdown());
    } else {
      this.startCountdown();
    }
  }

  /** Before the countdown: who is off this round because they ran out of stamina last time. */
  private leavePopup(then: () => void): void {
    const bg = this.add.graphics();
    bg.fillStyle(0x000000, 0.55).fillRect(FULL.x, FULL.y, FULL.w, FULL.h);
    bg.setInteractive(new Phaser.Geom.Rectangle(FULL.x, FULL.y, FULL.w, FULL.h), Phaser.Geom.Rectangle.Contains);
    const box = panel(this, W / 2, H / 2 + 10, 900, 500);
    const parts: Phaser.GameObjects.GameObject[] = [bg, box, text(this, W / 2, H / 2 - 180, t('helpers.leaveTitle'), 48, TXT.gold, true)];
    const n = this.leaveList.length;
    this.leaveList.forEach((spot, i) => {
      const x = W / 2 + (i - (n - 1) / 2) * 260;
      if (RASTER[`helper_${spot}`]) parts.push(fit(this.add.image(x, H / 2 - 30, `helper_${spot}`), 160, 170));
      parts.push(text(this, x, H / 2 + 75, t(`helper.${spot}` as TextKey), 26, '#ffffff', true));
    });
    parts.push(text(this, W / 2, H / 2 + 128, t('helpers.leaveNote'), 25, TXT.soft, true));
    parts.push(button(this, W / 2, H / 2 + 200, t('helpers.leaveOk'), () => {
      this.pauseLayer?.destroy();
      this.pauseLayer = null;
      then();
    }, { w: 360, h: 84, size: 34, fill: COLORS.lettuce }));
    this.pauseLayer = this.add.container(0, 0, parts).setDepth(200);
    box.setScale(0.9);
    this.tweens.add({ targets: box, scale: 1, duration: 200, ease: 'Back.Out' });
  }

  /** A helper out of stamina: their tags fade and a note floats up once; they work on, slower. */
  private checkTired(): void {
    for (const h of this.s.helpers) {
      if (!tired(h) || h.carry || this.tiredShown.has(h.spot)) continue;
      this.tiredShown.add(h.spot);
      let at: { x: number; y: number } | null = null;
      if (h.spot === 'server') at = this.serverV?.tiredOut() ?? null;
      for (const b of this.badges.get(h.spot) ?? []) { b.setAlpha(0.6); at ??= { x: b.x, y: b.y - 40 }; }
      if (!at) continue;
      const note = text(this, at.x, at.y, t('helper.tired'), 28, TXT.pink, true).setStroke('#2a1430', 7).setDepth(72).setScale(0.3);
      this.tweens.add({ targets: note, scale: 1, duration: 240, ease: 'Back.Out' });
      this.tweens.add({ targets: note, y: at.y - 50, alpha: 0, delay: 1800, duration: 500, onComplete: () => note.destroy() });
    }
  }

  /** Round is frozen during a tutorial, the 3-2-1 countdown or the pause menu. */
  private get frozen(): boolean {
    return this.finished || this.tut !== null || this.counting || this.pauseLayer !== null;
  }

  /** 3 - 2 - 1 - เปิดร้าน! before the clock starts. Pausing cancels it; resuming starts it again. */
  private startCountdown(): void {
    this.cdTimer?.remove(false);
    this.counting = true;
    const steps = ['3', '2', '1', t('game.go')];
    let i = 0;
    const show = (): void => {
      const last = i === steps.length - 1;
      this.tweens.killTweensOf(this.cdText);
      this.cdText.setText(steps[i]).setFontSize(last ? 120 : 170).setVisible(true).setAlpha(1).setScale(0.4);
      this.tweens.add({ targets: this.cdText, scale: 1, duration: 260, ease: 'Back.Out' });
      sfx(last ? 'go' : 'tick');
      i++;
      this.cdTimer = this.time.delayedCall(last ? 650 : 800, () => {
        if (!last) return show();
        this.tweens.add({ targets: this.cdText, alpha: 0, duration: 150, onComplete: () => this.cdText.setVisible(false) });
        this.cdTimer = null;
        this.counting = false;
      });
    };
    show();
  }

  private cancelCountdown(): void {
    this.cdTimer?.remove(false);
    this.cdTimer = null;
    this.tweens.killTweensOf(this.cdText);
    this.cdText.setVisible(false);
  }

  /** Is this kitchen action allowed now? During a tutorial only the step's own action is. */
  private may(a: TutAct | null, quiet = false): boolean {
    if (!this.tut) return true;
    const step = this.tutStep();
    if (a !== null && step?.allow === a) return true;
    if (!quiet) this.tut.view.nudge();
    return false;
  }

  private tutStep(): TutStep | null {
    if (!this.tut) return null;
    return this.tut.kind === 'lesson'
      ? currentStep(TUTORIALS[this.tut.id], this.s, this.tut.acked)
      : oddGuideStep(this.s, this.tut.slot);
  }

  private syncTutorial(): void {
    const tut = this.tut;
    if (!tut || tut.done) return;
    const step = this.tutStep();
    if (tut.kind === 'odd') {
      if (!step) {
        // the mixed dish was served: cheer, then the real round goes on where it stopped
        tut.done = true;
        sfx('win');
        tut.view.showDone(() => this.finishOddGuide());
        return;
      }
      const waiting = step.ready ? !step.ready(this.s) : false;
      tut.view.show({
        title: t(`tut.odd.${tut.odd}.title` as Parameters<typeof t>[0]),
        text: t(((waiting && step.waitText) || step.text) as Parameters<typeof t>[0]),
        at: this.spot(step.at),
        to: step.to ? this.spot(step.to) : undefined,
        waiting,
        info: step.allow === null,
        // park the bubble on the opposite side so the customer who ordered stays in view
        bubbleX: tut.slot >= 2 ? 240 : 1040,
        bubbleW: 440,
      });
      return;
    }
    const def = TUTORIALS[tut.id];
    if (!step) {
      tut.done = true;
      // practice serving earns nothing; finished cooking lessons get a cheer, info-only ones just go on
      if (def.customers.length > 0 && tut.id !== 'special') {
        sfx('win');
        tut.view.showDone(() => this.endTutorial());
      } else {
        this.endTutorial();
      }
      return;
    }
    const waiting = step.ready ? !step.ready(this.s) : false;
    const special = tut.id === 'special';
    tut.view.show({
      title: t(def.title as Parameters<typeof t>[0]),
      text: t(((waiting && step.waitText) || step.text) as Parameters<typeof t>[0]),
      at: this.spot(step.at),
      to: step.to ? this.spot(step.to) : undefined,
      waiting,
      info: step.allow === null,
      bubbleX: special ? 1040 : 830,
      bubbleW: special ? 440 : 700,
    });
  }

  /** Mark the tutorial as seen and start this round again for real (or the next tutorial). */
  private endTutorial(): void {
    if (!this.tut || this.tut.kind !== 'lesson') return;
    const id = this.tut.id;
    // the sauce lesson at a cheese level teaches both steps
    const learned = tutorialsLearned(id, this.s.spec);
    updateSave((sv) => ({ ...sv, tutorials: [...sv.tutorials, ...learned.filter((l) => !sv.tutorials.includes(l))] }));
    this.tut = null;
    this.scene.restart(this.data0);
  }

  /**
   * The critic (or the rival boss) just ordered a mixed dish this player has not made yet:
   * freeze the round and walk them through that very dish, hands on. Returns whether it opened.
   */
  private tryOpenOddGuide(slot: number): boolean {
    if (this.tut || this.finished || this.pauseLayer || this.counting) return false;
    const c = this.s.slots[slot];
    if (!c || (c.type !== 'critic' && !(c.type === 'boss' && c.boss === 'rival'))) return false;
    const target = oddTarget(this.s, slot);
    if (!target || getSave().oddSeen.includes(target.id)) return false;
    // the walkthrough replaces the text tip card for the critic
    if (c.type === 'critic') updateSave((sv) => markTip(sv, 'critic'));
    const view = new TutorialView(this, () => this.finishOddGuide(), () => undefined);
    this.tut = { kind: 'odd', odd: target.id, slot, view, done: false };
    this.syncTutorial();
    return true;
  }

  /** The mixed-dish guide is over (served or skipped): remember it and let the round run on. */
  private finishOddGuide(): void {
    if (!this.tut || this.tut.kind !== 'odd') return;
    const { odd, view } = this.tut;
    updateSave((sv) => markOddSeen(sv, odd));
    this.tut = null;
    view.destroy();
  }

  /** Screen position of a place the tutorial hand points at. */
  private spot(p: TutSpot): { x: number; y: number } {
    const nth = (pts: { x: number; y: number }[], i: number) => pts[Math.min(i, pts.length - 1)];
    switch (p) {
      case 'pattyBox': return { x: PATTY_BOX_X, y: ROW_C_Y };
      case 'grillPatty': {
        const g = this.s.grill.slots;
        const i = g.findIndex((x) => x.phase === 'needFlip');
        const j = i >= 0 ? i : g.findIndex((x) => x.phase === 'done');
        const k = j >= 0 ? j : g.findIndex((x) => x.phase !== 'empty');
        return GrillView.pos(Math.max(0, k));
      }
      case 'grill': return { x: GRILL.x0 + ((GRILL.cols - 1) * GRILL.step) / 2, y: GRILL.y0 + ((GRILL.max / GRILL.cols - 1) * GRILL.step) / 2 };
      case 'grill0': return GrillView.pos(0);
      case 'bun': return { x: BUN_X, y: ROW_C_Y };
      case 'lettuce': return { x: LETTUCE_X, y: ROW_C_Y };
      case 'tomato': return { x: TOMATO_X, y: ROW_C_Y };
      case 'onion': return { x: ONION_X, y: ROW_C_Y };
      case 'plate0': return nth(plateAt(this.s.plates.length), 0);
      case 'plate1': return nth(plateAt(this.s.plates.length), 1);
      case 'plate2': return nth(plateAt(this.s.plates.length), 2);
      case 'plate3': return nth(plateAt(this.s.plates.length), 3);
      case 'potato': return { x: POTATO_X, y: ROW_C_Y };
      case 'chickenTray': return { x: CHICKEN_X, y: ROW_C_Y };
      case 'fryer': return nth(fryerAt(this.s.fryers.length), 0);
      case 'fryer1': return nth(fryerAt(this.s.fryers.length), 1);
      case 'fries': return nth(friedAt(this.s.fryers.length), 0);
      case 'fries1': return nth(friedAt(this.s.fryers.length), 1);
      case 'soda': return SODA;
      case 'cup0': return nth(cupAt(this.s.sodas.length), 0);
      case 'cup1': return nth(cupAt(this.s.sodas.length), 1);
      case 'dough': case 'sauce': case 'cheese': case 'pepperoni': case 'mushroom': return { x: this.ovenV.tiles[p].x, y: ROW_D_Y };
      case 'prep': return nth(boardAt(this.s.pizzaPreps.length), 0);
      case 'prep1': return nth(boardAt(this.s.pizzaPreps.length), 1);
      case 'oven0': return nth(ovenAt(this.s.ovens.length), 0);
      case 'oven1': return nth(ovenAt(this.s.ovens.length), 1);
      case 'ovenFree': {
        const i = this.s.ovens.findIndex((o) => o.phase === 'empty');
        return nth(ovenAt(this.s.ovens.length), i >= 0 ? i : 0);
      }
      case 'ice': return ICE;
      case 'cone0': return nth(coneAt(this.s.ices.length), 0);
      case 'cone1': return nth(coneAt(this.s.ices.length), 1);
      case 'customer0': return { x: this.xs[0], y: CUSTOMER_Y };
      case 'customer1': return { x: this.xs[1], y: CUSTOMER_Y };
      case 'customer2': return { x: this.xs[2] ?? this.xs[this.xs.length - 1], y: CUSTOMER_Y };
      case 'customer3': return { x: this.xs[3] ?? this.xs[this.xs.length - 1], y: CUSTOMER_Y };
      case 'counter': return { x: W / 2, y: COUNTER_Y + 14 };
      case 'trash': return { x: TRASH.x, y: TRASH.y };
    }
  }

  private drawBackground(): void {
    // each strip is mirrored on both sides so screens wider than 16:9 continue the room seamlessly
    const strip = (key: string, y: number, h: number, depth: number): void => {
      for (const dx of [-W, 0, W]) {
        this.add.image(dx, y, key).setOrigin(0).setDisplaySize(W, h).setFlipX(dx !== 0).setDepth(depth);
      }
    };
    strip(this.theme.wall, 0, COUNTER_Y, 0);
    // counter is drawn above customers so their bodies tuck behind it
    strip('counter', COUNTER_Y, KITCHEN_Y - COUNTER_Y + 10, 20);
    strip(this.theme.kitchen, KITCHEN_Y + 8, H - KITCHEN_Y - 8, 1);
    this.drawDecor();
  }

  /** The shop decor that is up: lamps and pictures on the wall, a plant and a trinket on the counter. */
  private drawDecor(): void {
    const { left: L, right: R } = edges(this);
    const on = getSave().decor.equipped;
    const put = (key: string | undefined, x: number, y: number, w: number, h: number, originY: number, depth: number) => {
      if (key && this.textures.exists(key)) fit(this.add.image(x, y, key).setOrigin(0.5, originY), w, h).setDepth(depth);
    };
    // lamps hang from the ceiling between the windows
    put(on.lamp, 452, HUD_H - 4, 74, 128, 0, 2);
    put(on.lamp, 840, HUD_H - 4, 74, 128, 0, 2);
    // the picture and the neon sign cover the two wall posters
    put(on.frame, 0, 178, 118, 150, 0.5, 2);
    put(on.neon, W - 2, 178, 128, 128, 0.5, 2);
    // the plant and the trinket stand on the counter at the two ends
    put(on.plant, L + 66, COUNTER_Y + 14, 104, 120, 1, 21);
    put(on.counter, R - 62, COUNTER_Y + 14, 86, 86, 1, 21);
    // the chef contest champion's rewards: a frame on the wall and the cup on the counter
    if (getSave().contest.wins > 0) {
      (contestImage(this, 646, 170, 'champion_frame', 92, 112) as Phaser.GameObjects.Components.Depth).setDepth(2);
      const cup = contestImage(this, R - 150, COUNTER_Y - 26, 'trophy', 64, 80) as Phaser.GameObjects.Components.Depth;
      cup.setDepth(21);
    }
  }

  private drawHud(): void {
    const { left: L, right: R } = edges(this);
    this.edgeL = L;
    this.edgeR = R;
    const g = this.add.graphics().setDepth(50);
    g.fillStyle(COLORS.nightDeep, 0.92).fillRect(FULL.x, FULL.y, FULL.w, HUD_H - FULL.y);
    g.fillStyle(COLORS.ink, 1).fillRect(FULL.x, HUD_H - 2, FULL.w, 6);
    g.fillStyle(COLORS.tomato, 1).fillRect(FULL.x, HUD_H - 2, FULL.w, 3);
    // timer capsule
    g.fillStyle(COLORS.ink, 1).fillRoundedRect(W / 2 - 92, 6, 184, 52, 26);
    g.fillStyle(COLORS.panel, 1).fillRoundedRect(W / 2 - 89, 9, 178, 46, 23);
    // coin capsule
    g.fillStyle(COLORS.ink, 1).fillRoundedRect(R - 196, 6, 178, 52, 26);
    g.fillStyle(COLORS.panel, 1).fillRoundedRect(R - 193, 9, 172, 46, 23);
    const pauseBtn = this.add.container(L + 44, HUD_H / 2 - 2).setDepth(51).setSize(84, 84);
    const pg = this.add.graphics();
    pg.fillStyle(COLORS.ink, 1).fillRoundedRect(-27, -27, 54, 58, 16);
    pg.fillStyle(shade(COLORS.indigo, 0.6), 1).fillRoundedRect(-24, -21, 48, 48, 13);
    pg.fillStyle(COLORS.indigo, 1).fillRoundedRect(-24, -24, 48, 46, 13);
    pg.fillStyle(0xffffff, 1).fillRoundedRect(-9, -12, 7, 22, 3).fillRoundedRect(2, -12, 7, 22, 3);
    pauseBtn.add(pg);
    pauseBtn.setInteractive({ useHandCursor: true }).on('pointerup', () => this.pause(t('game.paused')));
    const label = this.mode === 'endless' ? t('game.endlessLabel', { n: this.endlessRound }) : t('game.levelLabel', { n: this.level });
    text(this, L + 96, HUD_H / 2 - 2, label, 32, TXT.main, true).setOrigin(0, 0.5).setDepth(51);
    this.timeText = text(this, W / 2, 30, '', 44, '#ffffff', true).setDepth(51);
    this.timeBar = this.add.graphics().setDepth(49);
    if (this.mode === 'challenge') text(this, W / 2 + 110, 32, t('game.target', { n: this.s.spec.targetCoins }), 26, TXT.soft).setOrigin(0, 0.5).setDepth(51);
    this.add.image(R - 168, 32, 'coin').setDisplaySize(42, 42).setDepth(51);
    this.coinText = text(this, R - 98, 32, '0', 32, TXT.gold, true).setDepth(51);
    this.comboText = text(this, R - 340, 32, '', 32, TXT.gold, true).setDepth(51);
  }

  /** Stations whose menu item is not unlocked yet are dimmed and do nothing. */
  private lockStations(): void {
    const has = (m: MenuId) => this.s.spec.menu.includes(m);
    const cover = (z: number, i: number, level: number, label = true, h?: number) => {
      const r = trayRect(z, i);
      this.lockedOverlay(r.x, h ? r.y - r.h / 2 + h / 2 : r.y, r.w, h ?? r.h, level, label);
    };
    const dim = (m: Phaser.GameObjects.Image) => m.setTint(0x4a4270).setDepth(59); // the machine pokes out of its tray's cover
    if (!has('soda')) { cover(0, 0, MENU_UNLOCK.soda); dim(this.sodaV.machine); }
    if (!has('icecream')) { cover(0, 1, MENU_UNLOCK.icecream); dim(this.iceV.machine); }
    if (!has('fries')) {
      cover(1, 0, MENU_UNLOCK.fries, true, 254); // the fried-food tray and the fryers under it
      this.lockedOverlay(POTATO_X, ROW_C_Y, 82, 118, MENU_UNLOCK.fries, false);
    }
    if (!has('chicken')) this.lockedOverlay(CHICKEN_X, ROW_C_Y, 82, 118, MENU_UNLOCK.chicken, false);
    if (!has('pizza')) {
      this.lockedOverlay(kx(564), 464, kw(304), 244, MENU_UNLOCK.pizza); // the board and the oven
      cover(2, 1, MENU_UNLOCK.pizza, false);
    }
  }

  /** A tag on each station a hired helper is keeping stocked this round. */
  private drawHelpers(): void {
    const corner = (z: number, i: number) => { const r = trayRect(z, i); return { x: r.x + r.w / 2 - 34, y: r.y - r.h / 2 + 22 }; };
    const menu = this.s.spec.menu;
    // the drinks helper looks after both the drinks and the ice cream trays
    const where: Record<Exclude<HelperSpot, 'server'>, { x: number; y: number }[]> = {
      drinks: [corner(0, 0), ...(menu.includes('icecream') ? [corner(0, 1)] : [])],
      fries: [corner(1, 0)],
    };
    this.serverV = null;
    for (const work of this.s.helpers) {
      const { spot } = work;
      if (spot === 'server') {
        const tray = (z: number, i: number) => trayRect(z, i).x;
        this.serverV = new ServerView(this, work, { soda: tray(0, 0), icecream: tray(0, 1), fries: tray(1, 0), pizza: kx(644) }, this.xs, (this.xs[0] + this.xs[1]) / 2); // home: between the first two customers
        continue;
      }
      this.badges.set(spot, where[spot].map((at) => this.helperBadge(spot, at.x, at.y)));
    }
  }

  /** The helper's face in a round frame over a "helper" tag. */
  private helperBadge(spot: HelperSpot, x: number, y: number): Phaser.GameObjects.Container {
    const parts: Phaser.GameObjects.GameObject[] = [];
    const key = `helper_${spot}`;
    if (RASTER[key]) {
      // the helper's head in a round frame, sitting on the tag
      const R = 26, cy = -R - 4;
      parts.push(this.add.graphics().fillStyle(COLORS.ink, 1).fillCircle(0, cy, R + 3).fillStyle(0xfff4fa, 1).fillCircle(0, cy, R));
      const face = this.add.image(0, 0, key).setOrigin(0.5, 0);
      // the circle shows the face: about 0.38 of the picture's height, centred a third of the way down
      const sc = (R * 2) / (face.height * 0.38);
      face.setScale(sc).setY(cy - face.height * 0.33 * sc);
      const mask = this.make.graphics({}, false).fillStyle(0xffffff).fillCircle(x, y + cy, R);
      face.setMask(mask.createGeometryMask());
      parts.push(face);
    }
    const g = this.add.graphics().fillStyle(COLORS.ink, 1).fillRoundedRect(-36, -13, 72, 26, 11).fillStyle(0xff5fa2, 1).fillRoundedRect(-34, -11, 68, 22, 9);
    parts.push(g, text(this, 0, 0, t('helper.badge'), 16, '#ffffff', true).setOrigin(0.5));
    return this.add.container(x, y, parts).setDepth(58);
  }

  /** The pizza prep of board drop target `t` (`prep<i>`), if it is one. */
  private prepAt(t: DropTarget): PizzaPrep | undefined {
    return t.id.startsWith('prep') ? this.s.pizzaPreps[Number(t.id.slice(4))] : undefined;
  }

  private lockedOverlay(x: number, y: number, w: number, h: number, level: number, label = true): void {
    const g = this.add.graphics().setDepth(60);
    g.fillStyle(COLORS.nightDeep, 0.78).fillRoundedRect(x - w / 2, y - h / 2, w, h, 18);
    g.lineStyle(2, COLORS.lavender, 0.5).strokeRoundedRect(x - w / 2, y - h / 2, w, h, 18);
    if (label) {
      fit(this.add.image(x, y - 26, 'lock'), 52, 52).setDepth(61);
      text(this, x, y + 34, t('game.unlockAt', { n: level }), 24, '#ffffff', true).setDepth(61).setAlign('center');
    } else {
      fit(this.add.image(x, y, 'lock'), 44, 44).setDepth(61);
    }
    // Swallows taps so locked stations do nothing.
    this.add.zone(x, y, w, h).setInteractive().setDepth(62);
  }

  private dropTargets(): DropTarget[] {
    const t: DropTarget[] = this.customers.map((c, i) => ({
      id: `c${i}`,
      bounds: () => (c && this.s.slots[i] ? c.bounds() : null),
    }));
    t.push({ id: 'trash', bounds: () => this.trash.getBounds() });
    this.s.ovens.forEach((_, i) => t.push({ id: `oven${i}`, bounds: () => this.ovenV.ovenBounds(i) }));
    return t;
  }

  /** Plates as drop targets for ingredients and grilled patties. */
  private prepTargets(): DropTarget[] {
    return this.s.pizzaPreps.map((_, i) => ({ id: `prep${i}`, bounds: () => this.ovenV.prepBounds(i) }));
  }

  /** Something from the pizza station put on a burger (the critic's odd dishes). */
  private oddOnPlate(part: 'cheese' | 'mushroom' | 'pepperoni', t: DropTarget): boolean {
    const pi = Number(t.id.slice(5));
    if (this.may(part) && plateAdd(this.s.plates[pi], part)) { selectPlate(this.s, pi); sfx('tap'); return true; }
    sfx('reject');
    shake(this, this.asmV.foods[pi]);
    return false;
  }

  private plateTargets(): DropTarget[] {
    return this.s.plates.map((_, i) => ({ id: `plate${i}`, bounds: () => this.asmV.plateBounds(i) }));
  }

  private grillSpot(i: number): Phaser.Geom.Rectangle {
    const { x, y } = GrillView.pos(i);
    return new Phaser.Geom.Rectangle(x - GRILL.cell / 2, y - GRILL.cell / 2, GRILL.cell, GRILL.cell);
  }

  /** A tile tapped instead of dragged: wiggle it and say to drag. */
  private dragHint(tl: Phaser.GameObjects.Container): void {
    if (this.tut) { this.tut.view.nudge(); return; }
    sfx('reject');
    shake(this, tl);
    this.hint?.destroy();
    const h = text(this, tl.x, tl.y - 74, t('game.dragHint'), 24, '#ffffff', true).setDepth(70);
    this.hint = h;
    this.tweens.add({ targets: h, y: h.y - 16, alpha: 0, delay: 700, duration: 400, onComplete: () => h.destroy() });
  }

  private rejectAt(t: DropTarget): void {
    sfx('reject');
    if (t.id.startsWith('c')) this.customers[Number(t.id.slice(1))]?.reject();
  }

  /** Serve `item` to the customer target; run `consume` if it was taken. */
  private dropServe(t: DropTarget, item: OrderItem, consume: () => void): boolean {
    if (t.id === 'trash') {
      consume();
      sfx('trash');
      return true;
    }
    if (!t.id.startsWith('c')) return false;
    const slot = Number(t.id.slice(1));
    const r = serve(this.s, slot, item);
    if (r.result === 'rejected') {
      this.rejectAt(t);
      return false;
    }
    consume();
    sfx('serve');
    burst(this, this.xs[slot], 200, 8);
    this.handle(r.events);
    return true;
  }

  private tapGrill(i: number): void {
    const slot = this.s.grill.slots[i];
    if (!slot) return;
    if (slot.phase === 'needFlip') {
      grillFlip(this.s.grill, i);
      sfx('flip');
    } else if (slot.phase === 'done') {
      const pi = plateForPatty(this.s);
      if (pi < 0) {
        sfx('reject');
        shake(this, this.asmV.plates[this.s.activePlate]);
        return;
      }
      grillTake(this.s.grill, i);
      plateAdd(this.s.plates[pi], 'patty');
      sfx('tap');
    }
  }

  /** Freezes the round and shows an overlay; used by the pause button and when the app is backgrounded. */
  pause(title: string): void {
    if (this.finished || this.pauseLayer) return;
    if (this.counting) this.cancelCountdown();
    stopMusic();
    const bg = this.add.graphics();
    bg.fillStyle(0x000000, 0.55).fillRect(FULL.x, FULL.y, FULL.w, FULL.h);
    bg.setInteractive(new Phaser.Geom.Rectangle(FULL.x, FULL.y, FULL.w, FULL.h), Phaser.Geom.Rectangle.Contains);
    // buttons on the left, this level's menu on the right (v0.7.0)
    const X = 300;
    const head = text(this, X, 190, title, 56, '#ffffff', true).setStroke('#2a1430', 10);
    const resume = button(this, X, 320, t('game.resume'), () => this.resume(), { w: 380, h: 100, fill: COLORS.lettuce });
    const endless = this.mode === 'endless';
    const quit = button(this, X, 450, t(endless ? 'game.quitShop' : 'game.quitLevel'), () => this.scene.start(endless ? 'Menu' : 'LevelMap'), { w: 380, fill: 0xffffff });
    const note = text(this, X, 540, t(endless ? 'game.quitShopNote' : 'game.quitLevelNote'), 22, '#ffffff').setWordWrapWidth(500).setAlign('center');
    const PIC: Record<string, string> = {
      bun: 'bun_bottom', patty: 'patty_cooked', lettuce: 'lettuce_layer', tomato: 'tomato_layer', onion: 'onion_layer',
      sauce: 'pizza_raw_sauce', cheese: 'pizza_raw_cheese',
    };
    const SHOWN: Record<MenuId, OrderItem> = {
      burger: { kind: 'burger', toppings: ['lettuce', 'tomato'] }, fries: { kind: 'fries' }, soda: { kind: 'soda' },
      pizza: { kind: 'pizza', toppings: ['pepperoni'] }, icecream: { kind: 'icecream', scoops: 2 }, chicken: { kind: 'chicken' },
    };
    const rows = shopRecipes(this.s.spec).map((r) => ({
      items: r.items.map((it) => ({ pic: PIC[it] ?? it, name: t(`pause.part.${it}` as TextKey) })),
      dish: { pic: `item:${r.dish}`, name: t(`pause.dish.${r.dish}` as TextKey) },
    }));
    const recipes = recipeCard(this, 900, H / 2, 700, H - 40, t('pause.menu'), rows, (x, y, key, w, h) => {
      if (key.startsWith('item:')) return itemIcon(this, SHOWN[key.slice(5) as MenuId], Math.min(w, h)).setPosition(x, y);
      return this.textures.exists(key) ? fit(this.add.image(x, y, key), w, h) : this.add.rectangle(x, y, w, h, 0xffffff, 0.2);
    });
    this.pauseLayer = this.add.container(0, 0, [bg, head, resume, quit, note, ...recipes]).setDepth(200);
  }

  private resume(): void {
    unlockAudio();
    this.pauseLayer?.destroy();
    this.pauseLayer = null;
    playMusic('kitchen');
    if (Math.ceil(this.s.timeLeft) <= 10) setMusicTempo(1.25);
    else if (rushOn(this.s)) setMusicTempo(1.15);
    if (this.counting && !this.tut) this.startCountdown();
  }

  update(_t: number, deltaMs: number): void {
    if (!this.frozen && !this.tut) this.serverV?.sync(deltaMs / 1000);
    if (this.tut && !this.pauseLayer) {
      practiceTick(this.s, deltaMs / 1000);
      // the practice order is 2 scoops: a long hold stops there
      const m = this.s.ices[0];
      if (this.tut.kind === 'lesson' && this.tut.id === 'icecream' && m?.holding && iceScoops(m.holdT) >= 2) { iceHoldEnd(m); sfx('ready'); }
      this.syncAll();
      this.syncTutorial();
      return;
    }
    if (this.frozen) return;
    this.handle(tick(this.s, deltaMs / 1000));
    if (this.phone && this.s.call) this.phone.sync(this.s.call.ringLeft / CALL_RING_SEC);
    this.checkTired();
    this.syncAll();
  }

  private handle(events: RoundEvent[]): void {
    for (const e of events) {
      switch (e.type) {
        case 'arrive':
          this.customers[e.slot]?.destroy();
          this.customers[e.slot] = this.customerView(e.slot, e.customer);
          if (e.customer.boss) { this.bossCame(e.customer.boss); this.syncBossBar(); }
          if (e.customer.type === 'critic') {
            this.criticSay(this.xs[e.slot], t('critic.came'), TXT.gold);
            // first time with this mix: walk through it hands-on instead of the text card
            if (!this.tryOpenOddGuide(e.slot)) this.firstTip('critic');
          } else if (e.customer.boss === 'rival') {
            this.tryOpenOddGuide(e.slot);
          }
          break;
        case 'served':
          sfx('serve');
          burst(this, this.xs[e.slot], 200, 8);
          break;
        case 'call':
          this.phone?.close(false);
          this.phone = new PhoneView(this, this.edgeL + 100, H - 116, () => this.answerPhone(), () => this.frozen);
          this.firstTip('phone');
          break;
        case 'rushStart':
          this.rushStart(e.fans ?? false);
          break;
        case 'rushEnd':
          this.rushBadge?.destroy();
          this.rushBadge = null;
          if (Math.ceil(this.s.timeLeft) > 10) setMusicTempo(1);
          break;
        case 'callMissed':
          this.phone?.close(false);
          this.phone = null;
          break;
        case 'rider':
          this.customers[e.slot]?.riderArrive();
          sfx('ready');
          break;
        case 'leave':
          if (this.customers[e.slot]?.critic) this.criticSay(this.xs[e.slot], t('critic.bad'), TXT.bad);
          this.customers[e.slot]?.leaveAngry();
          this.customers[e.slot] = null;
          sfx('angry');
          if (e.fine) this.fineFly(this.xs[e.slot], 200, e.fine);
          break;
        case 'paid': {
          const v = this.customers[e.slot];
          if (v?.critic) { this.criticSay(this.xs[e.slot], t('critic.good'), TXT.gold); burst(this, this.xs[e.slot], 190, 40); }
          v?.leaveHappy();
          this.customers[e.slot] = null;
          burst(this, this.xs[e.slot], 190, 22);
          this.coinFly(this.xs[e.slot], 160, e.coins);
          break;
        }
        case 'bossCourse':
        case 'bossHungry': {
          const x = this.xs[e.slot];
          if (e.type === 'bossCourse') {
            burst(this, x, 190, 26);
            this.coinFly(x, 160, e.coins);
            if (e.left > 0) this.criticSay(x, t('boss.yum'), TXT.gold, 330);
          } else {
            sfx('angry');
            this.criticSay(x, t(this.s.boss?.kind === 'rival' ? 'boss.steal' : 'boss.late'), TXT.bad, 330);
          }
          // the course just served ends any guide for it; the next course may open a new one
          if (this.tut?.kind === 'odd' && this.tut.slot === e.slot) this.finishOddGuide();
          // the next course: the boss stays, with a new order bubble
          const c = this.s.slots[e.slot];
          this.customers[e.slot]?.destroy();
          this.customers[e.slot] = c ? this.customerView(e.slot, c, true) : null;
          this.syncBossBar();
          if (this.s.boss?.kind === 'rival') this.tryOpenOddGuide(e.slot);
          break;
        }
        case 'bossFull': {
          const x = this.xs[e.slot];
          this.customers[e.slot]?.leaveHappy();
          this.customers[e.slot] = null;
          burst(this, x, 190, 50);
          sfx('win');
          this.time.delayedCall(450, () => this.coinFly(x, 160, e.coins));
          const name = t(`boss.${this.s.boss!.kind}` as TextKey);
          const big = text(this, W / 2, H / 2 - 60, t('boss.full', { name }), 72, TXT.gold, true).setStroke('#2a1430', 12).setDepth(92).setScale(0.3);
          this.tweens.add({ targets: big, scale: 1, duration: 320, ease: 'Back.Out' });
          this.tweens.add({ targets: big, alpha: 0, delay: 1800, duration: 400, onComplete: () => big.destroy() });
          this.syncBossBar();
          break;
        }
        case 'end':
          this.finish(e.coins, e.stars);
          break;
      }
    }
  }

  /**
   * The first time the phone rings or the critic walks in: the round stops for a card on how it
   * works, once per save.
   */
  private firstTip(id: TipId): void {
    if (getSave().tips.includes(id) || this.finished || this.pauseLayer || this.tut) return;
    updateSave((sv) => markTip(sv, id));
    const bg = this.add.graphics();
    bg.fillStyle(0x000000, 0.55).fillRect(FULL.x, FULL.y, FULL.w, FULL.h);
    bg.setInteractive(new Phaser.Geom.Rectangle(FULL.x, FULL.y, FULL.w, FULL.h), Phaser.Geom.Rectangle.Contains);
    const box = panel(this, W / 2, H / 2 + 10, 1000, 520);
    const pic = fit(this.add.image(W / 2 - 370, H / 2 - 10, id === 'critic' ? 'critic_ok' : 'regular_3_happy'), 200, 260);
    const head = text(this, W / 2 + 90, H / 2 - 190, t(`tip.${id}.title`), 48, TXT.gold, true);
    const lines = [1, 2, 3, 4].map((n) => text(this, W / 2 - 250, H / 2 - 115 + (n - 1) * 62, t(`tip.${id}.${n}` as TextKey), 27, '#ffffff', true).setOrigin(0, 0.5));
    const ok = button(this, W / 2 + 90, H / 2 + 190, t('tip.ok'), () => {
      this.pauseLayer?.destroy();
      this.pauseLayer = null;
    }, { w: 320, h: 88, size: 38, fill: COLORS.lettuce });
    this.pauseLayer = this.add.container(0, 0, [bg, box, pic, head, ...lines, ok]).setDepth(200);
    box.setScale(0.9);
    this.tweens.add({ targets: box, scale: 1, duration: 200, ease: 'Back.Out' });
  }

  /** Rush hour: a banner sweeps across, the music speeds up, and a tag in the top bar counts down. */
  private rushStart(fans: boolean): void {
    sfx('go');
    setMusicTempo(1.15);
    const big = text(this, W / 2, H / 2 - 40, t(fans ? 'game.fans' : 'game.rush'), 84, TXT.gold, true).setStroke('#2a1430', 12).setDepth(92);
    const sub = text(this, W / 2, H / 2 + 40, t('game.rushSub'), 40, '#ffffff', true).setStroke('#2a1430', 8).setDepth(92);
    for (const [o, d] of [[big, 0], [sub, 80]] as const) {
      o.setX(this.edgeR + 400);
      this.tweens.add({ targets: o, x: W / 2, duration: 320, delay: d, ease: 'Back.Out' });
      this.tweens.add({ targets: o, x: this.edgeL - 500, duration: 300, delay: 1500 + d, ease: 'Cubic.In', onComplete: () => o.destroy() });
    }
    const g = this.add.graphics();
    g.fillStyle(COLORS.ink, 1).fillRoundedRect(-118, -22, 236, 44, 22);
    g.fillStyle(0xff8a1f, 1).fillRoundedRect(-115, -19, 230, 38, 19);
    const label = text(this, 0, -1, '', 24, '#ffffff', true);
    this.rushBadge?.destroy();
    this.rushBadge = this.add.container(W / 2 - 250, 32, [g, label]).setDepth(52).setData('label', label);
    this.tweens.add({ targets: this.rushBadge, scale: { from: 1, to: 1.08 }, duration: 400, yoyo: true, repeat: -1 });
  }

  /** A line from (or about) the secret critic, popping up over his spot at the counter. */
  private criticSay(x: number, line: string, color: string, y = 250): void {
    const s = text(this, Phaser.Math.Clamp(x + 60, this.edgeL + 220, this.edgeR - 220), y, line, 36, color, true).setStroke('#2a1430', 8).setAlign('center').setDepth(72).setScale(0.3);
    this.tweens.add({ targets: s, scale: 1, duration: 260, ease: 'Back.Out' });
    this.tweens.add({ targets: s, alpha: 0, y: y - 40, delay: 1400, duration: 400, onComplete: () => s.destroy() });
  }

  /** Tapped the ringing phone: the delivery ticket goes up and the rider sets off. */
  private answerPhone(): void {
    if (this.frozen || this.finished) return;
    this.phone?.close(true);
    this.phone = null;
    sfx('ready');
    this.handle(answerCall(this.s));
  }

  private customerView(slot: number, c: Customer, instant = false): CustomerView {
    return new CustomerView(this, this.xs[slot], c, c.regular ? friendLevel(this.s.friends[c.regular] ?? 0) : 0, instant);
  }

  /** Under the boss's order: how full he is. */
  private syncBossBar(): void {
    const b = this.s.boss;
    if (b?.phase === 'here') this.customers[b.slot]?.setFullness(b.total - b.left, b.total);
  }

  /** The boss walks in: a banner with his name. */
  private bossCame(kind: BossKind): void {
    const name = t(`boss.${kind}` as TextKey);
    sfx('go');
    const big = text(this, W / 2, H / 2 - 40, t('boss.came', { name }), 64, TXT.gold, true).setStroke('#2a1430', 12).setAlign('center').setDepth(92).setScale(0.3);
    this.tweens.add({ targets: big, scale: 1, duration: 320, ease: 'Back.Out' });
    this.tweens.add({ targets: big, alpha: 0, delay: 1600, duration: 400, onComplete: () => big.destroy() });
  }

  /** The rider left without his bag: the fine drops off the coin count in red. */
  private fineFly(x: number, y: number, fine: number): void {
    const t = text(this, x, y, `-${fine}`, 44, TXT.bad, true).setStroke('#2a1430', 8).setDepth(70);
    this.tweens.add({ targets: t, y: y + 50, alpha: 0, duration: 1100, ease: 'Cubic.In', onComplete: () => t.destroy() });
    this.pop(this.coinText, 1.3);
  }

  private coinFly(x: number, y: number, coins: number): void {
    sfx('coin');
    const t = text(this, x, y, `+${coins}`, 44, '#ffd23f', true).setStroke('#2a1430', 8).setDepth(70);
    this.tweens.add({ targets: t, y: y - 60, duration: 500, ease: 'Cubic.Out' });
    this.tweens.add({ targets: t, x: this.edgeR - 98, y: 32, scale: 0.5, alpha: 0.2, delay: 550, duration: 400, onComplete: () => t.destroy() });
    this.time.delayedCall(900, () => this.pop(this.coinText, 1.3));
  }

  private finish(coins: number, stars: 0 | 1 | 2 | 3): void {
    this.finished = true;
    this.rushBadge?.destroy();
    this.rushBadge = null;
    this.phone?.close(false);
    this.phone = null;
    // Save right away: the app may be closed or evicted while the banner shows.
    const endless = this.mode === 'endless';
    let missionsDone = 0;
    let friendsUp: FriendReward[] = [];
    let tiredNext: HelperSpot[] = [];
    updateSave((sv) => {
      // this round counts toward today's missions (a new day starts fresh ones first)
      const before = refreshDaily(sv.daily, dayKey(new Date()), highestUnlockedLevel(sv));
      const daily = addProgress(before, { ...this.s.tally, coins });
      missionsDone = daily.missions.filter((m, i) => m.progress >= m.target && before.missions[i].progress < m.target).length;
      // regulars served this round grow closer; each new heart pays its reward
      const f = addFriendship(sv.friends, this.s.tally.regulars);
      friendsUp = f.rewards;
      const recorded = endless ? recordEndless(sv, coins) : recordRound(sv, this.level, coins, stars);
      const bonus = f.rewards.reduce((n, r) => n + r.coins, 0);
      // each job used a point of stamina; whoever ran out takes the next round off, the rest who did not work are back to full
      const helperEnergy = spendEnergy(sv.helperEnergy, this.s.helpers.map((h) => ({ spot: h.spot, done: h.done })), sv.helperLevels);
      tiredNext = this.s.helpers.filter((h) => onLeave(helperEnergy, h.spot)).map((h) => h.spot);
      return { ...recorded, coins: recorded.coins + bonus, daily, friends: f.friends, helperEnergy, syncPending: true };
    });
    void syncShop();
    this.syncAll();
    stopMusic();
    if (!musicJingle(endless || stars > 0 ? 'win' : 'end')) sfx(endless || stars > 0 ? 'win' : 'lose');
    const g = this.add.graphics().setDepth(90);
    g.fillStyle(0x000000, 0.45).fillRect(FULL.x, FULL.y, FULL.w, FULL.h);
    const banner = text(this, W / 2, H / 2, t(endless ? 'game.closed' : 'game.timeUp'), 96, '#ffffff', true).setStroke('#2a1430', 12).setDepth(91).setScale(0.3);
    this.tweens.add({ targets: banner, scale: 1, duration: 300, ease: 'Back.Out' });
    this.input.enabled = false;
    this.time.delayedCall(1300, () => {
      this.input.enabled = true;
      const helpers = this.s.helpers.map((h) => ({ spot: h.spot, done: h.done }));
      const bossHungry = this.s.boss && this.s.boss.phase !== 'full' ? this.s.boss.kind : undefined;
      this.scene.start('Result', endless ? { mode: 'endless', level: this.level, coins, stars: 0, missionsDone, friendsUp, helpers, tiredNext } : { mode: 'challenge', level: this.level, coins, stars, missionsDone, friendsUp, helpers, tiredNext, lost: this.s.lost, bossHungry });
    });
  }

  /** Scale pop that always settles back at 1 (safe to repeat quickly). */
  private pop(t: Phaser.GameObjects.Text, to: number): void {
    this.tweens.killTweensOf(t);
    t.setScale(1);
    this.tweens.add({ targets: t, scale: to, duration: 110, yoyo: true, ease: 'Quad.Out', onComplete: () => t.setScale(1) });
  }

  private syncAll(): void {
    const sec = Math.ceil(this.s.timeLeft);
    this.timeText.setText(`${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, '0')}`);
    this.timeText.setColor(sec <= 10 ? TXT.bad : '#ffffff');
    if (this.rushBadge && (this.s.rush || this.s.fans !== null)) {
      // the influencer's fans, or the round's rush hour: seconds until it is over
      const end = this.s.fans !== null ? this.s.fans : this.s.rush!.at - this.s.rush!.len;
      const left = Math.ceil(this.s.timeLeft - end);
      (this.rushBadge.getData('label') as Phaser.GameObjects.Text).setText(t('game.rushBadge', { n: Math.max(0, left) }));
    }
    if (sec !== this.lastSec) {
      if (sec <= 10 && sec > 0 && this.lastSec !== -1) {
        if (sec === 10) setMusicTempo(1.25);
        this.pop(this.timeText, 1.3);
        sfx('tick');
      }
      if (sec <= 3 && sec > 0 && this.lastSec !== -1) {
        this.tweens.killTweensOf(this.lastNum);
        this.lastNum.setText(String(sec)).setAlpha(0.35).setScale(1.2);
        this.tweens.add({ targets: this.lastNum, alpha: 0, scale: 0.9, duration: 900 });
      }
      this.lastSec = sec;
    }
    const frac = Math.max(0, this.s.timeLeft / this.roundSec);
    const barColor = sec <= 10 ? COLORS.tomato : sec <= 20 ? COLORS.mustard : COLORS.lettuce;
    this.timeBar.clear();
    const span = this.edgeR - this.edgeL;
    this.timeBar.fillStyle(COLORS.nightDeep, 0.85).fillRect(this.edgeL, HUD_H + 1, span, 8);
    this.timeBar.fillStyle(barColor, 1).fillRect(this.edgeL, HUD_H + 1, span * frac, 8);
    this.coinText.setText(String(this.s.coins));
    this.comboText.setText(this.s.combo >= 2 ? t('game.combo', { n: this.s.combo }) : '');
    if (this.s.combo !== this.lastCombo) {
      if (this.s.combo >= 2) this.pop(this.comboText, 1.45);
      this.lastCombo = this.s.combo;
    }
    this.customers.forEach((c) => c?.sync());
    this.grillV.sync();
    this.fryerV.sync();
    this.asmV.sync();
    this.sodaV.sync();
    this.iceV.sync();
    this.ovenV.sync();
  }
}
