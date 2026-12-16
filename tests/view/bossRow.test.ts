import { describe, expect, it } from 'vitest';
import { BossRow, menuCard, pairMenuX } from '../../src/view/bubbleRow';
import { createRng } from '../../src/core/rng';

const card = (n: number): number => menuCard(n, true).w + 3;
interface Boat { id: number; x: number; menus: { id: number; n: number }[]; gone: number }

/** A round of boats drifting past a moored boss, every frame checked by `look`. */
function sail(seed: number, left: number, right: number, bossW: number, bossGone: number, look: (f: {
  t: number; items: { id: number; w: number; want: number }[]; out: { x: number; s: number }[]; boss: { x: number; w: number } | null;
}) => void): void {
  const rnd = createRng(seed);
  const row = new BossRow();
  let boats: Boat[] = [];
  let next = 0;
  let id = 0;
  const dt = 1 / 60;
  for (let t = 0; t < 90; t += dt) {
    if (t >= next) {
      next = t + 3.2 + rnd() * 3;
      const pair = rnd() < 0.4;
      const menus = Array.from({ length: pair ? 2 : 1 }, () => ({ id: ++id, n: rnd() < 0.5 ? 1 : 2 }));
      boats.push({ id, x: -320, menus, gone: 12 + rnd() * 25 });
    }
    for (const b of boats) {
      b.x += 70 * dt;
      b.gone -= dt;
      if (b.gone < 0 && b.menus.length) {
        b.menus.pop();
        b.gone = 2;
      }
    }
    boats = boats.filter((b) => b.x < 1360 && b.menus.length);
    const items = boats.flatMap((b) => b.menus.map((m, i) => ({
      id: m.id, w: card(m.n), want: b.menus.length > 1 ? pairMenuX(i, b.x + (i ? 50 : -50), card(m.n)) : b.x,
    })));
    const boss = t < bossGone ? { x: 640, w: bossW } : null;
    look({ t, items, out: row.step(items, boss, left, right, dt), boss });
  }
}

const SCREENS: [string, number, number][] = [['phone', -139, 1419], ['16:9', 0, 1280]];

describe('menus round a moored boss', () => {
  it.each(SCREENS)('%s: no menu ever lies on another or on the boss card', (_n, left, right) => {
    for (let seed = 1; seed <= 12; seed++) {
      for (const bossW of [210, card(3) + 90]) {
        sail(seed, left, right, bossW, 70, ({ items, out, boss, t }) => {
          const box = items.map((it, i) => ({ lo: out[i].x - (it.w * out[i].s) / 2, hi: out[i].x + (it.w * out[i].s) / 2 }));
          if (boss) box.push({ lo: boss.x - boss.w / 2, hi: boss.x + boss.w / 2 });
          box.sort((a, b) => a.lo - b.lo);
          for (let i = 1; i < box.length; i++) expect(box[i].lo, `seed ${seed} t ${t.toFixed(2)}`).toBeGreaterThanOrEqual(box[i - 1].hi - 0.01);
        });
      }
    }
  });

  it('a menu changes side soon after its boat passes the boss, and only once', () => {
    const row = new BossRow();
    let prev = 'L';
    let turns = 0;
    let at = 0;
    for (let x = 300; x < 1000; x += 2) {
      const [o] = row.step([{ id: 1, w: 119, want: x }], { x: 640, w: 210 }, -139, 1419, 1 / 30);
      const side = o.x < 640 ? 'L' : 'R';
      if (side !== prev) { turns++; at = x; }
      prev = side;
    }
    expect(turns).toBe(1);
    expect(at).toBeGreaterThan(640);
    expect(at).toBeLessThan(660);
  });

  it('waits on its own side while the other one is full', () => {
    const row = new BossRow();
    const boss = { x: 640, w: 210 };
    const full = [{ id: 1, w: 260, want: 900 }, { id: 2, w: 260, want: 1150 }];
    for (let i = 0; i < 60; i++) row.step([...full, { id: 3, w: 211, want: 600 }], boss, 0, 1280, 1 / 30);
    let out = row.step([...full, { id: 3, w: 211, want: 700 }], boss, 0, 1280, 1 / 30);
    for (let i = 0; i < 60; i++) out = row.step([...full, { id: 3, w: 211, want: 700 }], boss, 0, 1280, 1 / 30);
    expect(out[2].x).toBeLessThan(640);
    expect(out[2].s).toBe(1);
    for (let i = 0; i < 60; i++) out = row.step([full[0], { id: 3, w: 211, want: 700 }], boss, 0, 1280, 1 / 30);
    expect(out[1].x).toBeGreaterThan(640);
    expect(out[1].s).toBe(1);
  });

  it('a menu glides: outside a change of side it never jumps, also when the boss has left', () => {
    for (let seed = 1; seed <= 12; seed++) {
      let last = new Map<number, { x: number; s: number }>();
      sail(seed, -139, 1419, 210, 40, ({ items, out, t }) => {
        const now = new Map(items.map((it, i) => [it.id, out[i]]));
        for (const [id, o] of now) {
          const p = last.get(id);
          if (p && Math.max(p.x, o.x) > -139 && p.s === 1 && o.s === 1 && (p.x < 640) === (o.x < 640)) expect(Math.abs(o.x - p.x), `seed ${seed} t ${t.toFixed(2)} menu ${id}`).toBeLessThan(40);
        }
        last = now;
      });
    }
  });

  it('every menu is open and over its own boat again once the boss has left', () => {
    const row = new BossRow();
    for (let i = 0; i < 30; i++) row.step([{ id: 1, w: 119, want: 600 }], { x: 640, w: 210 }, 0, 1280, 1 / 30);
    let out = row.step([{ id: 1, w: 119, want: 600 }], null, 0, 1280, 1 / 30);
    for (let i = 0; i < 60; i++) out = row.step([{ id: 1, w: 119, want: 600 }], null, 0, 1280, 1 / 30);
    expect(out[0].x).toBeCloseTo(600, 0);
    expect(out[0].s).toBe(1);
  });
});
