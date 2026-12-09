-- v0.7.2: the normal chef contest board. Paste in the Supabase SQL editor once.
alter table public.shops add column if not exists contest_normal_ms int check (contest_normal_ms is null or contest_normal_ms > 0);
create index if not exists shops_contest_normal_idx on public.shops (contest_normal_ms asc, updated_at) where contest_normal_ms is not null;
