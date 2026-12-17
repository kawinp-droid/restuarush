import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { hashArt, hashedName } from '../../scripts/artHash';
import { ART_URL, staleArt, urlOf } from '../../src/view/artUrl';

describe('picture addresses', () => {
  const hashes = { 'burger.webp': '0a1b2c3d', 'pan.svg': '11223344' };

  it('puts the content hash in the file name, so only a redrawn picture downloads again', () => {
    expect(urlOf('burger', 'webp', hashes)).toBe('assets/burger.0a1b2c3d.webp');
    expect(urlOf('pan', 'svg', hashes)).toBe('assets/pan.11223344.svg');
  });

  it('uses the plain file where there is no hash (dev server)', () => {
    expect(urlOf('burger', 'webp', {})).toBe('assets/burger.webp');
  });

  it('keeps only hashed pictures in the phone cache', () => {
    expect(ART_URL.test('https://x.io/restuarush/assets/burger.0a1b2c3d.webp')).toBe(true);
    expect(ART_URL.test('https://x.io/restuarush/assets/burger.webp')).toBe(false);
    expect(ART_URL.test('https://x.io/restuarush/assets/index-DeGt5k7C.js')).toBe(false);
  });

  it('drops only the pictures this version does not use', () => {
    const now = 'https://x.io/restuarush/assets/burger.0a1b2c3d.webp';
    const old = 'https://x.io/restuarush/assets/burger.ffffffff.webp';
    const gone = 'https://x.io/restuarush/assets/cake.0a1b2c3d.webp';
    expect(staleArt([now, old, gone], hashes)).toEqual([old, gone]);
  });

  it('drops nothing when the hashes are unknown', () => {
    expect(staleArt(['https://x.io/assets/burger.0a1b2c3d.webp'], {})).toEqual([]);
  });

  it('hashes by content: the same picture keeps its address, a changed one gets a new address', () => {
    const dir = mkdtempSync(join(tmpdir(), 'art-'));
    writeFileSync(join(dir, 'a.webp'), 'one');
    writeFileSync(join(dir, 'b.webp'), 'two');
    writeFileSync(join(dir, 'notes.txt'), 'x');
    const before = hashArt(dir);
    writeFileSync(join(dir, 'b.webp'), 'three');
    const after = hashArt(dir);
    expect(Object.keys(before)).toEqual(['a.webp', 'b.webp']);
    expect(after['a.webp']).toBe(before['a.webp']);
    expect(after['b.webp']).not.toBe(before['b.webp']);
    expect(hashedName('a.webp', before['a.webp'])).toMatch(/^a\.[\da-f]{8}\.webp$/);
  });
});
