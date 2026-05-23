-- Marrow — Supabase schema.
-- Paste this whole file into the Supabase SQL editor and run once.
-- Safe to re-run: uses "if not exists" / drops-and-recreates policies.

-- ─────────────────────────────────────────────────────────────
-- profiles (tracks whether defaults have been seeded for a user)
-- ─────────────────────────────────────────────────────────────
create table if not exists public.profiles (
  user_id     uuid primary key references auth.users on delete cascade,
  initialized boolean not null default false,
  updated_at  timestamptz not null default now()
);

-- ─────────────────────────────────────────────────────────────
-- entries — one row per (user, date). Morning attendance.
-- ─────────────────────────────────────────────────────────────
create table if not exists public.entries (
  user_id    uuid not null references auth.users on delete cascade,
  date       date not null,
  tongue     text not null default '',
  bristol    text,
  energy     text[] not null default '{}',
  notes      text not null default '',
  updated_at timestamptz not null default now(),
  primary key (user_id, date)
);
create index if not exists entries_user_date_idx on public.entries(user_id, date desc);

-- ─────────────────────────────────────────────────────────────
-- protocols
-- ─────────────────────────────────────────────────────────────
create table if not exists public.protocols (
  user_id    uuid not null references auth.users on delete cascade,
  id         text not null,
  name       text not null default 'untitled',
  dose       text not null default '',
  cadence    text not null default '',
  day        integer not null default 1,
  of_count   text not null default '',
  taken      boolean not null default false,
  position   integer not null default 0,
  updated_at timestamptz not null default now(),
  primary key (user_id, id)
);

-- ─────────────────────────────────────────────────────────────
-- plants (history + properties stored as jsonb on this row)
-- ─────────────────────────────────────────────────────────────
create table if not exists public.plants (
  user_id     uuid not null references auth.users on delete cascade,
  id          text not null,
  name        text not null default 'untitled',
  latin       text not null default '',
  family      text not null default '',
  fig         text not null default '',
  plate       text not null default '',
  properties  jsonb not null default '[]'::jsonb,
  quote       text not null default '',
  cite        text not null default '',
  first_met   text not null default '',
  carried_in  text not null default '',
  history     jsonb not null default '[]'::jsonb,
  position    integer not null default 0,
  updated_at  timestamptz not null default now(),
  primary key (user_id, id)
);

-- ─────────────────────────────────────────────────────────────
-- arc · bloodwork
-- ─────────────────────────────────────────────────────────────
create table if not exists public.bloodwork (
  user_id    uuid not null references auth.users on delete cascade,
  id         text not null,
  name       text not null default '',
  val        text not null default '',
  unit       text not null default '',
  arrow      text not null default '→',
  position   integer not null default 0,
  updated_at timestamptz not null default now(),
  primary key (user_id, id)
);

-- ─────────────────────────────────────────────────────────────
-- arc · imaging & clinician notes
-- ─────────────────────────────────────────────────────────────
create table if not exists public.imaging (
  user_id    uuid not null references auth.users on delete cascade,
  id         text not null,
  date       text not null default '',
  src        text not null default '',
  note       text not null default '',
  position   integer not null default 0,
  updated_at timestamptz not null default now(),
  primary key (user_id, id)
);

-- ─────────────────────────────────────────────────────────────
-- arc · baselines
-- ─────────────────────────────────────────────────────────────
create table if not exists public.baselines (
  user_id    uuid not null references auth.users on delete cascade,
  id         text not null,
  name       text not null default '',
  last       text not null default '',
  position   integer not null default 0,
  updated_at timestamptz not null default now(),
  primary key (user_id, id)
);

-- ─────────────────────────────────────────────────────────────
-- arc · anchors (birth chart, human design — keyed singletons)
-- ─────────────────────────────────────────────────────────────
create table if not exists public.anchors (
  user_id    uuid not null references auth.users on delete cascade,
  key        text not null,
  title      text not null default '',
  sub        text not null default '',
  updated_at timestamptz not null default now(),
  primary key (user_id, key)
);

-- ─────────────────────────────────────────────────────────────
-- Row-level security: each user only sees their own rows
-- ─────────────────────────────────────────────────────────────
do $$
declare t text;
declare tables text[] := array[
  'profiles','entries','protocols','plants',
  'bloodwork','imaging','baselines','anchors'
];
begin
  foreach t in array tables loop
    execute format('alter table public.%I enable row level security;', t);
    execute format('drop policy if exists %I on public.%I;', t || '_owner', t);
    execute format(
      'create policy %I on public.%I for all using (auth.uid() = user_id) with check (auth.uid() = user_id);',
      t || '_owner', t
    );
  end loop;
end$$;
