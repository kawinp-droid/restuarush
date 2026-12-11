import { describe, expect, it } from 'vitest';
import { createRng } from '../../src/core/rng';
import { makeRoomCode, normalizeCode, roomVerdict, ROOM_ALPHABET } from '../../src/net/duoLink';

describe('duo room codes', () => {
  it('draws 4 easy-to-read characters', () => {
    const rng = createRng(1);
    for (let i = 0; i < 200; i++) {
      const c = makeRoomCode(rng);
      expect(c).toHaveLength(4);
      for (const ch of c) expect(ROOM_ALPHABET).toContain(ch);
    }
    expect(ROOM_ALPHABET).not.toMatch(/[01OIL]/);
  });

  it('normalizes what the guest types', () => {
    expect(normalizeCode(' ab2c ')).toBe('AB2C');
    expect(normalizeCode('AB0C')).toBeNull();
    expect(normalizeCode('ABC')).toBeNull();
  });

  it('lets a pair in and turns a third phone away', () => {
    expect(roomVerdict(0, true)).toBe('ok');
    expect(roomVerdict(0, false)).toBe('notFound');
    expect(roomVerdict(1, false)).toBe('ok');
    expect(roomVerdict(2, false)).toBe('full');
    expect(roomVerdict(1, true)).toBe('full');
  });
});
