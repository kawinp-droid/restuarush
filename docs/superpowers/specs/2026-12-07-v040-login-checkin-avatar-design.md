# v0.4.0: Google login with cloud save, daily check-in, profile pictures

Approved in chat on 2026-12-07 ("ก. และลุยได้เลย").

## Why
The game is played on phones from different places: Messenger's in-app browser, Safari, and the home-screen app. Each one keeps its own save, so progress is split, and clearing the browser loses it. A Google login ties the save to the person. The daily check-in and the profile pictures give a reason to come back and make the ranking feel personal.

## Approaches (login)
- **A. Cloud save (picked).** Logging in links the save to the Google account. Rounds upload it, opening the game downloads it, and a picker asks which save to keep when both sides changed.
- B. Login only names the ranking row. Small, but it doesn't fix the split saves.
- C. Merge two saves automatically. Rejected: coins or items could be doubled or lost.

## Design
**Login**
- Supabase Google provider. The current anonymous user is linked with `linkIdentity`, so the id and the ranking row are kept.
- If that Google account already belongs to another user (logged in on another device), sign in to that user instead.
- In-app browsers (Messenger, Facebook, LINE, Instagram) get a note to open in Safari or Chrome instead of the button, because Google blocks login there.
- Playing without logging in stays as it is.
- Behind a config flag (`GOOGLE_LOGIN`) until the user has finished setting up Google Cloud and Supabase.

**Cloud save**
- New table `saves`: `id` = `auth.uid()`, `data` jsonb, `updated_at`. RLS limits each user to their own row.
- The save gains `savedAt`, stamped on every change, and `syncedAt`, the `savedAt` of the last version pushed or pulled.
- Sync rule, as a pure function in core:
  - no cloud row → push;
  - neither side changed → nothing;
  - only local changed → push;
  - only cloud changed → pull;
  - both changed → pull if the local save has no progress, else ask with a "which save" picker showing stars, coins and level.
- Push after each round and on leaving the menu screens (debounced). Pull on boot.

**Daily check-in**
- 7-day cycle of coins: 50, 80, 120, 160, 220, 300, 500.
- Missing a day starts again at day 1. One claim per day (local day key).
- A popup on the menu when there is something to claim. Works without login.

**Profile picture**
- Pick from the game's own characters:
  - customers 1–5: free;
  - helpers: free once the helper's station opens;
  - regulars: unlocked at 3 hearts;
  - the critic: unlocked after meeting him;
  - each boss: unlocked by passing one of its levels.
- Shown on the menu (replacing the ✎ name chip, which now opens a profile page with rename, picture and account) and in the ranking.
- New `avatar` column on `shops`. The client falls back to the old row shape if the column is not there yet.

## Left to the builder
Layout details, reward coin values within reason, wording.
