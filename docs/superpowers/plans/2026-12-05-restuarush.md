# Restuarush Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A portrait, iPhone-first fast-food time-management PWA (Thai UI) with endless escalating levels and coin upgrades, hosted on GitHub Pages.

**Architecture:** All game rules live in `src/core/` as pure, deterministic TypeScript (no Phaser imports, seeded RNG, time passed in as `dt` seconds) and are unit-tested with Vitest. Phaser scenes in `src/scenes/` and station widgets in `src/view/` only render core state and forward taps/drags to core functions. Save data is one JSON blob in `localStorage`.

**Tech Stack:** Phaser 3.90.0, TypeScript ~5.9, Vite ^5.4.21, Vitest ^2.1.9, vite-plugin-pwa ^0.21.2, @fontsource/kanit, zzfx (sfx synthesized at runtime). These versions are chosen because the local machine runs **Node 18.20.8** (Vite 6+/Vitest 3+ need Node 20+). CI uses Node 20.

**Spec:** `docs/superpowers/specs/2026-12-05-restuarush-design.md`

## Global Constraints

- All player-facing text is Thai, rendered in Kanit (bundled via `@fontsource/kanit`, no CDN — must work offline).
- Original art only: no characters, images, sounds, names or undersea theme from MLBB / SpongeBob / Undersea Restaurant.
- Art: hand-written flat cartoon SVGs in `public/assets/` (this replaces the spec's "Kenney assets" call — avoids downloading third-party packs; same look goal). No emoji in-game.
- Game canvas 720×1280 logical, `Phaser.Scale.FIT` + `CENTER_BOTH`, portrait only.
- Every station visible on one screen, no scrolling. Tap targets ≥ 88 logical px (≈44pt on a 375pt-wide iPhone).
- Round length `ROUND_SECONDS = 45`. Stars: ≥1× target = 1, ≥1.5× = 2, ≥2× = 3. Coins earned are kept even when the level is failed.
- Menu unlocks by level only: fries 4, soda 7, pizza 11, ice cream 16. Coins buy upgrades only.
- Special customers from level 10. Endless levels after phase 2 (phase 1 caps at level 10 via `LEVEL_CAP`).
- No tickets/energy, ads, IAP, accounts, cloud save.
- Every tunable number lives in `src/core/config.ts`.
- Vite `base: '/restuarush/'` (GitHub Pages project site).

## Review Focus

1. **iPhone locked / app switched mid-round** — round must freeze, not drain patience or time. Pinned by `tick clamps dt to 0.1s` (Task 6) and the `visibilitychange` pause (Task 10).
2. **Corrupt or missing save JSON** — game must start with defaults, not a black screen. Pinned by `loadSave returns defaults on garbage` (Task 5).
3. **Rapid repeated taps** (patty supply tapped with all grill slots full, flipping an empty slot, serving to an empty slot) — must be a no-op, never a crash or duplicate. Pinned by station/round no-op tests (Tasks 4, 6).
4. **Order with two identical items** (2 burgers, same toppings) — one serve must tick exactly one. Pinned by `serve marks only one of two identical items` (Task 3).
5. **Small and large iPhones** (375×667 SE, 430×932 Pro Max, notch safe-area) — nothing clipped, all stations tappable. Pinned by the viewport check steps in Tasks 8 and 13.

---

## File Structure

```
index.html                      iOS meta tags, #game div, safe-area CSS
vite.config.ts                  base, PWA plugin
vitest.config.ts
src/main.ts                     Phaser.Game config, scene list, SW registration
src/core/types.ts               shared types (items, orders, customers, save)
src/core/config.ts              every tunable number + Thai names
src/core/rng.ts                 seeded RNG
src/core/economy.ts             prices, tip, combo, stars
src/core/order.ts               item matching, serving
src/core/levels.ts              LevelSpec formula
src/core/customers.ts           order + customer generation
src/core/stations.ts            grill, fryer, soda, oven, ice cream state machines
src/core/assembly.ts            burger plate + pizza prep
src/core/upgrades.ts            upgrade defs, costs, KitchenStats
src/core/save.ts                load/write SaveData, unlocked level
src/core/round.ts               RoundState simulation
tests/core/*.test.ts            one file per core module
src/scenes/{Boot,Menu,LevelMap,Game,Result,Shop}Scene.ts
src/view/ui.ts                  Thai text style, button factory
src/view/layout.ts              station coordinates
src/view/{Customer,Grill,Fryer,Assembly,Trash,Soda,Oven,IceCream}View.ts
src/view/drag.ts                drag-to-target helper with bounce-back
src/audio.ts                    zzfx sfx + iOS unlock
src/install/iosHint.ts          DOM overlay "add to home screen"
public/assets/*.svg             art
public/icons/*.png              PWA + apple-touch icons
.github/workflows/deploy.yml
```

---

# Phase 1

### Task 1: Project scaffold

**Files:**
- Create: `package.json`, `tsconfig.json`, `vite.config.ts`, `vitest.config.ts`, `index.html`, `src/main.ts`, `src/scenes/BootScene.ts`, `.gitignore`, `tests/core/sanity.test.ts`

**Interfaces:**
- Produces: `npm run dev` (vite `--host` so a phone on LAN can open it), `npm run build` (`tsc --noEmit && vite build`), `npm test` (`vitest run`).

- [ ] **Step 1:** `git init`, `.gitignore` (`node_modules`, `dist`, `dev-dist`), commit the existing `docs/` first: `git commit -m "docs: design spec and plan"`.
- [ ] **Step 2:** Create `package.json` with the exact versions from Tech Stack; `npm install`.
- [ ] **Step 3:** `tsconfig.json`: `strict: true`, `target ES2020`, `moduleResolution: bundler`, `types: ["vite/client"]`.
- [ ] **Step 4:** `index.html` head must contain: `<meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no, viewport-fit=cover">`, `<meta name="apple-mobile-web-app-capable" content="yes">`, `<meta name="apple-mobile-web-app-status-bar-style" content="black-translucent">`, `<meta name="apple-mobile-web-app-title" content="Restuarush">`, `<link rel="apple-touch-icon" href="icons/apple-touch-icon.png">`. CSS: `html,body{margin:0;height:100%;background:#2b1d14;overscroll-behavior:none;touch-action:none;-webkit-user-select:none;-webkit-touch-callout:none}` and `#game{position:fixed;inset:env(safe-area-inset-top) env(safe-area-inset-right) env(safe-area-inset-bottom) env(safe-area-inset-left)}`.
- [ ] **Step 5:** `src/main.ts`: `new Phaser.Game({ type: Phaser.AUTO, parent: 'game', width: 720, height: 1280, backgroundColor: '#ffe9c7', scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH }, scene: [BootScene] })`. `BootScene` draws the text `Restuarush` centered.
- [ ] **Step 6:** `tests/core/sanity.test.ts` asserting `1 + 1 === 2`; run `npm test` → 1 passed. Run `npm run build` → exits 0.
- [ ] **Step 7:** Start dev server via `.claude/launch.json` + `preview_start`, resize to mobile preset, screenshot: title visible, no scrollbars.
- [ ] **Step 8:** Commit `chore: scaffold Phaser + Vite project`.

---

### Task 2: Core types, config, RNG, economy

**Files:**
- Create: `src/core/types.ts`, `src/core/config.ts`, `src/core/rng.ts`, `src/core/economy.ts`
- Test: `tests/core/economy.test.ts`, `tests/core/rng.test.ts`

**Interfaces:**
- Produces (`types.ts`):
  ```ts
  export type Topping = 'lettuce' | 'tomato' | 'onion';
  export type PizzaTopping = 'pepperoni' | 'mushroom';
  export type MenuId = 'burger' | 'fries' | 'soda' | 'pizza' | 'icecream';
  export type OrderItem =
    | { kind: 'burger'; toppings: Topping[] }   // always sorted alphabetically, no duplicates
    | { kind: 'fries' }
    | { kind: 'soda' }
    | { kind: 'pizza'; topping: PizzaTopping | null }
    | { kind: 'icecream'; scoops: 1 | 2 | 3 };
  export type CustomerType = 'normal' | 'impatient' | 'bigOrder';
  export interface KitchenStats { grillCookSec: number; grillSlots: number; grillBurnSec: number;
    fryerSec: number; fryerPortions: number; sodaFillSec: number; ovenBakeSec: number;
    ovenBurnSec: number; patienceMult: number; tipMult: number; customerSlots: number }
  ```
- Produces (`rng.ts`): `export type Rng = () => number` (returns [0,1)); `createRng(seed: number): Rng` (mulberry32); `randInt(rng, min, max): number` inclusive; `pick<T>(rng, arr: readonly T[]): T`.
- Produces (`economy.ts`): `itemPrice(item: OrderItem): number`; `tipFor(basePrice: number, patienceFraction: number, tipMult: number): number`; `comboMultiplier(combo: number): number`; `customerPayout(items: OrderItem[], patienceFraction: number, combo: number, tipMult: number): number`; `starsFor(coins: number, target: number): 0|1|2|3`.
- Produces (`config.ts`): `ROUND_SECONDS = 45`, `STAR_RATIOS = [1, 1.5, 2]`, `MENU_UNLOCK: Record<MenuId, number> = { burger: 1, fries: 4, soda: 7, pizza: 11, icecream: 16 }`, `SPECIAL_FROM_LEVEL = 10`, `LEVEL_CAP: number | null = 10`, `PRICES = { burger: 10, burgerTopping: 2, fries: 6, soda: 5, pizza: 14, pizzaTopping: 3, icecreamPerScoop: 4 }`, `TIP_RATE = 0.5`, `COMBO_STEP = 0.1`, `COMBO_MAX_BONUS_STEPS = 10`, plus station/level/upgrade constants added by later tasks.

Rules: `itemPrice` burger = 10 + 2×toppings; pizza = 14 (+3 if topping); icecream = 4×scoops. `tipFor = Math.round(basePrice × TIP_RATE × patienceFraction × tipMult)`. `comboMultiplier(c) = 1 + COMBO_STEP × min(max(c−1,0), 10)` where `c` is the streak count **including** this customer. `customerPayout = Math.round((Σprice + tipFor(Σprice, …)) × comboMultiplier(combo))`.

- [ ] **Step 1: Write failing tests**
  ```ts
  expect(itemPrice({kind:'burger',toppings:['lettuce','tomato']})).toBe(14);
  expect(itemPrice({kind:'pizza',topping:'mushroom'})).toBe(17);
  expect(itemPrice({kind:'icecream',scoops:3})).toBe(12);
  expect(tipFor(20, 1, 1)).toBe(10);
  expect(tipFor(20, 0, 1)).toBe(0);
  expect(comboMultiplier(1)).toBe(1);
  expect(comboMultiplier(3)).toBeCloseTo(1.2);
  expect(comboMultiplier(50)).toBeCloseTo(2);
  expect(customerPayout([{kind:'burger',toppings:[]}], 1, 1, 1)).toBe(15);
  expect(starsFor(29,30)).toBe(0); expect(starsFor(30,30)).toBe(1);
  expect(starsFor(45,30)).toBe(2); expect(starsFor(60,30)).toBe(3);
  // rng
  expect(createRng(1)()).toBe(createRng(1)()); // deterministic
  ```
- [ ] **Step 2:** `npm test` → FAIL (modules missing).
- [ ] **Step 3:** Implement the four files.
- [ ] **Step 4:** `npm test` → all pass.
- [ ] **Step 5:** Commit `feat(core): types, config, rng, economy`.

---

### Task 3: Orders, levels, customer generation

**Files:**
- Create: `src/core/order.ts`, `src/core/levels.ts`, `src/core/customers.ts`
- Test: `tests/core/order.test.ts`, `tests/core/levels.test.ts`, `tests/core/customers.test.ts`

**Interfaces:**
- Consumes: Task 2 types, rng, `itemPrice`.
- Produces (`order.ts`): `itemsMatch(a: OrderItem, b: OrderItem): boolean`; `export interface Order { items: OrderItem[]; served: boolean[] }`; `createOrder(items): Order`; `tryServe(order: Order, item: OrderItem): boolean` (marks the first unserved matching index; returns false and changes nothing if none); `isComplete(order): boolean`.
- Produces (`levels.ts`):
  ```ts
  export interface LevelSpec {
    level: number; targetCoins: number; patienceSec: number;
    spawnIntervalSec: number; maxItemsPerOrder: number; maxToppings: number;
    menu: MenuId[]; specialChance: number;
  }
  export function getLevelSpec(level: number): LevelSpec;
  ```
- Produces (`customers.ts`): `export interface Customer { id: number; type: CustomerType; order: Order; patienceMax: number; patienceLeft: number }`; `generateOrderItems(spec: LevelSpec, rng: Rng, type: CustomerType): OrderItem[]`; `createCustomer(id: number, spec: LevelSpec, rng: Rng, patienceMult: number): Customer`.

Formulas (put constants in config):
- `patienceSec = max(12, 40 − 1.2×(L−1))`
- `spawnIntervalSec = max(2.5, 9 − 0.35×(L−1))`
- `maxItemsPerOrder`: L1–6 → 1, L7–12 → 2, L13–24 → 3, L25+ → 4
- `maxToppings`: L1–2 → 1, L3–5 → 2, L6+ → 3
- `menu` = ids whose `MENU_UNLOCK ≤ L`
- `specialChance` = 0 below L10, else `min(0.35, 0.15 + 0.01×(L−10))`
- `targetCoins = roundTo5(0.55 × (ROUND_SECONDS / spawnIntervalSec) × avgOrderValue(L))`, where `avgOrderValue` = average of `itemPrice` over the level's menu (burger valued with `maxToppings/2` toppings, pizza with 0.5 topping, ice cream with 2 scoops) × `(1 + maxItemsPerOrder) / 2`.
- Order generation: item count uniform 1..maxItemsPerOrder (`bigOrder` → maxItemsPerOrder + 1); each item kind uniform over `menu`; burger toppings: count 0..maxToppings, distinct, sorted; pizza topping null/pepperoni/mushroom equally; ice cream scoops 1..3.
- Customer type: with `specialChance`, pick `impatient` (patience × 0.6, tip ×2 — store `tipMult` on the customer) or `bigOrder` (patience × 1.3) equally; else `normal`. Patience = `spec.patienceSec × typeMult × patienceMult`. Add `tipMult: number` to `Customer`.

- [ ] **Step 1: Write failing tests**
  ```ts
  // order
  expect(itemsMatch({kind:'burger',toppings:['onion','lettuce']}, {kind:'burger',toppings:['lettuce','onion']})).toBe(true); // order-insensitive
  expect(itemsMatch({kind:'burger',toppings:[]}, {kind:'burger',toppings:['onion']})).toBe(false);
  test('serve marks only one of two identical items', () => {
    const o = createOrder([{kind:'fries'},{kind:'fries'}]);
    expect(tryServe(o,{kind:'fries'})).toBe(true);
    expect(o.served).toEqual([true,false]); expect(isComplete(o)).toBe(false);
  });
  expect(tryServe(createOrder([{kind:'soda'}]), {kind:'fries'})).toBe(false);
  // levels
  expect(getLevelSpec(1)).toMatchObject({ patienceSec: 40, spawnIntervalSec: 9, maxItemsPerOrder: 1, menu: ['burger'], specialChance: 0, targetCoins: 30 });
  expect(getLevelSpec(4).menu).toContain('fries');
  expect(getLevelSpec(7)).toMatchObject({ maxItemsPerOrder: 2 });
  expect(getLevelSpec(16).menu).toEqual(['burger','fries','soda','pizza','icecream']);
  expect(getLevelSpec(100).patienceSec).toBe(12);
  for (let l=1;l<60;l++) expect(getLevelSpec(l+1).targetCoins).toBeGreaterThanOrEqual(getLevelSpec(l).targetCoins);
  // customers: 500 seeded orders at L5 only contain burger/fries, ≤1 item, burger toppings ≤2 distinct & sorted
  // 500 customers at L9 are all 'normal'; at L30 some are not
  ```
- [ ] **Step 2:** `npm test` → FAIL.
- [ ] **Step 3:** Implement. If `targetCoins` for L1 is not 30 with the formula as written, the formula wins only if the test is updated to the computed value **and** the value stays within 25–35 (it sets first-level difficulty).
- [ ] **Step 4:** `npm test` → pass.
- [ ] **Step 5:** Commit `feat(core): orders, level curve, customer generation`.

---

### Task 4: Stations (grill, fryer) and burger plate

**Files:**
- Create: `src/core/stations.ts`, `src/core/assembly.ts`
- Test: `tests/core/stations.test.ts`, `tests/core/assembly.test.ts`

**Interfaces:**
- Consumes: `KitchenStats` from `types.ts` (Task 2). Tests build it by hand from config base values.
- Produces (`stations.ts`):
  ```ts
  export type GrillPhase = 'empty' | 'side1' | 'needFlip' | 'side2' | 'done' | 'burnt';
  export interface GrillSlot { phase: GrillPhase; t: number } // t = seconds in current phase
  export interface Grill { slots: GrillSlot[] }
  export function createGrill(slots: number): Grill;
  export function grillPlace(g: Grill): number;          // index used, -1 if none free
  export function grillFlip(g: Grill, i: number): boolean; // only from 'needFlip'
  export function grillTake(g: Grill, i: number): boolean; // only from 'done' → empty
  export function grillTrash(g: Grill, i: number): boolean;// only from 'burnt' → empty
  export function grillTick(g: Grill, dt: number, stats: KitchenStats): void;

  export interface Fryer { phase: 'empty' | 'frying' | 'ready'; t: number; portions: number }
  export function createFryer(): Fryer;
  export function fryerStart(f: Fryer, stats: KitchenStats): boolean; // only from empty
  export function fryerTakePortion(f: Fryer): boolean;   // ready → portions-1, empty at 0
  export function fryerTick(f: Fryer, dt: number, stats: KitchenStats): void;
  ```
  Grill: `side1` lasts `grillCookSec` → `needFlip`; `needFlip` lasts `grillBurnSec` → `burnt`; flip → `side2` lasts `grillCookSec` → `done`; `done` lasts `grillBurnSec` → `burnt`. Fryer: `frying` lasts `fryerSec` → `ready` with `portions = stats.fryerPortions`; fries never burn.
- Produces (`assembly.ts`):
  ```ts
  export interface Plate { bun: boolean; patty: boolean; toppings: Topping[] }
  export function createPlate(): Plate;
  export function plateAdd(p: Plate, part: 'bun' | 'patty' | Topping): boolean; // false if already present
  export function plateToItem(p: Plate): OrderItem | null; // burger only when bun && patty
  ```
  Base values in config: `GRILL_COOK_SEC = 4`, `GRILL_BURN_SEC = 5`, `GRILL_SLOTS = 2`, `FRYER_SEC = 5`, `FRYER_PORTIONS = 2`.

- [ ] **Step 1: Write failing tests** — full grill lifecycle with dt steps (`side1` 4s → `needFlip`; no flip for 5s → `burnt`; flip path → `done` → `burnt` after 5s); `grillPlace` on a full 2-slot grill returns -1 and changes nothing; `grillFlip` on `empty`/`side1` returns false; `grillTake` on `side2` returns false; fryer start→ready after 5s with 2 portions, two takes empty it, third take false, `fryerStart` while frying false; plate: patty then bun in any order gives burger, duplicate lettuce returns false, `plateToItem` without patty is null, toppings in result sorted.
- [ ] **Step 2:** `npm test` → FAIL.
- [ ] **Step 3:** Implement. Leftover dt carries into the next phase (a single 10s tick from `side1` goes to `needFlip` with t=6 → `burnt` with t=1).
- [ ] **Step 4:** `npm test` → pass.
- [ ] **Step 5:** Commit `feat(core): grill, fryer, burger plate`.

---

### Task 5: Upgrades, kitchen stats, save

**Files:**
- Create: `src/core/upgrades.ts`, `src/core/save.ts`
- Test: `tests/core/upgrades.test.ts`, `tests/core/save.test.ts`

**Interfaces:**
- Produces (`upgrades.ts`):
  ```ts
  export type UpgradeId = 'grillSpeed'|'grillSlots'|'grillBurn'|'fryerSpeed'|'fryerPortions'|'decor'|'sign'
                        | 'sodaSpeed'|'ovenSpeed'|'counter'; // last three used in Phase 2
  export interface UpgradeDef { id: UpgradeId; nameTh: string; maxLevel: number; baseCost: number; requires: MenuId | null }
  export const UPGRADES: UpgradeDef[];
  export function upgradeCost(def: UpgradeDef, currentLevel: number): number | null; // null when maxed
  export function isUpgradeVisible(def: UpgradeDef, highestUnlockedLevel: number): boolean;
  export function kitchenStats(levels: Partial<Record<UpgradeId, number>>): KitchenStats;
  ```
  Defs (Phase 1 entries active; Phase 2 entries present but `requires` hides them until unlocked):

  | id | nameTh | max | baseCost | requires | effect per level |
  |---|---|---|---|---|---|
  | grillSpeed | เตาไฟแรง | 5 | 50 | null | grillCookSec ×0.85 |
  | grillSlots | เพิ่มช่องเตา | 2 | 150 | null | grillSlots +1 (2→4) |
  | grillBurn | เตากันไหม้ | 3 | 60 | null | grillBurnSec +1.5 |
  | fryerSpeed | หม้อทอดเทอร์โบ | 4 | 60 | fries | fryerSec ×0.85 |
  | fryerPortions | ตะกร้าใหญ่ | 2 | 120 | fries | fryerPortions +1 |
  | decor | ตกแต่งร้าน | 5 | 70 | null | patienceMult +0.1 |
  | sign | ป้ายร้านเรืองแสง | 5 | 70 | null | tipMult +0.15 |
  | sodaSpeed | ตู้น้ำแรงดันสูง | 3 | 80 | soda | sodaFillSec ×0.8 |
  | ovenSpeed | เตาอบร้อนจัด | 3 | 120 | pizza | ovenBakeSec ×0.85 |
  | counter | ขยายเคาน์เตอร์ | 1 | 400 | soda | customerSlots +1 (3→4) |

  `upgradeCost = roundTo5(baseCost × 1.6^currentLevel)`. Visible when `requires` is null or `MENU_UNLOCK[requires] ≤ highestUnlockedLevel`. Base values: `SODA_FILL_SEC = 3`, `OVEN_BAKE_SEC = 6`, `OVEN_BURN_SEC = 6`, `CUSTOMER_SLOTS = 3`.
- Produces (`save.ts`):
  ```ts
  export interface SaveData { version: 1; coins: number; upgrades: Partial<Record<UpgradeId, number>>;
    stars: Record<number, 0|1|2|3>; muted: boolean }
  export const SAVE_KEY = 'restuarush.save';
  export function defaultSave(): SaveData;
  export function loadSave(storage: Pick<Storage,'getItem'>): SaveData;
  export function writeSave(storage: Pick<Storage,'setItem'>, data: SaveData): void;
  export function highestUnlockedLevel(save: SaveData): number; // 1 + highest level with ≥1 star, capped by LEVEL_CAP
  export function recordRound(save: SaveData, level: number, coinsEarned: number, stars: 0|1|2|3): SaveData; // adds coins, keeps best stars
  export function buyUpgrade(save: SaveData, id: UpgradeId): SaveData | null; // null if unaffordable/maxed
  ```

- [ ] **Step 1: Write failing tests** — `kitchenStats({})` equals base values; `kitchenStats({grillSlots:2}).grillSlots === 4`; `upgradeCost(grillSpeed,0)===50`, `(…,1)===80`, `(…,5)===null`; `fryerSpeed` hidden at highest level 3, visible at 4; `loadSave returns defaults on garbage` (`getItem` → `'{not json'`, → `null`, → `'{"version":99}'` all give `defaultSave()`); round-trip write→load equal; `recordRound` keeps the higher of old/new stars and always adds coins; `highestUnlockedLevel` with stars `{1:2,2:1}` is 3 and with `LEVEL_CAP=10` never exceeds 10; `buyUpgrade` with insufficient coins returns null.
- [ ] **Step 2:** `npm test` → FAIL.
- [ ] **Step 3:** Implement. `loadSave` validates shape field-by-field and falls back per field to defaults.
- [ ] **Step 4:** `npm test` → pass.
- [ ] **Step 5:** Commit `feat(core): upgrades, kitchen stats, save`.

---

### Task 6: Round simulation

**Files:**
- Create: `src/core/round.ts`
- Test: `tests/core/round.test.ts`

**Interfaces:**
- Consumes: Tasks 2–5.
- Produces:
  ```ts
  export type RoundEvent =
    | { type: 'arrive'; slot: number; customer: Customer }
    | { type: 'leave'; slot: number; customerId: number }            // patience ran out
    | { type: 'paid'; slot: number; customerId: number; coins: number; combo: number }
    | { type: 'end'; coins: number; stars: 0|1|2|3 };
  export interface RoundState {
    spec: LevelSpec; stats: KitchenStats; rng: Rng;
    timeLeft: number; nextSpawnIn: number; nextCustomerId: number;
    slots: (Customer | null)[]; coins: number; combo: number; ended: boolean;
    grill: Grill; fryer: Fryer; plate: Plate;   // Phase 2 adds soda, oven, pizzaPrep, icecream
  }
  export function createRound(level: number, stats: KitchenStats, seed: number): RoundState;
  export function tick(s: RoundState, dt: number): RoundEvent[];
  export type ServeResult = 'rejected' | 'accepted' | 'completed';
  export function serve(s: RoundState, slot: number, item: OrderItem): { result: ServeResult; events: RoundEvent[] };
  ```
  Rules: `dt` clamped to 0.1. First customer at t=1s, then every `spawnIntervalSec × (0.75 + 0.5×rng())`; a spawn with no free slot waits until one frees. Patience drains 1/s; at 0 → `leave`, combo = 0. `completed` → `paid` with `customerPayout(items, patienceLeft/patienceMax, combo+1, stats.tipMult × customer.tipMult)`, combo += 1, slot freed. Stations tick inside `tick`. When `timeLeft` hits 0 → `end` once, `ended = true`; later ticks/serves are no-ops returning `[]` / `rejected`.

- [ ] **Step 1: Write failing tests** — `tick clamps dt to 0.1s` (`tick(s, 30)` reduces `timeLeft` by exactly 0.1); first arrival after ticking 1.0s; customer leaves after patience and resets combo; serving a correct item to a 1-item order returns `completed`, emits `paid`, frees slot, combo 1; wrong item → `rejected`, state unchanged; serving to an empty slot → `rejected`; three completions in a row give combo 3 and third payout uses ×1.2; ticking 45s total emits exactly one `end` with `starsFor(coins,target)`; serve after end → `rejected`; same seed → identical event log.
- [ ] **Step 2:** `npm test` → FAIL.
- [ ] **Step 3:** Implement.
- [ ] **Step 4:** `npm test` → pass.
- [ ] **Step 5:** Commit `feat(core): round simulation`.

---

### Task 7: Art, font, sound, boot

**Files:**
- Create: `public/assets/*.svg`, `src/audio.ts`, `src/view/ui.ts`, modify `src/scenes/BootScene.ts`, `src/main.ts`

**Interfaces:**
- Produces asset keys (loaded in `BootScene` via `this.load.svg(key, 'assets/<key>.svg', { width, height })`): `bg_kitchen`, `counter`, `grill_slot`, `patty_raw`, `patty_side1`, `patty_cooked`, `patty_burnt`, `bun`, `lettuce`, `tomato`, `onion`, `plate`, `burger_icon`, `fryer`, `fries`, `trash`, `coin`, `star_on`, `star_off`, `customer_1`…`customer_5` (simple round characters, original), `face_happy`, `face_ok`, `face_angry`, `bubble`. Phase 2 adds `soda_machine`, `soda_cup`, `oven`, `pizza_base`, `pepperoni`, `mushroom`, `pizza`, `icecream_machine`, `cone_1`, `cone_2`, `cone_3`.
- Produces (`ui.ts`): `FONT = 'Kanit'`; `text(scene, x, y, str, size=36, color='#3b2414'): Phaser.GameObjects.Text`; `button(scene, x, y, label, onTap, w=320, h=96): Phaser.GameObjects.Container` (rounded rect, press scale tween 0.95).
- Produces (`audio.ts`): `sfx(name: 'tap'|'sizzle'|'flip'|'ready'|'serve'|'coin'|'reject'|'angry'|'trash'|'win'|'lose')`, `setMuted(m: boolean)`, `unlockAudio(): void` (resumes zzfx's AudioContext; call from a user gesture).
- Style: flat cartoon, thick dark-brown outline (#3b2414, 6px), warm palette (cream #ffe9c7, tomato #e94f37, mustard #f6b93b, lettuce #6ab04c). Customers are original blob characters, no resemblance to any existing IP.

- [ ] **Step 1:** Add deps `@fontsource/kanit zzfx`; import `@fontsource/kanit/400.css` and `700.css` in `main.ts`; `BootScene` awaits `document.fonts.load('36px Kanit')` before showing text.
- [ ] **Step 2:** Write the SVGs. Each ≤ 4 KB, viewBox-based.
- [ ] **Step 3:** `BootScene`: load all assets with a progress bar, then show "แตะเพื่อเริ่ม"; on tap → `unlockAudio()`, `sfx('tap')`, start `MenuScene` (stub that shows "เมนู" until Task 9).
- [ ] **Step 4:** Preview in mobile viewport: assets render crisp, Thai text renders in Kanit (not a fallback font), tap goes to the stub.
- [ ] **Step 5:** Commit `feat: original art, Thai font, sfx, boot scene`.

---

### Task 8: Game scene (Phase 1 stations)

**Files:**
- Create: `src/scenes/GameScene.ts`, `src/view/layout.ts`, `src/view/drag.ts`, `src/view/CustomerView.ts`, `src/view/GrillView.ts`, `src/view/FryerView.ts`, `src/view/AssemblyView.ts`, `src/view/TrashView.ts`

**Interfaces:**
- Consumes: `RoundState`, `tick`, `serve`, station functions, `plateAdd/plateToItem`, `kitchenStats`, `sfx`.
- Produces: `GameScene` started with `scene.start('Game', { level: number })`; on `end` it calls `scene.start('Result', { level, coins, stars })`.
- `layout.ts` exports fixed coordinates in the 720×1280 space: HUD y 0–100; customer row y 120–460 (4 slot x-positions; Phase 1 uses 3 centered); kitchen y 480–1280 with zones for grill (up to 4 slots, 2×2), fryer, plate, ingredient bar (bun, patty supply, lettuce, tomato, onion), trash, and reserved empty zones for soda, oven/pizza prep, ice cream (Phase 2). Reserve the space now so Phase 2 does not rearrange.
- `drag.ts`: `makeDraggable(obj, { targets: () => DropTarget[], onDrop(target): boolean })` — on drop, if no target hit or `onDrop` returns false, tween back to origin (150ms). Hit test uses each target's bounds with 24px padding.

Interactions:
- Tap patty supply → `grillPlace`; tap a `needFlip` patty → `grillFlip`; tap a `done` patty → `grillTake` + `plateAdd('patty')` (only if plate has no patty; otherwise ignore); drag `burnt` patty to trash → `grillTrash`.
- Tap bun / topping → `plateAdd`. Drag plate to a customer → `serve(slot, plateToItem)`; `completed`/`accepted` → new empty plate; `rejected` → bounce back + `sfx('reject')`. Drag plate to trash → new empty plate.
- Tap fryer when empty → `fryerStart`; when ready, drag a fries portion to a customer → `serve`; accepted → `fryerTakePortion`.
- Customer view: bubble listing ordered items (served ones ticked), patience bar green >50% / yellow >25% / red, face swaps; `paid` → coin fly to HUD + `sfx('coin')`; `leave` → walk off + `sfx('angry')`.
- HUD: `ด่าน {n}`, time `0:31`, coins, combo badge `x{combo}` when combo ≥ 2.
- Visual state per grill phase uses the patty_* textures; `needFlip` and `done` pulse; within the last 1.5s before burning they shake.

- [ ] **Step 1:** Build layout + static kitchen, verify in preview (mobile preset) nothing overlaps.
- [ ] **Step 2:** Wire `createRound` + `tick` in `update(_, deltaMs)` and customer views.
- [ ] **Step 3:** Grill, plate, ingredient, trash, fryer interactions.
- [ ] **Step 4:** Play level 1 and level 4 (temporarily start Game directly) in the preview using clicks: serve a burger, burn a patty and trash it, let a customer leave, reach round end.
- [ ] **Step 5:** Viewport check: `resize_window` 375×667 and 430×932, screenshot each — every station fully visible and tappable, HUD not under the notch area.
- [ ] **Step 6:** `npm test && npm run build` pass. Commit `feat: playable game scene with grill, fryer, plate`.

---

### Task 9: Menu, level map, result, shop

**Files:**
- Create: `src/scenes/MenuScene.ts`, `src/scenes/LevelMapScene.ts`, `src/scenes/ResultScene.ts`, `src/scenes/ShopScene.ts`, `src/saveStore.ts`

**Interfaces:**
- Consumes: `loadSave`, `writeSave`, `recordRound`, `buyUpgrade`, `highestUnlockedLevel`, `UPGRADES`, `upgradeCost`, `isUpgradeVisible`, `kitchenStats`.
- Produces (`saveStore.ts`): `getSave(): SaveData`, `updateSave(fn: (s: SaveData) => SaveData): SaveData` (writes to `localStorage` immediately).

Copy (exact):
- Menu: title `Restuarush`, buttons `เล่น` → LevelMap, `อัพเกรด` → Shop, `เสียง: เปิด` / `เสียง: ปิด` toggles `muted`. Coin total top-right.
- LevelMap: grid of level buttons `1…highestUnlocked` with 0–3 stars; next locked level shown greyed; `กลับ`. Scroll vertically if > 20 levels (this is a menu, not the play screen).
- Result: `ผ่านแล้ว!` or `ยังไม่ผ่าน`, stars animate in, `ได้ {coins} เหรียญ`, `เป้า {target}`; buttons `ด่านต่อไป` (only if passed and not at `LEVEL_CAP`), `เล่นอีกครั้ง`, `อัพเกรด`, `หน้าแรก`. Save is written on entering Result (`recordRound`).
- Shop: list of visible upgrades: name, `ระดับ {n}/{max}`, cost button showing `{cost}` next to the `coin` icon; greyed when unaffordable, `เต็มแล้ว` when maxed; `sfx('coin')` on buy; `กลับ`.
- `GameScene` reads `kitchenStats(getSave().upgrades)` at round start.

- [ ] **Step 1:** Implement scenes; Boot → Menu.
- [ ] **Step 2:** In preview: play level 1, pass, see stars, buy `เตาไฟแรง`, reload page → coins/upgrade/stars persist.
- [ ] **Step 3:** In devtools set `localStorage['restuarush.save'] = '{bad'`, reload → game starts at Menu with 0 coins.
- [ ] **Step 4:** Commit `feat: menu, level map, results, upgrade shop with save`.

---

### Task 10: PWA + iPhone polish

**Files:**
- Modify: `vite.config.ts`, `src/main.ts`, `index.html`
- Create: `src/install/iosHint.ts`, `public/icons/icon-192.png`, `public/icons/icon-512.png`, `public/icons/apple-touch-icon.png` (180×180), `public/icons/icon.svg`

**Interfaces:**
- `vite.config.ts`: `VitePWA({ registerType: 'autoUpdate', manifest: { name: 'Restuarush', short_name: 'Restuarush', start_url: '/restuarush/', scope: '/restuarush/', display: 'standalone', orientation: 'portrait', background_color: '#2b1d14', theme_color: '#e94f37', icons: [...] }, workbox: { globPatterns: ['**/*.{js,css,html,svg,png,woff,woff2}'] } })`.
- PNG icons: render `icon.svg` to PNG with a small Node script using `sharp` as a devDependency (`scripts/make-icons.mjs`), committed output.
- `iosHint.ts`: `showIosInstallHint(): void` — if iOS (`/iPhone|iPad/.test(navigator.userAgent)`) and `!(navigator as any).standalone` and not dismissed this session, show a DOM overlay: `ติดตั้งเกมลงหน้าจอ: แตะปุ่มแชร์ แล้วเลือก "เพิ่มไปยังหน้าจอหลัก"` and second line `ถ้าเล่นใน Safari เฉยๆ เซฟอาจหายได้`, button `เข้าใจแล้ว`.
- Pause: in `main.ts` listen to `visibilitychange`; when hidden, pause the active `Game` scene and mute; when visible, show a `แตะเพื่อเล่นต่อ` overlay in GameScene that resumes on tap (also re-calls `unlockAudio()`).

- [ ] **Step 1:** Implement.
- [ ] **Step 2:** `npm run build && npx vite preview --host`; in preview: Application → Manifest valid, service worker active; go offline (devtools) and reload → game still loads.
- [ ] **Step 3:** Mid-round, dispatch `visibilitychange` with hidden=true (via `javascript_tool` overriding `document.hidden`) → timer and patience stop; resume overlay appears.
- [ ] **Step 4:** Commit `feat: PWA, iOS install hint, pause on background`.

---

### Task 11: GitHub Pages deploy (Phase 1 release)

**Files:**
- Create: `.github/workflows/deploy.yml`, `README.md` (Thai: how to install on iPhone, how to run locally)

**Interfaces:**
- Workflow: on push to `main` and `workflow_dispatch`; Node 20; `npm ci && npm test && npm run build`; `actions/upload-pages-artifact@v3` with `dist`; `actions/deploy-pages@v4`; permissions `pages: write, id-token: write`.

- [ ] **Step 1:** Write workflow + README; commit `ci: deploy to GitHub Pages`.
- [ ] **Step 2:** **User action (ask, don't do):** create an empty GitHub repo named `restuarush`, set Settings → Pages → Source = GitHub Actions, and give the remote URL. Then `git remote add origin <url>`, `git branch -M main`, and push **only after the user confirms**.
- [ ] **Step 3:** After the Action succeeds, open `https://<user>.github.io/restuarush/` in the browser pane mobile viewport; play one round.
- [ ] **Step 4:** Tell the user to test on the iPhone: Safari → Share → Add to Home Screen → open from icon → full screen, sound works after tap, airplane mode still loads.

---

# Phase 2

### Task 12: Core — soda, pizza, ice cream, specials, endless

**Files:**
- Modify: `src/core/stations.ts`, `src/core/assembly.ts`, `src/core/round.ts`, `src/core/config.ts`
- Test: extend `tests/core/stations.test.ts`, `assembly.test.ts`, `round.test.ts`, `save.test.ts`

**Interfaces:**
- Produces:
  ```ts
  export interface Soda { phase: 'empty' | 'filling' | 'full'; t: number }
  export function sodaStart(s: Soda): boolean; export function sodaTake(s: Soda): boolean;
  export function sodaTick(s: Soda, dt: number, stats: KitchenStats): void;   // filling lasts sodaFillSec

  export interface PizzaPrep { hasBase: boolean; topping: PizzaTopping | null }
  export function prepAddBase(p): boolean; export function prepAddTopping(p, t: PizzaTopping): boolean; // only after base, only one
  export interface Oven { phase: 'empty' | 'baking' | 'done' | 'burnt'; t: number; topping: PizzaTopping | null }
  export function ovenInsert(o: Oven, p: PizzaPrep): boolean;  // needs base; clears prep
  export function ovenTake(o: Oven): OrderItem | null;         // pizza item from 'done'
  export function ovenTrash(o: Oven): boolean;                 // from 'burnt'
  export function ovenTick(o: Oven, dt: number, stats: KitchenStats): void; // bake ovenBakeSec → done → ovenBurnSec → burnt

  export interface IceCream { holding: boolean; holdT: number; cone: 0 | 1 | 2 | 3 }
  export function iceHoldStart(m): boolean;   // only when cone === 0
  export function iceHoldEnd(m): void;        // cone = min(3, 1 + floor(holdT / ICE_SCOOP_SEC)), ICE_SCOOP_SEC = 0.6
  export function iceTake(m): OrderItem | null; // {kind:'icecream', scoops: cone}, resets
  export function iceTick(m, dt): void;
  ```
- `RoundState` gains `soda`, `pizzaPrep`, `oven`, `icecream`; `slots` length = `stats.customerSlots`.
- `config.LEVEL_CAP = null` (endless).

- [ ] **Step 1: Write failing tests** — soda fills in 3s; prep topping before base → false; second topping → false; oven bake 6s → done, +6s → burnt; `ovenTake` on baking → null; ice cream hold 0.5s → 1 scoop, 1.3s → 3 scoops, 5s → 3 scoops; hold start while cone present → false; round with `counter` upgrade has 4 slots; `highestUnlockedLevel` with stars on level 10 is 11 (cap removed); at L30, 2000 seeded customers include all three types and `bigOrder` orders can have `maxItemsPerOrder + 1` items.
- [ ] **Step 2:** `npm test` → FAIL. **Step 3:** Implement. **Step 4:** `npm test` → pass.
- [ ] **Step 5:** Commit `feat(core): soda, pizza, ice cream, special customers, endless levels`.

---

### Task 13: Views — soda, pizza, ice cream, 4th slot, specials

**Files:**
- Create: `src/view/SodaView.ts`, `src/view/OvenView.ts`, `src/view/IceCreamView.ts`, Phase 2 SVGs
- Modify: `src/scenes/GameScene.ts`, `src/view/CustomerView.ts`, `src/scenes/LevelMapScene.ts`, `src/scenes/ResultScene.ts`

Interactions (in the zones reserved in Task 8):
- Soda: tap machine when empty → fill; drag full cup to customer.
- Pizza: tap dough → base on prep board; tap pepperoni/mushroom (optional, one); drag prep into oven; drag done pizza to customer; drag burnt pizza to trash.
- Ice cream: press-and-hold machine, cone grows a scoop each 0.6s; release; drag cone to customer; drag wrong cone to trash.
- Stations not yet unlocked for the current level are drawn as a dim locked silhouette with `ปลดล็อกด่าน {n}`.
- Customers: `impatient` wears a red tint/sweat icon; `bigOrder` is a larger sprite; impatient tip shows `x2` on payout.
- New-menu intro: when a level is the first to include a new item, show a one-time card before the round (`เมนูใหม่: พิซซ่า!` with a 1-line how-to), tap to start.

- [ ] **Step 1:** Implement views and wiring.
- [ ] **Step 2:** Play levels 7, 11, 16 and 20 in preview; each new station works end to end.
- [ ] **Step 3:** Viewport check at 375×667 and 430×932 with **all** stations unlocked and 4 customer slots — nothing clipped or overlapping, every tap target ≥ 88 px.
- [ ] **Step 4:** `npm test && npm run build` pass. Commit `feat: soda, pizza, ice cream stations and special customers`.

---

### Task 14: Balance pass + Phase 2 release

**Files:**
- Modify: `src/core/config.ts` only (and tests whose pinned values change, with reason in commit message)
- Create: `scripts/simulate.ts` (run with `npx vite-node scripts/simulate.ts`)

- [ ] **Step 1:** `simulate.ts` runs a greedy bot (perfect reactions with 0.6s per action) through levels 1–40 with the upgrade levels a player would plausibly own by then (buy cheapest visible upgrade after each round), prints per-level coins vs target.
- [ ] **Step 2:** Tune so the bot gets 3 stars on L1–3, ≥2 stars through L10, and fails to 1-star by about L30 without upgrades. Record final numbers in the commit.
- [ ] **Step 3:** `npm test && npm run build` pass; commit `balance: tune level curve`; push only after the user confirms in chat.
- [ ] **Step 4:** Verify the deployed site; tell the user how to get the update on the iPhone (close and reopen the home-screen app twice; the service worker auto-updates).
