-- Duo runs finished with the bot partner are no longer ranked: clear the existing bot rows.
-- Run this once in the Supabase SQL editor. The game also filters with_bot out of the board
-- and refuses to post bot runs, so this only removes the rows already stored.
delete from public.duo_leaderboard where with_bot;
