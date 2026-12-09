import { describe, expect, it } from 'vitest';
import { BRANCHES } from '../../../src/core/branch/data';
import { guideStep, guideTipId, practiceOrder, practiceTick } from '../../../src/core/branch/guide';
import { createKitchen, defaultBranchStats, load, newOrder, serveFromSlot, serveItem, soloDish, tickKitchen, type Kitchen } from '../../../src/core/branch/kitchen';
import { branchLevelSpec } from '../../../src/core/branch/levels';

const all = (b: 'beach' | 'kyoto' | 'rooftop' | 'amphawa'): Kitchen => {
  const k = createKitchen(branchLevelSpec(b, 30), defaultBranchStats(), 7);
  k.spec = { ...k.spec, menu: BRANCHES[b].dishes.map((d) => d.id) };
  return k;
};

describe('a plain finished item goes straight to the customer (no plate), like the main shop', () => {
  it('soloDish: a part that alone is a dish on the menu', () => {
    const k = all('beach');
    expect(soloDish(k, 'mango_smoothie')).toBe('mango_smoothie');
    expect(soloDish(k, 'softserve_thaitea')).toBe('thaitea_softserve');
    // vanilla soft serve needs its topping: plate first
    expect(soloDish(k, 'softserve_vanilla')).toBe(null);
    expect(soloDish(k, 'grilled_shrimp')).toBe(null);
    expect(soloDish(all('kyoto'), 'dango')).toBe('tricolor_dango');
    expect(soloDish(all('rooftop'), 'blue_mocktail')).toBe('blue_mocktail');
    // not on this level's menu: no
    const k2 = all('beach');
    k2.spec = { ...k2.spec, menu: ['grilled_seafood'] };
    expect(soloDish(k2, 'mango_smoothie')).toBe(null);
  });

  it('serveFromSlot: a ready drink from its machine pays the order and frees the machine', () => {
    const k = all('kyoto');
    const o = newOrder(k, 0, 'normal', ['matcha']);
    const i = BRANCHES.kyoto.stations.find((s) => s.id === 'tea')!.makes.indexOf('matcha_bowl');
    expect(load(k, 'tea', i, 'matcha_bowl')).toBe(true);
    expect(serveFromSlot(k, 'tea', i, o.id)).toEqual([]); // still filling
    for (let n = 0; n < 50; n++) tickKitchen(k, 0.1);
    const ev = serveFromSlot(k, 'tea', i, o.id);
    expect(ev.map((e) => e.type)).toEqual(['served', 'paid']);
    expect(k.stations.tea[i].phase).toBe('empty');
    expect(k.orders.some((x) => x.id === o.id)).toBe(false);
  });

  it('serveFromSlot refuses an order that does not want it, and keeps the drink', () => {
    const k = all('kyoto');
    const o = newOrder(k, 0, 'normal', ['unadon']);
    load(k, 'tea', 0, BRANCHES.kyoto.stations.find((s) => s.id === 'tea')!.makes[0]);
    for (let n = 0; n < 50; n++) tickKitchen(k, 0.1);
    expect(serveFromSlot(k, 'tea', 0, o.id)).toEqual([]);
    expect(k.stations.tea[0].phase).toBe('ready');
  });

  it('serveItem: a tray item that is a dish by itself', () => {
    const k = all('kyoto');
    const o = newOrder(k, 0, 'normal', ['tricolor_dango']);
    expect(serveItem(k, 'dango', o.id).map((e) => e.type)).toEqual(['served', 'paid']);
    expect(serveItem(k, 'chashu', 99)).toEqual([]);
  });

  it('the hand shows the new way: fill, wait, then drag the drink straight to the customer', () => {
    const k = all('beach');
    const o = practiceOrder(k, 'thaitea_softserve');
    const seen: string[] = [];
    for (let n = 0; n < 50; n++) {
      const s = guideStep(k, o.id);
      if (!s) break;
      if (seen[seen.length - 1] !== s.text) seen.push(s.text);
      if (s.waiting) practiceTick(k, 0.5);
      else if (s.text === 'branch.guide.fill' && 'slot' in s.at) load(k, s.at.slot.station, s.at.slot.i, s.item!);
      else if (s.text === 'branch.guide.serveDirect' && 'slot' in s.at && s.to && 'order' in s.to) serveFromSlot(k, s.at.slot.station, s.at.slot.i, s.to.order);
      else throw new Error(`unexpected ${s.text}`);
    }
    expect(seen).toEqual(['branch.guide.fill', 'branch.guide.wait', 'branch.guide.serveDirect']);
    expect(k.orders.some((x) => x.id === o.id)).toBe(false);
  });

  it('players who learnt these dishes the old way (via a plate) see the new guide once', () => {
    expect(guideTipId('mango_smoothie')).not.toBe('dish:mango_smoothie');
    expect(guideTipId('grilled_seafood')).toBe('dish:grilled_seafood');
  });
});
