import { describe, expect, it } from 'vitest';
import { createPointerOwner } from '../../src/view/pointerOwner';

describe('pointerOwner', () => {
  it('a second finger cannot take over while the first one holds', () => {
    const o = createPointerOwner();
    expect(o.claim(1)).toBe(true);
    expect(o.claim(2)).toBe(false);
    expect(o.owns(1)).toBe(true);
    expect(o.owns(2)).toBe(false);
  });

  it('release by another finger is ignored; release by the owner frees it', () => {
    const o = createPointerOwner();
    o.claim(1);
    expect(o.release(2)).toBe(false);
    expect(o.owns(1)).toBe(true);
    expect(o.release(1)).toBe(true);
    expect(o.claim(2)).toBe(true);
  });

  it('release with nothing held does nothing', () => {
    const o = createPointerOwner();
    expect(o.release(1)).toBe(false);
  });
});
