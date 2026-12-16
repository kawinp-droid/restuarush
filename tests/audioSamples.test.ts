import { describe, expect, it, vi } from 'vitest';
import { createSampler, ISEKAI_SFX, type SampleDeps } from '../src/audioSamples';

const BUFFER = {} as AudioBuffer;
function rig(over: Partial<SampleDeps> = {}) {
  const clock = { t: 10, muted: false };
  const deps = {
    fetch: vi.fn<SampleDeps['fetch']>(async () => new ArrayBuffer(4)),
    decode: vi.fn<SampleDeps['decode']>(async () => BUFFER),
    start: vi.fn<SampleDeps['start']>(),
    synth: vi.fn<SampleDeps['synth']>(),
  };
  return { clock, deps, s: createSampler({ ...deps, now: () => clock.t, muted: () => clock.muted, ...over }) };
}

describe('the isekai sounds', () => {
  it('plays the file once it is loaded', async () => {
    const { s, deps } = rig();
    expect(s.play('wand')).toBe('synth');
    await s.load();
    expect(deps.fetch.mock.calls.map(([u]) => u)).toEqual(ISEKAI_SFX.map((n) => `audio/sfx-isekai-${n}.mp3`));
    expect(s.play('slash')).toBe('sample');
    expect(deps.start).toHaveBeenCalledWith(BUFFER);
  });

  it.each([
    ['no file', { fetch: async () => null }],
    ['no network', { fetch: async () => { throw new Error('offline'); } }],
    ['a page instead of an mp3', { decode: async () => { throw new Error('not audio'); } }],
  ] as [string, Partial<SampleDeps>][])('falls back to the synth: %s', async (_name, over) => {
    const { s, deps } = rig(over);
    await expect(s.load()).resolves.toBeUndefined();
    expect(s.play('truck')).toBe('synth');
    expect(deps.synth).toHaveBeenCalledWith('truck');
    expect(deps.start).not.toHaveBeenCalled();
  });

  it('one bad file leaves the others playing', async () => {
    const { s } = rig({ fetch: async (u) => (u.includes('dark') ? null : new ArrayBuffer(4)) });
    await s.load();
    expect([s.play('dark'), s.play('clank')]).toEqual(['synth', 'sample']);
  });

  it('asks again only for what is missing', async () => {
    const { s, deps } = rig();
    deps.fetch.mockResolvedValueOnce(null);
    await s.load();
    await s.load();
    expect(deps.fetch).toHaveBeenCalledTimes(ISEKAI_SFX.length + 1);
  });

  it('says nothing when muted', async () => {
    const { s, deps, clock } = rig();
    await s.load();
    clock.muted = true;
    expect(s.play('bless')).toBe('skip');
    expect(deps.start).not.toHaveBeenCalled();
    expect(deps.synth).not.toHaveBeenCalled();
  });

  it('does not stack the same sound within 0.15 s', () => {
    const { s, clock } = rig();
    expect(s.play('bubble')).toBe('synth');
    expect(s.play('flame')).toBe('synth');
    clock.t = 10.14;
    expect(s.play('bubble')).toBe('skip');
    clock.t = 10.15;
    expect(s.play('bubble')).toBe('synth');
  });
});
