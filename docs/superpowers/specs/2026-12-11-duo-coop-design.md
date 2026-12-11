# ศึกคู่หูดูโอ้ (Duo Co-op Tournament): design (v0.8.0)

Source: the owner's design doc `duo_co_op_tournament_design.md` (kept outside the repo), refined with the owner on 2026-12-11.
Lines marked **(Claude's call)** were filled in by Claude and not discussed. Everything else is the owner's decision.

## Why
The game is a gift for the owner's partner. This mode lets the two of them cook together on two phones. Each phone sees only half
the kitchen, so the two players have to rely on each other and talk while they play. Strangers are not the audience. Playing
alone uses a bot partner.

## Goals
- Two players, two phones, landscape, each in their own half of a contest kitchen, facing each other across the counter. The partner's
  figure stands opposite.
- A shared **pass tray with 3 slots** is the only link between the two halves.
- **Role A** runs the `protein` and `sauce` stations. **Role B** runs `veg`, `pastry` and the plate, and serves. Roles swap every round.
- A **3-round knockout** against 4 AI teams: 5 teams → 3 → 2 → champion.
- Pairing by **room code** (owner: ก). There is also **"เล่นกับบอท"**: a bot partner for playing alone.
- **Timed rounds scored by points** (owner: ก): about 3 minutes each, then the teams are ranked against the AI teams.
- Losing a round **replays the same round**, like the contest checkpoint (Claude's call, given to the owner and not objected to).
- Champion runs go to a `duo_leaderboard` table and a new Ranking tab.

## Non-goals
- Random matchmaking with strangers. There is no `duo_rooms` table: the room code alone pairs the phones.
- More than 2 players, spectators, or chat. The players talk in person or on a call.
- New contest dishes. The mode reuses the normal and All Star menus.

## Anti-goals
These would make the mode a failure even if it technically works.
- Taps on your own stations feel laggy. Player 2 must feel exactly as responsive as player 1.
- One dropped phone ruins the game for the other player.
- Supabase cost leaves the free tier, or the mode needs the secret key.
- Test runs or screenshot scripts post to the public leaderboard.

## Constraints
- Phaser 3.90 + TypeScript, Vitest, landscape 844x390 on iPhone 13. Game logic is pure TS under `src/core/duo/`, with no Phaser.
- Supabase: publishable key only, with anonymous auth as today (`src/net/ranking.ts` `userId`). The owner runs the SQL on a phone, so it
  should use few brackets and include explicit `grant`s.
- **Partner figure:** v0.8.0 ships with the partner's **profile picture** (owner, 2026-12-11: "ใช้รูปโปรไฟล์ไปก่อน").
  - The modular character system (branch `claude/modular-character-*`, built by another session) plugs into `PartnerFigure` in a
    later patch.
  - That happens once its branch is merged into `dev`, and only when the owner says so.
- This is a new minor version (v0.8.0): send iPhone 13 screenshots and wait for "เอาขึ้นได้" before pushing to main.

## Approaches considered (networking)
1. **Split authority (chosen by the owner).** Each phone runs its own stations locally, so taps are instant. P1, the host, owns what both
   players share: the order queue, tray, timer and score. The host broadcasts a snapshot about 10 times a second, and the guest sends
   intents.
2. **Host runs everything.** This is the simplest, but every guest tap waits a round trip (0.2–0.5 s on mobile data). Rejected:
   it breaks the first anti-goal.
3. **Lockstep.** Both phones simulate the same game and exchange only taps. Any float or ordering drift splits the games apart, and
   that is hard to debug. Rejected as too risky for this game.

## How it plays

### Flow
1. The home screen gets a **"ศึกคู่หูดูโอ้"** button. It unlocks with the contest, at 500 stars (`CONTEST_UNLOCK_STARS`)
   **(Claude's call)**.
   - The owner's partner already plays the contest, so both phones pass this gate.
   - The gate is checked on each phone, for the hub button only. Joining with a code is never blocked by the host.
2. The duo hub has three buttons: **สร้างห้อง**, **ใส่รหัส** and **เล่นกับบอท**.
   - Creating a room shows a 4-character code, drawn from letters and digits that are easy to tell apart (no 0/O/1/I/L). The creator
     is P1, the host.
   - Joining: the guest types the code and becomes P2. A third phone gets "ห้องเต็ม".
   - A wrong code, or a room nobody is in, shows "ไม่พบห้อง" after a few seconds.
3. Lobby: both profile pictures and names, plus a **พร้อม** button each. When both are ready, the host starts: `TOURNAMENT_INIT`.
4. Rounds 1–3: a countdown, about 180 s of play, then the round result (a standings board).
5. Champion: a celebration, prize money on each phone, the crossed golden chef-hats badge, and the run is posted to the leaderboard.

### Screen (each phone)
```
┌──────────────────────────────────────────────┐
│ orders 1 2 3 4 (both see all)  ⏱ 2:41  pts 120 │
│      [ partner figure, facing us ]             │
│ ════ counter ══ [tray □ □ □] ══════════════    │
│  A: protein grill   sauce pot                  │
│  B: veg board   pastry oven   plate → serve    │
└──────────────────────────────────────────────┘
```
- Both players see the full order queue, the timer and the team score. A needs the queue to know what to cook.
- **A's side:** cooking works as in the contest (2 spots per station, cook time, burn time for the parts in `BURNS`). Tapping a
  ready part sends it to the first free tray slot. If the tray is full, the part stays on the station and keeps its burn timer:
  that is the tension.
- **B's side:** B's own cooked parts wait on B's own pass shelf (contest `SHELF_CAP` rules). Tapping a tray item moves it straight
  onto the plate. Plating, the mystery-dish rule, clearing and serving work as in the contest. To serve, tap the plate and then an
  order.
- B can make some dishes without A (all-B dishes such as `creme_brulee` and `chocolate_fondant`) and serves them alone: the owner's
  "Solo Quick Orders".
- The tray carries parts one way only, from A to B. Tray items never burn.
- **Partner figure:** stands behind the counter facing the player, with states `IDLE`, `COOKING` and `BURN_WARN` (taken from the
  partner's `PARTNER_ANIM`).
  - Until the modular character system lands, it is the partner's profile picture (`avatarArt`) with simple tweens: a bob while
    cooking, a shake on burn warning.
  - The figure sits behind one interface, `PartnerFigure { setState(s); setProfile(p) }`, so the modular avatar plugs in there.

### Menus per round (from the owner's doc)
| Round | Teams | Dishes | Source |
|---|---|---|---|
| 1 Qualifying | 5 → 3 | tuna_tartare, miso_salmon, miang_kham, matcha_pannacotta | normal `DISHES` |
| 2 Semi-final | 3 → 2 | wine_steak, pumpkin_soup, lamb_massaman, creme_brulee, mango_sticky_rice | normal `DISHES` |
| 3 Final | 1 v 1 | beef_wellington, lobster_bisque, wagyu_garlic_rice, river_prawn_tamarind, chocolate_fondant | `AS_DISHES` |

The dishes are mixed courses. A plain course-by-course stage would leave role A with almost nothing to do on dessert.

**Roles:** round 1: P1 = A, P2 = B. Round 2 swaps them. Round 3 swaps back **(Claude's call: the doc only says the roles swap)**.
A replayed round keeps that round's roles.

### Orders, scoring and the knockout (Claude's call on all numbers; tune them with the bot sim)
- Orders: at most 4 open at once, one new order every ~3 s while there is room. Each dish is drawn from that round's list, weighted
  away from dishes that are already open. Patience is about 60 s, with less in later rounds.
- Points:
  - A served dish scores 10 per part (30/40/50), plus a speed bonus of up to +50% for the patience left.
  - Serving the wrong dish to an order costs −10, and so does an order that runs out of patience.
  - There are no hats: the clock ends the round.
- AI teams:
  - 4 named teams, made from the contest cast's teammate pictures (normal tm1–tm4 and the All Star cast as pairs), so there is no
    new art.
  - Each round, each team gets a score drawn from its own range. The ranges are tuned so that a duo of two bots at speed 1.2
    (average) usually clears round 1, and needs 1.5 (strong) to win the final often.
  - The standings board reveals the AI scores at the end of the round. A small "เป้า" line during play shows the score needed to
    qualify.
- Qualifying: 3rd place or better in round 1, 2nd or better in round 2, 1st in round 3. Missing it replays the same round with new
  AI scores.
- Prize money on each player's own save **(Claude's call)**: 30,000 for the first duo win, then 15,000 per win. Bot runs pay half.

### Bot partner
- It is built on `teammatesTick`-style logic over `partsNeeded`. It plays role A or role B in the half-kitchen interface.
  - As A: cooks what the open orders need, and pushes to the tray before anything burns.
  - As B: cooks its parts, takes from the tray, plates and serves the order with the least patience left.
- It has a speed knob like `contestHuman` (1.0 / 1.2 / 1.5). The default for "เล่นกับบอท" is 1.2.
- The same bot takes over a dropped player's half (see below), and it drives the balance simulation in tests.

## Networking

### Transport
- Supabase Realtime **Broadcast + Presence** on channel `duo_${code}`, through the supabase-js client already loaded by
  `src/net/ranking.ts` (`client()`). There are no tables during play.
- Free tier: a game is about 10 minutes at roughly 15 messages a second, counting both directions plus presence. That is around
  10,000 messages, against a 2,000,000-a-month free quota and 200 concurrent connections. It fits comfortably.
- The owner may need to confirm that **Realtime → Settings → "Allow public access"** is on, so anonymous clients can join public
  channels. This is the default; it goes in the SQL file's notes.
- In offline/dev mode (`SUPABASE_URL === ''`), only "เล่นกับบอท" is shown.

### Who owns what
- **Each phone (local, instant):** its own stations' slots and cooking. Role B also owns its shelf and plate.
- **The host (P1):** the tournament (`TOURNAMENT_INIT`: AI teams and seed), the round clock, the order queue, the tray, the score and
  the standings. The host sends a `STATE` snapshot about 10 times a second: orders, tray, score and time left.
- **Why the tray needs no locking:** only A adds to it, and only B takes from it.
  - A's view of the tray can only be fuller than the truth, so a push A makes is never refused.
  - B's view can only show fewer items than the truth, so a pop B makes never misses.
  - The host applies both in order of arrival and broadcasts the result.
- **Serving:** B serves locally (the plate leaves at once) and sends `ORDER_SERVED { orderId, dishId, msLeft }`. The host scores it.
  If that order has gone by then, the host scores it against another open order for the same dish. If there is none, the plate is
  wasted with no penalty.

### Messages
The owner's names are kept, and a few are added.

| Message | Sender | Contents |
|---|---|---|
| `HELLO` | both | profile (name, avatar), game version |
| `TOURNAMENT_INIT` | host | seed, AI teams |
| `ROUND_START` | host | round, roles, start time |
| `STATE` | host | orders, tray, score, time left (~10 Hz) |
| `TRAY_PUSH` / `TRAY_POP` | A / B | part id / slot |
| `ORDER_SERVED` | B | order id, dish id |
| `PARTNER_ANIM` | both | `IDLE` / `COOKING` / `BURN_WARN`, on change only |
| `ROUND_END` | host | standings |
| `PAUSE` / `RESUME` / `BOT_TAKEOVER` | host or survivor | when a phone drops |

- A version mismatch in `HELLO` shows "อัปเดตเกมก่อนนะ" on the older phone, which reuses `versionGate`.
- Message types and state changes live in pure `src/core/duo/protocol.ts`. Tests run two clients over a fake in-memory channel,
  with latency and drops added.

### A phone drops out (Claude's call, told to the owner)
- Presence shows the partner gone, or there has been no message for 3 s. The game pauses on both sides, and the remaining phone shows
  "รอคู่หู… 30".
- If the partner is back within 30 s, the game resumes. The returning phone gets the last `STATE` plus its own station state, which
  it kept locally.
- After 30 s, the bot takes over the missing half (`BOT_TAKEOVER`), and the run is marked as having a bot.
- If the host is the one that dropped, the guest becomes host. It already holds the latest shared state from the snapshots.
- Closing the app in the middle of a round is not a loss. The round replays on the next attempt.
- When the bot takes over, it starts that half with empty stations (and, for role B, an empty shelf and plate). Anything on the dropped
  phone is lost. Phones never send their half's state **(Claude's call: this keeps `STATE` small)**.

### Whose save holds the run (Claude's call)
- The tournament run (current round, total so far, AI teams, seed) lives on the **host's** save, like a contest run. `TOURNAMENT_INIT`
  sends it to the guest. A host with a run in progress resumes it, whoever joins.
- The guest keeps no checkpoint. It only gets the prize when the team wins.
- If the guest becomes host after a drop, the guest saves the run too, so it can resume from either phone.

## Data (`supabase/v080.sql`)
One table: `duo_leaderboard`. Rows are insert-only, with no update and no delete from the client.
- Columns:
  - `id` (uuid, default gen_random_uuid)
  - `submitter` (uuid, default auth.uid())
  - `team_name`: "ชื่อ1 & ชื่อ2"
  - `p1_name`, `p1_avatar`, `p2_name`, `p2_avatar`
  - `with_bot` (bool)
  - `total_score`: int, checked between 1 and 100000
  - `created_at`
- RLS:
  - Public select.
  - Insert for authenticated users where `submitter = auth.uid()`.
  - `grant select` to anon and authenticated; `grant insert` to authenticated.
- The host posts once, for champion runs only.
- `total_score` is the sum of the **winning attempts** of rounds 1–3. Failed attempts are not counted, so replays cannot inflate it.
  **(Claude's call)**
- `with_bot`:
  - It is true when a bot played any part of the run: solo "เล่นกับบอท" or a takeover after a drop.
  - The prize is halved only for solo bot runs. A takeover does not halve it. **(Claude's call)**
- Ranking: a 5th tab, **ดูโอ้**, with the top total scores. Bot runs show a bot icon **(Claude's call)**.
- Screenshot and test scripts block `'**/*supabase.co/**'` as always.

## Code layout (Claude's call)
- `src/core/duo/`:
  - `menu.ts`: round dishes and roles
  - `round.ts`: shared state; orders, tray, score, clock
  - `half.ts`: one role's half-kitchen, reusing the contest's slot, cook and plate rules
  - `bot.ts`
  - `tournament.ts`: AI teams, standings, qualifying, replay
  - `protocol.ts`
  - `progress.ts`: save, prize
- `src/net/duoLink.ts` wraps the Supabase channel behind a `DuoLink` interface. The fake link used in tests implements the same
  interface.
- Scenes:
  - `DuoHubScene`: create, join and bot
  - `DuoLobbyScene`
  - `DuoScene`: play
  - `DuoResultScene`: standings
- Station drawing is reused from `ContestScene` / `view/` helpers where it can be lifted out cleanly.
- Test link: `?duo=bot&round=N`.

## Art
- No new art is needed to play: the mode reuses contest kitchens, station art, dish art, cast pictures and profile pictures.
- New art: the **crossed golden chef-hats badge**, and optionally a duo hub background. They go in one sheet,
  `docs/art-request-NN-duo.md`. The partner's figure comes from the modular character system.

## Left to the builder
- Exact numbers: patience, order rate, points, AI score ranges, and the role-A workload. Tune them with the bot duo sim (speeds
  1.0 / 1.2 / 1.5) over many seeds.
  - If A idles too much in round 1, weight the orders toward A-heavy dishes rather than change the roles.
- How to lift the contest station drawing into shared view helpers without changing how the contest looks.
- Reconnect details within the rules above.
