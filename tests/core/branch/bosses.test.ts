import { describe, expect, it } from 'vitest';
import { BOSS_KINDS } from '../../../src/core/boss';
import { bossRule, perLoop } from '../../../src/core/branch/bosses';
import { branchDish } from '../../../src/core/branch/data';
import { endPractice, practiceOrder } from '../../../src/core/branch/guide';
import { createKitchen, defaultBranchStats, moorBoss, serve, tickKitchen, type Kitchen, type KitchenEvent, type Order } from '../../../src/core/branch/kitchen';
import { branchLevelSpec } from '../../../src/core/branch/levels';
import { playBranchLikeAHuman } from './branchHuman';

/** A boss level with nobody but the boss in it. */
function alone(level: number, seed = 5): { k: Kitchen; boss: Order } {
  const k = createKitchen(branchLevelSpec('amphawa', level), defaultBranchStats(), seed);
  const boss = moorBoss(k)!;
  k.nextSpawnIn = 1e9;
  return { k, boss };
}
function give(k: Kitchen, o: Order, dish: string): KitchenEvent[] {
  k.plates[0].parts = [...branchDish(k.spec.branch, dish).parts];
  return serve(k, 0, o.id);
}
const coinsOf = (ev: KitchenEvent[]): number => ev.reduce((a, e) => a + (e.type === 'course' ? e.coins : 0), 0);
function late(k: Kitchen, o: Order): KitchenEvent[] {
  o.patience = 0.01;
  return tickKitchen(k, 0.05);
}

describe('amphawa bosses', () => {
  it('are four people of the canal, one for each boss kind', () => {
    expect(BOSS_KINDS.map((kind) => bossRule('amphawa', kind)!.name)).toEqual(['tycoon', 'lady', 'tour', 'chef']);
    expect([10, 20, 30, 40, 50].map((l) => alone(l).boss.who)).toEqual(['tycoon', 'lady', 'tour', 'chef', 'tycoon'].map((n) => `br_amphawa_boss_${n}`));
  });

  it('are moored before the round starts, once, also after a practice', () => {
    const k = createKitchen(branchLevelSpec('amphawa', 10), defaultBranchStats(), 5);
    practiceOrder(k, k.spec.menu[0]);
    endPractice(k);
    expect(moorBoss(k)!.x).toBe(640);
    expect(moorBoss(k)).toBeNull();
    for (let i = 0; i < 100; i++) tickKitchen(k, 0.1);
    expect(k.orders.filter((o) => o.kind === 'boss')).toHaveLength(1);
  });

  it('come by themselves on the first tick when nobody moored them', () => {
    const k = createKitchen(branchLevelSpec('amphawa', 10), defaultBranchStats(), 5);
    const ev = tickKitchen(k, 0.05);
    expect(ev).toContainEqual({ type: 'arrive', orderId: k.orders[0].id });
    expect(k.orders[0].kind).toBe('boss');
  });

  it('first time round: 3, 4, 6 and 4 dishes', () => {
    for (const [l, n] of [[10, 3], [20, 5], [30, 6], [40, 4]]) {
      const { k, boss } = alone(l);
      expect([k.boss!.total, boss.coursesLeft]).toEqual([n, n]);
    }
  });

  it('the rules of later rounds end at a last value', () => {
    expect([10, 50, 90, 290].map((l) => perLoop([3, 4], l))).toEqual([3, 4, 4, 4]);
  });

  it('only ever order what the level can cook', () => {
    for (let l = 10; l <= 290; l += 10) {
      const { k, boss } = alone(l, l);
      while (k.boss!.phase === 'here') {
        expect(boss.dishes.length).toBeGreaterThan(0);
        for (const d of boss.dishes) expect(k.spec.menu).toContain(d);
        give(k, boss, boss.dishes[0]);
      }
      expect(k.boss!.phase).toBe('full');
    }
  });
});

describe('the tycoon', () => {
  it('late: the same dish again with fresh patience, and no extra dish', () => {
    const { k, boss } = alone(10);
    give(k, boss, boss.dishes[0]);
    const dish = boss.dishes[0];
    expect(late(k, boss)).toContainEqual({ type: 'bossHungry', orderId: boss.id });
    expect(boss.dishes).toEqual([dish]);
    expect(boss.coursesLeft).toBe(2);
    expect(boss.patience).toBe(boss.patienceMax);
  });

  it('waits the longest and tips the most', () => {
    const rules = BOSS_KINDS.map((kind) => bossRule('amphawa', kind)!);
    for (const r of rules.slice(1)) {
      expect(rules[0].patience[0]).toBeGreaterThan(r.patience[0]);
      expect(rules[0].tip).toBeGreaterThan(r.tip * r.quickTip);
    }
  });
});

describe('the rich lady', () => {
  const pay = (frac: number, wasLate = false): number => {
    const { k, boss } = alone(20);
    if (wasLate) late(k, boss);
    boss.patience = boss.patienceMax * frac;
    k.combo = 0;
    return coinsOf(give(k, boss, boss.dishes[0]));
  };

  it('tips extra while her bar is over half', () => {
    const base = pay(0);
    const quick = pay(0.52) - base, slow = pay(0.48) - base;
    expect(quick / slow).toBeGreaterThan(1.5);
  });

  it('late: the same dish, and it earns no tip; the next one tips again', () => {
    expect(pay(1, true)).toBe(pay(0));
    const { k, boss } = alone(20);
    const dish = boss.dishes[0];
    late(k, boss);
    expect(boss.dishes).toEqual([dish]);
    expect(boss.coursesLeft).toBe(5);
    give(k, boss, dish);
    expect(boss.late).toBe(false);
  });
});

describe('the tour group', () => {
  it('orders three dishes at once, takes them in any order and pays for each at once', () => {
    const { k, boss } = alone(30);
    expect(boss.dishes).toHaveLength(3);
    const before = k.coins;
    const ev = give(k, boss, boss.dishes[2]);
    expect(coinsOf(ev)).toBeGreaterThan(0);
    expect(k.coins).toBe(before + coinsOf(ev));
    expect(boss.dishes).toHaveLength(2);
    expect(boss.coursesLeft).toBe(5);
  });

  it('late: served dishes stay served', () => {
    const { k, boss } = alone(30);
    give(k, boss, boss.dishes[1]);
    const rest = [...boss.dishes];
    late(k, boss);
    expect(boss.dishes).toEqual(rest);
    expect(boss.coursesLeft).toBe(5);
    expect(boss.patience).toBe(boss.patienceMax);
  });

  it('a second set follows the first, then they are full', () => {
    const { k, boss } = alone(30);
    for (let i = 0; i < 3; i++) give(k, boss, boss.dishes[0]);
    expect(boss.dishes).toHaveLength(3);
    let ev: KitchenEvent[] = [];
    for (let i = 0; i < 3; i++) ev = give(k, boss, boss.dishes[0]);
    expect(ev.some((e) => e.type === 'bossFull')).toBe(true);
  });
});

describe('the master chef', () => {
  it('never repeats a dish until the menu has run out, and never twice running', () => {
    for (const level of [40, 80, 200]) for (let seed = 1; seed <= 20; seed++) {
      const { k, boss } = alone(level, seed);
      const seen = [boss.dishes[0]];
      // late over and over: he keeps ordering, so the whole menu goes by more than once
      for (let i = 0; i < k.spec.menu.length * 2 - 1; i++) { late(k, boss); seen.push(boss.dishes[0]); }
      expect(new Set(seen.slice(0, k.spec.menu.length)).size).toBe(k.spec.menu.length);
      for (let i = 1; i < seen.length; i++) expect(seen[i]).not.toBe(seen[i - 1]);
    }
  });

  it('asks for the dishes with more parts more often', () => {
    const parts = Array.from({ length: 200 }, (_, i) => branchDish('amphawa', alone(200, i + 1).boss.dishes[0]).parts.length);
    const menu = alone(200).k.spec.menu.map((d) => branchDish('amphawa', d).parts.length);
    const mean = (a: number[]): number => a.reduce((x, y) => x + y, 0) / a.length;
    expect(mean(parts)).toBeGreaterThan(mean(menu) + 0.2);
  });

  it('late: one more dish, but never more than he came for', () => {
    const { k, boss } = alone(40);
    late(k, boss);
    expect(boss.coursesLeft).toBe(4);
    give(k, boss, boss.dishes[0]);
    give(k, boss, boss.dishes[0]);
    expect(boss.coursesLeft).toBe(2);
    late(k, boss);
    expect(boss.coursesLeft).toBe(3);
  });
});

describe('the other branches', () => {
  it('keep their bosses exactly as they were', () => {
    for (const b of ['beach', 'kyoto', 'rooftop'] as const) for (const kind of BOSS_KINDS) expect(bossRule(b, kind)).toBeNull();
    // recorded at v0.9.37, seed 7, speed 1.2
    const was = { beach: [1098, 945, 954], kyoto: [1201, 891, 863], rooftop: [1455, 1269, 1005] };
    for (const b of ['beach', 'kyoto', 'rooftop'] as const) expect([20, 30, 40].map((l) => playBranchLikeAHuman(b, l, 7, 1.2).coins)).toEqual(was[b]);
  }, 60000);
});
