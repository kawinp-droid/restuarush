# v0.5.0 Chef Contest ("ศึกเชฟเดือด") Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A separate contest mode, opened after level 250. The player is one of five cooks in a competition kitchen run by two head chefs. Each of 5 rounds has 3 courses. One teammate is eliminated per round, and the player takes over that teammate's station. Winning gives a trophy, a champion frame, an avatar, a title and a time on a new ranking board.

**Architecture:** The contest has its own Phaser-free engine under `src/core/contest/`: menu data, progress/save, the round engine and the teammate AI. It has its own scenes (`ContestScene` for play, `ContestHubScene` for between rounds). It reuses the save store, cloud sync, Supabase ranking, the art loader, ui helpers and the server-helper walk style. The main shop's `round.ts` and `GameScene` gameplay are not touched.

**Tech Stack:** Phaser 3.90, TypeScript 5.9, Vite 5, Vitest 2, Supabase JS 2.

**Spec:** `docs/superpowers/specs/2026-12-09-v050-chef-contest-design.md`

## Global Constraints

- Opens when `save.stars[250] > 0`. The intro popup shows once, then a permanent menu button shows "รอบ n/5".
- 3 head chefs × 3 dishes = 9 new dishes. Components per dish: appetizer 3 / main 5 / dessert 4.
- 5 rounds × 3 stages (appetizer → main → dessert). 2 chefs per round, and each stage serves one dish from each.
- Stage length is 2–3 minutes. A stage ends **as soon as the quota is served**. There is a break screen between stages with a "ลุยต่อ" button.
- 3 hats per stage, and they reset every stage. A mistake is a plate served to the wrong chef, or a chef running out of patience. Losing 3 hats, or running out of time before the quota, means elimination and the run goes back to round 1.
- Stations: `protein`, `sauce`, `veg`, `pastry`, `plate`. In round 1 the player has `plate` only, and each later round adds one cooking station chosen by the game. In round 5 the player runs all 5.
- Plating is tap-in-order (like the burger). There is no drag precision.
- Teammates never make a mistake and are a little slower than the player.
- Progress is saved only between rounds. **Leaving from the in-game pause menu = loss.** The app being closed or killed mid-round = that round restarts, with no loss and its time not counted.
- Ranking = sum of in-play time of the 15 stages of a run with no elimination. Lower is better. Breaks and between-round time are not counted. Winners may replay to improve.
- A win, the best time and the rewards only move forward, even across the cloud keep-local/keep-cloud choice.
- Rewards on the first win: a trophy and a champion frame (always shown in the shop, no gameplay effect, not using the 5 decor spots), the avatar `contest_champion`, and the title "แชมป์ศึกเชฟเดือด" next to the shop name in Ranking. No coins.
- Names and art are our own. Never use "Hell's Kitchen" or any real chef's likeness. "Yes, Chef!!" is English in both languages.
- Every player-facing string goes in `src/i18n.ts` in both `th` and `en`.
- Contest art loads on entering the contest and is freed on leaving (see `src/view/themes.ts` dropThemes for the pattern).
- Never use the Supabase secret key. Schema changes go in a `.sql` file that the user pastes into the SQL editor. New columns need grants.
- Screenshot scripts route-abort `'**/*supabase.co/**'`.
- Version `0.5.0`. **Do not deploy.** The user tests on local first.

## Review Focus

1. **The app is killed mid-round** (iOS kill, phone call, swipe away): on next open the round restarts from its first stage. It is not a loss and the time is not added. → test in Task 2.
2. **Cloud choice after a win on another device**: keepCloud and keepLocal both keep `wins`, `bestMs` and `seen` from whichever side is better. → test in Task 2.
3. **Supabase without the `contest_ms` column** (the SQL is not run yet): the upload falls back to the old row, the challenge and endless boards still load, and the contest tab shows its empty state. → test in Task 10.
4. **The game loses focus or is paused by the window blur handler** during a stage: the game pauses, which is not a loss. Only the pause menu's "leave" button eliminates. → test in Task 7 (the pause API takes a reason).
5. **Round 5 on an 844x390 phone**: 4 cooking stations, the shelf, the plate and 2–3 chefs fit with tap targets ≥ 80 design px and no overlapping text. → screenshot check in Task 12.

---

### Task 1: Contest menu data

**Files:**
- Create: `src/core/contest/menu.ts`
- Test: `tests/core/contest/menu.test.ts`

**Interfaces:**
- Produces:
  - `type ChefId = 'fr' | 'jp' | 'th'`
  - `type Course = 'appetizer' | 'main' | 'dessert'`, `const COURSES: readonly Course[]`
  - `type CookStation = 'protein' | 'sauce' | 'veg' | 'pastry'`, `type Station = CookStation | 'plate'`, `const COOK_STATIONS: readonly CookStation[]`
  - `interface ComponentDef { id: string; station: Station; cookSec: number; burnSec: number | null }` (`plate` components: cookSec 0, always available)
  - `interface DishDef { id: string; chef: ChefId; course: Course; recipe: readonly string[] }` (the recipe is the plating order)
  - `const COMPONENTS: readonly ComponentDef[]`, `const DISHES: readonly DishDef[]`
  - `component(id: string): ComponentDef`, `dishFor(chef: ChefId, course: Course): DishDef`
  - `roundChefs(round: number, rng: Rng): [ChefId, ChefId]`: round 1 `['fr','jp']`, 2 `['jp','th']`, 3 `['fr','th']`, 4–5 `pick(rng, those three pairs)`

Dishes and recipes (ids are what the art request and i18n keys use):

| chef | course | dish id | recipe (plating order) |
|---|---|---|---|
| fr | appetizer | `pumpkin_soup` | `pumpkin_puree`(veg) → `cream`(sauce) → `crouton`(pastry, burns) |
| fr | main | `wine_steak` | `mash`(veg) → `steak`(protein, burns) → `wine_sauce`(sauce) → `asparagus`(veg) → `microgreens`(plate) |
| fr | dessert | `creme_brulee` | `custard`(pastry) → `caramel_top`(pastry, burns) → `berries`(veg) → `mint`(plate) |
| jp | appetizer | `tuna_tartare` | `tuna`(protein) → `avocado`(veg) → `ponzu`(sauce) |
| jp | main | `miso_salmon` | `rice`(veg) → `salmon`(protein, burns) → `miso_glaze`(sauce) → `pickles`(veg) → `shiso`(plate) |
| jp | dessert | `matcha_pannacotta` | `pannacotta`(pastry) → `matcha_sauce`(sauce) → `red_bean`(pastry) → `gold_leaf`(plate) |
| th | appetizer | `miang_kham` | `betel_leaf`(veg) → `toasted_coconut`(pastry, burns) → `miang_sauce`(sauce) |
| th | main | `lamb_massaman` | `potato`(veg) → `lamb`(protein, burns) → `massaman`(sauce) → `shallots`(veg) → `peanuts`(plate) |
| th | dessert | `mango_sticky_rice` | `sticky_rice`(pastry) → `mango`(veg) → `coconut_cream`(sauce) → `mung_bean`(plate) |

Starting cookSec values: protein 6, sauce 5, veg 3, pastry 5. burnSec 5 where the component burns, otherwise null. Task 5 tunes them.

- [ ] **Step 1: Write the failing tests**: `every dish has 3/5/4 components by course`, `every recipe component exists`, `each chef has one dish per course`, `ids are unique`, `roundChefs gives the fixed pairs for rounds 1-3 and a valid pair for 4-5`, `plate components cook in 0 s and never burn`.
- [ ] **Step 2: Run** `npx vitest run tests/core/contest/menu.test.ts`. Expected: FAIL (module missing).
- [ ] **Step 3: Implement** `src/core/contest/menu.ts` with the table above.
- [ ] **Step 4: Run** the same command. Expected: PASS.
- [ ] **Step 5: Commit** `feat(contest): menu data — 3 chefs, 9 dishes`

---

### Task 2: Contest progress, save and cloud merge

**Files:**
- Create: `src/core/contest/progress.ts`
- Modify: `src/core/save.ts` (`SaveData.contest`, `defaultSave`, `loadSave`)
- Modify: `src/net/account.ts` (`keepCloud`, `keepLocal`)
- Modify: `src/scenes/MenuScene.ts:96` (pass the cloud save to `keepLocal`)
- Test: `tests/core/contest/progress.test.ts`, `tests/core/save.test.ts`, `tests/net/account.test.ts`

**Interfaces:**
- Consumes: `CookStation`, `COOK_STATIONS`, `Station` (Task 1)
- Produces:
  - `interface ContestSave { seen: boolean; round: 1|2|3|4|5; order: CookStation[]; runMs: number; playing: boolean; wins: number; bestMs: number | null }`
  - `defaultContest(): ContestSave` (`order` = `COOK_STATIONS` order, round 1)
  - `parseContest(raw: unknown): ContestSave` (validates each field, falls back per field; `order` must be a permutation of the 4 cook stations)
  - `contestUnlocked(save: Pick<SaveData,'stars'>): boolean` → `(save.stars[250] ?? 0) > 0`
  - `playerStations(c: ContestSave): Station[]` → `['plate', ...c.order.slice(0, c.round - 1)]`
  - `startRound(c): ContestSave` → `playing: true`
  - `clearRound(c, roundMs: number, seed: number): { contest: ContestSave; won: boolean }` → for rounds 1–4 the round goes up by 1 and `runMs` grows. For round 5 `wins+1`, `bestMs = min(bestMs, runMs+roundMs)`, then a fresh run. `playing: false`
  - `eliminate(c, seed: number): ContestSave` → fresh run: round 1, `runMs 0`, new shuffled `order` from `createRng(seed)`, `playing: false`
  - `resumeAfterClose(c): ContestSave` → `playing: false`, everything else kept (the round replays, its time was never added)
  - `mergeContest(kept: ContestSave, other: ContestSave): ContestSave` → the run fields come from `kept`; `seen` is OR, `wins` is max, `bestMs` is the smaller non-null
- `keepLocal(cloud?: SaveData)`: when given, merge `cloud.contest` into the local contest before pushing. `keepCloud(cloud)` merges the current local contest into the cloud one.

- [ ] **Step 1: Write the failing tests**:
  - `playerStations: round 1 = plate only; round 5 = plate + all 4`
  - `clearRound rounds 1-4 adds time and moves on; round 5 counts a win, keeps the best time, starts a fresh run`
  - `eliminate goes back to round 1 with a new order and zero time`
  - `resumeAfterClose: a round left mid-play replays with no time added and no loss` (startRound → resumeAfterClose → round and runMs unchanged, playing false)
  - `mergeContest keeps the better wins/bestMs/seen from either side`
  - `parseContest falls back to the default for missing or bad fields; an older save without contest loads the default`
  - account test: `keepCloud keeps a win this device had`, `keepLocal(cloud) keeps a win the cloud had`
- [ ] **Step 2: Run** `npx vitest run tests/core/contest tests/core/save.test.ts tests/net/account.test.ts`. Expected: the new tests FAIL.
- [ ] **Step 3: Implement** `progress.ts`, wire up `save.ts`, `account.ts` and `MenuScene.ts`.
- [ ] **Step 4: Run** the same command. Expected: PASS. Then `npx vitest run` → all PASS.
- [ ] **Step 5: Commit** `feat(contest): progress save, round marker, forward-only cloud merge`

---

### Task 3: Contest stage engine (player side)

**Files:**
- Create: `src/core/contest/config.ts`, `src/core/contest/stage.ts`
- Test: `tests/core/contest/stage.test.ts`

**Interfaces:**
- Consumes: Task 1 data, `createRng`, `pick`
- Produces (`config.ts`; Task 5 tunes them):
  - `STAGE_SEC = 150`, `HATS = 3`, `MAX_TICKETS = 3`, `CHEF_WALK_SEC = 1.2`, `YES_CHEF_SEC = 0.5`
  - `QUOTA: Record<1|2|3|4|5, number> = {1:6, 2:6, 3:7, 4:7, 5:8}`
  - `PATIENCE_SEC: Record<Course, number> = { appetizer: 40, main: 60, dessert: 50 }`
  - `SLOTS_PER_STATION = 2`, `SHELF_CAP = 3` (ready pieces of one component waiting on the pass)
- Produces (`stage.ts`):
  - `type CookSlot = { comp: string | null; phase: 'empty'|'cooking'|'ready'|'burnt'; t: number }`
  - `interface Ticket { id: number; chef: ChefId; dish: string; patience: number; patienceMax: number; walkLeft: number }` (`walkLeft > 0` = still walking in, and its patience does not drain)
  - `interface StageState { round; course; chefs: [ChefId,ChefId]; dishes: [DishDef,DishDef]; mine: Station[]; stations: Record<CookStation, CookSlot[]>; shelf: Record<string, number>; plate: string[]; tickets: Ticket[]; served: number; quota: number; hats: number; timeLeft: number; elapsed: number; nextTicketIn: number; ended: null | 'cleared' | 'out'; rng: Rng; nextId: number }`
  - `type StageEvent = {type:'chefIn'; ticket: Ticket} | {type:'yesChef'} | {type:'cookDone'; station; slot} | {type:'burnt'; station; slot} | {type:'served'; ticketId} | {type:'mistake'; reason:'wrongDish'|'patience'; ticketId} | {type:'cleared'} | {type:'out'; reason:'hats'|'time'}`
  - `createStage(round: number, course: Course, chefs: [ChefId,ChefId], mine: Station[], seed: number): StageState`
  - `tickStage(s, dt): StageEvent[]`: timers, cooking/burning, ticket patience, spawning (a new ticket when fewer than `MAX_TICKETS` are open, alternating the two dishes with a little randomness; each spawn emits `chefIn` then `yesChef`), and the end check
  - `startCook(s, station: CookStation, comp: string): boolean` (only a component of that station used by this stage's dishes, into a free slot)
  - `takeCooked(s, station, slot): boolean` (ready → shelf, refused when the shelf is full)
  - `trashSlot(s, station, slot): boolean` (burnt → empty)
  - `plateAdd(s, comp: string): boolean`: accepted only if `plate + [comp]` is a prefix of one of the two recipes **and** the component is on the shelf (plate components are always available). Removes one from the shelf. A refused tap costs nothing.
  - `plateClear(s): void` (puts the shelf pieces back)
  - `plateDish(s): DishDef | null` (the dish when the plate is a full recipe)
  - `serveTo(s, ticketId): StageEvent[]`: a full plate whose dish matches the ticket gives `served` and clears the plate. A mismatch gives `mistake('wrongDish')`, −1 hat, and clears the plate. Hats at 0 → `out('hats')`. served = quota → `cleared`.
- Patience 0 → `mistake('patience')`, the ticket leaves, −1 hat. Time 0 before the quota → `out('time')`.

- [ ] **Step 1: Write the failing tests**:
  - `a stage serves this course's dish of each of its two chefs`
  - `plating accepts only the next piece of a recipe that is on the shelf`
  - `a full plate served to the right chef counts, to the wrong chef costs a hat`
  - `a chef who runs out of patience leaves and costs a hat`
  - `three hats lost = out(hats)`, `time up before the quota = out(time)`
  - `reaching the quota ends the stage at once and elapsed = time used`
  - `burnable components burn after burnSec ready; others wait forever`
  - `patience does not drain while the chef is still walking in`
  - `never more than MAX_TICKETS open; each new ticket emits chefIn then yesChef`
- [ ] **Step 2: Run** `npx vitest run tests/core/contest/stage.test.ts`. Expected: FAIL.
- [ ] **Step 3: Implement** `config.ts` and `stage.ts`.
- [ ] **Step 4: Run** it again. Expected: PASS.
- [ ] **Step 5: Commit** `feat(contest): stage engine — tickets, stations, plating, hats`

---

### Task 4: Teammate AI

**Files:**
- Create: `src/core/contest/teammates.ts`
- Modify: `src/core/contest/stage.ts` (`tickStage` calls `teammatesTick`)
- Modify: `src/core/contest/config.ts` (`TEAM_DELAY_SEC = 1.0`)
- Test: `tests/core/contest/teammates.test.ts`

**Interfaces:**
- Consumes: `StageState`, `startCook`, `takeCooked`
- Produces: `teammatesTick(s: StageState, dt: number): void`, plus `TEAMMATES: readonly { id: 'tm1'|'tm2'|'tm3'|'tm4' }[]` (art and name keys)
- For each cook station **not** in `s.mine`: keep the shelf stocked with what open tickets still need (needed = recipe pieces of the open tickets minus shelf, slots and plate). Start cooking after waiting `TEAM_DELAY_SEC`. Take a piece as soon as it is ready, so it never burns. Never go past `SHELF_CAP`.

- [ ] **Step 1: Write the failing tests**: `teammates fill the shelf for open tickets on stations the player does not own`, `teammates never touch the player's stations`, `teammates never let food burn (run 150 s with random tickets, no burnt slot on their stations)`, `round 1: a bot that only plates can clear a stage` (simple greedy plater over 150 s, cleared).
- [ ] **Step 2: Run** `npx vitest run tests/core/contest/teammates.test.ts`. Expected: FAIL.
- [ ] **Step 3: Implement** it.
- [ ] **Step 4: Run** it, then `npx vitest run tests/core/contest`. Expected: PASS.
- [ ] **Step 5: Commit** `feat(contest): teammates cook the stations the player does not run`

---

### Task 5: Human-speed bot and tuning

**Files:**
- Create: `tests/core/contest/contestHuman.ts`, `tests/core/contest/balance.test.ts`
- Modify: `src/core/contest/config.ts`, `src/core/contest/menu.ts` (numbers only)

**Interfaces:**
- Consumes: the whole stage API
- Produces: `playStageLikeAHuman(round: number, course: Course, seed: number, speed: number): { cleared: boolean; elapsed: number; hats: number }`. One pair of hands, in the style of `tests/core/bossHuman.ts`. Hand-time per action is `1/speed ×` {start cook 0.8 s, take 0.6 s, plate piece 0.5 s, serve 0.8 s, trash 0.6 s}. Works on the most hurried ticket first and cooks only what that ticket needs. Uses `mine` from `playerStations` with a random `order`.

Targets (from the spec: a good player passes all 5 rounds often, an average player passes rounds 1–3 and finds 4–5 hard). Measure over 40 seeds; a round is 3 stages in a row:
- speed 1.5: each of rounds 1–4 cleared ≥ 90%, round 5 ≥ 70%
- speed 1.2: rounds 1–3 cleared ≥ 80%, round 5 ≤ 40%
- every cleared stage: `elapsed` is between 120 and 180 s at speed 1.2 (the spec says 2–3 min)

- [ ] **Step 1: Write** `contestHuman.ts` and `balance.test.ts` with the targets as assertions.
- [ ] **Step 2: Run** `npx vitest run tests/core/contest/balance.test.ts`, print a table of round × speed pass rates, and note it.
- [ ] **Step 3: Tune** `QUOTA`, `PATIENCE_SEC`, `STAGE_SEC` (keep it 120–180), cookSec and `TEAM_DELAY_SEC` until it passes. Stage time grows mostly with quota.
- [ ] **Step 4: Run** `npx vitest run`. Expected: all PASS. Put the final table in the commit message.
- [ ] **Step 5: Commit** `balance(contest): quotas and timings tuned with the human-speed bot`

---

### Task 6: Placeholder art and the art request

**Files:**
- Create: `src/view/contestArt.ts`, `docs/art-request-12-chef-contest.md`
- Test: `tests/view/contestArt.test.ts`

**Interfaces:**
- Produces:
  - `CONTEST_ART_KEYS: readonly string[]`: `contest_bg`, `chef_{fr|jp|th}_{walk|idle|angry}`, `tm{1..4}`, `contest_player`, `station_{protein|sauce|veg|pastry}`, `contest_plate`, `comp_<componentId>` for every component, `dish_<dishId>` ×9, `hat`, `trophy`, `champion_frame`, `avatar_contest_champion`
  - `queueContestArt(scene: Phaser.Scene): void` (loads `assets/<key>.webp` for keys present in `RASTER`)
  - `dropContestArt(scene: Phaser.Scene): void` (frees them, except `trophy`, `champion_frame` and `avatar_contest_champion`, which the shop and avatars use)
  - `contestImage(scene, x, y, key: string, w: number, h: number): Phaser.GameObjects.Image | Phaser.GameObjects.Container`: the real picture when the texture exists, otherwise a rounded box in a per-category colour with the Thai name (from i18n) as a label
- The art request follows the style of `docs/art-request-11-bosses.md`: one prompt per key, the sizes, transparent background, the art style of existing characters, an original look with no real person or show. It describes the 3 chefs (French, Japanese, Thai: own names, chosen here) and the 4 teammates.

- [ ] **Step 1: Write the failing test**: `every component and dish has an art key`, `trophy, frame and avatar are kept when contest art is dropped` (test the pure key filter `keepOnDrop(key): boolean`).
- [ ] **Step 2: Run** `npx vitest run tests/view/contestArt.test.ts`. Expected: FAIL.
- [ ] **Step 3: Implement** it, and write the art request.
- [ ] **Step 4: Run** it. Expected: PASS.
- [ ] **Step 5: Commit** `feat(contest): placeholder art and art request 12`

---

### Task 7: ContestScene (play)

**Files:**
- Create: `src/scenes/ContestScene.ts`, `src/view/ChefView.ts`
- Modify: `src/main.ts` (register the scene; the blur/visibility handlers at `main.ts:70-79` also pause `Contest`)
- Modify: `src/i18n.ts`
- Test: `tests/core/contest/pause.test.ts`

**Interfaces:**
- Consumes: Tasks 1–6. `ContestScene` init data `{ stage: Course }` (it reads round and stations from the save).
- Produces: `pauseReason` handling via the pure helper `leaveIsLoss(reason: 'menuLeave' | 'blur' | 'closed'): boolean` in `src/core/contest/progress.ts` → true only for `'menuLeave'`.

Layout (design 1280×720, see the spec's "ฉาก"):
- Back: `contest_bg`. Across the counter (y ≈ 200–300): the teammates at the stations that are not the player's, with an idle bob. They leave in later rounds.
- Front: the player's stations. The cook stations are in a row, each with its `SLOTS_PER_STATION` slots and a component tray (one tile per component this stage needs from that station). Above the plate is the shelf. Right side: the plate and plate-garnish tiles. A tap on a shelf or garnish tile = `plateAdd`. A "ทิ้ง" button = `plateClear`.
- Chefs: a ticket's chef walks in from the side, in the style of `ServerView` (faces the way he walks, bobs), to a spot along the pass, and shows the dish card and a patience bar. Then a "Yes, Chef!!" bubble over every cook and the player for `YES_CHEF_SEC`. Drag or tap the finished plate onto a chef = `serveTo`.
- HUD: 3 hat icons, `served/quota`, the stage timer, course name, and a small recipe card for both dishes that is always visible.
- When the stage is cleared, show the break overlay: "ลุยต่อ" starts the next course. After dessert, call `clearRound` and go to `ContestHub`.
- When the player is out: the chef announcement overlay, then `eliminate`, then `ContestHub`.
- Pause button → a menu with "เล่นต่อ" and "ออก (ตกรอบ)". "ออก" = `eliminate`. Blur or visibility only pauses.
- `startRound` is saved when stage 1 begins. Stage elapsed adds up in scene memory and is passed to `clearRound` after dessert.
- Free contest art on shutdown (`dropContestArt`).

- [ ] **Step 1: Write the failing test** `only leaving from the pause menu is a loss` (`leaveIsLoss`).
- [ ] **Step 2: Run** it. Expected: FAIL.
- [ ] **Step 3: Implement** `leaveIsLoss`, `ChefView`, `ContestScene`, the `main.ts` changes and the strings (th+en).
- [ ] **Step 4: Run** `npx vitest run` and `npm run build`. Expected: PASS and a clean build. Then run the dev server, open `Contest` through the hub, and play stage 1 of round 1 with the placeholders: chefs walk in, Yes Chef shows, plating and serving work.
- [ ] **Step 5: Commit** `feat(contest): play scene — kitchen, chefs, plating, hats, pause`

---

### Task 8: ContestHubScene (between rounds)

**Files:**
- Create: `src/scenes/ContestHubScene.ts`
- Modify: `src/main.ts`, `src/i18n.ts`

**Interfaces:**
- Consumes: `ContestSave`, `playerStations`, `roundChefs`
- Produces: the scene key `'ContestHub'`, with init data `{ result?: 'cleared' | 'out' | 'won' }`

Content: the title "ศึกเชฟเดือด", "รอบ n/5", the two chefs of this round, which stations the player runs this round (it highlights the new one: "เพื่อนร่วมทีมถูกคัดออก คุณต้องดูแลสถานี X แทน"), and the buttons "เริ่มรอบ" and "กลับ". After `out`: an eliminated card, with the run reset to round 1. After `won`: a champion screen showing the trophy, the frame, the avatar, the title and the time, and the best time. It also shows the best time and wins when there are any.

- [ ] **Step 1: Implement** the scene and the strings.
- [ ] **Step 2: Run** `npm run build`. Expected: clean. In the dev server, set a save to round 3 and check that the hub shows round 3, the right chefs and 3 stations.
- [ ] **Step 3: Commit** `feat(contest): hub between rounds, eliminated and champion screens`

---

### Task 9: Menu entry, intro popup, boot resume

**Files:**
- Modify: `src/scenes/MenuScene.ts`, `src/scenes/BootScene.ts`, `src/i18n.ts`
- Create: `src/view/contestPopup.ts`

**Interfaces:**
- Consumes: `contestUnlocked`, `resumeAfterClose`, `ContestSave.seen`
- Boot: `updateSave(s => ({...s, contest: resumeAfterClose(s.contest)}))` before the menu.
- Menu: when unlocked and `!seen`, the intro popup is shown before the check-in popup and sets `seen` on close. When unlocked, there is a permanent button "ศึกเชฟเดือด · รอบ n/5" that goes to `ContestHub`. It goes in the free space of the menu layout and must not cover any existing button.

- [ ] **Step 1: Implement** it.
- [ ] **Step 2: Run** `npx vitest run` and `npm run build`. Expected: PASS and clean. In the dev server: a save with `stars[250]=1` and `seen=false` → the popup shows once, and after a reload it does not show again but the button does. A save with `contest.playing=true` → after a reload the round shows as not started and no loss is recorded.
- [ ] **Step 3: Commit** `feat(contest): menu button, one-time intro, resume after the app was closed`

---

### Task 10: Rewards and contest ranking

**Files:**
- Create: `supabase/v050.sql`
- Modify: `src/core/avatars.ts` (unlock `{ kind: 'contest' }`, avatar `contest_champion`, art `avatar_contest_champion`)
- Modify: `src/scenes/GameScene.ts:545-560` (decor: when `contest.wins > 0`, also draw `trophy` on the counter and `champion_frame` on the wall, outside the 5 decor spots)
- Modify: `src/net/rankingRows.ts` (`ShopRow.contest_ms: number | null`, `Board` adds `'contest'`, `myRankFilter('contest')` = `contest_ms.lt.<me>`)
- Modify: `src/net/ranking.ts` (upload `contest_ms`, with a missing-column fallback like `avatar`; `fetchTop('contest')` = `contest_ms=not.is.null&order=contest_ms.asc,updated_at.asc`; `RankRow.champion: boolean` read from `contest_ms`)
- Modify: `src/scenes/RankingScene.ts` (a third tab "ศึกเชฟเดือด" with the value shown as m:ss.s; a small trophy icon next to the name on every board when `champion`)
- Modify: `src/i18n.ts`
- Test: `tests/core/avatars.test.ts`, `tests/net/rankingRows.test.ts`, `tests/net/ranking.test.ts`

`supabase/v050.sql`:
```sql
alter table public.shops add column if not exists contest_ms int check (contest_ms is null or contest_ms > 0);
create index if not exists shops_contest_idx on public.shops (contest_ms asc, updated_at) where contest_ms is not null;
```
(The existing grants cover the new column. The user pastes this in the SQL editor.)

- [ ] **Step 1: Write the failing tests**:
  - `contest_champion is locked until a win`
  - `shopRow sends the best contest time in ms (null before a win)`
  - `myRankFilter(contest) counts shops with a lower time`
  - `upload falls back to the old row when the server has no contest_ms column` (mock as the avatar fallback test does)
  - `fetchTop(contest) without the column returns an empty board, not an error`
- [ ] **Step 2: Run** `npx vitest run tests/core/avatars.test.ts tests/net`. Expected: FAIL.
- [ ] **Step 3: Implement** it.
- [ ] **Step 4: Run** `npx vitest run` and `npm run build`. Expected: PASS and clean.
- [ ] **Step 5: Commit** `feat(contest): champion rewards and the contest ranking board`

---

### Task 11: Test link for local and phone testing

**Files:**
- Modify: `src/core/contest/progress.ts` or `src/scenes/MenuScene.ts` (whichever reads the URL)

`?contest=1` in the URL unlocks the contest for a save that has not reached level 250, so the user can test on their own phone save. `?contest=1&round=N` jumps to round N on a run that has not started. It only changes that device's save, and it **never sets `wins` or `bestMs`**, so it cannot fake a ranking time.

- [ ] **Step 1: Write the failing test** `the test link opens the contest and sets the round but never a win`.
- [ ] **Step 2–4: Implement**, run it and see it PASS.
- [ ] **Step 5: Commit** `feat(contest): ?contest=1 test link`

---

### Task 12: Cutscenes (comic panels, camera moves + layers)

**Files:**
- Create: `src/core/contest/cutscenes.ts` (the scripts as data), `src/scenes/CutsceneScene.ts`
- Modify: `src/view/contestArt.ts` (cutscene keys), `docs/art-request-12-chef-contest.md` (cutscene art), `src/scenes/ContestHubScene.ts` (play them), `src/core/contest/progress.ts` (`ContestSave.introSeen: boolean`, parsed and merged forward with OR), `src/main.ts`, `src/i18n.ts`
- Test: `tests/core/contest/cutscenes.test.ts`

**Interfaces:**
- Produces:
  - `type Shot = { bg: string; layers: { key: string; from?: {x:number;y:number}; to: {x:number;y:number}; bob?: boolean; delay?: number }[]; camera?: { zoomFrom: number; zoomTo: number; panX?: number }; say?: { who: string; textKey: string }; fx?: ('shake'|'flash'|'confetti'|'fireworks'|'spotlight')[]; sec: number }`
  - `CUTSCENES: { opening: Shot[]; elimination: Shot[]; champion: Shot[] }`
  - `CutsceneScene` init `{ id: 'opening'|'elimination'|'champion'; vars?: Record<string,string>; next: { scene: string; data?: object } }`. A tap moves to the next shot. A "ข้าม" button jumps to `next`. Typewriter text, panel slide-in, camera zoom/pan tweens, layer tweens at a different speed from the background (parallax), and fx done with Phaser tweens and particles. It uses `contestImage` placeholders when art is missing.
- Scripts follow the spec's "คัตซีน" section: opening 5 shots (10–15 s total), elimination 1–2 shots (3–5 s, with var `{station}`), champion 5 shots (10–15 s, with vars `{time}`).
- Hub: the first "เริ่มรอบ 1" with `!introSeen` plays `opening` and then sets `introSeen`. Rounds 2–5 play `elimination` before the round. A win plays `champion` before the champion screen.
- New art keys: `cut_bg_{door|lineup|stage|spotlight|ceremony|frame}`, `cut_player_{trophy|shock}`, `cut_chef_{clap|point}`. `cut_bg_frame` is the same picture as `champion_frame`.

- [ ] **Step 1: Write the failing tests**: `opening and champion last 10–15 s and elimination 3–5 s`, `every key a cutscene uses is in CONTEST_ART_KEYS`, `every say textKey exists in th and en`, `introSeen merges forward`.
- [ ] **Step 2: Run** `npx vitest run tests/core/contest/cutscenes.test.ts`. Expected: FAIL.
- [ ] **Step 3: Implement** it, and add the cutscene art to the art request.
- [ ] **Step 4: Run** `npx vitest run` and `npm run build`. Expected: PASS and clean. In the dev server, play all three cutscenes with the placeholders and check that tap-to-advance and skip work.
- [ ] **Step 5: Commit** `feat(contest): opening, elimination and champion cutscenes`

---

### Task 13: Version, full check, screenshots (no deploy)

**Files:**
- Modify: `package.json` (`"version": "0.5.0"`)

- [ ] **Step 1:** Bump the version. Run `npx vitest run` and `npm run build`. Expected: all PASS and a clean build.
- [ ] **Step 2:** With a Playwright script at 844×390 that route-aborts `'**/*supabase.co/**'`, take screenshots of: the menu with the popup, one frame from each cutscene, the menu button, the hub at round 1 and round 5, a round 1 stage mid-play (chef walking in, Yes Chef), a round 5 stage, the break overlay, the eliminated card, the champion screen, and the shop with the trophy and frame. Check Review Focus #5 on the round 5 shot.
- [ ] **Step 3:** Send the screenshots to the user. **Do not push `dev:main`.** Tell them how to run it locally (`npm run dev`, then open the LAN URL on the phone with `?contest=1`), and that `supabase/v050.sql` must be pasted before the ranking tab fills.
- [ ] **Step 4: Commit** `v0.5.0: chef contest event (local test build)`
