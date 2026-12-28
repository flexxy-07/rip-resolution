-- RIP Resolution: Supabase schema for friend betting
-- Run this in your new Supabase project's SQL Editor.

create table if not exists public.bets (
  grave_id   text not null check (char_length(grave_id) between 8 and 32),
  device_id  text not null check (char_length(device_id) between 8 and 64),
  name       text not null check (char_length(trim(name)) between 1 and 20),
  choice     text not null check (choice in ('die', 'survive')),
  created_at timestamptz not null default now(),
  constraint bets_grave_device_unique unique (grave_id, device_id)
);

-- Fast lookups when counting votes for a single grave
create index if not exists bets_grave_id_idx on public.bets (grave_id);

-- Row Level Security: anonymous users can read and insert only, never update or delete
alter table public.bets enable row level security;

revoke all on table public.bets from anon, authenticated;
grant select, insert on table public.bets to anon;

create policy "Anyone can read bets for a grave"
  on public.bets
  for select
  to anon
  using (true);

create policy "Anyone can place one bet per device per grave"
  on public.bets
  for insert
  to anon
  with check (
    choice in ('die', 'survive')
    and char_length(trim(name)) between 1 and 20
    and char_length(grave_id) between 8 and 32
    and char_length(device_id) between 8 and 64
  );

-- Enable live bet updates over Supabase Realtime
alter publication supabase_realtime add table public.bets;
