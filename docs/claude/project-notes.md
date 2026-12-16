# Restuarush project notes

These notes cover release history and the decisions the owner made. Rules for working on the project are in [CLAUDE.md](../../CLAUDE.md).

**Live: v0.7.7** (2026-12-11). The next version has not been decided; ask the owner.

## Release history
- **0.1.x**: first versions. The version number shows on the start screen from 0.1.1.
- **0.2.0** (2026-12-06): missions, decor, regulars/rider and BGM, shipped as one release.
- **0.2.x**: phase 3 shipped part by part: helpers, recipe upgrades, tip jar, sofa, pizza sauce and cheese.
- **0.3.0–0.3.5**: critic, rush hour and harder stars.
  - Helper stamina: a tired helper is 2.5× slower but never stops.
  - A boss every 10 levels: sumo, eater, influencer, rival.
  - Audio-start fix.
- **0.4.0**: daily check-in (50/80/120/160/220/300/500), 17 profile pictures unlocked by play, avatars in the Ranking.
- **0.4.1–0.4.2**: Google login and cloud save (`src/net/account.ts`, `src/core/cloudSync.ts`). `GOOGLE_LOGIN = true` in `src/net/config.ts`.
- **0.4.3**: keeping this device's save re-uploads the shop row.
- **0.4.4**: only the theme in use stays loaded, to save graphics memory.
- **0.4.5**: boot retries pictures that fail to download, and shows a "เน็ตหลุด" screen instead of missing boxes.
- **0.4.6**: boss balance.
  - Courses are capped: sumo 5, eater 13, influencer 9, rival 8.
  - Patience shrinks for 2 loops only.
  - Sumo burgers have at most 2 veg.
- **0.5.0–0.5.1**: chef contest (ศึกเชฟเดือด). See below.
- **0.6.0–0.6.4**: branch kitchens (สาขา). See below.
- **0.7.0–0.7.7**: All Star contest, contest checkpoint, prize money and Amphawa rework. See below.
- **0.9.28**: odd-dish hands-on guide in the main shop (`core/oddGuide.ts`): the first time each of the five mixed dishes (burger+mushroom/pepperoni/cheese/fries, pizza+meat) is ordered by the secret critic or the rival boss, the round waits and a hand walks the player through that very dish, step read from the live kitchen; served or skipped, the mix is remembered in `save.oddSeen` and never repeats. The text critic tip card still shows when the mix was already learnt.
- **0.9.29** (owner report, Android/Chrome stutter past level ~170): the level maps drew and hit-tested a tile (graphics + text + 3 star images) for every unlocked level, unbounded. Both maps now share a virtualised tile pool (`view/levelTiles.ts`, grid maths in `view/levelGrid.ts`): only the rows near the viewport exist (~35–49 tiles at any save size), recycled while scrolling; look, scroll bounds and tap behaviour unchanged.

## Chef contest (ศึกเชฟเดือด), v0.5.x and later
- Spec: `docs/superpowers/specs/2026-12-09-v050-chef-contest-design.md`. Code: `src/core/contest/*`. Test link: `?contest=1&round=N`.
- Format: 5 rounds × 3 courses.
  - The player plates, and takes over one more cook station each round. Teammates run the other stations.
  - There is no time limit: each course has a plate quota.
  - 3 lost hats knock the player out. Closing the app after a lost hat counts as a loss.
- The contest opens at 500 total stars (`CONTEST_UNLOCK_STARS`).
- Wrong combinations make `dish_mystery`, which must be cleared off the plate.
- v0.6.1/0.6.2 tuning (the partner kept losing round 4):
  - `PATIENCE_ROUND` is 0.8 / 0.65, then 0.5 flat from round 3.
  - Quota steps down one plate per round, from 12/11/10 to 8/7/6.
- Checkpoint (v0.7.0, both modes): a knock-out replays the same round. The lost attempt's time counts toward the run time. The hub has "เริ่มใหม่ตั้งแต่รอบ 1".

## All Star, v0.7.0 and later
- Spec: `docs/superpowers/specs/2026-12-09-allstar-design.md`. Art: request 16, cut with `scripts/cut-allstar.py`.
- Opens after the first normal-contest win. The cast, judges and outfit are all new (black jacket, white apron). It has its own 9-dish menu (`AS_DISHES` in `menu.ts`) and harder tables in `config.ts`.
- Stats are separate from normal mode.
  - v0.7.1 cleared the normal stats that v0.7.0 had copied in.
  - Ranking `contest_ms` holds the All Star best only.
- v0.7.2: the Ranking has a 4th tab for the normal contest, from the column `shops.contest_normal_ms` (`supabase/v072.sql`).
- v0.7.3: new All Star battle song.
- v0.7.4/0.7.6 prize money:
  - Normal contest: 20,000 for the first win, then 10,000 per win.
  - All Star: 100,000 for the first win, then 30,000 per win.
  - Players who were already champions get the first prize from a popup on the home screen.

## Branch kitchens (สาขา), v0.6.x and later
- Spec: `docs/superpowers/specs/2026-12-09-v060-branches-design.md`. The four branches are beach, kyoto, rooftop and amphawa.
- Look decisions the owner made (keep them):
  - Station counters look like the main shop's. Tall machines rise over the counter, and trays spill off the bottom of the screen.
  - The shop counter is low. Customers stand big behind it, all scaled to one height.
  - Amphawa: boats drift left to right only. People sit in the boat, cut off at the hull, with the order bubble beside the head. The owner supplied the BGM.
- v0.6.3: a hands-on guide for each new dish (`core/branch/guide.ts`).
- v0.6.4: machines open bit by bit, as in the main shop.
  - Fryers and boilers start as one machine.
  - A second one comes free when a dish needs it, or can be bought.
- v0.7.0: one-part dishes are served straight from the station, without a plate.
- v0.7.5: Amphawa's own geometry (`branchGeo` in `view/branchLayout.ts`).
  - The river is narrower, and the stations, food and trays are bigger.
  - Prices are ×1.75 (`BRANCH_PRICE_MULT`, raised from ×1.5 in v0.8.3), making it the best-paying branch by a clear margin.
  - The bot finds Amphawa easy, but people find it hard because the boats move.
- v0.7.7: with every upgrade bought, the two fryers and boilers no longer squeeze their neighbours.
- v0.8.3 (feedback: scores hard, UI small, pricey next to the beach): target multiplier 1.45 → 1.20 and dish prices ×1.5 → ×1.75 (displayed target ~3% lower, takings ~17% up, so the coin ratio for stars rises ~21%); boats spawn oftener (spawn ×0.85, gap 350 → 260; the target still uses the usual pace) and drift steadier (accel 1.5 → 1.0); boat order bubbles are bigger (dish icons 68×64 → 84×80, staggered up/down by boat so neighbours stay readable) and the sauce pots taller and wider (sauceH 110 → 132, wider sauce-box share); boat drop zones now actually use `DRIFT_DROP_PAD`. Unlock cost/gate unchanged (250,000 / main level 300) — the branch now pays its way instead.
- v0.8.4–v0.8.5 (branch star rule): v0.8.4 briefly made the target worth two stars in branches, but the owner found 1★ and 2★ sharing one coin target confusing, so v0.8.5 restored the original thresholds everywhere (1★ at the target, 2★ at 1.5×, 3★ = 2★ with nobody lost; branches use the shared `starsFor` again). What stays from v0.8.4: the branch map's pre-level modal now spells out all three rows with the 1.5× two-star figure (it used to show only the one-star target).
- v0.8.6 (Amphawa layout rework, owner-directed through several draft rounds): the fryer is gone — cracklings are pan-fried on the griddle (renamed simply กระทะ, two burners standard; they can burn now like other grill work, and the guide/tips follow the part's new station automatically). Order left→right: boiler → griddle → charcoal → coconut jar → dessert case → plates/sauces, stands tight (gaps of 2) in a 94%-wide kitchen anchored to the right; the griddle and charcoal run widest, coconut/dessert smallest. Scallion-corn stands under both the griddle and the dessert case; pork keeps its one tray under the boiler. Sauces are two stacked rows again but tall: the bottom row is station-tray tall and spills past the foot of the screen, the top row spills down behind it (its labels sit at the top of their own pots), pots packed at 118 spacing. Plates run in one horizontal row of four, right-aligned to the sauce pots, at the tray's foot almost touching the sauces, and drawn wider than their spacing (132, overlapping slightly) so a dish reads on a phone. The trash can stands at the far right. The river is wider again (UP 128 → 88, boats and bubbles lower), and order bubbles sit right beside the customer's head (offset 100 → 34, stagger ±14). Also fixed: the Thai drift tip said boats go right-to-left; they go left-to-right.
- v0.9.0 (recheck of the other three branches, beach untouched): Rooftop target multiplier 1.75 → 1.5 and VIP patience 0.9 → 0.95 (the bot never makes the mistakes VIP fines punish, so a slow player was stuck at ~1 star by level 80; now ~1.6); Kyoto's hot-tip window 6 s → 8 s; Rooftop slot discs smaller (48 → 38, oven window/pasta basket visible again) with a wider sauce share (sauceStep 128); tray labels bigger outside the beach (17pt station trays / 15pt sauces). Bot takings at level 120, average speed: beach 780/min, Kyoto 951, Rooftop 989, Amphawa 1,265.

## Duo co-op (ศึกคู่หูดูโอ้), v0.8.0
- Spec: `docs/superpowers/specs/2026-12-11-duo-coop-design.md`. Plan: `docs/superpowers/plans/2026-12-11-duo-coop.md`. Art: request 17 (one badge, optional hub background).
- Owner's decisions: pair by room code (or play with a bot partner), timed rounds scored in points, profile pictures stand in for characters until the modular chef is done, a lost round is replayed.
- Two phones, two halves of one kitchen. Role A cooks protein + sauce onto a shared 3-slot tray; role B cooks veg + pastry, takes from the tray, plates and serves. Roles swap each round.
- Split authority: the host runs the shared state and broadcasts STATE at 10 Hz; the guest sends numbered intents. Supabase Realtime Broadcast + Presence on channel `duo_<code>`.
- A dropped partner pauses the round 30 s, then the bot takes over (bot speed 1.2). Host migration and a version check (reload overlay) are in `src/core/duo/session.ts`.
- 3 rounds against 4 AI teams (`tournament.ts`); the HUD "เป้า" is the pace to the qualifying place (`targetScore`).
- Prize: 30,000 for the first win, then 15,000; with the bot, half.
- Ranking: a 5th tab, duo teams, from `duo_leaderboard` (`supabase/v080.sql`, insert-only; the host posts a champion run once).
- Code: `src/core/duo/*` (rules, no Phaser), `src/net/duoLink.ts`, `src/net/duoBoard.ts`, scenes `Duo*Scene.ts`, `duoSession.ts`, text in `src/i18nDuo.ts`.
- DEV test links: `?duo=bot&round=N` (round N with the bot, never saved) and `?duo=fake&seat=p1|p2` (two tabs paired over BroadcastChannel).
- Menu: the duo button sits beside the chef contest and opens with the contest (500 stars).
- 0.8.0 review fixes: a phone that comes back after the bot took its seat shows "บอทเล่นแทนคุณไปแล้ว" (phase `replaced`); solo and online runs have separate save slots (`run`, `soloRun`).
- 0.8.1: round 2's veg station has 7 parts; `partCells` now adds columns past 4 parts (two rows max). Before, the 5th-7th parts (shallots, berries, mango) were drawn off screen.
- 0.8.2 (menu layout): the branch button moved up beside Challenge and is narrower (130 vs 280, same row total as before); contest + duo stay as a centred pair in the row below. The locked branch button stacks its padlock over the label (too narrow for a side lock), and the locked duo label now wraps to two lines (it overflowed its button before).
- 0.8.7 (duo bot): B starts the most urgent order's plate as soon as its first part is at hand (was: only once every part had landed, so early parts sat blocking the tray), and clears the plate when its order has gone instead of building a dish nobody ordered. A pushes the ready part an open order still wants before an older surplus part. (Pre-cooking likely parts while idle was tried and dropped: scores fell 10–25% in sims — the tray and stations clogged with parts nobody had ordered yet.)

## Modular chef (เชฟของฉัน), v0.9.0
- Art: 24 bald bodies (2 genders × contest/casual/All Star rows), 16 hair parts (8 styles × 2, cut from the stand pose by pixel diff inside the head area, levelled to white for tinting), 2 empty champion frames (made locally from the originals). Generated with Cloudflare Workers AI klein 4B (`scripts/cf-image.mjs`, one item per call, `--ref` chain: female poses from the original art, male poses from the female bald pose + the chosen young-man stand ref); cut by `scripts/cut-chef.py` to `public/assets/mc_*.webp`. Raw generations live in `art-src/chef/raw/`.
- Code: `core/chef.ts` (config/palettes/`parseChef`/anchors), `view/chef.ts` (composite: grey-irises recoloured in the eye box, hair tinted multiply and placed by head anchor; portraits; framed trophy composites), `contestImage`/`branchImage` substitute the player's chef for the fixed player pictures (contest kitchen, all cutscenes incl. branch openings, champion frames/portraits), `ChefScene` editor from Profile + first-launch popup with a guided step-by-step tour (gender → hair → hair colour → eye colour → save; only the pointed-at control accepts taps). Save gains `chef`/`chefSeen`; avatar `chef` is first/free and the default when none is picked (picked pictures are kept). Ranking uploads `avatar_config` (`supabase/v090.sql`; reads/uploads fall back without the column).
- Duo opening: `duo_opening` reuses the All Star arena pictures — the pair walk in together and take their spotlight as a team (`duo_partner` layers drawn with `chefTexture`). The partner shown is an opposite-gender default sharing your colours: the duo session protocol does not carry the partner's chef config yet.
- Status 2026-12-13: deployed as v0.9.0 after the owner reviewed the screenshots (the game also works before `supabase/v090.sql` is run: ranking uploads/reads simply fall back without the column).
- Finished All Star shock poses arrived later as one combined 2×2 sheet from the owner (`art-src/chef/incoming/1797136235315.jpg`, cut by `cut-finished.py`): all four finished combos now cover every pose. Note the shock figures wear a red neckerchief the other All Star poses do not have. The finished suitcase figures walk left while the branch cutscene walks them in from the left, so that one finished pose is mirrored at composite time (`finishedTexture`).
- Owner direction later the same day: finished images only — the editor offers two hairstyles per gender (F: ponytail/bob, M: spiky/crew, `STYLE_OPTIONS` in `core/chef.ts`; `parseChef` falls back to the gender's first style) and is restyled to the owner's example screen (podium stage with the two style cards on the left, colour panel on the right, big save button bottom-right). The layered bald+hair path remains as fallback for poses/combos without a finished picture.

## Amphawa boats, dessert corner, woven fan (v0.9.21)
- New river background (`Gemini_Generated_Image_ed86tved86tved86`, 1920×1080) with the wooden pier flush with the divider (`deckTop = bg.height × 0.6105`, `counterY = COUNTER_Y`); the picture's deck is the kitchen floor, so the generated floor texture and `ensureAmphawaFloor` stay removed.
- Customers ride ready-made pictures instead of drawn people + hulls: four solo boats (`br_amphawa_guest_1..4`, each with its paddler) and three group boats (`br_amphawa_boat_awning/long/cover`, 2–4 riders each). Pairs (by order id) share one group picture, chosen by pair index so the three styles take turns; `computeSeats` places the two riders on fractions of that picture (`GROUP_FRACS`) and their containers only carry the order menus. A solo's own picture is hidden while it rides a shared boat; drift containers sit at depth 7 so a solo passing a tour boat slides behind it, and a solo that cannot fit on the near side of a group is parked on the far side (before, it could hide behind the group entirely).
- Solo riders are drawn `SOLO_W` wide (1.09 of the old boat) with the rider shifted onto the container's x (`SOLO_RIDER`); every old `boat_classic`/`boat_tour_*` picture and key is gone.
- Order menus: one layout pass after all orders draw (`layoutBubbles`) puts every drift menu above the boats (pairs at y 168, solos at 196, never on the hull art), pushes the row apart by 10 px and slides it inside the screen edges — so menus no longer overlap each other or a boat.
- The branch opening's boats use the same pictures (`byBoat` in `core/contest/cutscenes.ts`); the first customer arrives as `br_amphawa_guest_1` alone (the test allows that key in place of a `_cust_` picture), the twist brings two group boats. The cutscene's below-counter strip is a crop of the new background's deck (`br_amphawa_floor`, 1600×229, `counter(b)` picks it over `bg_kitchen`) so it stands on pier planks like the kitchen.
- The plate table grew for Amphawa (`grid.cols × 168`, centred over the sauces) so its plates stand apart instead of hiding each other; plate art stays 132 wide. Later owner direction: Amphawa serves on **three plates at most, upgrade included** (the `plates` upgrade is one level there, other branches two; old saves at level 2 clamp to three in `branchStats`), freeing the table's width for the cooking stations, and the row packs closer (136 px apart) centred over the four sauce pots — not the trash cell — so the rightmost plate clears the woven fan resting over the trash can.
- (Changed in v0.9.31, see below.) Lod chong has no tray: `lod_chong` is poured by the coconut jar (`make` with `coconut_milk`, two spots), so tapping the pot starts it; Amphawa now has five trays and the data test checks a fill station's spots equal its makes.
- The jar and dessert case are drawn 1.15×1.5 box, 128 px lower, with soft state badges instead of dark discs (the picture shows through); their stands are wider (175–190) and the kitchen cluster is 97% of the room and centred in it (`branchLayout` uses `left + (room − span)/2` for Amphawa instead of right-anchoring), so the coconut jar sits on the left with even air on both sides. The three cooking stations run big and near-equal (griddle 272–288, charcoal 258–272, boiler 252–268 natural width; grill spots spread at `AMPHAWA_SLOT_STEP` 116) — on an iPhone 13 landscape they render about 233 / 221 / 216 px wide, up from 193 / 185 / 165 before the three-plate cap.
- Woven fan (`br_amphawa_fan`): a shop upgrade (`branch.upg.fan`, one level, `MORE.cost × k`) that rests above the trash; drag it onto the griddle or charcoal grill for ×0.65 cook time there, with a rocking tween and a sizzle. Amphawa's griddle and charcoal are capped at two spots and no longer sell `more_griddle`/`more_charcoal`.
- Boat pay (owner direction): a served dish leaves the customer's bubble at once, and coins are paid **per boat** — a solo boat pays when its one customer is complete; a tour pair (consecutive arrivals, as the scene pairs them) pays both together only when everyone aboard is served in full. A customer served in full first stays with their coins held on the order (`held` in `kitchen.ts`, computed at that moment so totals/tips/combo are as before); the boat drifting off or the round ending releases held customers' pay on their own, the unserved get nothing. Their bubble draws nothing while held.
- Tutorial recheck (all 8 Amphawa dishes followed by scripted taps on the hand's points): the guide logic itself followed the current stations (boiler/griddle/charcoal/jar/case, pork from the boiler tray to the griddle), but tapping the badge on the big low jar/dessert-case pictures missed the slot zone (badge sits below the machine column), which stuck the lod chong / khanom krok guides — fill/shelf slot zones now centre on the badge. Also: the guide hand now points at a boat customer's bubble (not the empty seat), the drift tip text says the boat pays when everyone aboard is served, and the fan gets a one-time tip card the first round it is owned.
- Art cache fix (v0.9.22–v0.9.23, GitHub issue #1): redrawn pictures keep their file names, so the runtime art cache (StaleWhileRevalidate) served the old machine/tray art on the first launch after the v0.9.21 update (new code, old pictures). The version gate dropping the cache on takeover (v0.9.22) missed launches where the new worker took over before the page loaded, so the cache is now named per version (`art-<version>` in `vite.config.ts`): a new version always misses and fetches fresh art, and the gate drops other versions' art caches on launch.
- Boats never sail backward (owner report after v0.9.22): a solo boat nosing into a tour boat's parking zone was given a target astern of itself and visibly flowed back toward the start, and a tour hull could snap back when the push from the boat ahead released. Drift containers now never target a point behind their current x (they hold and move on when the way clears), and each pair's tour anchor is monotonic (`groupAnchors`).
- Uniform boat speed (owner, v0.9.26): every boat paddles at the same steady speed for the whole crossing (`DRIFT_TRAVEL_MULT` 2.7 × the level's base patience; `DRIFT_ACCEL` removed, so no hurrying up as patience falls), keeping arrival order and gaps with no overtaking (the core train gap remains as a backstop, and the solo far-side parking swing is gone). The crossing takes ~27–32 s, leaving time to cook and serve; the patience clock and its tip still run on their own time.
- Gradual boat entry and departure (owner, v0.9.27): boats spawn a full picture off the left edge (`DRIFT_START_X` −320) and sail in at the common speed — the edge clamps that flashed them to the screen edge and parked them there are gone (solo follows its core x unclamped; tour hulls ride at their true anchor, fading in as a pair forms). Speed reduced further (`DRIFT_TRAVEL_MULT` 3.8, ~39–46 s crossing). A boat served in full loses only its bubble, then accelerates away out of the scene — solo container and keyed tour hull alike (`departing` in `drawOrder`, `donePairs` in `syncBoatHull`) — instead of vanishing on the spot.
- Amphawa counter panels removed (issue #1 follow-up, v0.9.24): the jar/machine art in the owner's screenshot was the new art (not cache); the odd part was the tall pastel counter blocks and the big empty plate-tray inset standing behind the stations, which the wide machine pictures no longer cover. Amphawa's floor is the pier deck in its background, so `BranchScene` draws no counter block and no tray inset there (other branches unchanged) — stations, bins and plates sit straight on the deck.
- Dish names corrected (owner, v0.9.25): `pad_thai` is ผัดไทยหมู / Pork pad thai (its picture is the owner's pork pad thai art and the recipe uses grilled pork; the old ผัดไทยกุ้งสด name was left over from the pre-v0.9.21 shrimp recipe), `coconut_dessert` is ข้าวเหนียวมูนกะทิ / Sticky rice with coconut milk (matching its sticky-rice + coconut-milk recipe; its picture still shows skewers), and the shared `pork_skewers` part is หมูย่างเสียบไม้ / Grilled pork skewers so recipe cards read right for both หมูสะเต๊ะ and ผัดไทยหมู.
- Pause tutorial replay (owner, v0.9.25): tapping a dish in the pause screen's recipe list replays that dish's hands-on guide mid-round. The round is snapshotted first (`snapshotKitchen`) and restored untouched afterwards (`restoreKitchen`, order views rebuilt in place), then the pause screen reopens; skipping a replay saves no tips. Rows are tappable via `recipeCard`'s optional `onDish` (main-shop pause unchanged), with a hint line under the leave note. When the woven fan is owned, the pause screen also has a fan button replaying how to drag the fan onto the griddle/charcoal (`replayFan`, same snapshot/restore, fan target included); the fan's one-time tip card still shows on the first level entry after buying it.
- Trays a dish needs are always open (owner report, v0.9.30): a tray used to be locked with the station it stands under, so khanom krok (opens at level 4) could not get its scallion-corn tray until the griddle opened at level 7. Rooftop had the same hole: truffle for the caviar scallops, levels 7-12. `binOpen` (`core/branch/data.ts`) now opens a tray when its station is open or any dish on the menu uses it; a data test makes every dish on levels 1-30 of all four branches from open trays only.
- Menus sail in with their boats (owner, v0.9.30): `bubbleRow` (`src/view/bubbleRow.ts`) no longer holds a menu at the left screen edge while its boat is still off screen; only the right edge clamps. The Amphawa opening's boats now enter from the left, the way they sail in the kitchen and the way their pictures face.
- A boat's kind is fixed as it comes in (owner report, v0.9.31): the first order of a pair used to spawn as a solo boat and turn into a tour boat when the next order arrived. `Order.boat` (id of the first order aboard) is now set at spawn, and `trySpawn` brings both riders of a tour boat at once (`TOUR_CHANCE` 0.5, when a second spot is free). Scene and pay both group by `boat`, not by order-id pairs. An unserved tour boat sails out instead of vanishing.
- Coconut jar pours only coconut milk; lod chong comes from the dessert case (owner, v0.9.31). The case is open from level 1, with a lock on its khanom krok slot until that dish is on the menu (level 4). The lod chong guide has a new id (`dish2:lod_chong`, `MOVED` in `guide.ts`), so players who knew the old one see it once more.
- Tour riders' menus sit on their own sides (v0.9.31): `pairMenuX` had the sides swapped since v0.9.21, so the two menus crossed and touched. A tour rider's drop zone now covers that rider and their own menu.
- Amphawa target multiplier 1.2 → 1.0 (owner, v0.9.32): the owner served every boat and still got 1 star. Stars come from coins, only 9–11 customers fit a round, and 2 stars need 1.5× the target. A relaxed bot (speed 1.0) now averages about 2 stars from level 8 (was about 1.3–1.6); a test in `balance.test.ts` holds it at 1.6 or more.
- Amphawa bosses ask for at most 5 courses (owner, v0.9.33; `BRANCH_BOSS_MAX` in `kitchen.ts`): the eater asked for 6 at 60/100 and 7 from 140 on, and the average bot (1.2) filled it in only 15 and 7 rounds of 40. At 5 it is about 70% (300 seeds). Boss 150 already had 5 and is unchanged. Longer course patience made it worse (the bot serves the hurried boats first). Other branches are uncapped.
- Amphawa customers pay 10% more, star target unchanged (owner, v0.9.34; `BRANCH_PAY_MULT` in `levels.ts`, applied in `payout`, so bosses and critics too; fines and the boss bonus are not raised). Measured with the relaxed bot at level 61: 1.75 → 2.29 stars on average, clean rounds stuck at 1 star 60% → 33%. Luck of the orders still decides some rounds.
- New Amphawa customer boats (owner art, v0.9.36): 4 solo, 3 tour, each in three moods (`br_amphawa_guest_<n>_<mood>`, `br_amphawa_boat_<style>_<mood>`; `cut-branches.py --rides`). Fed up once past x 960 (`rideMood`), happy when served in full, angry if it leaves unserved. Opening cutscene uses them too. Picture only, no balance change. Bosses on `amphawa-bosses.jpg` are still to come (owner approved the design; needs a spec).
- End-of-round countdown in all 4 branches (owner, v0.9.35; `src/core/lastCall.ts`, drawn by `BranchScene.drawTimeBar`): time strip under the HUD (green, mustard from 20 s, red from 10 s), a tick each second and faster music in the last 10 s, big faded 3-2-1. The main shop is untouched.
- Screenshots for the owner: `.superpowers/shot-amphawa-solos-b.png` (kitchen, level 13), `shot-amphawa-cut-b.png`/`-cut-c.png` (opening, first customer and twist), `shot-amphawa-boatpay-held.png`/`-paid.png` (pair held at 0 coins, then +37/+91 together), `shot-guide-<dish>-*.png` (every Amphawa guide step), `shot-guide-fan-card.png`, `shot-pause-recipes.png`/`-replay-guide.png` (pause list + replay). Deployed as v0.9.21 on 2026-12-14 after the owner's "เอาขึ้นได้" (the whole Amphawa pass above, including the three-plate cap, boat pay and the tutorial fixes); art-cache, boat-direction, Amphawa panel, dish-name, pause-replay, uniform-boat-speed and boat entry/departure fixes followed as v0.9.22–v0.9.27.

## Deferred minors (known, not fixed)
- Chef contest:
  - A pause during the start countdown is ignored.
  - The empty protein station has no hint.
  - Any HTTP 400 hides the contest board.
  - `contest_ms` has no lower bound in SQL.
- Branches:
  - The Amphawa critic is unchanged.
  - The map boss ×1.5 is hard-coded.
  - `introSeen` is saved before the cutscene plays.
