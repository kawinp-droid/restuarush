import Phaser from 'phaser';
import { centerView, edges, FULL } from '../view/screen';
import { playMusic } from '../music';
import { askShopName } from '../install/nameDialog';
import { fetchMyRank, fetchTop, lastRankingError, lastSyncFailure, myShopId, rankingEnabled, syncShop, type RankRow } from '../net/ranking';
import { shopRow, type Board } from '../net/rankingRows';
import { getSave, updateSave } from '../saveStore';
import { H, W } from '../view/layout';
import { button, COLORS, setButtonEnabled, text, TXT } from '../view/ui';
import { t, type TextKey } from '../i18n';
import { clock } from './ContestScene';
import { avatarFace, defaultAvatar } from '../view/avatar';
import { fetchDuoBoard, type DuoBoardRow } from '../net/duoBoard';

/** The duo tournament's tab is not a shop board: its rows are teams (v0.8.0). */
type Tab = Board | 'duo';

const LIST_TOP = 196;
const LIST_BOTTOM = 620;
const ROW_H = 60;
const LIST_W = 900;
const LIST_X = (W - LIST_W) / 2;
const MEDAL = [0xffd23f, 0xd8ccff, 0xe3a06a];
const TAB_FILL: Record<Tab, number> = { challenge: COLORS.tomato, endless: COLORS.lettuce, contest: 0xd6336c, contestNormal: 0xf08c00, duo: 0x2aa6c9 };
const BOARDS = ['challenge', 'endless', 'contestNormal', 'contest', 'duo'] as const;

export class RankingScene extends Phaser.Scene {
  private board: Tab = 'challenge';
  private list: Phaser.GameObjects.Container | null = null;
  private pinned: Phaser.GameObjects.Container | null = null;
  private tabs: Partial<Record<Tab, Phaser.GameObjects.Container>> = {};
  private scrollY = 0;
  private maxScroll = 0;
  /** Bumped on every load so a slow answer for the other tab is dropped. */
  private loadId = 0;
  private listening = false;

  constructor() {
    super('Ranking');
  }

  init(): void {
    this.scrollY = 0;
    this.listening = false;
  }

  create(): void {
    playMusic('menu');
    centerView(this);
    const { left: L, right: R } = edges(this);
    const bg = this.add.graphics();
    bg.fillGradientStyle(0x3d2c74, 0x3d2c74, COLORS.nightDeep, COLORS.nightDeep, 1).fillRect(FULL.x, FULL.y, FULL.w, FULL.h);
    const g = this.add.graphics().setDepth(10);
    g.fillStyle(COLORS.nightDeep, 1).fillRect(FULL.x, FULL.y, FULL.w, 100 - FULL.y);
    g.fillStyle(COLORS.ink, 1).fillRect(FULL.x, 98, FULL.w, 6);
    g.fillStyle(COLORS.tomato, 1).fillRect(FULL.x, 98, FULL.w, 3);
    text(this, L + 180, 52, 'Ranking', 44, '#ffffff', true).setOrigin(0, 0.5).setDepth(11);
    button(this, L + 90, 50, t('common.back'), () => this.scene.start('Menu'), { w: 130, h: 70, size: 30, fill: 0xffffff }).setDepth(11);
    button(this, R - 150, 50, t('rank.rename'), () => this.rename(), { w: 230, h: 70, size: 30, fill: COLORS.mustard }).setDepth(11);

    // four tabs (v0.7.2): the normal chef contest sits before All Star
    const LABEL: Record<Tab, string> = {
      challenge: t('menu.challenge'), endless: t('rank.tabEndless'), contestNormal: t('contest.boardNormal' as TextKey), contest: t('contest.board' as TextKey), duo: t('duo.board'),
    };
    BOARDS.forEach((b, i) => {
      this.tabs[b] = button(this, W / 2 + (i - 2) * 212, 150, LABEL[b], () => this.show(b), { w: 200, h: 64, size: 24, fill: TAB_FILL[b] });
    });

    // list area: a panel, then rows clipped to it
    const frame = this.add.graphics();
    frame.fillStyle(COLORS.ink, 1).fillRoundedRect(LIST_X - 4, LIST_TOP - 4, LIST_W + 8, LIST_BOTTOM - LIST_TOP + 8, 24);
    frame.fillStyle(COLORS.panel, 1).fillRoundedRect(LIST_X, LIST_TOP, LIST_W, LIST_BOTTOM - LIST_TOP, 20);
    const maskShape = this.make.graphics({}, false).fillRect(LIST_X, LIST_TOP, LIST_W, LIST_BOTTOM - LIST_TOP);
    this.list = this.add.container(0, LIST_TOP);
    this.list.setMask(maskShape.createGeometryMask());
    this.pinned = this.add.container(0, 0);

    this.listenScroll();
    this.show(this.board);
  }

  private show(board: Tab): void {
    this.board = board;
    this.scrollY = 0;
    this.maxScroll = 0;
    for (const b of BOARDS) {
      const t = this.tabs[b];
      if (t) setButtonEnabled(t, true, b === board ? TAB_FILL[b] : COLORS.grey);
    }
    this.list!.removeAll(true);
    this.list!.y = LIST_TOP;
    this.pinned!.removeAll(true);
    if (!rankingEnabled()) {
      this.message(t('rank.offTitle'), t('rank.offSub'));
      return;
    }
    this.message(t('rank.loading'), '');
    if (board === 'duo') void this.fetchDuo(++this.loadId);
    else void this.fetchBoard(board, ++this.loadId);
  }

  private async fetchBoard(board: Board, id: number): Promise<void> {
    // upload this shop's score alongside, never in front of, reading the board
    const pending = getSave().syncPending;
    const synced = syncShop();
    void synced.then((ok) => {
      // a score that would not upload: say why, small, so a screenshot explains it
      if (!ok && pending && id === this.loadId && this.scene.isActive() && lastSyncFailure()) {
        this.pinned!.add(text(this, W / 2, H - 14, `${t('rank.syncFail')} ${lastSyncFailure()}`, 16, TXT.soft).setAlpha(0.8));
      }
    });
    const [rows, me, rank] = await Promise.all([fetchTop(board), myShopId(), fetchMyRank(board)]);
    if (id !== this.loadId || !this.scene.isActive()) return;
    this.list!.removeAll(true);
    if (!rows) {
      this.message(t('rank.offlineTitle'), t('rank.offlineSub'), lastRankingError());
      return;
    }
    // once a pending score lands, read again so this shop shows in the list
    if (pending) void synced.then((ok) => { if (ok && id === this.loadId && this.scene.isActive()) this.show(board); });
    if (rows.length === 0) this.message(t('rank.emptyTitle'), t(board === 'challenge' ? 'rank.emptyChallenge' : board === 'endless' ? 'rank.emptyEndless' : 'contest.boardEmpty' as TextKey));
    rows.forEach((r, i) => this.row(this.list!, i * ROW_H, i + 1, r, r.id === me));
    this.maxScroll = Math.max(0, rows.length * ROW_H - (LIST_BOTTOM - LIST_TOP));
    if (!rows.some((r) => r.id === me)) this.pinMine(rank);
  }

  /** The duo board: teams, two faces each, a robot mark for a bot partner. No own row pinned. */
  private async fetchDuo(id: number): Promise<void> {
    const rows = await fetchDuoBoard();
    if (id !== this.loadId || !this.scene.isActive()) return;
    this.list!.removeAll(true);
    if (!rows) {
      this.message(t('rank.offlineTitle'), t('rank.offlineSub'), lastRankingError());
      return;
    }
    if (rows.length === 0) this.message(t('rank.emptyTitle'), t('duo.boardEmpty'));
    rows.forEach((r, i) => this.duoRow(i * ROW_H, i + 1, r));
    this.maxScroll = Math.max(0, rows.length * ROW_H - (LIST_BOTTOM - LIST_TOP));
  }

  private duoRow(y: number, rank: number, r: DuoBoardRow): void {
    const g = this.add.graphics();
    const x = LIST_X + 8;
    const w = LIST_W - 16;
    g.fillStyle(rank % 2 ? 0x463a80 : 0x3f3476, 1).fillRoundedRect(x, y + 4, w, ROW_H - 8, 16);
    const cy = y + ROW_H / 2;
    if (rank <= 3) g.fillStyle(MEDAL[rank - 1], 1).fillCircle(x + 44, cy, 22);
    const items: Phaser.GameObjects.GameObject[] = [g, text(this, x + 44, cy, String(rank), rank > 99 ? 22 : 28, rank <= 3 ? '#2a1430' : TXT.main, true)];
    items.push(avatarFace(this, r.p1_avatar ?? defaultAvatar(r.team_name), x + 104, cy, 21, COLORS.ink));
    items.push(avatarFace(this, r.p2_avatar ?? defaultAvatar(r.team_name + '2'), x + 140, cy, 21, COLORS.ink));
    const name = text(this, x + 176, cy, r.team_name, 26, TXT.main).setOrigin(0, 0.5);
    items.push(name);
    if (r.with_bot) items.push(text(this, x + 176 + name.width + 26, cy, '🤖', 24, TXT.main));
    items.push(text(this, x + w - 24, cy, r.total_score.toLocaleString('en-US'), 30, TXT.gold, true).setOrigin(1, 0.5));
    this.list!.add(items);
  }

  /** Own place under the list when it is not in the top rows. */
  private pinMine(rank: number | null): void {
    const save = getSave();
    const mine = shopRow(save);
    if (!mine) return;
    const value = this.board === 'challenge' ? mine.stars : this.board === 'endless' ? mine.endless_total
      : (this.board === 'contest' ? mine.contest_ms : mine.contest_normal_ms) ?? 0;
    const r: RankRow = { id: 'me', name: mine.name, value, best_level: mine.best_level, avatar: mine.avatar, champion: mine.contest_ms !== null || mine.contest_normal_ms !== null, chef: mine.avatar_config };
    this.row(this.pinned!, LIST_BOTTOM + 14, value > 0 ? rank : null, r, true);
  }

  private row(into: Phaser.GameObjects.Container, y: number, rank: number | null, r: RankRow, mine: boolean): void {
    const g = this.add.graphics();
    const x = LIST_X + 8;
    const w = LIST_W - 16;
    g.fillStyle(mine ? COLORS.tomato : (rank ?? 0) % 2 ? 0x463a80 : 0x3f3476, 1).fillRoundedRect(x, y + 4, w, ROW_H - 8, 16);
    if (mine) g.lineStyle(3, 0xffffff, 0.9).strokeRoundedRect(x, y + 4, w, ROW_H - 8, 16);
    const cy = y + ROW_H / 2;
    if (rank !== null && rank <= 3) g.fillStyle(MEDAL[rank - 1], 1).fillCircle(x + 44, cy, 22);
    const rankText = text(this, x + 44, cy, rank === null ? '-' : String(rank), rank !== null && rank > 99 ? 22 : 28, rank !== null && rank <= 3 ? '#2a1430' : TXT.main, true);
    const face = avatarFace(this, r.avatar ?? defaultAvatar(r.id), x + 112, cy, 23, mine ? 0xffffff : COLORS.ink, r.chef);
    const name = text(this, x + 148, cy, r.name, 28, TXT.main, mine).setOrigin(0, 0.5);
    const value = this.board === 'challenge' ? `★ ${r.value}` : this.board === 'endless' ? r.value.toLocaleString('en-US') : r.value > 0 ? clock(r.value / 1000) : '-';
    const val = text(this, x + w - 24, cy, value, 30, this.board === 'endless' ? TXT.good : TXT.gold, true).setOrigin(1, 0.5);
    const items: Phaser.GameObjects.GameObject[] = [g, rankText, face, name, val];
    // a contest champion wears a small gold cup next to the name, on every board
    if (r.champion) items.push(this.cup(x + 148 + name.width + 22, cy));
    if (this.board === 'endless') items.push(this.add.image(x + w - 40 - val.width, cy, 'coin').setDisplaySize(30, 30));
    into.add(items);
  }

  /** A small gold trophy drawn in place (the contest art is not loaded on this screen). */
  private cup(x: number, y: number): Phaser.GameObjects.Graphics {
    const c = this.add.graphics({ x, y });
    c.fillStyle(COLORS.ink, 1).fillRoundedRect(-13, -15, 26, 20, 6).fillRect(-4, 3, 8, 8).fillRoundedRect(-11, 9, 22, 8, 3);
    c.fillStyle(0xffd23f, 1).fillRoundedRect(-10, -12, 20, 15, 5).fillRect(-2, 3, 4, 7).fillRoundedRect(-8, 11, 16, 4, 2);
    c.lineStyle(3, 0xffd23f, 1).strokeCircle(-12, -6, 5).strokeCircle(12, -6, 5);
    return c;
  }

  private message(title: string, sub: string, detail = ''): void {
    const cy = (LIST_BOTTOM - LIST_TOP) / 2;
    this.list!.add(text(this, W / 2, cy - 22, title, 36, TXT.main, true));
    if (sub) this.list!.add(text(this, W / 2, cy + 26, sub, 24, TXT.soft));
    if (detail) this.list!.add(text(this, W / 2, cy + 70, detail, 16, TXT.soft).setAlpha(0.7));
  }

  private rename(): void {
    void askShopName(getSave().shopName).then((name) => {
      updateSave((d) => (d.shopName === name ? d : { ...d, shopName: name, syncPending: true }));
      if (this.scene.isActive()) this.show(this.board);
    });
  }

  /** Drag or mouse wheel scrolls the list; registered once per scene start. */
  private listenScroll(): void {
    if (this.listening) return;
    this.listening = true;
    const apply = (): void => { if (this.list) this.list.y = LIST_TOP - this.scrollY; };
    let startY = 0;
    let startScroll = 0;
    let down = false;
    this.input.on('pointerdown', (p: Phaser.Input.Pointer) => {
      down = p.worldY > LIST_TOP && p.worldY < LIST_BOTTOM;
      startY = p.y;
      startScroll = this.scrollY;
    });
    this.input.on('pointermove', (p: Phaser.Input.Pointer) => {
      if (!down || this.maxScroll === 0) return;
      this.scrollY = Phaser.Math.Clamp(startScroll - (p.y - startY), 0, this.maxScroll);
      apply();
    });
    this.input.on('pointerup', () => { down = false; });
    this.input.on('wheel', (_p: unknown, _o: unknown, _dx: number, dy: number) => {
      this.scrollY = Phaser.Math.Clamp(this.scrollY + dy, 0, this.maxScroll);
      apply();
    });
  }
}
