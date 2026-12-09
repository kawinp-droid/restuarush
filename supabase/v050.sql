-- v0.5.0: the chef contest board. Paste in the Supabase SQL editor once.
alter table public.shops add column if not exists contest_ms int check (contest_ms is null or contest_ms > 0);
create index if not exists shops_contest_idx on public.shops (contest_ms asc, updated_at) where contest_ms is not null;
