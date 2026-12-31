-- À exécuter dans Supabase SQL Editor après activation de l'authentification.
create table if not exists public.pointage_records (
  id uuid primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  date date not null,
  data jsonb not null,
  updated_at timestamptz not null default now()
);
create index if not exists pointage_records_user_date_idx on public.pointage_records(user_id,date);
alter table public.pointage_records enable row level security;
drop policy if exists "Users manage own pointages" on public.pointage_records;
create policy "Users manage own pointages" on public.pointage_records for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create table if not exists public.pointage_settings (
  user_id uuid primary key references auth.users(id) on delete cascade,
  data jsonb not null,
  updated_at timestamptz not null default now()
);
alter table public.pointage_settings enable row level security;
drop policy if exists "Users manage own settings" on public.pointage_settings;
create policy "Users manage own settings" on public.pointage_settings for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
