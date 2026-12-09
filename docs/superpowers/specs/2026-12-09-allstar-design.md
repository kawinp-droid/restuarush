# ศึกเชฟเดือด All Star — design (v0.7.0)

## Why
v0.6.2 made the chef contest easy enough for a relaxed player (the user's partner kept losing at round 4).
Strong players lost their challenge and the ranking now compares easy runs. All Star gives the champions
a harder contest with its own cast and look, and the ranking counts only All Star.

## Goals
- A second contest mode, **All Star**, opened by the first contest win (normal mode).
- Difficulty = the contest numbers from before v0.6.1 (they were tuned so only a good player clears round 5):
  - `PATIENCE_ROUND` 0.8 / 0.65 / 0.5 / 0.42 / 0.38
  - `QUOTA` 10/10/8, 12/10/10, 12/12/10, 14/12/12, 15/12/12 (appetizer/main/dessert)
- A whole new cast (user's words: เปลี่ยนผู้เข้าแข่งขันหมดยกเซ็ต ให้ดูเก่งขึ้น เจนสนามแข่ง):
  - 4 new seasoned teammates;
  - the player in the new outfit;
  - 3 new head chefs (the judges);
  - outfit: white and black aprons (see art request 16).
- A new, grander arena (kitchen background and cutscene backgrounds).
- An **opening cutscene** the first time All Star is entered: contestants introduced one by one, then the judges.
- The **ranking's contest board counts only All Star** times.

## Non-goals
- No new dishes, stations or rules: same menu, same kitchen logic, same 5 rounds × 3 courses.
- Normal mode stays exactly as v0.6.2.
- No checkpoint (the user declined it for now).

## Anti-goals
- All Star must not feel like a reskin of the same difficulty.
- A normal-mode run must never reach the ranking.

## Decisions (Claude's calls, the user can correct)
- **Save:** `save.contest.allStar` is its own run, shaped like the normal run:
  - fields: round, order, runMs, playing, wins, bestMs, jumped, hatLost, lostOnClose, introSeen;
  - parsed and merged the same way;
  - `contest.allStar.unlocked` is true once `contest.wins > 0`.
- **Elimination:** as in normal mode, back to round 1. The All Star opening plays only the first time; it can be replayed from the hub.
- **Ranking:** `contest_ms` now carries the All Star best time.
  - No SQL change: the column stays, only its meaning changes.
  - Migration once: the save's existing normal `bestMs` (won on the old, hard numbers) is copied into `allStar.bestMs` and `allStar.wins`.
  - Ruling: wins in the v0.6.1–0.6.2 window (a few hours, easier numbers) are copied too. Telling them apart is not worth it.
- **Hub:**
  - The contest hub gets a mode switch, "ปกติ" / "All Star". All Star is locked, with a hint, until the first win.
  - The All Star look applies to the hub, the kitchen and the cutscenes.
- **Head chefs:** the 3 new judges keep the French / Japanese / Thai cuisines, so `ChefId` and the dishes stay. Only the art keys change by mode.
- **Champion:** All Star win → its own champion cutscene (the ceremony bg from set E), an All Star trophy and profile picture (set G).
- **Test link:** `?contest=1&allstar=1&round=N`.
- **Version:** v0.7.0, a new minor, so it waits for the user's OK before deploy.

## Opening cutscene (data in core/contest/cutscenes.ts, same panel system)
1. The arena from outside at night: fireworks, crowds of lights (bg `as_bg_gate`).
2. The player walks in, in the new outfit (bg `as_bg_runway`).
3–6. Each teammate, one panel each:
   - a spotlight on the runway and their intro pose;
   - a caption with their name and title, e.g. "ไฟ — แชมป์ย่างเหล็ก 3 สมัย".
7. The player's intro panel.
8. The judges' table lights up: the three judges, one after another (bg `as_bg_judges`).
9. All five line up on the arena floor, fireworks and confetti (bg `as_bg_arena`).

## Art
`docs/art-request-16-allstar.md`. Until it arrives, the scenes use the normal contest art with the new keys falling back to it, so the code can be built and tested first.
