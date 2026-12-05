import { ZZFX } from 'zzfx';
import { midiOf, parseTrack, TRACKS, type NoteEvent, type TrackName } from './musicScore';

/** Background music: a tiny lookahead sequencer on the sfx AudioContext, quieter than the sfx. */
const MASTER = 0.18;
const LOOKAHEAD = 0.1;
const STEPS = 32;

interface Song { bpm: number; drums: boolean; lead: Map<number, NoteEvent>; bass: Map<number, NoteEvent> }

const byStep = (src: string): Map<number, NoteEvent> => new Map(parseTrack(src).map((n) => [n.step, n]));
const songs = new Map<TrackName, Song>();
const song = (name: TrackName): Song => {
  let s = songs.get(name);
  if (!s) {
    const t = TRACKS[name];
    s = { bpm: t.bpm, drums: t.drums, lead: byStep(t.lead), bass: byStep(t.bass) };
    songs.set(name, s);
  }
  return s;
};

let master: GainNode | null = null;
let noise: AudioBuffer | null = null;
let current: TrackName | null = null;
let tempo = 1;
let muted = false;
let step = 0;
let nextTime = 0;
let timer: ReturnType<typeof setInterval> | null = null;

const ctx = (): AudioContext => ZZFX.audioContext;
const hz = (midi: number): number => 440 * 2 ** ((midi - 69) / 12);

function out(): GainNode {
  if (!master) {
    master = ctx().createGain();
    master.gain.value = MASTER;
    master.connect(ctx().destination);
  }
  return master;
}

function tone(type: OscillatorType, freq: number, at: number, dur: number, vol: number): void {
  const c = ctx();
  const o = c.createOscillator();
  const g = c.createGain();
  o.type = type;
  o.frequency.value = freq;
  g.gain.setValueAtTime(0, at);
  g.gain.linearRampToValueAtTime(vol, at + 0.01);
  g.gain.setValueAtTime(vol, at + Math.max(0.02, dur - 0.05));
  g.gain.linearRampToValueAtTime(0, at + dur);
  o.connect(g).connect(out());
  o.start(at);
  o.stop(at + dur + 0.02);
}

function hat(at: number, vol: number): void {
  const c = ctx();
  if (!noise) {
    noise = c.createBuffer(1, c.sampleRate * 0.1, c.sampleRate);
    const d = noise.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  const src = c.createBufferSource();
  src.buffer = noise;
  const f = c.createBiquadFilter();
  f.type = 'highpass';
  f.frequency.value = 7000;
  const g = c.createGain();
  g.gain.setValueAtTime(vol, at);
  g.gain.exponentialRampToValueAtTime(0.001, at + 0.05);
  src.connect(f).connect(g).connect(out());
  src.start(at);
  src.stop(at + 0.06);
}

function kick(at: number): void {
  const c = ctx();
  const o = c.createOscillator();
  const g = c.createGain();
  o.frequency.setValueAtTime(150, at);
  o.frequency.exponentialRampToValueAtTime(45, at + 0.12);
  g.gain.setValueAtTime(0.9, at);
  g.gain.exponentialRampToValueAtTime(0.001, at + 0.15);
  o.connect(g).connect(out());
  o.start(at);
  o.stop(at + 0.16);
}

function schedule(): void {
  if (!current || muted) return;
  const c = ctx();
  if (c.state !== 'running') return;
  // after a pause or a hidden tab, pick up from now instead of rushing to catch up
  if (nextTime < c.currentTime) nextTime = c.currentTime + 0.05;
  const s = song(current);
  while (nextTime < c.currentTime + LOOKAHEAD) {
    const eighth = 60 / (s.bpm * tempo) / 2;
    const lead = s.lead.get(step);
    if (lead) tone('square', hz(lead.midi), nextTime, lead.len * eighth * 0.92, 0.22);
    const bass = s.bass.get(step);
    if (bass) tone('triangle', hz(bass.midi), nextTime, bass.len * eighth * 0.85, 0.5);
    if (s.drums) {
      hat(nextTime, step % 2 ? 0.18 : 0.08);
      if (step % 4 === 0) kick(nextTime);
    }
    nextTime += eighth;
    step = (step + 1) % STEPS;
  }
}

/** Start a loop (keeps going if it is already the one playing). */
export function playMusic(track: TrackName): void {
  if (current === track && timer) return;
  current = track;
  tempo = 1;
  step = 0;
  nextTime = 0;
  if (!timer) timer = setInterval(() => { try { schedule(); } catch { /* music is optional */ } }, 25);
}

export function stopMusic(): void {
  current = null;
  if (timer) clearInterval(timer);
  timer = null;
}

/** 1 = normal speed; the kitchen loop speeds up for the last seconds. */
export function setMusicTempo(mult: number): void {
  tempo = mult;
}

export function setMusicMuted(m: boolean): void {
  muted = m;
  if (master) master.gain.value = m ? 0 : MASTER;
}

/** Short fanfare after a round; false when it did not play (music off or audio locked). */
export function musicJingle(kind: 'win' | 'end'): boolean {
  if (muted) return false;
  try {
    const c = ctx();
    if (c.state !== 'running') return false;
    const notes = kind === 'win' ? ['C5', 'E5', 'G5', 'C6'] : ['G4', 'E4', 'C4'];
    let at = c.currentTime + 0.02;
    notes.forEach((n, i) => {
      const last = i === notes.length - 1;
      tone('square', hz(midiOf(n)), at, last ? 0.45 : 0.12, 0.3);
      tone('triangle', hz(midiOf(n) - 24), at, last ? 0.45 : 0.12, 0.45);
      at += 0.13;
    });
    return true;
  } catch {
    return false;
  }
}
