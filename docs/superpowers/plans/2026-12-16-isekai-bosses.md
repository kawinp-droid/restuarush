# Isekai bosses: implementation plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** four bosses of their own for the isekai branch, levels 10 / 20 / 30 / 40 and every 40 after.

**Architecture:** a boss level of the isekai branch carries `kitchen.show`, run by one `BossPlay` object per boss. The kitchen calls it at the start, on a serve and on every tick; guests are ordinary `Order`s of kind `boss` with a `cast`. The scene draws the cast and plays one intro file per boss.

**Tech stack:** TypeScript, Phaser 3.90, Vitest.

**Spec:** docs/superpowers/specs/2026-12-16-isekai-bosses-design.md

## Global constraints
- Only the boss and helpers come on a boss level; no ordinary customer, no critic.
- The other four branches' snapshot does not change; no version bump, push or deploy.
- All served = pass, at least 1 star; not all by the end = 0 stars. Serves: 9 / 8 / 1–9 / 12.
- Late: angry, combo drops, waits for the same dish again, never walks.
- Phase change 1.5 s: round clock and stoves both stop.
- Pass odds near speed 1.2 (hands spread ±15 %, since a fixed bot on a fixed menu is all or nothing): 90 / 85 / 80 (secret is the 9th) / 70 %; never under 60 % to level 290.
- The dragon's secret is never in anything the scene draws or plays before it is found.

## Review focus
- The clock runs out in the middle of a phase change: it cannot, the clock stands still.
- The player pauses or sleeps the phone during an intro or a phase change: lands in a playable round.
- Two dishes served in the same frame that end a phase: the second is refused, the plate kept.
- A dish on a plate that the dragon already refused: refused, plate kept.
- A guest who is full is offered a dish: refused, no fine.

## Files
- `src/core/branch/isekai/bossNumbers.ts`: seconds, patience per loop, target share, serves (data only; levels.ts reads it).
- `src/core/branch/isekai/show.ts`: `BossShow`, `BossPlay`, `seat`, `startShow`, `showServed`, `showTick`, `showTarget`.
- `src/core/branch/isekai/{ninja,slime,dragon,pirates}.ts`: one `BossPlay` each.
- `src/view/isekai/{ninjaIntro,slimeIntro,dragonIntro,pirateIntro}.ts`, `src/view/isekai/showView.ts` (seats, sizes, poses), card shared from `view/bossIntro.ts`.
- `scripts/cut-branches.py --isekai-bosses`; `tests/core/branch/isekaiBosses.test.ts`, `tests/view/isekaiShow.test.ts`.

## Interfaces
```ts
interface Cast { role: string; full: boolean }                       // Order.cast
interface BossShow { name: ShowName; phase: number; served: number; total: number; pause: number; ending: boolean; secret?: string; crew?: string[]; nextIn?: number }
interface BossPlay { start(k): void; served(k, o, dish, out): void; phase?(k, out): void; tick?(k, dt, out): void }
// events: { type: 'show'; what: 'split' | 'vanish' | 'summon' | 'transform' | 'wrong' | 'right' | 'phase'; orderId }
```

## Tasks
1. [ ] **Frame + ninja rules.** Tests: 1→3→5 ramen, 9 serves pass; clones go at the phase change; late keeps dish, drops combo, stays; pause stops `time` and stoves; no ordinary customers; time out = 0 stars; full guest refuses a dish; ramen in the first 6 unlocks. `levels.ts` drops `NO_BOSS`.
2. [ ] **Pictures + ninja on screen.** Cut all seven sheets. Seats, poses, counter x/9, smoke, intro, texts. Shots of intro / each phase / end → owner.
3. [ ] **Slime.** Tests: 1→2→5, no repeats in a phase, goblins walk out, king turns human. Screen + shots → owner.
4. [ ] **Dragon.** Tests: all 9 secrets; wrong crossed out and not accepted again; right ends at once; a first guess earns no less than a ninth; nothing about the secret in orders/events. Screen (row of 9) + shots → owner.
5. [ ] **Pirates.** Tests: captain 4 meat dishes; crew 8, at most 3 seated; the captain waits full. Screen + shots → owner.
6. [ ] **Numbers.** Bot on all boss levels 10–290 at 1.0 / 1.2 / 1.5; fix seconds and targets; tests hold the odds.
7. [ ] Notes, full checks, review, report.

## Hand-over facts (found while planning; nothing below is built yet)

- Status: not started. The counter was tidied first (`BranchGeo.plain`), so boss shots must be checked against the new layout.
- Poses on the sheets, in reading order (2 columns x 3 rows). Cut keys: `br_isekai_boss_<name>_<pose>`.
  - ninja: seal, ok (holding bowl), eat, full, wait, angry
  - slime: bounce, ok, order (sparkle), eat, angry (purple), human form
  - dragon: peeks at the menu, fall, eat, wrong (waves), right (fire), sulk
  - captain: entrance, ok, eat, full, wait, angry
  - slime crew: goblin, elder goblin, red-haired ogre, pink girl, demon ninja, purple mage
  - pirate boat: empty (top), with crew (bottom). Pirate crew: 8 (2 x 4, tight rows: cut by connected components)
- Bosses are `Order`s of kind `boss` with `cast {role, full}`. The dragon's `order.dishes` is the untried menu, so the bot and drag targets work; the secret is only in `kitchen.show`. An early right guess pays for the unguessed dishes. A round ends soon after everyone is served.
- Seats: ninja and slime in the middle (main at spot 2 of 5, about 200 apart); captain left, crew of 3 right.
- Tuning: ramen-only play is deterministic, so spread the bot's hands +-15% around speed 1.2 to get pass odds. The round's seconds decide passing; patience only moves money.
- `src/scenes/BranchMapScene.ts:78` shows the target as `targetCoins * 1.5`; it must use the show's own target.
- Tests that will have to change: `levels.test.ts` (isekai ordinary rounds and the filter), `guests.test.ts` (`bossRound()`, "only the inn's own customers come"), `balance.test.ts`.
