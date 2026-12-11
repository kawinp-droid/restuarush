-- v0.8.0: the duo co-op leaderboard. Paste this once in the Supabase SQL editor.
-- Also check: Realtime -> Settings -> "Allow public access" is on (the duo rooms use Realtime channels).
-- Rows are insert-only: no update or delete from the game.
create table if not exists public.duo_leaderboard (
  id uuid primary key default gen_random_uuid(),
  submitter uuid not null default auth.uid(),
  team_name text not null,
  p1_name text not null,
  p1_avatar text,
  p2_name text not null,
  p2_avatar text,
  with_bot boolean not null default false,
  total_score int not null check (total_score between 1 and 100000),
  created_at timestamptz not null default now()
);
alter table public.duo_leaderboard enable row level security;
create policy "duo public read" on public.duo_leaderboard for select using (true);
create policy "duo insert own" on public.duo_leaderboard for insert to authenticated with check (submitter = auth.uid());
grant select on public.duo_leaderboard to anon, authenticated;
grant insert on public.duo_leaderboard to authenticated;
create index if not exists duo_leaderboard_score_idx on public.duo_leaderboard (total_score desc);
