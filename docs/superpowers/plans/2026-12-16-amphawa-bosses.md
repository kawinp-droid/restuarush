# Amphawa Bosses Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Four Amphawa boat bosses that each play differently, with an intro in the kitchen scene and menus that never cover each other.

**Architecture:** Boss rules are data in `src/core/branch/bosses.ts`; `kitchen.ts` reads them and keeps its old rules when a branch has none. Menu placement, drop choice and the intro's timing are pure modules under `src/view/`, so they are tested without Phaser. `BranchScene` only draws them.

**Tech Stack:** Phaser 3.90, TypeScript, Vitest, Pillow (art cutting).

**Spec:** `docs/superpowers/specs/2026-12-16-amphawa-bosses-design.md`

## Global Constraints

- `src/core/boss.ts`, the main shop and the other three branches keep the same pictures, rules and money.
- Bosses order only dishes on the level's menu. Boss full = at least 1 star; not full = 0.
- Pass chance at bot speed 1.2, first loop: tycoon ~95%, lady ~85%, tour ~80%, chef ~70%. No boss level from 10 to 290 below 60%.
- Every text in Thai and English in `src/i18nBranch.ts`. Existing sounds only.
- Files use LF (`scripts/cut-branches.py` is CRLF and stays so). Browser scripts block `**/*supabase.co/**`.
- Do not push to `main` or bump the version before the owner says "เอาขึ้นได้".

## Review Focus

- The round ends in the middle of a boss's happy flash or sail-out: one result panel, no crash. (Task 6)
- The app goes to the background during the intro: the intro carries on, no pause panel under the card. (Task 7)
- A new dish's practice runs before a boss level: the boss still arrives, once. (Task 1)
- A pause-menu practice in the middle of a tour set: served dishes stay served. (Task 1, Task 8)
- A narrow 4:3 screen with two two-dish menus on one side: still no overlap. (Task 4)

---

### Task 1: Boss rules

**Files:**
- Create: `src/core/branch/bosses.ts`
- Modify: `src/core/branch/kitchen.ts`
- Test: `tests/core/branch/bosses.test.ts`

**Interfaces:**
- Produces:
  - `interface BranchBossRule { name: 'tycoon' | 'lady' | 'tour' | 'chef'; dishes: number[]; patience: number[]; atOnce: number; tip: number; quickTip: number; late: 'same' | 'more'; lateTip: boolean; varied: boolean }`. `dishes` and `patience` hold one value per loop, and the last one repeats.
  - `bossRule(b: BranchId, kind: BossKind): BranchBossRule | null`, `perLoop(list: number[], level: number): number`
  - `moorBoss(k: Kitchen): Order | null`: puts a ruled boss in the round now; null when there is none to bring.
  - `Order.late?: boolean`, `Order.deck?: string[]`; `Order.who` is `br_amphawa_boss_<name>` for a ruled boss. `coursesLeft` and `boss.total` count dishes.

- [ ] **Step 1: Failing tests** covering:
  - tycoon: late keeps the same dish and the same count, with full patience
  - lady: over half the bar pays `quickTip`; after a late one the same dish pays no tip
  - tour: 3 dishes at once, any order, `course` coins after each; late keeps the served ones served; the second set comes after the first; 6 dishes = `bossFull`
  - chef: no dish twice until the menu has run out, never twice in a row; late adds one, never above the starting total
  - every order is on the menu for levels 10–290
  - `moorBoss` gives one boss only, and `endPractice` before it does not lose him
  - beach, kyoto and rooftop: `bossRule` is null, and a fixed-seed bot run of level 10 gives the coins recorded from the code before this change
- [ ] **Step 2:** `npx vitest run tests/core/branch/bosses.test.ts` → FAIL (no module).
- [ ] **Step 3: Implement.** A ruled boss is moored on the first tick; the next customer waits the level's normal pace. Chef's deck: weighted draw without replacement, weight = parts squared.
- [ ] **Step 4:** the same command → PASS; `npx vitest run tests/core` → only the old Amphawa boss balance block may fail.
- [ ] **Step 5: Commit.**

### Task 2: Balance

**Files:** Modify `src/core/branch/bosses.ts`, `tests/core/branch/balance.test.ts`; create `.superpowers/boss-table.test.ts` (throwaway table).

- [ ] **Step 1:** Replace the "amphawa bosses" block: over 100 seeds at speed 1.2, levels 10/20/30/40 fill at 90–100 / 78–95 / 72–90 / 62–82, and every boss level 50–290 fills at least 60.
- [ ] **Step 2:** Print the table for 10–290 at 1.0/1.2/1.5 and tune the data until Step 1 passes.
- [ ] **Step 3:** `npx vitest run tests/core/branch` → PASS. Commit.

### Task 3: Art

**Files:** Modify `scripts/cut-branches.py`, `src/view/branchArtKeys.ts`, `tests/view/branchArt.test.ts`, `src/rasterArt.json`; new `br_amphawa_boss_<name>_<mood>` pictures.

- [ ] **Step 1:** Failing test: 4 names × 3 moods are in `branchArtKeys('amphawa')`, cut, and the same size within a boss.
- [ ] **Step 2:** Cut them with the ride cutter (row order tycoon, lady, chef, tour). Labels cut away; tycoon's angry cigarette and its wisp painted out, anger puff kept.
- [ ] **Step 3:** Look at a contact sheet of all 12 on a dark and a light ground. Test → PASS. Commit.

### Task 4: Menu row and drop choice

**Files:** Modify `src/view/bubbleRow.ts`, `src/view/boatLanes.ts`, `src/view/drag.ts`; create `src/view/dropPick.ts`; tests `tests/view/bossRow.test.ts`, `tests/view/dropPick.test.ts`, `tests/view/boatLanes.test.ts`.

**Interfaces:**
- `class BossRow { step(items: {id: number; w: number; want: number}[], boss: {x: number; w: number} | null, left: number, right: number, dt: number): {x: number; s: number}[] }`. `s` is the card's width scale: a menu folds away at the boss card's edge and unfolds on the other side (0.24 s), so it never lies on it.
- `pickDrop<T extends {rank?: number}>(zones: {t: T; x; y; w; h}[], px, py, pad): T | undefined`: an exact hit on the highest rank first, then the nearest padded one. No ranks = today's result.
- `new BoatLanes(farOnly?: boolean)`.

- [ ] **Step 1:** Failing tests: random boats drifting for a whole round (screens -139..1419 and 0..1280, boss card 1 and 3 dishes, menus 1–2 dishes, solo and paired) never overlap each other or the boss card on any frame; a menu changes side once its boat passes the middle; a full side makes it wait; after the boss leaves no menu jumps more than 40 px in a frame. Drop: other menu beats boss body, boss body beats a boat behind him.
- [ ] **Step 2:** Run → FAIL. Implement. Run → PASS. Commit.

### Task 5: Intro timing, texts, seen flag

**Files:** Create `src/view/introTimeline.ts`, `tests/view/introTimeline.test.ts`; modify `src/i18nBranch.ts`, `src/core/branch/progress.ts`, `tests/core/branch/progress.test.ts`.

**Interfaces:**
- `introFrame(t: number, short: boolean): { boat: number; dim: number; bars: number; zoom: number; card: number; done: boolean }`, all 0..1; full 5 s, short 2 s with no bars and no zoom.
- `bossTipId(level: number): string` = `boss:<level>`; stored with `seeBranchTip`.
- Texts `branch.boss.<name>.name|title|quote|hint`, `branch.boss.skip`, `branch.boss.goal`, `branch.boss.hungry`, `branch.boss.full`.

- [ ] **Step 1:** Failing tests: values at 0, 1.6, 2.6, 4.5 and 5 s; all values stay in 0..1; an old save has not seen any boss; both languages hold all four bosses' texts.
- [ ] **Step 2:** FAIL → implement → PASS. Commit.

### Task 6: The boss in play

**Files:** Modify `src/scenes/BranchScene.ts`.

- [ ] **Step 1:** Boss picture moored in the near lane, others far; still pink card with bar and ×left; `BossRow` places the rest; ranked drop zones; ok / angry under 30% / happy for 0.7 s after each dish.
- [ ] **Step 2:** Full = happy, tip, sails out right. Time up and not full = save at once, angry, sails out, then the result panel with "still hungry, N dishes short".
- [ ] **Step 3:** `npx tsc --noEmit` clean; see it in the browser at 844×390. Commit.

### Task 7: Intro and rules screen

**Files:** Create `src/view/bossIntro.ts`; modify `src/scenes/BranchScene.ts`, `src/scenes/BranchMapScene.ts`.

**Interfaces:** `class BossIntro { constructor(scene, o: { boat: Image; boatX: number; art: string; color: number; texts: {title, name, quote, hint, skip}; short: boolean; done: () => void }); update(dt: number): void; skip(): void }`

- [ ] **Step 1:** Runs after the guides, before the round; pause button hidden and `pause()` ignored while it runs; a tap anywhere ends it with the boss moored and the camera reset.
- [ ] **Step 2:** Rules screen shows the Amphawa boss's picture, name and hint. Commit.

### Task 8: Whole check and hand-over

- [ ] **Step 1:** `.superpowers/probe-boss.mjs`: for each boss level 10/20/30/40 play a bot round in the browser and check every frame for menu overlap and for menus over the boss's face; skip the intro at 0.5, 2, 3.5 and 4.8 s; `k.time` is 0 until it ends; practice from pause keeps the round and shows no intro.
- [ ] **Step 2:** `npm test`, `npx tsc --noEmit`, `npm run build` clean.
- [ ] **Step 3:** Self-review of the whole diff, then update `docs/claude/project-notes.md`, commit, push `dev`.
- [ ] **Step 4:** Screenshots of intro, play and ending for all four to the owner. Stop for "เอาขึ้นได้".
