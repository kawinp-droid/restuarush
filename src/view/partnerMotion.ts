import type { PartnerAnim } from '../core/duo/half';

/** How the partner figure moves in each state: a bob (px), a shake, a tint (or none). */
export interface PartnerMotion { bob: number; shake: boolean; tint: number | null }

export const PARTNER_MOTION: Record<PartnerAnim, PartnerMotion> = {
  IDLE: { bob: 0, shake: false, tint: null },
  COOKING: { bob: 4, shake: false, tint: null },
  BURN_WARN: { bob: 0, shake: true, tint: 0xff4d4d },
  SHOCK: { bob: 0, shake: true, tint: 0xff4d4d },
};
