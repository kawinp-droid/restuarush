import { expect, test } from 'vitest';
import { midiOf, parseTrack, TRACKS } from '../src/musicScore';

test('midiOf reads note names', () => {
  expect(midiOf('A4')).toBe(69);
  expect(midiOf('C5')).toBe(72);
  expect(midiOf('F#3')).toBe(54);
  expect(midiOf('Bb2')).toBe(46);
});

test('parseTrack turns tokens into notes; "-" holds, "." rests', () => {
  expect(parseTrack('E5 - G5 . C5 | D5')).toEqual([
    { step: 0, midi: 76, len: 2 },
    { step: 2, midi: 79, len: 1 },
    { step: 4, midi: 72, len: 1 },
    { step: 5, midi: 74, len: 1 },
  ]);
});

test('every track loops over exactly four bars of eighth notes', () => {
  for (const t of Object.values(TRACKS)) {
    for (const part of [t.lead, t.bass]) {
      const n = part.split(/\s+/).filter((x) => x && x !== '|').length;
      expect(n).toBe(32);
    }
    expect(t.bpm).toBeGreaterThan(60);
  }
});
