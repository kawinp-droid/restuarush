import { ZZFX } from 'zzfx';
import { midiOf, type TrackName } from './musicScore';

/**
 * Background music: one recorded song (public/audio/bgm.mp3) on a loop, everywhere in the game.
 * It goes through the sfx AudioContext so a gain node sets its volume (iOS ignores an <audio>'s volume).
 */
const MASTER = 0.5;
const SRC = `${import.meta.env.BASE_URL}audio/bgm.mp3`;

let el: HTMLAudioElement | null = null;
let master: GainNode | null = null;
let wanted = false;
let muted = false;

const ctx = (): AudioContext => ZZFX.audioContext;
const hz = (midi: number): number => 440 * 2 ** ((midi - 69) / 12);

function out(): GainNode {
  if (!master) {
    master = ctx().createGain();
    master.gain.value = muted ? 0 : MASTER;
    master.connect(ctx().destination);
  }
  return master;
}

function audio(): HTMLAudioElement {
  if (!el) {
    el = new Audio(SRC);
    el.loop = true;
    el.preload = 'auto';
    // speeding up for the last seconds should not raise the pitch
    el.preservesPitch = true;
    try { ctx().createMediaElementSource(el).connect(out()); } catch { /* plays straight out instead */ }
  }
  return el;
}

/** Browsers only start sound after a tap: if play() was refused, try again on the next one. */
function retryOnTap(): void {
  const again = () => {
    window.removeEventListener('pointerdown', again);
    if (wanted && !muted) start();
  };
  window.addEventListener('pointerdown', again);
}

function start(): void {
  const a = audio();
  if (!a.paused) return;
  a.play().catch(retryOnTap);
}

/** The kitchen's song when the shop theme brings its own (public/audio/bgm_<theme>.mp3); null for the usual one. */
let kitchenSong: string | null = null;
export function setKitchenSong(file: string | null): void {
  kitchenSong = file ? `${import.meta.env.BASE_URL}audio/${file}` : null;
}

/** Start the song, or keep it going if it already is. The kitchen plays its theme's song where there is one. */
export function playMusic(track: TrackName): void {
  play(track === 'kitchen' && kitchenSong ? kitchenSong : SRC);
}

/**
 * A song of its own from public/audio (the chef contest's lobby, battle and champion songs). `pitch` below 1
 * plays it slower and lower (the All Star elimination at 0.92); the next song is back at 1.
 */
export function playSong(file: string, pitch = 1): void {
  play(`${import.meta.env.BASE_URL}audio/${file}`, pitch);
}

function play(src: string, pitch = 1): void {
  wanted = true;
  const a = audio();
  if (!a.src.endsWith(src)) {
    a.pause();
    a.src = src;
  }
  if (el) {
    // a pitch change must lower the pitch too; the kitchen's speed-up keeps it
    el.preservesPitch = pitch === 1;
    el.playbackRate = pitch;
  }
  if (muted) return;
  try { start(); } catch { /* music is optional */ }
}

/** Pause the song; the next playMusic carries on from here. */
export function stopMusic(): void {
  wanted = false;
  el?.pause();
}

/** 1 = normal speed; the kitchen speeds the song up for the last seconds. */
export function setMusicTempo(mult: number): void {
  if (el) el.playbackRate = mult;
}

export function setMusicMuted(m: boolean): void {
  muted = m;
  if (master) master.gain.value = m ? 0 : MASTER;
  if (m) el?.pause();
  else if (wanted) start();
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
  o.connect(g).connect(ctx().destination);
  o.start(at);
  o.stop(at + dur + 0.02);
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
      // the old jingle ran through the 0.18 music gain: keep it at that loudness
      tone('square', hz(midiOf(n)), at, last ? 0.45 : 0.12, 0.3 * 0.18);
      tone('triangle', hz(midiOf(n) - 24), at, last ? 0.45 : 0.12, 0.45 * 0.18);
      at += 0.13;
    });
    return true;
  } catch {
    return false;
  }
}
