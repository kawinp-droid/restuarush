/**
 * Original chiptune loops for Restuarush, written for this game.
 * Each part is 32 eighth notes (4 bars of 4/4): a note name, "-" to hold the previous note, "." for rest.
 * "|" marks bars and is ignored.
 */
export interface Track { bpm: number; lead: string; bass: string; drums: boolean }

export const TRACKS = {
  // easy-going C – Am – F – G
  menu: {
    bpm: 96,
    drums: false,
    lead: 'E5 - G5 E5 C5 - D5 E5 | A4 - C5 E5 D5 - C5 A4 | F4 A4 C5 - D5 C5 A4 - | G4 B4 D5 - G5 - - .',
    bass: 'C3 . G3 . C3 . G3 . | A2 . E3 . A2 . E3 . | F2 . C3 . F2 . C3 . | G2 . D3 . G2 . B2 .',
  },
  // busy kitchen: Am – F – C – G with bouncing octave bass
  kitchen: {
    bpm: 132,
    drums: true,
    lead: 'A4 C5 E5 C5 A5 - G5 E5 | F5 - E5 C5 D5 E5 C5 . | C5 E5 G5 E5 C6 - B5 G5 | B5 - A5 G5 D5 - G5 .',
    bass: 'A2 A3 A2 A3 A2 A3 G2 G3 | F2 F3 F2 F3 F2 F3 E2 E3 | C3 C4 C3 C4 C3 C4 B2 B3 | G2 G3 G2 G3 G2 G3 B2 D3',
  },
} satisfies Record<string, Track>;

export type TrackName = keyof typeof TRACKS;

export interface NoteEvent { step: number; midi: number; len: number }

const SEMI: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };

export function midiOf(name: string): number {
  const m = /^([A-G])([#b]?)(-?\d)$/.exec(name);
  if (!m) throw new Error(`bad note ${name}`);
  const acc = m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0;
  return 12 * (Number(m[3]) + 1) + SEMI[m[1]] + acc;
}

/** Notes of one part, in eighth-note steps. */
export function parseTrack(src: string): NoteEvent[] {
  const out: NoteEvent[] = [];
  let step = 0;
  let held: NoteEvent | null = null;
  for (const tok of src.split(/\s+/)) {
    if (!tok || tok === '|') continue;
    if (tok === '-') { if (held) held.len++; }
    else if (tok === '.') held = null;
    else { held = { step, midi: midiOf(tok), len: 1 }; out.push(held); }
    step++;
  }
  return out;
}
