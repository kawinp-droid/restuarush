# Restuarush รอบ 2 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add the open-shop (endless) mode, shop name + ranking page, five extra-station upgrades, a clearer timer with countdowns, and original chiptune music.

**Architecture:** Pure rules stay in `src/core` (unit tested); scenes/views render. Stations that can be doubled become arrays in `RoundState`. Endless reuses the round engine with its own spec and length. Ranking talks to Supabase only through `src/net/ranking.ts`, which no-ops when unconfigured or offline. Music is a Web Audio step sequencer in `src/music.ts`.

**Tech Stack:** Phaser 3.90, TypeScript 5.9, Vite 5, Vitest 2, `@supabase/supabase-js` v2 (new dependency).

**Spec:** `docs/superpowers/specs/2026-12-05-modes-ranking-design.md`

## Global Constraints

- Canvas 1280×720 landscape; check every screen in the browser at 844×390.
- Art, names and music are original; nothing copied from MLBB or any other game.
- The game must work fully offline; ranking failures are silent during play.
- An existing save (version 1) must load with coins, upgrades, stars and muted intact.
- Tap targets ≥ ~88 game px.
- Thai UI text. Keep each file's existing line endings (CRLF vs LF, see `git ls-files --eol`).
- Commit on `dev`; deploying = fast-forward `main` to `dev` and push (user approved deploys of finished work).

## Review Focus

1. A version-1 save from the live game (`{"version":1,"coins":1214,"upgrades":{"grillSlots":2,...},"stars":{...},"muted":true}`) → loads as v2 with all values kept; `grillSlots: 2` still means 4 grill slots. (Task 3 test)
2. Ranking with no network, or Supabase not configured → no throw, no UI error, `syncPending` stays true. (Task 6 test)
3. Pausing / backgrounding during the 3-2-1 countdown → round time does not move; countdown restarts on resume. (Task 1, browser check)
4. Endless difficulty never exceeds the highest unlocked Challenge level, even after 100 rounds. (Task 4 test)
5. Plate selection with two plates: tapping an ingredient goes to the selected plate; serving it does not leave the selection pointing at a missing plate. (Task 2 test)

---

### Task 1: Timer bar and countdowns

**Files:** Modify `src/scenes/GameScene.ts`, `src/audio.ts`

- [ ] Add sfx `tick` (short high blip) and `go` (rising two-note) to `SOUNDS` in `src/audio.ts`.
- [ ] HUD: timer text 44px bold; a 6px time bar across the full width directly under the HUD (y = HUD_H + 4) that shrinks with `timeLeft / roundSeconds`; colour lettuce → mustard (≤ 20 s) → tomato (≤ 10 s).
- [ ] Countdown: new private state `countdown: number | null`. `startCountdown()` shows 3, 2, 1 then "เปิดร้าน!" (text 140px centre, pop tween, 1 s each, `tick` per number, `go` at the end) and sets `paused` until done. Called at end of `create()` unless the intro card is up; the intro's "เริ่มเลย!" calls it instead of unpausing. `pause()` during countdown cancels it; `resume()` restarts it.
- [ ] Last seconds: ≤ 10 s timer red (`TXT.bad`) + pop + `tick` each second; ≤ 3 s a 220px number at 35% alpha centre screen (depth below drag items, not interactive), fading each second.
- [ ] Verify: `npx tsc --noEmit -p .`, `npx vitest run` green; browser at 844×390: countdown shows, timer frozen during it, pause during countdown then resume restarts it.
- [ ] Commit `feat: bigger timer, time bar and 3-2-1 countdowns`.

### Task 2: Extra-station upgrades and plate selection (core)

**Files:** Modify `src/core/types.ts`, `src/core/config.ts`, `src/core/upgrades.ts`, `src/core/round.ts`, `tests/core/upgrades.test.ts`, `tests/core/round.test.ts`

**Interfaces — Produces:**
- `KitchenStats` gains `plates: number; sodaCups: number; ovens: number; iceMachines: number; openSec: number` (base 1,1,1,1,30).
- `UpgradeId` gains `'plate2' | 'soda2' | 'oven2' | 'ice2' | 'openHours'`.
- `RoundState`: `plate` → `plates: Plate[]`, new `activePlate: number`; `soda` → `sodas: Soda[]`; `oven` → `ovens: Oven[]`; `icecream` → `ices: IceCream[]`; new `roundSec: number`; new `scored: boolean`.
- `createRound(level: number, stats: KitchenStats, seed: number, opts?: { spec?: LevelSpec; seconds?: number; scored?: boolean }): RoundState` — defaults: `getLevelSpec(level)`, `ROUND_SECONDS`, `true`.
- `tick` 'end' event: `stars` is `0` when `!scored`.
- `selectPlate(s: RoundState, i: number): boolean` (false if out of range).

- [ ] Tests first (`upgrades.test.ts`):
  - `grillSlots` maxLevel 4 → `kitchenStats({grillSlots:4}).grillSlots === 6`; `upgradeCost` of grillSlots at level 2 equals `round5(150*1.6**2)`.
  - `kitchenStats({plate2:1, soda2:1, oven2:1, ice2:1})` → plates/sodaCups/ovens/iceMachines all 2.
  - `kitchenStats({openHours:3}).openSec === 60`; base `openSec === 30`.
  - `isUpgradeVisible` of `oven2` false at level 10, true at 11; `ice2` needs 16; `soda2` needs 7; `plate2`, `openHours` always.
  - base costs: plate2 250, soda2 200, oven2 300, ice2 300, openHours 150 (maxLevel 3).
- [ ] Tests first (`round.test.ts`): `createRound(1, {...baseStats, plates:2, sodaCups:2, ovens:2, iceMachines:2}, 1)` has arrays of length 2, `activePlate 0`; `selectPlate(s,1)` true, `selectPlate(s,2)` false; `createRound(1, stats, 1, {seconds:30, scored:false})` ends after 30 s with `stars 0` even if coins exceed target. Update existing tests for renamed fields.
- [ ] Run `npx vitest run tests/core` → new tests fail.
- [ ] Implement; `tick` iterates every soda/oven/ice. Descriptions: plate2 'จานใบที่ 2' / 'ประกอบเบอร์เกอร์ได้ 2 จาน'; soda2 'ตู้น้ำหัวที่ 2' / 'กดน้ำได้ 2 แก้ว'; oven2 'เตาอบใบที่ 2' / 'อบพิซซ่าได้ 2 ถาด'; ice2 'ไอศกรีมช่องที่ 2' / 'ทำได้ 2 โคน'; openHours 'ขยายเวลาเปิดร้าน' / 'โหมดเปิดร้าน +10 วิ'.
- [ ] Fix compile errors in `GameScene`/views minimally (index `[0]`) so the app still runs; full multi-station UI is Task 3.
- [ ] `npx vitest run` green, `tsc` clean. Commit `feat(core): extra-station upgrades and open-hours`.

### Task 3: Kitchen layout for doubled stations

**Files:** Modify `src/view/layout.ts`, `GrillView.ts`, `AssemblyView.ts`, `SodaView.ts`, `IceCreamView.ts`, `OvenView.ts`, `src/scenes/GameScene.ts`, `src/scenes/ShopScene.ts` (icons for new upgrades)

**Interfaces — Consumes:** Task 2 arrays, `selectPlate`.

- [ ] Layout (one fixed layout; decided positions, tune ±20 px in browser):
  - Grill 3 cols × 2 rows on the right: `GRILL = { x0: 1036, y0: 400, step: 96, cell: 90, cols: 3 }` (slot i at col i%3, row ⌊i/3⌋).
  - Ovens stacked: `OVENS = [{x:928,y:404},{x:928,y:536}]`, each fit 116×112; drop target per oven `oven0`, `oven1`.
  - Pizza prep `{x:808, y:470}` radius 60.
  - Plates `PLATES = [{x:510,y:500},{x:676,y:500}]`, plate fit 160×64, burger width 110.
  - Soda cups `[{x:322,y:540},{x:382,y:540}]`; cones `[{x:56,y:540},{x:112,y:540}]` (second unit only when owned).
  - Bottom tile row and HUD unchanged.
- [ ] Unowned second units (and grill slots beyond `stats.grillSlots`) draw as a dim rounded outline with a small lock — no interaction.
- [ ] Plate selection: tapping/dragging a plate selects it (lettuce-coloured outline on the selected plate when 2 plates); `onTapPart` and grill "take patty" use `plates[activePlate]`; if that plate already has a patty and the other is empty of patty, the patty goes to the other plate.
- [ ] Pizza prep drop on either oven target inserts into that oven; each oven's pizza drags independently.
- [ ] Shop icons: plate2 `plate`, soda2 `soda_cup`, oven2 `oven`, ice2 `cone_2`, openHours `coin`.
- [ ] Browser at 844×390 with a save holding every upgrade at max and level 40: nothing overlaps, everything tappable; repeat with no upgrades.
- [ ] `tsc`, tests green. Commit `feat: kitchen layout for doubled stations`.

### Task 4: Open-shop (endless) mode

**Files:** Create `src/core/endless.ts`, `tests/core/endless.test.ts`; Modify `src/core/save.ts`, `tests/core/save.test.ts`, `src/scenes/GameScene.ts`, `ResultScene.ts`, `MenuScene.ts`

**Interfaces — Produces:**
- `endlessSpec(roundsPlayed: number, highestUnlocked: number): LevelSpec` — `getLevelSpec(min(highestUnlocked, 1 + floor(roundsPlayed/3)))` with `menu` from `getLevelSpec(highestUnlocked).menu` and `targetCoins: 0`.
- `SaveData` v2 (`version: 2`) adds `shopName: string | null`, `musicMuted: boolean`, `endless: { rounds: number; totalEarned: number; bestRound: number }`, `syncPending: boolean`. `loadSave` accepts v1 and v2.
- `recordEndless(save: SaveData, coins: number): SaveData` — coins += c, rounds += 1, totalEarned += c, bestRound = max.
- `GameData = { mode: 'challenge'; level: number } | { mode: 'endless' }`; `ResultData` gains `mode`.

- [ ] Tests first: `endlessSpec(0, 20).level === 1` with menu of level 20; `endlessSpec(9, 20).level === 4`; `endlessSpec(100, 7).level === 7`; targetCoins 0. Save: the Review Focus #1 v1 object loads with every value, `version 2`, `endless` zeros, `shopName null`, `musicMuted false`, `syncPending false`; v2 round-trips; garbage fields fall back to defaults; `recordEndless` updates the four numbers and never lowers totalEarned.
- [ ] Run → fail; implement; run → pass.
- [ ] GameScene endless: round from `endlessSpec(save.endless.rounds, highestUnlockedLevel(save))`, `seconds: stats.openSec`, `scored: false`; HUD shows `รอบ ${rounds+1}` and no target; finish saves `recordEndless` (+ `syncPending: true`) and goes to Result with `mode:'endless'`; pause "ออก" goes to Menu; no intro cards.
- [ ] Result endless: title "ปิดร้าน!", coins this round, "สถิติดีสุด", "รายได้รวม"; buttons "เปิดอีกรอบ" / "อัปเกรด" / "เมนู". Challenge result also sets `syncPending: true`.
- [ ] Menu: buttons Challenge (→ LevelMap), เปิดร้าน (→ Game endless), อัปเกรด, Ranking; two small toggles เสียง / เพลง. Challenge GameData callers updated to `{mode:'challenge', level}`.
- [ ] Browser: play one endless round end to end; coins and totals update; challenge still works.
- [ ] Commit `feat: open-shop endless mode and save v2`.

### Task 5: Shop name

**Files:** Create `src/install/nameDialog.ts`; Modify `src/core/save.ts` (+test), `BootScene.ts` / `MenuScene.ts`, `index.html` (dialog CSS)

**Interfaces — Produces:** `cleanShopName(raw: string): string | null` (trim, collapse spaces, max 16 chars by `Array.from` length, empty → null); `randomShopName(rand: () => number): string` → `ร้านเบอร์เกอร์ #` + 4 digits; `askShopName(current: string | null): Promise<string>` (DOM dialog over the canvas: input, "ตกลง", "ข้าม"; resolves cleaned name or random name on skip).

- [ ] Tests: `cleanShopName('  ร้าน   ของฉัน ') === 'ร้าน ของฉัน'`; 20 Thai chars → 16; `'   '` → null; `randomShopName(() => 0.5)` matches `/^ร้านเบอร์เกอร์ #\d{4}$/`.
- [ ] First Menu visit with `shopName === null` opens the dialog; result saved with `syncPending: true`. Menu top-left shows shop name.
- [ ] Dialog uses the Kanit font and night palette; works with the iOS keyboard (input font-size ≥ 16px to avoid zoom).
- [ ] Commit `feat: shop name`.

### Task 6: Ranking (client + SQL)

**Files:** Create `supabase/schema.sql`, `src/net/rankingRows.ts` (pure), `tests/net/rankingRows.test.ts`, `src/net/ranking.ts`, `src/scenes/RankingScene.ts`; Modify `src/main.ts` (scene list), `MenuScene.ts`, `package.json` (`@supabase/supabase-js`), `src/net/config.ts` (`SUPABASE_URL = ''`, `SUPABASE_ANON_KEY = ''`).

**Interfaces — Produces:**
- `totalStars(save): number`; `bestLevel(save): number` (highest level with ≥1 star, 0 if none); `shopRow(save): { name: string; stars: number; best_level: number; endless_total: number }` (name falls back to `randomShopName` is not allowed here — caller ensures a name; null name → row not sent).
- `rankingEnabled(): boolean`; `syncShop(): Promise<boolean>` (ensures anonymous session, upserts own row, clears `syncPending` on success; returns false and leaves it set on any failure, never throws); `fetchTop(board: 'challenge' | 'endless', limit = 50): Promise<RankRow[] | null>`; `fetchMyRank(board): Promise<number | null>`.
- `RankRow = { id: string; name: string; value: number; best_level: number }`.

- [ ] SQL: table `shops` per spec; RLS on; policies select-all, insert/update `id = auth.uid()`; checks `char_length(name) between 1 and 16`, non-negative ints, `stars <= 3 * best_level`; `updated_at default now()` + trigger; index on `stars desc, best_level desc` and `endless_total desc`.
- [ ] Tests (pure): `totalStars` sums; `bestLevel`; `shopRow` with v2 save; Review Focus #2: `syncShop` with `rankingEnabled() === false` resolves false without throwing (mock config empty).
- [ ] `syncShop()` called on boot (after first tap), after every finished round, after buying an upgrade, after renaming, and on opening Ranking — only when `syncPending`.
- [ ] RankingScene: tabs Challenge / เปิดร้าน; top 50 list (rank, name, value; challenge shows "★ n"); own row highlighted; own rank pinned at bottom when outside top 50; "แก้ชื่อร้าน" button (Task 5 dialog); states: not configured → "ยังไม่เปิดใช้ Ranking"; offline/error → "ต่อเน็ตเพื่อดูอันดับ"; loading spinner text.
- [ ] Browser: Ranking with empty config shows the not-configured message; nothing else changes.
- [ ] Commit `feat: ranking page and Supabase schema (not yet connected)`.

### Task 7: Music

**Files:** Create `src/music.ts`; Modify `src/audio.ts` (share the AudioContext), `MenuScene.ts`, `GameScene.ts`, `ResultScene.ts`, `src/main.ts`

**Interfaces — Produces:** `playMusic(track: 'menu' | 'kitchen'): void`; `stopMusic(): void`; `setMusicTempo(mult: number): void`; `setMusicMuted(m: boolean): void`; `musicJingle(kind: 'win' | 'end'): void`.

- [ ] Sequencer: 16th-note steps scheduled 0.1 s ahead via `setTimeout` lookahead; voices: square lead, triangle bass, noise hats; master gain 0.18 (sfx stay louder). Two original 4-bar loops (menu ~96 BPM, kitchen ~132 BPM) written as note arrays.
- [ ] Kitchen track during rounds; `setMusicTempo(1.25)` at ≤ 10 s; stop + jingle at end; menu track on Menu/LevelMap/Shop/Ranking/Result. Pause on `visibilitychange` hidden, resume on return. Respect `musicMuted` (menu toggle).
- [ ] Browser: music plays after first tap, toggle works, no console errors.
- [ ] Commit `feat: original chiptune music`.

### Task 8: Review and deploy

- [ ] Whole-branch self-review against spec + Review Focus; fix Critical/Important with tests.
- [ ] `npx vitest run`, `npx tsc --noEmit -p .`, `npm run build` green.
- [ ] Fast-forward `main`, push, wait for Pages run success, open live site.
