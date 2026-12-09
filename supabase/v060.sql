-- v0.6.0: branch stars add to a shop's stars, so the old cap of 3 stars per main level would
-- refuse their uploads. Paste in the Supabase SQL editor once, before the game update goes live.
alter table public.shops drop constraint if exists stars_fit_levels;
