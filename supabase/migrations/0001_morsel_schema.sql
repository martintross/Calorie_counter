-- Morsel database setup.
-- Run once: Supabase dashboard → SQL Editor → New query → paste this file → Run.
-- Safe to run again; it only creates what's missing.
--
-- Each row belongs to one signed-in user (user_id). Row-level security means people can
-- only ever read or change their own rows, even though the app talks to the database directly.
-- Records are stored as JSON documents shaped like the app's types (mobile/src/lib/types.ts),
-- so the app and the database can't drift apart field by field.

-- Profile, goals, favorites and recent foods: one row per user.
create table if not exists public.profiles (
  user_id    uuid primary key default auth.uid() references auth.users (id) on delete cascade,
  profile    jsonb not null,
  favorites  jsonb not null default '[]'::jsonb,
  recents    jsonb not null default '[]'::jsonb,
  updated_at timestamptz not null default now()
);

-- One row per logged day: food entries, exercise and water.
create table if not exists public.days (
  user_id    uuid not null default auth.uid() references auth.users (id) on delete cascade,
  day        date not null,
  data       jsonb not null,
  deleted    boolean not null default false,
  updated_at timestamptz not null default now(),
  primary key (user_id, day)
);

create table if not exists public.weigh_ins (
  user_id    uuid not null default auth.uid() references auth.users (id) on delete cascade,
  day        date not null,
  lb         numeric(5, 1) not null,
  deleted    boolean not null default false,
  updated_at timestamptz not null default now(),
  primary key (user_id, day)
);

-- Foods typed in from a label, or found by barcode.
create table if not exists public.custom_foods (
  user_id    uuid not null default auth.uid() references auth.users (id) on delete cascade,
  id         text not null,
  data       jsonb not null,
  deleted    boolean not null default false,
  updated_at timestamptz not null default now(),
  primary key (user_id, id)
);

-- Saved meals and recipes.
create table if not exists public.meals (
  user_id    uuid not null default auth.uid() references auth.users (id) on delete cascade,
  id         text not null,
  data       jsonb not null,
  deleted    boolean not null default false,
  updated_at timestamptz not null default now(),
  primary key (user_id, id)
);

-- The server sets updated_at, so devices with wrong clocks still sync in the right order.
create or replace function public.touch_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

do $$
declare t text;
begin
  foreach t in array array['profiles', 'days', 'weigh_ins', 'custom_foods', 'meals'] loop
    execute format('drop trigger if exists touch_updated_at on public.%I', t);
    execute format('create trigger touch_updated_at before insert or update on public.%I for each row execute function public.touch_updated_at()', t);
    execute format('alter table public.%I enable row level security', t);
    -- Newer Supabase projects don't expose new tables automatically: let signed-in users reach them
    -- (the policy below still limits them to their own rows) and keep signed-out visitors out.
    execute format('grant select, insert, update, delete on table public.%I to authenticated', t);
    execute format('revoke all on table public.%I from anon', t);
    execute format('drop policy if exists "Own rows only" on public.%I', t);
    execute format('create policy "Own rows only" on public.%I for all to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id)', t);
    execute format('create index if not exists %I on public.%I (user_id, updated_at)', t || '_user_updated', t);
  end loop;
end;
$$;

-- "Delete account" in the app. Removes the signed-in user; every table above cascades.
create or replace function public.delete_my_account()
returns void
language sql
security definer
set search_path = ''
as $$
  delete from auth.users where id = auth.uid();
$$;

revoke execute on function public.delete_my_account() from public, anon;
grant execute on function public.delete_my_account() to authenticated;
