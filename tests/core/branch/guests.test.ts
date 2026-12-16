import { describe, expect, it } from 'vitest';
import { branchDish } from '../../../src/core/branch/data';
import { practiceOrder, practiceTick, restoreKitchen, snapKitchen } from '../../../src/core/branch/guide';
import { GUESTS, guestCards, guestPatience, guestsAt, type GuestId } from '../../../src/core/branch/isekai/guests';
import {
  addToPlate, createKitchen, defaultBranchStats, newOrder, plateDish, serve, tickKitchen, type Kitchen, type KitchenEvent, type Order,
} from '../../../src/core/branch/kitchen';
import { branchLevelSpec } from '../../../src/core/branch/levels';

const TICK = 0.05;
const kitchen = (level: number, seed = 1): Kitchen => createKitchen(branchLevelSpec('isekai', level), defaultBranchStats(), seed);
/** The ninja's round: the quirks leave the inn's bosses alone. */
const bossRound = (): Kitchen => kitchen(10);
/** A kitchen nobody walks into by themselves. */
const quiet = (level = 18): Kitchen => Object.assign(kitchen(level), { nextSpawnIn: 1e9, criticAt: null });
const run = (k: Kitchen, sec: number): KitchenEvent[] => {
  const ev: KitchenEvent[] = [];
  for (let i = 0; i < Math.round(sec / TICK); i++) ev.push(...tickKitchen(k, TICK));
  return ev;
};
const moments = (ev: KitchenEvent[]): string[] => ev.flatMap((e) => (e.type === 'guest' ? [e.what] : []));
/** Somebody in the shop at `spot`; null = a plain customer with no quirk. */
const put = (k: Kitchen, guest: GuestId | null, spot: number, dishes: string[] = ['bone_meat'], frac = 1): Order => {
  const o = newOrder(k, spot, 'normal', dishes);
  if (guest) {
    o.guest = { id: guest };
    o.patienceMax *= guestPatience(guest);
  }
  o.patience = o.patienceMax * frac;
  return o;
};
const frac = (o: Order): number => o.patience / o.patienceMax;
/** Plate up and hand over `dish`. */
const give = (k: Kitchen, o: Order, dish: string): KitchenEvent[] => {
  k.plates[0].parts = [];
  for (const p of branchDish('isekai', dish).parts) addToPlate(k, 0, p);
  return serve(k, 0, o.id);
};
const coins = (ev: KitchenEvent[]): number => ev.reduce((a, e) => a + (e.type === 'paid' ? e.coins : 0), 0);
/** What a customer of this kind pays alone for one dish at `f` patience. */
const pays = (guest: GuestId | null, f: number, set: (k: Kitchen, o: Order) => void = () => undefined): number => {
  const k = quiet();
  const o = put(k, guest, 0, ['bone_meat'], f);
  set(k, o);
  return coins(give(k, o, 'bone_meat'));
};

describe('who comes', () => {
  it('only characters of the level or before, and their own pictures', () => {
    expect(GUESTS.map((g) => [g.id, g.from])).toEqual([
      ['fighter', 1], ['knight', 1], ['magical', 3], ['swordsman', 6], ['truck', 9], ['goddess', 12], ['wizard', 15], ['demon', 18],
    ]);
    expect(guestsAt(5)).toEqual(['fighter', 'knight', 'magical']);
    for (const level of [1, 4, 8, 11, 14, 17]) {
      const k = kitchen(level, 3);
      const seen = new Set<string>();
      for (let i = 0; i < 200; i++) {
        const o = newOrder(k, i % 4, 'normal');
        expect(o.who).toBe(GUESTS.find((g) => g.id === o.guest!.id)!.who);
        seen.add(o.guest!.id);
        k.orders = k.orders.slice(-2);
      }
      expect([...seen].sort()).toEqual([...guestsAt(level)].sort());
    }
  });

  it('a new character is the first customer of the level that brings them; level 1 has fighter then knight', () => {
    for (const g of GUESTS.filter((x) => x.from > 1)) {
      for (const seed of [1, 2, 3]) expect(newOrder(kitchen(g.from, seed), 0, 'normal').guest!.id).toBe(g.id);
    }
    const k = kitchen(1);
    expect([newOrder(k, 0, 'normal').guest!.id, newOrder(k, 1, 'normal').guest!.id]).toEqual(['fighter', 'knight']);
  });

  it('level 1 keeps filling the shop with two characters', () => {
    const k = kitchen(1);
    let most = 0;
    for (let i = 0; i < 59 / TICK; i++) {
      const before = k.orders.map((o) => o.guest!.id);
      for (const e of tickKitchen(k, TICK)) {
        if (e.type !== 'arrive') continue;
        const o = k.orders.find((x) => x.id === e.orderId)!;
        // a second of the same character only when both are in already
        if (before.includes(o.guest!.id)) expect(new Set(before).size).toBe(2);
      }
      for (const o of k.orders) o.patience = o.patienceMax;
      most = Math.max(most, k.orders.length);
    }
    expect(most).toBe(4);
  });

  it('nobody is in twice once there are enough of them', () => {
    const k = kitchen(20, 5);
    for (let i = 0; i < 300; i++) {
      newOrder(k, i % 4, 'normal');
      const ids = k.orders.map((o) => o.guest!.id);
      expect(new Set(ids).size).toBe(ids.length);
      k.orders = k.orders.slice(-3);
    }
  });

  it('the critic, a boss and a practice customer have no quirk', () => {
    const k = quiet();
    expect(newOrder(k, 0, 'critic').guest).toBeUndefined();
    expect(practiceOrder(k, 'bone_meat').guest).toBeUndefined();
    const boss = bossRound();
    run(boss, 2);
    expect(boss.orders.find((o) => o.kind === 'boss')!.guest).toBeUndefined();
  });
});

describe('quirks', () => {
  it('fighter: powers up once under 35%, then time runs half as fast again and they pay 1.5 times', () => {
    const k = quiet();
    const o = put(k, 'fighter', 0, ['bone_meat'], 0.36);
    expect(moments(run(k, TICK))).toEqual([]);
    o.patience = o.patienceMax * 0.3499;
    expect(moments(run(k, TICK))).toEqual(['power']);
    const before = o.patience;
    expect(moments(run(k, 1))).toEqual([]);
    expect(before - o.patience).toBeCloseTo(1.5, 5);
    const plain = pays(null, 0.3);
    expect(Math.abs(pays('fighter', 0.3, (_, x) => { x.guest!.powered = true; }) - plain * 1.5)).toBeLessThanOrEqual(1);
  });

  it('knight: waits 1.6 times as long and never tips', () => {
    const k = kitchen(1);
    newOrder(k, 0, 'normal');
    const o = newOrder(k, 1, 'normal');
    expect(o.guest!.id).toBe('knight');
    expect(o.patienceMax).toBeCloseTo(newOrder(k, 2, 'normal', o.all).patienceMax * 1.6, 5);
    expect(pays('knight', 1)).toBe(pays(null, 0));
    expect(pays('knight', 1)).toBeLessThan(pays(null, 1));
  });

  it('magical girl: served in full with over half left, everyone else gets 15% back', () => {
    const k = quiet();
    const [o, a, b] = [put(k, 'magical', 0, ['bone_meat'], 0.51), put(k, null, 1, ['slime_bun'], 0.4), put(k, 'knight', 2, ['slime_bun'], 0.95)];
    expect(moments(give(k, o, 'bone_meat'))).toEqual(['boost']);
    expect(frac(a)).toBeCloseTo(0.55, 5);
    expect(frac(b)).toBe(1);
    const late = quiet();
    const [p, c] = [put(late, 'magical', 0, ['bone_meat'], 0.5), put(late, null, 1, ['slime_bun'], 0.4)];
    expect(moments(give(late, p, 'bone_meat'))).toEqual([]);
    expect(frac(c)).toBeCloseTo(0.4, 5);
  });

  it('swordsman: always two dishes, the second a sweet on the menu; the first one served draws the sword', () => {
    for (const level of [6, 7, 13]) {
      const k = kitchen(level, 2);
      let n = 0;
      for (let i = 0; i < 4000 && n < 200; i++) {
        const o = newOrder(k, i % 4, 'normal');
        k.orders = k.orders.slice(-2);
        if (o.guest!.id !== 'swordsman') continue;
        n++;
        expect(o.all).toHaveLength(2);
        expect(['honey_toast', 'slime_bun', 'slime_jelly']).toContain(o.all[1]);
        expect(k.spec.menu).toEqual(expect.arrayContaining(o.all));
      }
      expect(n).toBe(200);
    }
    const k = quiet();
    const o = put(k, 'swordsman', 0, ['bone_meat', 'slime_bun']);
    expect(moments(give(k, o, 'bone_meat'))).toEqual(['slash']);
    expect(moments(give(k, o, 'slime_bun'))).toEqual([]);
  });

  it('truck boy: comes back once on the same spot with half patience, and leaves for good the second time', () => {
    const k = quiet();
    k.combo = 4;
    const o = put(k, 'truck', 2, ['bone_meat'], 0);
    const ev = run(k, TICK);
    expect(moments(ev)).toEqual(['revive']);
    expect(k.orders).toContain(o);
    expect([o.spot, frac(o), k.combo, k.lost]).toEqual([2, 0.5, 4, 0]);
    o.patience = 0;
    const last = run(k, TICK);
    expect(moments(last)).toEqual([]);
    expect(last).toContainEqual({ type: 'left', orderId: o.id });
    expect([k.orders.length, k.combo, k.lost]).toEqual([0, 0, 1]);
  });

  it('a truck boy who times out on the last tick is not lost', () => {
    const k = quiet();
    k.time = k.seconds - TICK;
    put(k, 'truck', 0, ['bone_meat'], 0);
    const ev = run(k, TICK);
    expect(k.ended).toBe(true);
    expect(k.lost).toBe(0);
    expect(ev.some((e) => e.type === 'left')).toBe(false);
  });

  it('goddess served in time: the next customer tips double, once; a knight does not use it up', () => {
    const bless = (k: Kitchen): void => { Object.assign(k.gimmick, { blessed: true }); };
    const tip = pays(null, 0.8) - pays(null, 0);
    const twice = pays(null, 0.8, bless) - pays(null, 0);
    expect(Math.abs(twice - 2 * tip)).toBeLessThanOrEqual(1);
    const k = quiet();
    const all = [
      put(k, 'goddess', 0, ['bone_meat'], 0.8), put(k, 'knight', 1, ['bone_meat'], 0.8),
      put(k, null, 2, ['bone_meat'], 0.8), put(k, null, 3, ['bone_meat'], 0.8),
    ];
    const got = all.map((o) => {
      k.combo = 0;
      const ev = give(k, o, 'bone_meat');
      return { coins: coins(ev), m: moments(ev) };
    });
    expect(got.map((g) => g.m)).toEqual([['bless'], [], [], []]);
    expect(got.map((g) => g.coins)).toEqual([pays(null, 0.8), pays('knight', 0.8), pays(null, 0.8, bless), pays(null, 0.8)]);
  });

  it('goddess out of time: everyone else loses 15%, never below 10% of their own', () => {
    const k = quiet();
    put(k, 'goddess', 0, ['bone_meat'], 0);
    const rest = [put(k, null, 1, ['slime_bun'], 0.8), put(k, null, 2, ['slime_bun'], 0.2), put(k, null, 3, ['slime_bun'], 0.05)];
    const ev = tickKitchen(k, 1e-6);
    expect(moments(ev)).toEqual(['curse']);
    expect(ev.some((e) => e.type === 'left')).toBe(true);
    expect(rest.map(frac).map((x) => Math.round(x * 1000) / 1000)).toEqual([0.65, 0.1, 0.05]);
  });

  it('wizard: one dish; the wand shakes, then the dish changes once and the patience is full again', () => {
    for (let seed = 1; seed <= 60; seed++) expect(newOrder(kitchen(15, seed), 0, 'normal').all).toHaveLength(1);
    const k = quiet();
    const o = put(k, 'wizard', 0);
    const at: Record<string, number> = {};
    for (let i = 0; i < 2000 && at.wand === undefined; i++) for (const m of moments(tickKitchen(k, TICK))) at[m] = k.time;
    expect(at.wand - at.wandSoon).toBeCloseTo(1.5, 1);
    expect(o.dishes).toHaveLength(1);
    expect(o.dishes[0]).not.toBe('bone_meat');
    expect(k.spec.menu).toContain(o.dishes[0]);
    expect(o.all).toEqual(o.dishes);
    expect(frac(o)).toBeGreaterThan(0.99);
    // as long as anyone else gets for the new dish
    expect(o.patienceMax).toBeCloseTo(newOrder(k, 3, 'normal', o.all).patienceMax, 5);
    k.orders = [o];
    expect(moments(run(k, o.patienceMax * 0.9))).toEqual([]);
  });

  it('wizard: changes at a quarter of the patience used up, and not at all when served first', () => {
    const k = quiet();
    put(k, 'wizard', 0, ['bone_meat'], 0.751);
    expect(moments(tickKitchen(k, 1e-6))).toEqual(['wandSoon']);
    expect(moments(run(k, 1.4))).toEqual([]);
    expect(moments(run(k, 0.15))).toEqual(['wand']);
    const q = quiet();
    const p = put(q, 'wizard', 0, ['bone_meat'], 0.751);
    tickKitchen(q, 1e-6);
    expect(coins(give(q, p, 'bone_meat'))).toBeGreaterThan(0);
    expect(moments(run(q, 5))).toEqual([]);
  });

  it('wizard: the wand always shakes for 1.5 s first, whatever the others do to the patience', () => {
    const wait = (k: Kitchen): Record<string, number> => {
      const at: Record<string, number> = {};
      for (let i = 0; i < 200 && at.wand === undefined; i++) for (const m of moments(tickKitchen(k, TICK))) at[m] = k.time;
      return at;
    };
    // a goddess leaves angry and takes the patience far past the point of changing
    const cursed = quiet();
    put(cursed, 'wizard', 0, ['bone_meat'], 0.86);
    put(cursed, 'goddess', 1, ['bone_meat'], 0);
    const a = wait(cursed);
    expect(a.wand - a.wandSoon).toBeCloseTo(1.5, 1);
    // a boost while it shakes
    const boosted = quiet();
    const o = put(boosted, 'wizard', 0, ['bone_meat'], 0.751);
    const start = boosted.time;
    expect(moments(tickKitchen(boosted, TICK))).toEqual(['wandSoon']);
    o.patience = o.patienceMax * 0.95;
    expect(wait(boosted).wand - start).toBeCloseTo(1.55, 1);
    // the demon next door
    const drained = quiet();
    put(drained, 'wizard', 0, ['bone_meat'], 0.85);
    put(drained, 'demon', 1);
    const c = wait(drained);
    expect(c.wand - c.wandSoon).toBeCloseTo(1.5, 1);
  });

  it('a practice customer is somebody the player has met', () => {
    for (let seed = 1; seed <= 60; seed++) {
      expect(['br_isekai_cust_1', 'br_isekai_cust_2']).toContain(practiceOrder(kitchen(1, seed), 'bone_meat').who);
    }
  });

  it('the old dish of a wizard who changed is refused, kept, and good for someone else', () => {
    const k = quiet();
    const o = put(k, 'wizard', 0, ['bone_meat'], 0.74);
    for (const p of branchDish('isekai', 'bone_meat').parts) addToPlate(k, 0, p);
    run(k, 1.6);
    expect(o.guest!.changed).toBe(true);
    expect(serve(k, 0, o.id)).toEqual([]);
    expect(plateDish(k, 0)).toBe('bone_meat');
    expect([k.coins, k.lost]).toEqual([0, 0]);
    const other = put(k, null, 1);
    expect(coins(serve(k, 0, other.id))).toBeGreaterThan(0);
  });

  it('demon lord: only the ones right beside them lose 1.25 s a second, and 1 s once below 10%', () => {
    const k = quiet();
    put(k, 'demon', 1);
    const [near, beside, far] = [put(k, null, 0), put(k, 'knight', 2), put(k, null, 3)];
    const loss = (): number[] => {
      const all = [near, beside, far];
      const before = all.map((o) => o.patience);
      run(k, 1);
      return all.map((o, i) => Math.round((before[i] - o.patience) * 100) / 100);
    };
    expect(loss()).toEqual([1.25, 1.25, 1]);
    near.patience = near.patienceMax * 0.09;
    expect(loss()).toEqual([1, 1.25, 1]);
  });

  it('no quirk touches a boss; the critic is a customer like any other', () => {
    const k = quiet();
    put(k, 'demon', 1);
    const boss = newOrder(k, 0, 'boss', ['bone_meat']);
    const critic = newOrder(k, 2, 'critic');
    for (const o of [boss, critic]) o.patience = o.patienceMax * 0.5;
    const [b0, c0] = [boss.patience, critic.patience];
    tickKitchen(k, 0.1);
    expect(b0 - boss.patience).toBeCloseTo(0.1, 5);
    expect(c0 - critic.patience).toBeCloseTo(0.125, 5);
    k.orders = [boss, critic];
    for (const [guest, f] of [['magical', 1], ['goddess', 0]] as const) {
      const o = put(k, guest, 1, ['bone_meat'], f);
      const [b, c] = [frac(boss), frac(critic)];
      if (f) give(k, o, 'bone_meat');
      else tickKitchen(k, 1e-6);
      expect(frac(boss)).toBeCloseTo(b, 5);
      expect(frac(critic)).toBeCloseTo(c + (f ? 0.15 : -0.15), 4);
    }
  });

  it('a blessing waits past a boss', () => {
    const k = bossRound();
    run(k, 2);
    const boss = k.orders.find((o) => o.kind === 'boss')!;
    Object.assign(k.gimmick, { blessed: true });
    give(k, boss, boss.dishes[0]);
    expect(k.gimmick).toMatchObject({ blessed: true });
  });
});

it("only the inn's own customers come: no critic and no main-shop boss, at any level", () => {
  for (let level = 1; level <= 60; level++) {
    for (let seed = 1; seed <= 20; seed++) expect(kitchen(level, seed).criticAt).toBeNull();
    const k = kitchen(level);
    for (let i = 0; i < 20; i++) {
      // a boss level is the inn's own boss and his company, nobody else
      const boss = level % 10 === 0;
      for (const o of k.orders) expect({ level, kind: o.kind, own: boss ? o.who.startsWith('br_isekai_boss_') : k.def.customers.includes(o.who) }).toEqual({ level, kind: boss ? 'boss' : 'normal', own: true });
      run(k, 1);
    }
  }
});

it('introduces each customer once, from the level they first come on', () => {
  expect(guestCards(1, [])).toEqual(['fighter', 'knight']);
  expect(guestCards(1, ['guest:fighter'])).toEqual(['knight']);
  expect(guestCards(18, GUESTS.slice(0, 7).map((g) => `guest:${g.id}`))).toEqual(['demon']);
});

it('a practice guide mid-round leaves every quirk as it was', () => {
  const k = quiet();
  Object.assign(k.gimmick, { blessed: true, due: ['demon'] });
  put(k, 'fighter', 0, ['bone_meat'], 0.2).guest!.powered = true;
  put(k, 'wizard', 1, ['bone_meat'], 0.78).guest!.wandIn = 1.2;
  put(k, 'truck', 2, ['bone_meat'], 0.3).guest!.revived = true;
  const before = JSON.parse(JSON.stringify({ orders: k.orders, gimmick: k.gimmick }));
  const snap = snapKitchen(k);
  k.orders = [];
  practiceOrder(k, 'bone_meat');
  for (let i = 0; i < 100; i++) practiceTick(k, 0.1);
  restoreKitchen(k, snap);
  expect({ orders: k.orders, gimmick: k.gimmick }).toEqual(before);
});
