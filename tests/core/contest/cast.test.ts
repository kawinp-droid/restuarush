import { describe, expect, it } from 'vitest';
import { ALLSTAR_ART_KEYS, artChain, castKey, castName, resolveArt } from '../../../src/core/contest/cast';
import { contestEn, contestTh } from '../../../src/i18nContest';

describe('All Star cast', () => {
  it('normal mode keeps every key', () => {
    for (const k of ['contest_bg', 'tm1', 'chef_fr_idle', 'cut_player_trophy', 'trophy']) expect(castKey('normal', k)).toBe(k);
  });

  it('All Star maps the cast, the arena and the rewards', () => {
    const map: Record<string, string> = {
      contest_bg: 'allstar_bg', tm1: 'as_tm1', tm4_cook: 'as_tm4_cook', contest_player: 'as_player', contest_player_cook: 'as_player_cook',
      chef_jp_angry: 'as_chef_jp_angry', cut_chef_th_clap: 'as_chef_th_clap', cut_player_trophy: 'as_player_trophy', cut_player_shock: 'as_player_shock',
      trophy: 'as_trophy', champion_frame: 'as_champion_frame', avatar_contest_champion: 'avatar_allstar_champion',
      // the menu, stations and kitchen props stay
      dish_wine_steak: 'dish_wine_steak', station_veg: 'station_veg', contest_counter: 'contest_counter', hat: 'hat',
    };
    for (const [k, v] of Object.entries(map)) expect(castKey('allStar', k)).toBe(v);
  });

  it('every All Star picture falls back to a normal one until its art is in', () => {
    const none = () => false;
    for (const k of ALLSTAR_ART_KEYS) {
      const r = resolveArt(k, none);
      expect(r.startsWith('as_') || r.startsWith('allstar') || r.includes('allstar'), `${k} -> ${r}`).toBe(false);
    }
    expect(resolveArt('as_bg_gate', none)).toBe('cut_bg_door');
    expect(resolveArt('as_tm1_intro', none)).toBe('tm1');
    expect(resolveArt('as_chef_fr_point', none)).toBe('cut_chef_fr_point');
    expect(resolveArt('as_badge', none)).toBe('trophy');
    expect(resolveArt('dish_wine_steak', none)).toBe('dish_wine_steak');
  });

  it('prefers the nearest All Star picture that is in', () => {
    const has = (k: string) => k === 'as_tm1' || k === 'tm1_cook';
    expect(resolveArt('as_tm1_cook', has)).toBe('as_tm1');
    expect(artChain('as_tm1_cook')).toEqual(['as_tm1_cook', 'as_tm1', 'tm1_cook']);
    expect(resolveArt('as_tm1', has)).toBe('as_tm1');
  });

  it('All Star names exist in Thai and English', () => {
    const th = contestTh as Record<string, string>;
    const en = contestEn as Record<string, string>;
    for (const id of ['tm1', 'tm2', 'tm3', 'tm4']) {
      expect(th[castName('allStar', 'tm', id)]).toBeTruthy();
      expect(en[castName('allStar', 'tm', id)]).toBeTruthy();
    }
    for (const id of ['fr', 'jp', 'th']) for (const kind of ['chef', 'chefFrom'] as const) {
      expect(th[castName('allStar', kind, id)]).toBeTruthy();
      expect(en[castName('allStar', kind, id)]).toBeTruthy();
    }
    expect(castName('normal', 'tm', 'tm1')).toBe('contest.tm.tm1');
    expect(th['contest.as.tm.tm1']).toBe('ไฟ');
  });
});
