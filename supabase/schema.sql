-- Restuarush ranking. Paste into Supabase → SQL editor → Run (safe to run again).
-- Also turn on: Authentication → Sign In / Providers → "Allow anonymous sign-ins".

create table if not exists public.shops (
  id            uuid primary key default auth.uid() references auth.users (id) on delete cascade,
  name          text        not null check (char_length(btrim(name)) between 1 and 48),
  stars         int         not null default 0 check (stars >= 0),
  best_level    int         not null default 0 check (best_level >= 0),
  endless_total bigint      not null default 0 check (endless_total >= 0),
  updated_at    timestamptz not null default now(),
  constraint stars_fit_levels check (stars <= 3 * best_level)
);

-- name: 16 visible characters in the game; Thai vowel and tone marks are extra code points, so the
-- database allows up to 48.

create or replace function public.shops_touch() returns trigger language plpgsql as $$
begin
  new.updated_at := now();
  return new;
end $$;

drop trigger if exists shops_touch on public.shops;
create trigger shops_touch before insert or update on public.shops
  for each row execute function public.shops_touch();

create index if not exists shops_challenge_idx on public.shops (stars desc, best_level desc, updated_at);
create index if not exists shops_endless_idx   on public.shops (endless_total desc, updated_at);

-- newer Supabase projects do not expose new tables to the API until granted; RLS below still limits rows
grant select on public.shops to anon, authenticated;
grant insert, update on public.shops to authenticated;

alter table public.shops enable row level security;

drop policy if exists "shops are public" on public.shops;
create policy "shops are public" on public.shops
  for select using (true);

drop policy if exists "insert own shop" on public.shops;
create policy "insert own shop" on public.shops
  for insert to authenticated with check (id = auth.uid());

drop policy if exists "update own shop" on public.shops;
create policy "update own shop" on public.shops
  for update to authenticated using (id = auth.uid()) with check (id = auth.uid());

-- no delete policy: rows cannot be deleted from the game

-- ---- Version gate ----
-- The version every player must be on. A game older than this shows "close the app and open it again".
-- After each release:  update public.app_version set version = '0.2.1' where id = 1;
create table if not exists public.app_version (id int primary key, version text not null);
grant select on public.app_version to anon, authenticated;
alter table public.app_version enable row level security;
drop policy if exists "version is public" on public.app_version;
create policy "version is public" on public.app_version for select using (true);
insert into public.app_version select 1, '0.2.0' on conflict do nothing;
