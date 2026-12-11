import { describe, expect, it } from 'vitest';
import { duoEn, duoTh } from '../../../src/i18nDuo';
import { STRINGS } from '../../../src/i18n';
import { PARTNER_MOTION } from '../../../src/view/partnerMotion';
import type { PartnerAnim } from '../../../src/core/duo/half';

describe('duo scenes (pure parts)', () => {
  it('has every duo text in both languages, none empty', () => {
    const keys = Object.keys(duoTh);
    expect(Object.keys(duoEn).sort()).toEqual([...keys].sort());
    for (const k of keys) {
      expect((duoTh as Record<string, string>)[k].length, k).toBeGreaterThan(0);
      expect((duoEn as Record<string, string>)[k].length, k).toBeGreaterThan(0);
      expect((STRINGS.th as Record<string, string>)[k]).toBe((duoTh as Record<string, string>)[k]);
    }
    expect(duoTh['duo.pause.wait']).toContain('{n}');
    expect(duoTh['duo.update']).toBe('อัปเดตเกมก่อนนะ');
  });

  it('maps every partner state to a motion', () => {
    const all: PartnerAnim[] = ['IDLE', 'COOKING', 'BURN_WARN'];
    for (const s of all) expect(PARTNER_MOTION[s]).toBeDefined();
    expect(PARTNER_MOTION.COOKING.bob).toBe(4);
    expect(PARTNER_MOTION.BURN_WARN.shake).toBe(true);
    expect(PARTNER_MOTION.BURN_WARN.tint).not.toBeNull();
    expect(PARTNER_MOTION.IDLE.shake).toBe(false);
  });
});
