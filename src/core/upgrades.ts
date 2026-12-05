import {
  CUSTOMER_SLOTS, FRYER_PORTIONS, OPEN_SEC, OPEN_SEC_STEP, FRYER_SEC, GRILL_BURN_SEC, GRILL_COOK_SEC, GRILL_SLOTS, MENU_UNLOCK,
  OVEN_BAKE_SEC, OVEN_BURN_SEC, SODA_FILL_SEC, UPGRADE_COST_GROWTH,
} from './config';
import type { KitchenStats, MenuId } from './types';

export type UpgradeId =
  | 'grillSpeed' | 'grillSlots' | 'grillBurn' | 'fryerSpeed' | 'fryerPortions' | 'decor' | 'sign'
  | 'sodaSpeed' | 'ovenSpeed' | 'counter' | 'plate2' | 'soda2' | 'oven2' | 'ice2' | 'openHours';

export interface UpgradeDef {
  id: UpgradeId;
  nameTh: string;
  descTh: string;
  maxLevel: number;
  baseCost: number;
  requires: MenuId | null;
  apply: (s: KitchenStats, level: number) => void;
}

export const UPGRADES: UpgradeDef[] = [
  { id: 'grillSpeed', nameTh: 'เตาไฟแรง', descTh: 'เนื้อสุกเร็วขึ้น', maxLevel: 5, baseCost: 50, requires: null,
    apply: (s, l) => { s.grillCookSec *= 0.85 ** l; } },
  { id: 'grillSlots', nameTh: 'เพิ่มช่องเตา', descTh: 'ย่างได้พร้อมกันมากขึ้น', maxLevel: 4, baseCost: 150, requires: null,
    apply: (s, l) => { s.grillSlots += l; } },
  { id: 'grillBurn', nameTh: 'เตากันไหม้', descTh: 'เนื้อไหม้ช้าลง', maxLevel: 3, baseCost: 60, requires: null,
    apply: (s, l) => { s.grillBurnSec += 1.5 * l; } },
  { id: 'fryerSpeed', nameTh: 'หม้อทอดเทอร์โบ', descTh: 'ทอดเร็วขึ้น', maxLevel: 4, baseCost: 60, requires: 'fries',
    apply: (s, l) => { s.fryerSec *= 0.85 ** l; } },
  { id: 'fryerPortions', nameTh: 'ตะกร้าใหญ่', descTh: 'ทอดได้ครั้งละมากขึ้น', maxLevel: 2, baseCost: 120, requires: 'fries',
    apply: (s, l) => { s.fryerPortions += l; } },
  { id: 'decor', nameTh: 'ตกแต่งร้าน', descTh: 'ลูกค้าใจเย็นขึ้น', maxLevel: 5, baseCost: 70, requires: null,
    apply: (s, l) => { s.patienceMult += 0.1 * l; } },
  { id: 'sign', nameTh: 'ป้ายร้านเรืองแสง', descTh: 'ได้ทิปมากขึ้น', maxLevel: 5, baseCost: 70, requires: null,
    apply: (s, l) => { s.tipMult += 0.15 * l; } },
  { id: 'sodaSpeed', nameTh: 'ตู้น้ำแรงดันสูง', descTh: 'กดน้ำเร็วขึ้น', maxLevel: 3, baseCost: 80, requires: 'soda',
    apply: (s, l) => { s.sodaFillSec *= 0.8 ** l; } },
  { id: 'ovenSpeed', nameTh: 'เตาอบร้อนจัด', descTh: 'อบพิซซ่าเร็วขึ้น', maxLevel: 3, baseCost: 120, requires: 'pizza',
    apply: (s, l) => { s.ovenBakeSec *= 0.85 ** l; } },
  { id: 'counter', nameTh: 'ขยายเคาน์เตอร์', descTh: 'รับลูกค้าได้ 4 คน', maxLevel: 1, baseCost: 400, requires: 'soda',
    apply: (s, l) => { s.customerSlots += l; } },
  { id: 'plate2', nameTh: 'จานใบที่ 2', descTh: 'ประกอบเบอร์เกอร์ได้ 2 จาน', maxLevel: 1, baseCost: 250, requires: null,
    apply: (s, l) => { s.plates += l; } },
  { id: 'soda2', nameTh: 'ตู้น้ำหัวที่ 2', descTh: 'กดน้ำได้ 2 แก้ว', maxLevel: 1, baseCost: 200, requires: 'soda',
    apply: (s, l) => { s.sodaCups += l; } },
  { id: 'oven2', nameTh: 'เตาอบใบที่ 2', descTh: 'อบพิซซ่าได้ 2 ถาด', maxLevel: 1, baseCost: 300, requires: 'pizza',
    apply: (s, l) => { s.ovens += l; } },
  { id: 'ice2', nameTh: 'ไอศกรีมช่องที่ 2', descTh: 'ทำได้ 2 โคน', maxLevel: 1, baseCost: 300, requires: 'icecream',
    apply: (s, l) => { s.iceMachines += l; } },
  { id: 'openHours', nameTh: 'ขยายเวลาเปิดร้าน', descTh: 'โหมดเปิดร้าน +10 วิ', maxLevel: 3, baseCost: 150, requires: null,
    apply: (s, l) => { s.openSec += OPEN_SEC_STEP * l; } },
];

export const UPGRADE_IDS = UPGRADES.map((u) => u.id);

const round5 = (n: number) => Math.round(n / 5) * 5;

export function upgradeCost(def: UpgradeDef, currentLevel: number): number | null {
  if (currentLevel >= def.maxLevel) return null;
  return round5(def.baseCost * UPGRADE_COST_GROWTH ** currentLevel);
}

export function isUpgradeVisible(def: UpgradeDef, highestUnlockedLevel: number): boolean {
  return def.requires === null || MENU_UNLOCK[def.requires] <= highestUnlockedLevel;
}

export function baseKitchenStats(): KitchenStats {
  return {
    grillCookSec: GRILL_COOK_SEC, grillSlots: GRILL_SLOTS, grillBurnSec: GRILL_BURN_SEC,
    fryerSec: FRYER_SEC, fryerPortions: FRYER_PORTIONS, sodaFillSec: SODA_FILL_SEC,
    ovenBakeSec: OVEN_BAKE_SEC, ovenBurnSec: OVEN_BURN_SEC, patienceMult: 1, tipMult: 1,
    customerSlots: CUSTOMER_SLOTS, plates: 1, sodaCups: 1, ovens: 1, iceMachines: 1, openSec: OPEN_SEC,
  };
}

export function kitchenStats(levels: Partial<Record<UpgradeId, number>>): KitchenStats {
  const s = baseKitchenStats();
  for (const u of UPGRADES) {
    const l = Math.min(levels[u.id] ?? 0, u.maxLevel);
    if (l > 0) u.apply(s, l);
  }
  return s;
}
