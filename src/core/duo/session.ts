import { createRng } from '../rng';
import { applyAction } from './apply';
import { botTick, newBotMemory, type BotMemory, type DuoAction } from './bot';
import { COUNTDOWN_SEC, DROP_WAIT_SEC, SILENCE_SEC, STATE_HZ } from './config';
import { animOf, createHalf, halfPlateDish, tickHalf, type HalfState, type PartnerAnim } from './half';
import { roleOf, type DuoRound, type Role, type Seat } from './menu';
import { defaultDuo, finishDuoRound, startDuoRun, type DuoRun, type DuoSave } from './progress';
import { olderVersion, type DuoLink, type DuoMsg } from './protocol';
import { createShared, serveOrder, tickShared, trayPop, trayPush, type SharedState } from './round';
import { AI_TEAMS, aiRoundScore, qualifies, standings, type Standing } from './tournament';
import { DEFAULT_CHEF, parseChef, type ChefConfig } from '../chef';

/** 'replaced': this phone came back after the partner's bot took its seat; it only shows a way home. */
export type DuoPhase = 'lobby' | 'countdown' | 'playing' | 'paused' | 'roundEnd' | 'champion' | 'versionMismatch' | 'replaced';

export interface DuoSessionOpts {
  seat: Seat;
  /** null: no partner phone, the bot plays the other half from the start (solo), and this phone hosts. */
  link: DuoLink | null;
  profile: { name: string; avatar: string | null; chef?: ChefConfig };
  version: string;
  botSpeed: number;
  /** The tournament seed for a new run (random when left out). */
  seed?: number;
  /** A run in progress on this phone's save, resumed when this phone hosts. */
  run?: DuoRun;
  /** This phone's duo save, for the prize and the win count. */
  save?: DuoSave;
  /** Called whenever the host's run changes (null once the tournament is won): write it to the save. */
  onRun?: (run: DuoRun | null) => void;
}

type Pending = { n: number } & ({ kind: 'push'; part: string } | { kind: 'pop'; slot: number } | { kind: 'serve'; orderId: number });

/**
 * One phone's side of a duo game. Every phone runs its own half of the kitchen; the host also runs the
 * shared round (orders, tray, score, clock) and the tournament, and sends STATE snapshots. A guest keeps a
 * mirror of the shared round from those snapshots, with its own not-yet-acknowledged tray and serve
 * actions laid over it (spec "Who owns what").
 */
export class DuoSession {
  readonly seat: Seat;
  phase: DuoPhase = 'lobby';
  isHost: boolean;
  withBot: boolean;
  partner: { name: string; avatar: string | null; anim: PartnerAnim; chef: ChefConfig } = { name: '', avatar: null, anim: 'IDLE', chef: { ...DEFAULT_CHEF } };
  half: HalfState;
  /** The host's shared round, or the guest's mirror of it. */
  shared: SharedState;
  table: Standing[] = [];
  run: DuoRun | null = null;
  countdown = 0;
  waitLeft = 0;
  /** The host's duo save after the last round, and the prize that round paid. */
  duoSave: DuoSave;
  prize = 0;

  private readonly link: DuoLink | null;
  private readonly opts: DuoSessionOpts;
  private readyMe = false;
  private readyPeer = false;
  private surrenderMeFlag = false;
  private surrenderPeerFlag = false;
  private gotHello = false;
  private seq = 0;
  private lastSeq = 0;
  private ack = 0;
  private n = 0;
  private pending: Pending[] = [];
  private stateAcc = 0;
  private lastAnim: PartnerAnim = 'IDLE';
  private roundSeed = 0;
  private qualified = false;
  private bot: { half: HalfState; mem: BotMemory } | null = null;
  /** Seconds since the partner was last heard. */
  private heard = 0;
  private pingAcc = 0;
  /** The bot has taken over the partner's half: the partner phone is ignored from now on. */
  private alone = false;

  constructor(opts: DuoSessionOpts) {
    this.opts = opts;
    this.seat = opts.seat;
    this.link = opts.link;
    this.isHost = opts.seat === 'p1' || opts.link === null;
    this.withBot = opts.link === null;
    this.duoSave = opts.save ?? defaultDuo();
    this.half = createHalf(roleOf(1, opts.seat), 1);
    this.shared = createShared(1, 0);
    if (this.link) {
      this.link.onMessage((m) => this.receive(m));
      this.link.onPeer((present) => {
        if (this.alone) return;
        if (present) this.hello();
        else if (this.phase === 'playing') this.pause();
      });
      this.hello();
    }
  }

  get round(): DuoRound {
    return this.shared.round;
  }

  get role(): Role {
    return roleOf(this.round, this.seat);
  }

  get view(): { orders: SharedState['orders']; tray: SharedState['tray']; score: number; timeLeft: number } {
    const s = this.shared;
    return { orders: s.orders, tray: s.tray, score: s.score, timeLeft: s.timeLeft };
  }

  /** The พร้อม button, in the lobby and on the round result. Both readied does not start yet:
   *  the host gets a start button and the game begins only when they press it (`startMatch`). */
  ready(): void {
    if (this.phase !== 'lobby' && this.phase !== 'roundEnd') return;
    this.readyMe = true;
    this.send({ type: 'READY' });
  }

  /** This phone has pressed surrender (the round ends once the partner has pressed too). */
  get surrenderMe(): boolean {
    return this.surrenderMeFlag;
  }

  /** The partner phone has pressed surrender. */
  get surrenderPeer(): boolean {
    return this.surrenderPeerFlag;
  }

  /** Press surrender: tell the partner. The host ends the round when both have pressed. */
  surrender(): void {
    if (this.phase !== 'playing' && this.phase !== 'countdown') return;
    if (this.surrenderMeFlag) return;
    this.surrenderMeFlag = true;
    this.send({ type: 'SURRENDER' });
  }

  /** Both phones are ready (a solo bot partner counts as ready). */
  get bothReady(): boolean {
    return this.readyMe && (this.readyPeer || this.alone || this.link === null);
  }

  /** The host may start the round: both ready, still in the lobby or on the result screen. */
  get canStart(): boolean {
    return this.isHost && this.bothReady && (this.phase === 'lobby' || this.phase === 'roundEnd');
  }

  /** The host's start button: begins the round for both phones. False when it may not start yet. */
  startMatch(): boolean {
    if (!this.canStart) return false;
    if (!this.run) {
      this.run = this.opts.run ?? startDuoRun(this.opts.seed ?? Math.floor(Math.random() * 1e9), this.link === null);
      this.opts.onRun?.(this.run);
    }
    // The run's seed changes on each failed attempt, so a replay gets new orders and AI scores.
    const seed = Math.floor(createRng(this.run.seed * 7 + this.run.round)() * 1e9);
    this.send({ type: 'TOURNAMENT_INIT', run: this.run! });
    this.send({ type: 'ROUND_START', round: this.run!.round, seed });
    this.beginRound(this.run!.round, seed);
    return true;
  }

  act(a: DuoAction): boolean {
    if (this.phase !== 'playing') return false;
    if (this.isHost) return applyAction(this.half, this.shared, a);
    const s = this.shared;
    if (a.kind === 'push') {
      const part = this.half.stations[a.station]?.[a.slot]?.comp ?? null;
      if (!part || !applyAction(this.half, s, a)) return false;
      this.intent({ n: ++this.n, kind: 'push', part }, { type: 'TRAY_PUSH', part, n: this.n });
      return true;
    }
    if (a.kind === 'pop') {
      if (!applyAction(this.half, s, a)) return false;
      this.intent({ n: ++this.n, kind: 'pop', slot: a.slot }, { type: 'TRAY_POP', slot: a.slot, n: this.n });
      return true;
    }
    if (a.kind === 'serve') {
      const dish = halfPlateDish(this.half)?.id;
      if (!dish || !applyAction(this.half, s, a)) return false;
      this.intent({ n: ++this.n, kind: 'serve', orderId: a.orderId }, { type: 'ORDER_SERVED', orderId: a.orderId, dishId: dish, n: this.n });
      return true;
    }
    return applyAction(this.half, s, a);
  }

  tick(dt: number): void {
    if (this.phase === 'replaced') return;
    // both phones surrendered (a bot partner counts as agreeing): the host ends the round now
    if (this.isHost && this.surrenderMeFlag && (this.surrenderPeerFlag || this.withBot) && (this.phase === 'playing' || this.phase === 'countdown')) {
      this.finishRound();
      return;
    }
    if (this.link && !this.alone) {
      this.pingAcc += dt;
      if (this.pingAcc >= 0.25) {
        this.pingAcc = 0;
        this.link.send({ type: 'PING' });
      }
      this.heard += dt;
      if (this.phase === 'playing' && this.heard >= SILENCE_SEC) this.pause();
    }
    if (this.phase === 'paused') {
      this.waitLeft -= dt;
      if (this.waitLeft <= 0) this.takeOver();
      return;
    }
    if (this.phase === 'countdown') {
      this.countdown -= dt;
      if (this.countdown <= 0) this.phase = 'playing';
      return;
    }
    if (this.phase !== 'playing') return;
    tickHalf(this.half, dt);
    const anim = animOf(this.half);
    if (anim !== this.lastAnim) {
      this.lastAnim = anim;
      this.send({ type: 'PARTNER_ANIM', anim });
    }
    if (this.bot) this.tickBot(dt);
    if (!this.isHost) return;
    tickShared(this.shared, dt);
    this.stateAcc += dt;
    if (this.stateAcc >= 1 / STATE_HZ - 1e-9) {
      this.stateAcc = 0;
      this.sendState();
    }
    if (this.shared.ended) this.finishRound();
  }

  private hello(): void {
    this.send({ type: 'HELLO', name: this.opts.profile.name, avatar: this.opts.profile.avatar, chef: this.opts.profile.chef ?? DEFAULT_CHEF, version: this.opts.version });
  }

  private intent(p: Pending, m: DuoMsg): void {
    this.pending.push(p);
    this.send(m);
  }

  private pause(): void {
    this.phase = 'paused';
    this.waitLeft = DROP_WAIT_SEC;
    this.send({ type: 'PAUSE' });
  }

  /** The partner stayed away: the bot plays its half from empty stations, and a guest becomes the host. */
  private takeOver(): void {
    const other: Seat = this.seat === 'p1' ? 'p2' : 'p1';
    this.alone = true;
    this.withBot = true;
    this.bot = { half: createHalf(roleOf(this.round, other), this.round), mem: newBotMemory() };
    if (!this.isHost) {
      this.isHost = true;
      const s = this.shared;
      s.rng = createRng(this.lastSeq);
      s.nextId = Math.max(s.nextId, ...s.orders.map((o) => o.id + 1));
      this.pending = [];
    }
    if (this.run) {
      this.run = { ...this.run, withBot: true };
      this.opts.onRun?.(this.run);
    }
    this.link?.send({ type: 'BOT_TAKEOVER', seat: other });
    this.phase = 'playing';
  }

  /** Once the bot has the partner's seat, the old partner phone gets nothing but the news that it was replaced. */
  private send(m: DuoMsg): void {
    if (!this.alone) this.link?.send(m);
  }

  private receive(m: DuoMsg): void {
    if (this.phase === 'replaced') return;
    if (this.alone) {
      if (m.type !== 'BOT_TAKEOVER') this.link?.send({ type: 'BOT_TAKEOVER', seat: this.seat === 'p1' ? 'p2' : 'p1' });
      return;
    }
    if (m.type === 'BOT_TAKEOVER') {
      if (m.seat === this.seat) this.phase = 'replaced';
      return;
    }
    this.heard = 0;
    if (m.type === 'PAUSE') {
      if (this.phase === 'playing') this.pause();
      return;
    }
    if (this.phase === 'paused') {
      this.phase = 'playing';
      this.send({ type: 'RESUME' });
    }
    switch (m.type) {
      case 'HELLO':
        this.partner = { ...this.partner, name: m.name, avatar: m.avatar, chef: parseChef(m.chef) };
        if (!this.gotHello) {
          this.gotHello = true;
          this.hello();
        }
        if (olderVersion(this.opts.version, m.version)) this.phase = 'versionMismatch';
        return;
      case 'READY':
        this.readyPeer = true;
        return;
      case 'SURRENDER':
        this.surrenderPeerFlag = true;
        return;
      case 'TOURNAMENT_INIT':
        if (!this.isHost) this.run = m.run;
        return;
      case 'ROUND_START':
        if (!this.isHost) this.beginRound(m.round, m.seed);
        return;
      case 'STATE':
        if (!this.isHost) this.applyState(m);
        return;
      case 'TRAY_PUSH':
      case 'TRAY_POP':
      case 'ORDER_SERVED':
        if (!this.isHost || m.n <= this.ack) return;
        this.ack = m.n;
        if (m.type === 'TRAY_PUSH') trayPush(this.shared, m.part);
        else if (m.type === 'TRAY_POP') trayPop(this.shared, m.slot);
        else serveOrder(this.shared, m.orderId, m.dishId);
        return;
      case 'PARTNER_ANIM':
        this.partner = { ...this.partner, anim: m.anim };
        return;
      case 'ROUND_END':
        if (!this.isHost) this.endRound(m.table);
        return;
      default:
        return;
    }
  }

  private applyState(m: Extract<DuoMsg, { type: 'STATE' }>): void {
    if (m.seq <= this.lastSeq) return;
    this.lastSeq = m.seq;
    const s = this.shared;
    s.orders = m.orders;
    s.tray = m.tray;
    s.score = m.score;
    s.timeLeft = m.timeLeft;
    s.ended = m.ended;
    this.pending = this.pending.filter((p) => p.n > m.ack);
    for (const p of this.pending) {
      if (p.kind === 'push') trayPush(s, p.part);
      else if (p.kind === 'pop') s.tray[p.slot] = null;
      else s.orders = s.orders.filter((o) => o.id !== p.orderId);
    }
  }

  private sendState(): void {
    const s = this.shared;
    this.send({ type: 'STATE', seq: ++this.seq, ack: this.ack, orders: s.orders, tray: s.tray, score: s.score, timeLeft: s.timeLeft, ended: s.ended });
  }

  private beginRound(round: DuoRound, seed: number): void {
    this.roundSeed = seed;
    this.half = createHalf(roleOf(round, this.seat), round);
    this.shared = createShared(round, seed);
    this.pending = [];
    this.readyMe = false;
    this.readyPeer = false;
    this.surrenderMeFlag = false;
    this.surrenderPeerFlag = false;
    this.table = [];
    this.lastAnim = 'IDLE';
    this.partner = { ...this.partner, anim: 'IDLE' };
    if (this.withBot) this.bot = { half: createHalf(roleOf(round, this.seat === 'p1' ? 'p2' : 'p1'), round), mem: newBotMemory() };
    this.countdown = COUNTDOWN_SEC;
    this.phase = 'countdown';
  }

  private tickBot(dt: number): void {
    const b = this.bot!;
    tickHalf(b.half, dt);
    const held: Record<string, number> = {};
    if (b.half.role === 'A') {
      Object.assign(held, this.half.shelf);
      for (const p of this.half.plate) held[p] = (held[p] ?? 0) + 1;
    }
    const a = botTick(b.half, { orders: this.shared.orders, tray: this.shared.tray, held }, dt, this.opts.botSpeed, b.mem);
    if (a) applyAction(b.half, this.shared, a);
    this.partner = { ...this.partner, anim: animOf(b.half) };
  }

  private finishRound(): void {
    const rng = createRng(this.roundSeed + 1);
    const ai = this.run!.aiAlive.map((id) => ({ id, score: aiRoundScore(AI_TEAMS.find((t) => t.id === id)!, this.round, rng) }));
    const table = standings(this.shared.score, ai);
    const r = finishDuoRound(this.duoSave, this.run!, this.shared.score, table);
    this.duoSave = r.save;
    this.prize = r.prize;
    if (r.run) this.run = r.run;
    this.opts.onRun?.(r.run);
    this.sendState();
    this.send({ type: 'ROUND_END', table });
    this.endRound(table);
  }

  private endRound(table: Standing[]): void {
    this.table = table;
    this.qualified = qualifies(this.round, table);
    this.phase = this.qualified && this.round === 3 ? 'champion' : 'roundEnd';
  }
}
