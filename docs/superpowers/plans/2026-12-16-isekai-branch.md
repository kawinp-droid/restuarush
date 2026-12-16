# Isekai Branch Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add the fifth branch, "โรงเตี๊ยมต่างโลก" (`isekai`), where each of eight customers has a quirk of their own, with its own art, song, sounds and effects.

**Architecture:** The branch is data in `data.ts` like the other four, with a new gimmick kind `guests`. All eight quirks live in `src/core/branch/isekai/guests.ts`; the shared kitchen calls it on arrive, serve, timeout and tick, only when the gimmick is `guests`. The kitchen emits one new event type, and the scene turns it into sound and drawing.

**Tech Stack:** Phaser 3.90, TypeScript, Vite, Vitest, Python (Pillow) for cutting art, ZzFX plus Web Audio samples.

**Spec:** `docs/superpowers/specs/2026-12-16-isekai-branch-design.md` (approved). The isekai bosses have their own design and a later plan; levels 10/20/30/40 use the main-shop bosses here.

## Global Constraints

- Unlocks at main level 250, costs 300,000; food price ×2; upgrade cost scale 40.
- The other four branches must play exactly as before: same random draws, same results.
- Old saves open as they are; no database change. Seen cards go in the branch's `tips`.
- Critic, boss and practice customers have no quirk. Bosses are neither helped nor hurt by anyone's quirk.
- A quirk that takes patience from others never pushes them below 10% of their own maximum.
- Rules take effect at once; pictures follow. Effects never stop time, block taps, or cover order bubbles or buttons. No full-screen flash, no fast blinking, at most 80 particles alive.
- Sounds ≤1.5 s and ≤40 KB; the same sound not twice within 0.15 s; mute and suspend silence them; a missing file falls back to ZzFX. No Soundza key in the game, repo or chat.
- All player text in Thai and English (`src/i18nBranch.ts`). Original names only.
- Files keep their line endings: LF, except `scripts/cut-branches.py`, which is CRLF.
- Playwright: `--mute-audio`, abort `'**/*supabase.co/**'`, 844x390 at deviceScaleFactor 2, output in `screenshots/isekai/`.
- Work on `dev`. No push to main, no version bump: the owner has to say "เอาขึ้นได้" first.
- Commits end with the Co-Authored-By line for the model in use.

## Review Focus

1. Opening a practice guide from the pause menu mid-round: blessing, transformation, revival and wizard timers come back exactly as they were (Task 3).
2. The wizard changes their mind while the old dish is already plated: serving it is refused as a wrong dish, nothing is lost, and it still works for another customer (Task 3).
3. Levels 1–2 have two characters but more standing places: customers keep coming and a character repeats only when all of them are already in the shop (Task 3).
4. A save from before this branch, local or from the cloud: opens with the branch locked and nothing else changed (Task 2).
5. A sound file that is missing, or answered with an HTML page: the round plays on with the synth sound and no error (Task 7).

## Names used throughout

| Guest id | Picture key | From | Thai name | Quirk line on the card |
|---|---|---|---|---|
| `fighter` | `br_isekai_cust_1` (A row 1) | 1 | นักสู้ผมตั้ง | ใกล้หมดความอดทนจะแปลงร่าง จ่าย 1.5 เท่า แต่ใจร้อนขึ้น |
| `knight` | `br_isekai_cust_2` (A row 3) | 1 | อัศวินหม้อบุบ | รอได้นานมาก แต่ไม่ให้ทิป |
| `magical` | `br_isekai_cust_3` (B row 1) | 3 | สาวน้อยเวทมนตร์ตะกร้อ | เสิร์ฟไวๆ แล้วทุกคนในร้านใจเย็นลง |
| `swordsman` | `br_isekai_cust_4` (A row 2) | 6 | จอมดาบปิ่นโต | สั่ง 2 จานเสมอ จานที่สองเป็นของหวาน |
| `truck` | `br_isekai_cust_5` (B row 2) | 9 | หนุ่มรถบรรทุกส่งมา | หมดความอดทนครั้งแรกจะเกิดใหม่ตรงที่เดิม |
| `goddess` | `br_isekai_cust_6` (B row 4) | 12 | เทพธิดาส่งผิดคน | เสิร์ฟทัน คนถัดไปทิป 2 เท่า ไม่ทัน ร้องไห้จนทั้งร้านใจร้อน |
| `wizard` | `br_isekai_cust_7` (A row 4) | 15 | พ่อมดฝึกหัด | รอสักพักจะเสกเปลี่ยนเมนู 1 ครั้ง |
| `demon` | `br_isekai_cust_8` (B row 3) | 18 | จอมมารพาร์ตไทม์ | คนที่ยืนติดกันจะใจร้อนเร็วขึ้น |

Stations: `cauldron` หม้อแม่มด (batch), `dragon` เตาไฟมังกร (grill, 2 spots), `mimic` หีบมิมิก (oven, 2 spots), `potion` ตู้กดโพชั่น (fill).

| Raw (tray order) | Cooked part, station |
|---|---|
| `raw_noodles` | `noodles`, cauldron |
| `raw_meat` | `roast_meat`, dragon |
| `dragon_egg` | `fried_egg`, dragon |
| `raw_dough` | `bun`, mimic |
| `raw_bread` | `toast`, dragon |
| `rice` | itself, straight to the plate |

Sauces, in bin order: `curry_sauce`, `tomato_sauce`, `fish_cake`, `herb`, `honey_butter`, `sprinkles`, `jelly`.

| Dish | Parts | Thai name | Unlock |
|---|---|---|---|
| `red_potion` | `red_potion` (dispenser, `dishPic`) | โพชั่นแดง | 1 |
| `bone_meat` | roast_meat, herb | เนื้อติดกระดูก | 1 |
| `honey_toast` | toast, honey_butter | ขนมปังปิ้งเนยน้ำผึ้ง | 1 |
| `slime_bun` | bun, sprinkles | ขนมปังสไลม์ | 4 |
| `guild_ramen` | noodles, fish_cake, fried_egg, herb | ราเมนกิลด์ | 7 |
| `blue_potion` | `blue_potion` (dispenser, `dishPic`) | โพชั่นน้ำเงิน | 10 |
| `slime_jelly` | jelly, sprinkles | เยลลี่สไลม์ | 13 |
| `hero_curry` | rice, curry_sauce, roast_meat | ข้าวแกงผู้กล้า | 16 |
| `dragon_omurice` | rice, fried_egg, tomato_sauce | ข้าวห่อไข่มังกร | 19 |

If an id is already used by another branch for different words, prefix it `isk_` everywhere, art keys included.

---

### Task 1: Cut the art

**Files:**
- Modify: `scripts/cut-branches.py` (new function `isekai()`, called from main beside `ice()`/`extra()`/`rides()`)
- Generated: `src/rasterArt.json` and the pictures it lists
- Test: `tests/view/isekaiArt.test.ts`

**Interfaces:**
- Produces raster keys: `br_isekai_bg`; `br_isekai_cust_<1-8>_<happy|wait1|wait2|angry>`; `br_isekai_dish_<dish>`; `br_isekai_raw_<raw>` for the first five raws; `br_isekai_part_<cooked part>`, `br_isekai_part_rice`, `br_isekai_part_<sauce>`; `br_isekai_tray_<0-5>`; `br_isekai_bin_<sauce>`; `br_isekai_machine_<station>`; `cut_ext_isekai`, `cut_arrive_isekai`.

- [ ] **Step 1: Write the failing test.** List every key above explicitly and assert each exists in `rasterArt.json`. Also assert that the four moods of each customer have the same `w` and `h`, so nobody jumps when their mood changes.
- [ ] **Step 2: Run** `npx vitest run tests/view/isekaiArt.test.ts`. Expected: FAIL, keys missing.
- [ ] **Step 3: Write `isekai()`** with the existing helpers (`cells`, `people`, `panels`, `save`, `save_bg`, `cut.key_out`). Sheets are `art-src/branches/branch_isekai/isekai-{A..I}.jpg`; grid order is in `docs/art-request-19-isekai.md`. Columns of A/B are happy, wait1, wait2, angry.
- [ ] **Step 4: Clean two faults from the spec.** Remove green spill from the cauldron steam, dispenser glass, tray shadows and whisk: where green exceeds both other channels, lower it to the larger of them, but leave the herb, the slime jelly and the cauldron's own brew alone. Remove the grid lines under customers' feet.
- [ ] **Step 5: Run the script and the test.** Expected: PASS, and `git diff --stat` shows no other branch's pictures changed.
- [ ] **Step 6: Look at the result.** Build one contact sheet on a magenta background in `screenshots/isekai/cut.png`. Expected: no green edges, no lines under feet, nothing cropped.
- [ ] **Step 7: Commit** `feat: cut the isekai branch art`.

### Task 2: The branch as data, playable without quirks

**Files:**
- Modify: `src/core/branch/{data,levels,gimmicks,songs,upgrades}.ts`, `src/core/contest/cutscenes.ts`, `src/i18nBranch.ts`, `src/view/{branchLayout,branchArtKeys,branchArt}.ts`, `src/scenes/{BranchScene,BranchListScene}.ts` (`FLOOR_TINT`, `TINT`)
- Test: create `tests/core/branch/unchanged.test.ts`; modify `tests/core/branch/{data,progress,songs}.test.ts`, `tests/view/{branchArt,branchLayout}.test.ts`

**Interfaces:**
- Consumes: the raster keys of Task 1.
- Produces: `BranchId` includes `'isekai'` (last in `BRANCH_IDS`); `Gimmick` includes `'guests'`; `GimmickState` includes `{ kind: 'guests'; blessed: boolean; due: string[] }`, created as `{ kind: 'guests', blessed: false, due: [] }`; `BRANCHES.isekai.customers` holds the eight picture keys in table order.

- [ ] **Step 1: Pin today's behaviour before touching anything.** In `unchanged.test.ts`, for `beach`, `rooftop`, `kyoto`, `amphawa`, levels 1, 8, 10, 25, 60 and seeds 1–3, snapshot `playBranchLikeAHuman(b, level, seed, 1.2)` (`toMatchSnapshot`). Name the four branches literally, not through `BRANCH_IDS`. Run it, expect PASS, and commit the snapshot by itself: `test: pin how the four branches play`.
- [ ] **Step 2: Write the failing tests.**

```ts
// data.test.ts: add [250, 300000] to the gate/price list, isekai: 2 to BRANCH_PRICE_MULT, 'guests' to the gimmick list
expect(d.customers).toHaveLength(b === 'isekai' ? 8 : 4);
it('isekai unlocks its dishes at the levels in the design', () => {
  const at = (id: string) => Array.from({ length: 30 }, (_, i) => i + 1).find((l) => branchLevelSpec('isekai', l).menu.includes(id));
  expect(BRANCHES.isekai.unlockOrder.map(at)).toEqual([1, 1, 1, 4, 7, 10, 13, 16, 19]);
});
expect(itemArt('isekai', 'raw_meat')).toBe('br_isekai_raw_raw_meat');
expect(itemArt('isekai', 'rice')).toBe('br_isekai_part_rice');
// progress.test.ts: both branchListOrder lists gain 'isekai' at the end; an old save (Review Focus 4):
it('a save from before isekai opens with it locked and the rest unchanged', () => { /* drop branches.isekai from a full save, load it through the normal loader */ });
```

  In the last test assert `branches.isekai` equals a fresh branch entry and the other four entries deep-equal the originals. Run it through both the local loader and the cloud-save loader.
- [ ] **Step 3: Run** `npx vitest run tests/core/branch tests/view tests/i18n.test.ts`. Expected: FAIL in the isekai cases only.
- [ ] **Step 4: Add the branch** from the Names tables, with `custs` taking a count (default 4). `quick` dishes: both potions and `slime_jelly`. `hot`: `guild_ramen`, `hero_curry`. `work` follows the convention of Amphawa's dishes with the same number of parts. `itemArt` uses `br_<b>_raw_<item>` for isekai's first five raws and `br_isekai_part_rice` for rice; other branches keep the tray picture.
- [ ] **Step 5: Fill the per-branch records.** `BRANCH_START_EQUIV` 44, `BRANCH_TARGET_MULT` 1.5, `BRANCH_PAY_MULT` 1, `BRANCH_SPAWN_MULT` 1 (Task 4 tunes these four); `BRANCH_COST_SCALE` 40; `STATION_PICS` 0 with the `branchArt.test.ts` station-sheet check skipped when it is 0; `STANDS`, `FLOOR_TINT`, `TINT`; `'isekai'` in `BRANCH_SONG_FILES` (the mp3 is already in `public/audio/`).
- [ ] **Step 6: Wire the opening.** For isekai, `branchOpening` shows `cut_ext_isekai` then `cut_arrive_isekai` with no figures in front, then the usual customers and gimmick shots. Text (write the English to match):
  - `branch.cut.ext.isekai`: วันธรรมดาๆ วันหนึ่ง... รถบรรทุกคันนั้นมาจากไหน!
  - `branch.cut.arrive.isekai`: ตื่นมาอีกที ก็อยู่ต่างโลกพร้อมโรงเตี๊ยมหนึ่งหลัง
  - `branch.cut.gimmick.isekai`: ลูกค้าที่นี่นิสัยแปลกทุกคน จำให้ได้ว่าใครเป็นใคร!
  - `branch.name.isekai`: โรงเตี๊ยมต่างโลก
  - `branch.gimmick.guests`: ลูกค้าแต่ละคนมีนิสัยพิเศษ ค่อยๆ ทยอยมาให้รู้จัก
- [ ] **Step 7: Run** `npx tsc --noEmit` and `npm test`. Expected: both clean, `unchanged.test.ts` included. Isekai may fail `balance.test.ts` here: if so, leave isekai out of its `describe.each` until Task 4.
- [ ] **Step 8: Commit** `feat: isekai branch data, song and opening`.

### Task 3: The eight quirks

**Files:**
- Create: `src/core/branch/isekai/guests.ts`
- Modify: `src/core/branch/kitchen.ts` (`Order`, `KitchenEvent`, `payout`, `serveDish`, `newOrder`, `tickKitchen`), `src/core/branch/gimmicks.ts` (`createGimmick` fills `due`)
- Test: `tests/core/branch/guests.test.ts`

**Interfaces:**
- Consumes: `GimmickState` kind `guests` and the customer keys from Task 2.
- Produces in `kitchen.ts`:

```ts
// Order gains one optional field; a customer without it has no quirk
guest?: { id: GuestId; powered?: boolean; revived?: boolean; warned?: boolean; changed?: boolean };
// KitchenEvent gains
| { type: 'guest'; what: GuestMoment; orderId: number }
```

- Produces in `guests.ts`:

```ts
export type GuestId = 'fighter' | 'knight' | 'magical' | 'swordsman' | 'truck' | 'goddess' | 'wizard' | 'demon';
export type GuestMoment = 'power' | 'boost' | 'slash' | 'revive' | 'bless' | 'curse' | 'wandSoon' | 'wand';
export const GUESTS: readonly { id: GuestId; who: string; from: number }[];
export const guestsAt: (level: number) => GuestId[];
export function pickGuest(k: Kitchen): GuestId;
export function guestDishes(k: Kitchen, id: GuestId, dishes: string[]): string[];
export const guestPatience: (id: GuestId) => number;              // 1.6 for the knight, else 1
export function guestPay(k: Kitchen, o: Order): { pay: number; tip: number };  // spends the blessing
export function guestServed(k: Kitchen, o: Order, full: boolean): KitchenEvent[];
export function guestTimeout(k: Kitchen, o: Order): { stays: boolean; events: KitchenEvent[] };
export function guestTick(k: Kitchen, dt: number): KitchenEvent[];
export const FLOOR = 0.1;
```

Rules the tests and signatures leave open:
- `newOrder` picks a guest only when the gimmick is `guests`, `kind` is `normal` and no `dishes` were passed (that is how practice calls it). Other branches run the old line untouched.
- `pickGuest` takes from `due` first (those whose `from` is this level, in table order), then an equal chance among guests not in the shop, or among all of them when everyone is in.
- `guestTick` runs before the normal patience loop and takes only the *extra*: fighter after transforming 0.5·dt, each demon neighbour 0.25·dt. Two demons cannot meet, since duplicates are off by then.
- The wizard warns 1.5 s before 25% of the patience is used up, changes at 25%, gets a dish different from the old one (`dishes` and `all` both replaced), and refills to `patienceMax`.
- `pay` multiplies the whole payment and `tip` only the tip. The blessing waits past a knight, who gives no tip, and past bosses.

- [ ] **Step 1: Write the failing tests**, one `it` per line, building the kitchen with `createKitchen(branchLevelSpec('isekai', level), defaultBranchStats(), seed)` and a local helper `put(k, guestId, spot, dishes)`:
  - fighter: at 36% nothing; just under 35% one `power` event, only once; after that 1 s costs 1.5 s; pays 1.5× the same order from a plain customer at the same fraction
  - knight: `patienceMax` is 1.6× a plain customer's; payment equals the base with no tip
  - magical: served in full at 51% → others +15% of their own max, capped at max; at 50% nothing
  - swordsman: 200 arrivals on level 6 all have 2 dishes, the second one of `honey_toast`, `slime_bun`, `slime_jelly`, and always on the menu; first dish served → `slash`
  - truck: first timeout → same spot, patience 50%, combo and `lost` unchanged, `revive`; second → `left`, `lost` +1
  - goddess in time: `bless`, next customer's tip is 2× and the one after is normal; a knight in between does not use it up
  - goddess timeout: `curse`, others lose 15% of max; one at 20% stops at 10%; one at 5% stays at 5%
  - wizard: always 1 dish, also from level 8 on; `wandSoon` 1.5 s before `wand`; new dish, full patience, only once; served before → no `wand`
  - demon: only neighbours (spot ±1) lose 1.25 s per second; below 10% they lose 1 s; a knight neighbour keeps the 1.6× max
  - critic and boss: no `guest`; `boost`, `curse` and demon leave the boss alone but do touch the critic
  - each guest's unlock level has them as the first normal customer, and level 1 has fighter then knight; nobody appears before their level
- [ ] **Step 2: Add the Review Focus tests.**

```ts
it('a practice guide mid-round leaves every quirk as it was', () => { /* blessed, powered fighter, warned wizard; snapshot, practiceOrder + practiceTick 10 s, restore */ });
it('the old dish of a wizard who changed is refused, kept, and good for someone else', () => {});
it('level 1 keeps filling the shop with two characters', () => {});
it('a truck boy who times out on the last tick is not lost', () => {});
```

  For the first, use the same snapshot/restore the scene uses; if it is private to `BranchScene.ts`, move it to `src/core/branch/guide.ts` as `snapKitchen(k): KitchenSnap` and `restoreKitchen(k, s: KitchenSnap): void`. Assert `gimmick` and `orders` deep-equal. For the second, assert the plate still holds the dish and a second customer can be served it. For the third, assert orders reach the level's normal crowd and no duplicate appears while a character is absent.
- [ ] **Step 3: Run** `npx vitest run tests/core/branch/guests.test.ts`. Expected: FAIL.
- [ ] **Step 4: Implement** `guests.ts` and the kitchen hooks. `payout` gains a last parameter `q = { pay: 1, tip: 1 }`.
- [ ] **Step 5: Run** `npx vitest run tests/core/branch`. Expected: PASS, with `unchanged.test.ts` needing no snapshot update.
- [ ] **Step 6: Commit** `feat: the eight isekai customers and their quirks`.

### Task 4: Balance to level 290

**Files:**
- Modify: `src/core/branch/levels.ts` (the four isekai values only), `tests/core/branch/balance.test.ts`
- Modify if needed: `tests/core/branch/branchHuman.ts`

- [ ] **Step 1: Write the test.** Isekai joins the shared `describe.each` again, and gets its own block over levels 1, 3, 6, 9, 12, 15, 18, 25, 40, 60, 90, 120, 160, 200, 250, 290 with the file's `SEEDS`: mean stars ≥2 at speed 1.5, ≥1 at 1.2, and ≥1.6 at 1.0.
- [ ] **Step 2: Run** `npx vitest run tests/core/branch/balance.test.ts` and note the mean per level and speed.
- [ ] **Step 3: Tune** `BRANCH_TARGET_MULT` first, then `BRANCH_SPAWN_MULT`, then `BRANCH_PAY_MULT`, until it passes. Don't change quirk numbers: they are the owner's. Change the bot only where it does something no person would, and say so in the commit. If speed 1.5 averages above 2.9 at every level, raise the target; it is too easy.
- [ ] **Step 4: Run** `npm test`. Expected: all green.
- [ ] **Step 5: Commit** `balance: isekai up to level 290`, with the final table in the message.

### Task 5: Branch list and first look

**Files:**
- Modify: `src/scenes/BranchListScene.ts`, `src/view/branchLayout.ts` (only if pieces overlap)
- Test: `tests/view/branchLayout.test.ts`
- Create: `.superpowers/isekai-shots.mjs`

- [ ] **Step 1: Write the failing test.** Move the card placing into `branchLayout.ts` as `listCards(n: number): { x: number; w: number }[]`. Assert that for 5 the cards stay inside the 1280 design width with ≥12 between them, and that for 4 they match today's `W/2 + (i-1.5)*306`, width 290.
- [ ] **Step 2: Run it**, expect FAIL; implement; expect PASS.
- [ ] **Step 3: Use it in the scene.** Five cards in one row. If the gimmick text would need a size below 16 to fit, keep 290-wide cards and let the row drag left and right instead.
- [ ] **Step 4: Write the screenshot script** and shoot the branch list, every opening shot, and a full kitchen at levels 1 and 19. Expected: readable text, machines and 7 sauce bins not overlapping, tap targets as large as in Amphawa.
- [ ] **Step 5: Commit** `feat: five branches on the list`, and send the owner these screenshots.

### Task 6: Getting to know the customers

**Files:**
- Modify: `src/scenes/BranchScene.ts` (`showTips`, `drawOrder`, `pause`), `src/i18nBranch.ts`
- Create: `src/view/guestIcons.ts`
- Test: `tests/core/branch/guests.test.ts`, `tests/i18n.test.ts`

**Interfaces:**
- Produces: `guestCards(level: number, tips: readonly string[]): GuestId[]` in `guests.ts` (guests already unlocked, not yet introduced); tip id `guest:<id>`; text keys `branch.guest.<id>` and `branch.quirk.<id>`; `drawGuestIcon(scene: Phaser.Scene, x: number, y: number, id: GuestId, size: number): Phaser.GameObjects.Container`.

- [ ] **Step 1: Write the failing tests.** `guestCards(1, [])` is `['fighter', 'knight']`; `guestCards(1, ['guest:fighter'])` is `['knight']`; `guestCards(18, <first seven seen>)` is `['demon']`. Every guest has both texts in both languages.
- [ ] **Step 2: Run**, expect FAIL; implement `guestCards` and the texts from the Names table; expect PASS.
- [ ] **Step 3: Add the cards to `showTips`,** after the gimmick and station tips: the customer's happy picture, name, quirk line, button "เข้าใจแล้ว". `seeBranchTip` marks them. The clock has not started yet at this point, so nothing else is needed.
- [ ] **Step 4: Draw the icons with code:** fighter flame, knight hourglass, magical heart, swordsman two plates, truck circular arrow, goddess halo, wizard wand, demon horns. One icon beside the order bubble, not over it.
- [ ] **Step 5: List met customers on the pause screen** (icon, name, quirk line) as a second page of the recipe side, isekai only.
- [ ] **Step 6: Run** `npx tsc --noEmit && npm test`, then shoot a card, the icons in a full shop, and the pause list with all eight. Expected: readable at 844x390, buttons not covered.
- [ ] **Step 7: Commit** `feat: introduce the isekai customers`.

### Task 7: Sounds

**Files:**
- Create: `src/audioSamples.ts`
- Modify: `src/audio.ts`, `src/scenes/BranchScene.ts` (`create`, `handle`, `loadSlot`)
- Test: `tests/audioSamples.test.ts`

**Interfaces:**
- Produces:

```ts
export const ISEKAI_SFX = ['powerup','clank','sparkle','slash','truck','bless','curse','wand','dark','bubble','flame','chomp','potion'] as const;
export type IsekaiSfx = (typeof ISEKAI_SFX)[number];
export interface SampleDeps {
  fetch(url: string): Promise<ArrayBuffer | null>;
  decode(data: ArrayBuffer): Promise<AudioBuffer>;
  start(buffer: AudioBuffer): void;
  synth(name: IsekaiSfx): void;
  now(): number;
  muted(): boolean;
}
export function createSampler(deps: SampleDeps): { load(): Promise<void>; play(name: IsekaiSfx): 'sample' | 'synth' | 'skip' };
// audio.ts
export function loadIsekaiSounds(): Promise<void>;
export function isekaiSfx(name: IsekaiSfx): void;
```

- [ ] **Step 1: Write the failing tests:** loaded → `'sample'`; fetch gives null, fetch rejects, or decode rejects (an HTML page) → `load()` still resolves and `play` gives `'synth'`; muted → `'skip'` with neither `start` nor `synth` called; the same name again at 0.14 s → `'skip'`, at 0.15 s plays; two different names at once both play.
- [ ] **Step 2: Run**, expect FAIL; implement; expect PASS. Files are `audio/sfx-isekai-<name>.mp3` under Vite's base URL. Samples play through ZzFX's own `audioContext`, so `suspendAudio` covers them, at a gain below the alert sounds. Give all 13 a ZzFX version in `SOUNDS`.
- [ ] **Step 3: Wire them up.** `loadIsekaiSounds()` only when this branch's scene is created. Moments: power→powerup, boost→sparkle, slash→slash, revive→truck, bless→bless, curse→curse, wandSoon and wand→wand; a knight or demon arriving→clank, dark; cauldron ready→bubble, dragon started→flame, mimic loaded→chomp, dispenser tapped→potion (in place of the usual sound, not on top of it).
- [ ] **Step 4: Run** `npx tsc --noEmit && npm test`, then play one round in the browser with no sound files present. Expected: no console errors.
- [ ] **Step 5: Commit** `feat: isekai sounds, synth until the files arrive`.

The real files wait for the owner's Soundza sign-in. When they arrive: 13 mp3s in `public/audio/` within the size limits, plus `public/audio/SOUNDZA-LICENSE.txt`. No code changes. This has to happen before release.

### Task 8: Effects

**Files:**
- Create: `src/view/isekaiFx.ts`
- Modify: `src/scenes/BranchScene.ts` (`handle`, `drawOrder`, `moodKey`, `leave`, shutdown)
- Test: `tests/view/isekaiFx.test.ts`

**Interfaces:**
- Consumes: `GuestMoment` events (Task 3).
- Produces:

```ts
export const MAX_PARTICLES = 80;
export function createBudget(max?: number): { take(n: number): number; give(n: number): void };
export class IsekaiFx {
  constructor(scene: Phaser.Scene);
  moment(what: GuestMoment, at: { x: number; y: number }, others: { x: number; y: number }[]): void;
  aura(orderId: number, kind: 'fire' | 'mist', at: { x: number; y: number }): void;  // stays until clear
  clear(orderId: number): void;
  machine(station: string, at: { x: number; y: number }): void;
  destroy(): void;
}
```

- [ ] **Step 1: Write the failing test** for the budget: `take(50)` gives 50, then `take(50)` gives 30, then `take(1)` gives 0, and after `give(50)`, `take(50)` gives 50. Run it, expect FAIL; implement; expect PASS.
- [ ] **Step 2: Draw the moments** exactly as in the spec's VFX table, with these lengths: power 0.8 s, boost 0.7, slash 0.4, revive 1.0, bless and curse 0.7, wandSoon 1.5, wand 0.4, machines 0.3–0.5. The white flash covers the fighter's body only.
- [ ] **Step 3: Tie pictures to state, not to the event.** `moodKey` returns the fighter's `angry` picture while `guest.powered`; the fire aura and the demon's mist are drawn from the orders present, so they are right again after a pause or practice guide. `leave` and scene shutdown clear everything.
- [ ] **Step 4: Check in the browser.** Shoot each of the eight moments mid-effect, and one shop with fighter, demon and wizard active together. Expected: bubbles and buttons uncovered, taps still land during effects, no objects left after leaving the scene (compare `scene.children.length` over two rounds).
- [ ] **Step 5: Run** `npx tsc --noEmit && npm test`, then commit `feat: isekai effects`.

### Task 9: Whole-branch check

**Files:**
- Modify: `docs/claude/project-notes.md`

- [ ] **Step 1: Run** `npx tsc --noEmit`, `npm test` and `npm run build`. Expected: all clean, `unchanged.test.ts` still on its first snapshot.
- [ ] **Step 2: Play it through in the browser** from an old save: buy the branch, watch the opening, finish level 1, then jump to levels 10 (placeholder boss), 18 and 200. Play one muted round and confirm neither samples nor synth start. Open one other branch and confirm it looks as before.
- [ ] **Step 3: Shoot the final set:** branch list, opening, full kitchen, intro card, the eight quirks, and the transformation as 4 frames in one picture.
- [ ] **Step 4: Add an isekai section to the project notes:** the decisions, the final balance values, and what is left (bosses, sound files).
- [ ] **Step 5: Commit** `docs: isekai branch notes` and send the owner the pictures. Don't deploy. Ask again whether the branch ships with its bosses as one version, as the spec recommends.
