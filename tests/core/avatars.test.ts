import { describe, expect, it } from 'vitest';
import { AVATARS, avatarArt, avatarUnlocked, parseAvatar } from '../../src/core/avatars';
import { defaultSave } from '../../src/core/save';
import { shopRow } from '../../src/net/rankingRows';

describe('avatars', () => {
  it('customers are always open', () => {
    const s = defaultSave();
    for (let i = 1; i <= 5; i++) expect(avatarUnlocked(s, `customer_${i}`)).toBe(true);
  });
  it('a boss is locked until one of its levels has stars', () => {
    const s = defaultSave();
    expect(avatarUnlocked(s, 'boss_sumo')).toBe(false);
    expect(avatarUnlocked({ ...s, stars: { 10: 0 } }, 'boss_sumo')).toBe(false);
    expect(avatarUnlocked({ ...s, stars: { 50: 1 } }, 'boss_sumo')).toBe(true);
    expect(avatarUnlocked({ ...s, stars: { 10: 2 } }, 'boss_eater')).toBe(false);
  });
  it('a regular unlocks at 3 hearts', () => {
    const s = defaultSave();
    expect(avatarUnlocked({ ...s, friends: { grandma: 10 } }, 'regular_grandma')).toBe(false);
    expect(avatarUnlocked({ ...s, friends: { grandma: 25 } }, 'regular_grandma')).toBe(true);
  });
  it('the critic unlocks once met', () => {
    const s = defaultSave();
    expect(avatarUnlocked(s, 'critic')).toBe(false);
    expect(avatarUnlocked({ ...s, tips: ['critic'] }, 'critic')).toBe(true);
  });
  it('a helper unlocks when its station opens', () => {
    const s = defaultSave();
    expect(avatarUnlocked(s, 'helper_server')).toBe(false);
    const stars: Record<number, 1> = {};
    for (let l = 1; l <= 40; l++) stars[l] = 1;
    expect(avatarUnlocked({ ...s, stars }, 'helper_server')).toBe(true);
  });
  it('every avatar has a texture', () => {
    for (const a of AVATARS) expect(avatarArt(a.id)).toMatch(/^(chef|customer|regular|critic|boss|helper|avatar_contest|avatar_allstar)/);
  });
  it('the modular chef is the first picture and always open', () => {
    expect(AVATARS[0].id).toBe('chef');
    expect(avatarUnlocked(defaultSave(), 'chef')).toBe(true);
    expect(parseAvatar('chef')).toBe('chef');
  });
  it('the All Star champion picture opens with an All Star win only', () => {
    const s = defaultSave();
    expect(avatarUnlocked({ ...s, contest: { ...s.contest, wins: 1 } }, 'allstar_champion')).toBe(false);
    expect(avatarUnlocked({ ...s, contest: { ...s.contest, allStar: { ...s.contest.allStar, wins: 1 } } }, 'allstar_champion')).toBe(true);
  });
  it('shopRow carries the avatar', () => {
    const s = { ...defaultSave(), shopName: 'x', avatar: 'customer_2' };
    expect(shopRow(s)?.avatar).toBe('customer_2');
    expect(shopRow({ ...s, avatar: null })?.avatar).toBe(null);
  });
  it('the parser rejects unknown ids', () => {
    expect(parseAvatar('customer_3')).toBe('customer_3');
    expect(parseAvatar('nope')).toBe(null);
    expect(parseAvatar(5)).toBe(null);
  });
});

it('contest_champion is locked until a win', () => {
  const s = defaultSave();
  expect(avatarUnlocked(s, 'contest_champion')).toBe(false);
  expect(avatarUnlocked({ ...s, contest: { ...s.contest, wins: 1, bestMs: 900000 } }, 'contest_champion')).toBe(true);
  expect(avatarArt('contest_champion')).toBe('avatar_contest_champion');
});
