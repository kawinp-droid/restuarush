-- v0.9.0: each shop's modular chef (avatar_config) for the ranking. Paste in the Supabase SQL editor once.
alter table public.shops add column if not exists avatar_config jsonb;
grant select, insert, update on public.shops to authenticated;
grant select on public.shops to anon;
