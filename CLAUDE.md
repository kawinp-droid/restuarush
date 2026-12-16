# Restuarush: rules for Claude

Restuarush is a Thai mobile cooking game, a gift for the owner's partner. It is built with Phaser 3.90, TypeScript and Vite as a PWA, and tested with Vitest.
- Live site: https://kawinp-droid.github.io/restuarush/
- Project history and per-feature decisions: [docs/claude/project-notes.md](docs/claude/project-notes.md). Read it before starting a new version.

## Talking with the owner
- Reply in Thai. The owner is often remote, using a phone.
- Original art only. Never name other games in prompts or docs.
- Never include the owner's email or other personal details anywhere: commits, docs or external requests.

## Branches and deploy
- Work on `dev`. To deploy, push `dev:main`; GitHub Pages builds from main.
- On every deploy, bump the patch in `package.json`. The start screen shows `v<version>`. If the owner names a version, use it.
- `package-lock.json` has been stale since 0.4.6; leave it.
- Patches (bug fixes, balance, small UI): deploy when done and checked, unless the request could be read two ways.
- A new minor version, or several new systems at once: send screenshots and wait for the owner's OK ("เอาขึ้นได้") before pushing to main.
- For each later phase, ask again whether it ships as one minor release or as patches per part.
- Commits end with the Co-Authored-By line for the model in use.

## Screenshots
- For any change that shows in the game, send iPhone 13 landscape screenshots (844x390, deviceScaleFactor 2).
- Restate a terse design request as a picture before shipping it. Twice a short request was misread and went live wrong.
- **Every Playwright script must route-abort `'**/*supabase.co/**'`.** The bare `'**/supabase.co/**'` misses the project subdomain, and test shops then appear on the public ranking.
- Every test browser starts muted (`--mute-audio`): even a headless one plays through the owner's speakers.
- For offline dev, `.env.development.local` has `VITE_OFFLINE=1`. Scripts drive the game through `window.__game`.
- Put screenshot output in `.superpowers/` or `screenshots/`; both are git-ignored.

## Supabase (ranking, cloud save)
- The project URL and publishable key are in `src/net/config.ts`. SQL migrations are in `supabase/vNNN.sql`.
- **Never ask for or use the service_role / secret key.** The owner runs all SQL in the Supabase editor. Check results with public reads only.
- Newer Supabase projects need an explicit `grant` on each new table or column; without it, requests fail with 42501.
- The owner edits SQL on a phone, and that editor auto-inserts `)`. Keep brackets to a minimum.
- Rows can't be deleted from the client. Only the owner can delete them, in the SQL editor.

## Art
- New pictures are requested in `docs/art-request-NN-<topic>.md` (Thai, numbered). Send the file to the owner and ask them to generate the art.
- One sheet image per set, never one image per picture. List items in grid order and give a summary table (set → 1 image).
- Each prompt starts with the Master Style from `docs/art-prompts.md`. Use a green #00FF00 background and no text.
- The owner puts the sheets in `art-src/`. Claude cuts them with `scripts/cut-*.py`.
- Check in the browser first whether the current art already works. Only ask for what's needed, and mark optional pictures as optional.

## Balance
- Main shop and bosses: `playLikeAHuman(level, seed, speed)` in `tests/core/bossHuman.ts`. Check every boss level from 10 to 290.
- Chef contest: `playRoundLikeAHuman(round, seed, speed)` in `tests/core/contest/contestHuman.ts`.
- Bot speeds: 1.5 is a strong player (close to a real ~3★ player), 1.2 is average, 1.0 is relaxed.
- Players are well past level 200, so check every loop of a mechanic, not just the first.

## Workflow
- The superpowers plugin is used. Specs are in `docs/superpowers/specs/` and plans in `docs/superpowers/plans/`, named by date.
- Bigger features: brainstorm, write a spec, get the owner's approval, then write a plan.
- Tests come first (TDD). `npm test` must be green before every deploy.
- Files use LF line endings. Keep them LF when rewriting from scripts.
- `gh` is not installed. To check a deploy, use `git fetch` and `git log origin/main`.
