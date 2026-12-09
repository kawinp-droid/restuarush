import { describe, expect, it } from 'vitest';
import { CHEF_WALK_SEC, HATS, MAX_TICKETS, PATIENCE_SEC, STAGE_SEC } from '../../../src/core/contest/config';
import { component, dishFor } from '../../../src/core/contest/menu';
import {
  createStage, plateAdd, plateClear, plateDish, plateRuined, serveTo, startCook, takeCooked, tickStage, trashSlot, type StageState,
} from '../../../src/core/contest/stage';

const ALL = ['plate', 'protein', 'sauce', 'veg', 'pastry'] as const;
const mainStage = (): StageState => createStage(1, 'main', ['fr', 'jp'], [...ALL], 1);

/** Put every non-plate part of a recipe straight on the shelf. */
function stock(s: StageState, recipe: readonly string[]): void {
  for (const c of recipe) if (component(c).station !== 'plate') s.shelf[c] = (s.shelf[c] ?? 0) + 1;
}

/** Tick until a ticket has arrived; returns it. */
function arrived(s: StageState) {
  for (let i = 0; i < 200 && !s.tickets.some((t) => t.walkLeft <= 0); i++) tickStage(s, 0.1);
  return s.tickets.find((t) => t.walkLeft <= 0)!;
}

function plateFull(s: StageState, dish: string): void {
  const d = s.dishes.find((x) => x.id === dish)!;
  stock(s, d.recipe);
  for (const c of d.recipe) expect(plateAdd(s, c)).toBe(true);
}

describe('contest stage', () => {
  it('serves this course\'s dish of each of its two chefs', () => {
    const s = mainStage();
    expect(s.dishes.map((d) => d.id)).toEqual([dishFor('fr', 'main').id, dishFor('jp', 'main').id]);
    expect(s.timeLeft).toBe(STAGE_SEC);
    expect(s.hats).toBe(HATS);
  });

  it('any part on the shelf (or a garnish) can go on the plate, in any order', () => {
    const s = mainStage();
    expect(plateAdd(s, 'mash')).toBe(false); // not on the shelf
    s.shelf.mash = 1;
    s.shelf.steak = 1;
    expect(plateAdd(s, 'steak')).toBe(true); // out of order: allowed, but the plate is now ruined
    expect(s.shelf.steak).toBe(0);
    expect(plateRuined(s)).toBe(true);
    expect(plateDish(s)).toBeNull();
    expect(plateAdd(s, 'microgreens')).toBe(true); // garnish needs no shelf
    expect(plateAdd(s, 'mash')).toBe(true);
    expect(plateRuined(s)).toBe(true);
  });

  it('a plate on its way to a recipe is not ruined', () => {
    const s = mainStage();
    s.shelf.mash = 1;
    expect(plateAdd(s, 'mash')).toBe(true);
    expect(plateRuined(s)).toBe(false);
    expect(plateRuined(createStage(1, 'main', ['fr', 'jp'], ['plate'], 1))).toBe(false); // empty
  });

  it('clearing the plate throws its parts away', () => {
    const s = mainStage();
    s.shelf.mash = 1;
    s.shelf.steak = 1;
    plateAdd(s, 'mash');
    plateAdd(s, 'steak');
    plateClear(s);
    expect(s.plate).toEqual([]);
    expect(s.shelf.mash).toBe(0);
    expect(s.shelf.steak).toBe(0);
  });

  it('a ruined plate cannot be served and costs nothing', () => {
    const s = mainStage();
    const t = arrived(s);
    s.shelf.steak = 1;
    plateAdd(s, 'steak');
    expect(serveTo(s, t.id)).toEqual([]);
    expect(s.hats).toBe(HATS);
    expect(s.plate).toEqual(['steak']);
  });

  it('a full plate served to the right chef counts, to the wrong chef costs a hat', () => {
    const s = mainStage();
    const t = arrived(s);
    plateFull(s, t.dish);
    expect(plateDish(s)?.id).toBe(t.dish);
    expect(serveTo(s, t.id).map((e) => e.type)).toContain('served');
    expect(s.served).toBe(1);
    expect(s.plate).toEqual([]);

    const u = arrived(s);
    const other = s.dishes.find((d) => d.id !== u.dish)!;
    plateFull(s, other.id);
    expect(serveTo(s, u.id).map((e) => e.type)).toContain('mistake');
    expect(s.hats).toBe(HATS - 1);
    expect(s.plate).toEqual([]);
  });

  it('a chef who runs out of patience leaves and costs a hat', () => {
    const s = mainStage();
    const t = arrived(s);
    const events = [];
    for (let i = 0; i < (PATIENCE_SEC.main + 1) * 10; i++) events.push(...tickStage(s, 0.1));
    expect(events).toContainEqual({ type: 'mistake', reason: 'patience', ticketId: t.id });
    expect(s.tickets.some((x) => x.id === t.id)).toBe(false);
    expect(s.hats).toBeLessThan(HATS);
  });

  it('three hats lost = out(hats)', () => {
    const s = mainStage();
    s.hats = 1;
    const u = arrived(s);
    plateFull(s, s.dishes.find((d) => d.id !== u.dish)!.id);
    expect(serveTo(s, u.id)).toContainEqual({ type: 'out', reason: 'hats' });
    expect(s.ended).toBe('out');
  });

  it('time up before the quota = out(time)', () => {
    const s = mainStage();
    s.hats = 99;
    const events = [];
    for (let i = 0; i < (STAGE_SEC + 1) * 10 && !s.ended; i++) events.push(...tickStage(s, 0.1));
    expect(events).toContainEqual({ type: 'out', reason: 'time' });
  });

  it('reaching the quota ends the stage at once and elapsed = time used', () => {
    const s = mainStage();
    s.quota = 1;
    const t = arrived(s);
    const used = s.elapsed;
    plateFull(s, t.dish);
    expect(serveTo(s, t.id)).toContainEqual({ type: 'cleared' });
    expect(s.ended).toBe('cleared');
    expect(tickStage(s, 1)).toEqual([]);
    expect(s.elapsed).toBeCloseTo(used, 5);
  });

  it('burnable parts burn after burnSec ready; others wait forever', () => {
    const s = mainStage();
    expect(startCook(s, 'protein', 'steak')).toBe(true);
    expect(startCook(s, 'veg', 'mash')).toBe(true);
    expect(startCook(s, 'veg', 'tuna')).toBe(false); // wrong station
    expect(startCook(s, 'veg', 'potato')).toBe(false); // not on today's menu
    s.hats = 99;
    const ev = [];
    for (let i = 0; i < 200; i++) ev.push(...tickStage(s, 0.1));
    expect(ev).toContainEqual({ type: 'burnt', station: 'protein', slot: 0 });
    expect(s.stations.protein[0].phase).toBe('burnt');
    expect(takeCooked(s, 'protein', 0)).toBe(false);
    expect(trashSlot(s, 'protein', 0)).toBe(true);
    expect(s.stations.veg[0].phase).toBe('ready');
    expect(takeCooked(s, 'veg', 0)).toBe(true);
    expect(s.shelf.mash).toBe(1);
  });

  it('patience does not drain while the chef is still walking in', () => {
    const s = mainStage();
    tickStage(s, 0.6);
    const t = s.tickets[0];
    expect(t.walkLeft).toBeGreaterThan(0);
    expect(t.patience).toBe(t.patienceMax);
    tickStage(s, CHEF_WALK_SEC);
    tickStage(s, 1);
    expect(t.patience).toBeLessThan(t.patienceMax);
  });

  it('never more than MAX_TICKETS open; each new ticket emits chefIn then yesChef', () => {
    const s = mainStage();
    s.hats = 99;
    for (let i = 0; i < 300; i++) {
      const ev = tickStage(s, 0.1);
      expect(s.tickets.length).toBeLessThanOrEqual(MAX_TICKETS);
      const k = ev.findIndex((e) => e.type === 'chefIn');
      if (k >= 0) expect(ev[k + 1]?.type).toBe('yesChef');
    }
  });
});
