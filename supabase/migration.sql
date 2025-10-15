create extension if not exists pgcrypto;
create extension if not exists "uuid-ossp";

create table if not exists profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text,
  photo_url text,
  blood_type text,
  allergies text,
  medications text,
  emergency_note text,
  created_at timestamptz default now()
);

create table if not exists contacts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references profiles(id) on delete cascade,
  channel text not null check (channel in ('email','sms','whatsapp','voice','messenger','instagram')),
  value text not null,
  priority int default 1,
  is_verified boolean default false,
  verify_token text,
  created_at timestamptz default now()
);

create table if not exists tags (
  id text primary key,
  user_id uuid references profiles(id) on delete set null,
  status text not null default 'unclaimed' check (status in ('unclaimed','active','suspended')),
  activation_token text,
  ble_uid text,
  last_seen_at timestamptz,
  created_at timestamptz default now()
);

create table if not exists audit_logs (
  id bigserial primary key,
  actor text not null,
  action text not null,
  meta jsonb,
  created_at timestamptz default now()
);

create table if not exists alert_usage (
  id bigserial primary key,
  user_id uuid not null references profiles(id) on delete cascade,
  channel text not null,
  year int not null,
  month int not null,
  count int not null default 0,
  unique(user_id, channel, year, month)
);

alter table profiles enable row level security;
create policy "own profile" on profiles
  for select using (auth.uid() = id)
  with check (auth.uid() = id);

alter table contacts enable row level security;
create policy "own contacts" on contacts
  for select using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

alter table tags enable row level security;
create policy "public read unclaimed" on tags for select using (true);
create policy "owner read" on tags for select using (auth.uid() = user_id);
create policy "owner update" on tags for update using (auth.uid() = user_id);
