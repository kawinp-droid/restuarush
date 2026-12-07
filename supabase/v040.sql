-- Restuarush v0.4.0: cloud save, profile pictures. Paste into Supabase → SQL editor → Run (safe to run again).

create table if not exists public.saves (
  id uuid primary key references auth.users on delete cascade,
  data jsonb not null,
  updated_at timestamptz not null default now()
);

alter table public.saves enable row level security;

grant select, insert, update on public.saves to authenticated;

drop policy if exists "read own save" on public.saves;
create policy "read own save" on public.saves for select to authenticated using (id = auth.uid());

drop policy if exists "insert own save" on public.saves;
create policy "insert own save" on public.saves for insert to authenticated with check (id = auth.uid());

drop policy if exists "update own save" on public.saves;
create policy "update own save" on public.saves for update to authenticated using (id = auth.uid());

-- profile picture shown in the ranking
alter table public.shops add column if not exists avatar text;

-- a phone that logs in to an account from another phone removes its own old row, so the shop is not listed twice
grant delete on public.shops to authenticated;
drop policy if exists "delete own shop" on public.shops;
create policy "delete own shop" on public.shops for delete to authenticated using (id = auth.uid());
