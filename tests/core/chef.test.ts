import { describe, expect, it } from 'vitest';
import {
  CHEF_POSES, chefKey, DEFAULT_CHEF, EYE_COLORS, FIN_KEYS, finKey, HAIR_COLORS, parseChef, PLAYER_POSE, POSE_FALLBACK,
} from '../../src/core/chef';
import { SAVE_KEY, defaultSave, loadSave } from '../../src/core/save';

const store = (raw: string | null) => ({ getItem: (k: string) => (k === SAVE_KEY ? raw : null) });

describe('modular chef config', () => {
  it('defaults to the pink ponytail girl for anything missing or wrong', () => {
    expect(parseChef(null)).toEqual(DEFAULT_CHEF);
    expect(parseChef('chef')).toEqual(DEFAULT_CHEF);
    expect(parseChef({ gender: 'x', hairStyle: 99, hairColor: '#000000', eyeColor: 'red' })).toEqual(DEFAULT_CHEF);
  });

  it('locks colours to the default palette (colour picking removed for now)', () => {
    expect(parseChef({ gender: 'm', hairStyle: 4, hairColor: '#4A7FD6', eyeColor: '#E0A83C' })).toEqual({
      gender: 'm', hairStyle: 4, hairColor: DEFAULT_CHEF.hairColor, eyeColor: DEFAULT_CHEF.eyeColor,
    });
  });

  it('falls back per field, so one bad field does not lose the rest', () => {
    expect(parseChef({ gender: 'm', hairColor: '#not-a-colour' })).toEqual({ ...DEFAULT_CHEF, gender: 'm', hairStyle: 4 });
    expect(parseChef({ hairStyle: 2.5, eyeColor: EYE_COLORS[0] })).toEqual(DEFAULT_CHEF);
  });

  it('palettes kept for legacy saves; the default is the untinted white sentinel', () => {
    expect(HAIR_COLORS).toHaveLength(8);
    expect(HAIR_COLORS).toHaveLength(EYE_COLORS.length);
    expect(EYE_COLORS).toHaveLength(8);
    expect(DEFAULT_CHEF.hairColor).toBe('#ffffff');
    expect(DEFAULT_CHEF.eyeColor).toBe('#ffffff');
  });

  it('chefKey is stable per config and differs when a colour changes', () => {
    expect(chefKey(DEFAULT_CHEF)).toBe(chefKey({ ...DEFAULT_CHEF }));
    expect(chefKey({ ...DEFAULT_CHEF, hairColor: '#4a7fd6' })).not.toBe(chefKey(DEFAULT_CHEF));
    expect(chefKey({ ...DEFAULT_CHEF, gender: 'm' })).not.toBe(chefKey(DEFAULT_CHEF));
  });

  it('every pose has a fallback picture and a player key that maps back to it', () => {
    for (const pose of CHEF_POSES) {
      expect(POSE_FALLBACK[pose]).toBeTruthy();
      expect(PLAYER_POSE[POSE_FALLBACK[pose]]).toBe(pose);
    }
  });

  it('finished sheets cover two hairstyles per gender, every pose', () => {
    expect(finKey(DEFAULT_CHEF, 'stand')).toBe('fin_f_stand_ponytail');
    expect(finKey(DEFAULT_CHEF, 'as_shock')).toBe('fin_f_as_shock_ponytail');
    expect(finKey({ gender: 'm', hairStyle: 4, hairColor: '#232323', eyeColor: '#1c1c22' }, 'cook')).toBe('fin_m_cook_spiky');
    expect(finKey({ gender: 'm', hairStyle: 0, hairColor: '#232323', eyeColor: '#1c1c22' }, 'cook')).toBeNull();
    expect(FIN_KEYS).toHaveLength(48);
  });

  it('the save carries the chef and whether the invitation was seen', () => {
    const chef = { gender: 'm' as const, hairStyle: 7, hairColor: '#232323', eyeColor: '#9aa0a8' };
    const s = loadSave(store(JSON.stringify({ ...defaultSave(), chef, chefSeen: true })));
    expect(s.chef).toEqual({ ...chef, hairColor: DEFAULT_CHEF.hairColor, eyeColor: DEFAULT_CHEF.eyeColor });
    expect(s.chefSeen).toBe(true);
    const bad = loadSave(store(JSON.stringify({ ...defaultSave(), chef: { gender: 'm', hairColor: 'hot-pink' } })));
    expect(bad.chef).toEqual({ ...DEFAULT_CHEF, gender: 'm', hairStyle: 4 });
    expect(bad.chefSeen).toBe(false);
  });
});
