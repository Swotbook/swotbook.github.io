-- Swotbook: everything the site needs in the database, and the rules that protect it.
-- Paste all of this into Supabase > SQL Editor > New query, then click Run.
-- Safe to run more than once: nothing already saved is changed.
--
--   items           people's progress, one row per thing. Each account can only see and change its own
--   delete_account  what the "Delete my account" button calls
--   reports         mistakes people have reported. Look at them in Supabase > Table Editor > reports
--   visits          how many devices opened the site each day: one number a day, nothing about who. Table Editor > visits
--   faults          what has broken on people's devices, and how many times. Table Editor > faults


-- ---------- people's progress ----------

-- One row per piece of data (a homework task, a flashcard's schedule, a setting...).
create table if not exists public.items (
  user_id    uuid        not null default auth.uid() references auth.users (id) on delete cascade,
  key        text        not null,                 -- e.g. 'hw:abc123', 'srs:b:ma-proof:0', 'pref:target'
  value      jsonb,                                -- the data itself (null when deleted)
  deleted    boolean     not null default false,   -- true = removed on some device
  updated_at timestamptz not null,                 -- when it was changed on the device
  server_at  timestamptz not null default now(),   -- when the server received it (used to fetch changes)
  primary key (user_id, key)
);
create index if not exists items_user_server_at on public.items (user_id, server_at);

-- Never let an older change overwrite a newer one, and stamp every write with the server time.
create or replace function public.items_keep_newest() returns trigger
language plpgsql set search_path = '' as $$
begin
  if tg_op = 'UPDATE' and new.updated_at < old.updated_at then
    return null;            -- skip: the stored version is newer
  end if;
  new.server_at := now();
  return new;
end $$;
revoke all on function public.items_keep_newest() from public, anon, authenticated;

drop trigger if exists items_keep_newest on public.items;
create trigger items_keep_newest before insert or update on public.items
  for each row execute function public.items_keep_newest();

-- Row Level Security: each signed-in person can only see and change their own rows.
alter table public.items enable row level security;

drop policy if exists "read own items"   on public.items;
drop policy if exists "add own items"    on public.items;
drop policy if exists "change own items" on public.items;
drop policy if exists "delete own items" on public.items;

create policy "read own items"   on public.items for select to authenticated using ((select auth.uid()) = user_id);
create policy "add own items"    on public.items for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "change own items" on public.items for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "delete own items" on public.items for delete to authenticated using ((select auth.uid()) = user_id);

-- Someone who isn't signed in can't touch the table at all, and someone who is can only do these four things.
revoke all on public.items from public, anon, authenticated;
grant select, insert, update, delete on public.items to authenticated;


-- ---------- limits, so nobody can fill the database up ----------
-- They're far more than years of revision needs: 60,000 things or 40 MB an account, 300,000 letters a thing.

alter table public.items drop constraint if exists items_key_size;
alter table public.items add  constraint items_key_size   check (char_length(key) between 1 and 300) not valid;
alter table public.items drop constraint if exists items_value_size;
alter table public.items add  constraint items_value_size check (value is null or octet_length(value::text) <= 300000) not valid;

-- How much each account holds, kept up to date as things are saved. (Counting it all again on every save would take
-- longer and longer as an account grew.) It's in a schema that the site can't reach.
create schema if not exists private;
revoke all on schema private from public, anon, authenticated;

create table if not exists private.items_held (
  user_id uuid   primary key references auth.users (id) on delete cascade,
  n       bigint not null,   -- how many things
  bytes   bigint not null    -- and how big they are altogether
);
alter table private.items_held enable row level security;
revoke all on private.items_held from public, anon, authenticated;

create or replace function private.items_added() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into private.items_held as h (user_id, n, bytes)
    select user_id, count(*), coalesce(sum(octet_length(value::text)), 0) from new_rows group by user_id
    on conflict (user_id) do update set n = h.n + excluded.n, bytes = h.bytes + excluded.bytes;
  if exists (select 1 from private.items_held h where (h.n > 60000 or h.bytes > 40000000) and h.user_id in (select user_id from new_rows)) then
    raise exception 'This account is full' using errcode = '53400';
  end if;
  return null;
end $$;

create or replace function private.items_changed() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  update private.items_held h set bytes = greatest(0, h.bytes + d.more)
    from (select user_id, sum(size) as more
            from (select user_id,  coalesce(octet_length(value::text), 0) as size from new_rows union all
                  select user_id, -coalesce(octet_length(value::text), 0) from old_rows) x
           group by user_id) d
   where h.user_id = d.user_id and d.more <> 0;
  if exists (select 1 from private.items_held h where h.bytes > 40000000 and h.user_id in (select user_id from new_rows)) then
    raise exception 'This account is full' using errcode = '53400';
  end if;
  return null;
end $$;

create or replace function private.items_removed() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  update private.items_held h set n = greatest(0, h.n - d.n), bytes = greatest(0, h.bytes - d.size)
    from (select user_id, count(*) as n, coalesce(sum(octet_length(value::text)), 0) as size from old_rows group by user_id) d
   where h.user_id = d.user_id;
  return null;
end $$;
revoke all on function private.items_added()   from public, anon, authenticated;
revoke all on function private.items_changed() from public, anon, authenticated;
revoke all on function private.items_removed() from public, anon, authenticated;

drop trigger if exists items_room_new     on public.items;   -- how it was done before
drop trigger if exists items_room_changed on public.items;
drop function if exists public.items_room();
drop trigger if exists items_added   on public.items;
drop trigger if exists items_changed on public.items;
drop trigger if exists items_removed on public.items;
create trigger items_added   after insert on public.items referencing new table as new_rows
  for each statement execute function private.items_added();
create trigger items_changed after update on public.items referencing old table as old_rows new table as new_rows
  for each statement execute function private.items_changed();
create trigger items_removed after delete on public.items referencing old table as old_rows
  for each statement execute function private.items_removed();

-- What's there already.
insert into private.items_held (user_id, n, bytes)
  select user_id, count(*), coalesce(sum(octet_length(value::text)), 0) from public.items group by user_id
  on conflict (user_id) do update set n = excluded.n, bytes = excluded.bytes;


-- ---------- deleting your account ----------
-- Deletes whoever is signed in, and everything they've saved, for good. It can't be pointed at anybody else.

create or replace function public.delete_account() returns void
language plpgsql security definer set search_path = '' as $$
declare me uuid := auth.uid();
begin
  if me is null then
    raise exception 'Not signed in' using errcode = '42501';
  end if;
  delete from public.items where user_id = me;
  delete from auth.users where id = me;
end $$;
revoke all on function public.delete_account() from public, anon, authenticated;
grant execute on function public.delete_account() to authenticated;


-- ---------- reporting a mistake ----------
-- Anyone can send a report, signed in or not, and nothing says who it came from. Nobody can read them through the site.

create table if not exists public.reports (
  id      bigint generated always as identity primary key,
  at      timestamptz not null default now(),
  about   text not null check (char_length(about) between 1 and 200),     -- which card or question, e.g. 'b:ph-waves:3'
  problem text not null check (char_length(problem) between 1 and 40),    -- what's wrong with it, from a short list
  note    text check (char_length(note) <= 1000),                         -- anything they added
  words   text check (char_length(words) <= 3000),                        -- what it said at the time
  version text check (char_length(version) <= 40),                        -- of the site
  done    boolean not null default false                                  -- for you to tick when you've dealt with it
);
create index if not exists reports_at on public.reports (at);
alter table public.reports enable row level security;
revoke all on public.reports from public, anon, authenticated;
grant insert (about, problem, note, words, version) on public.reports to anon, authenticated;
drop policy if exists "anyone can report" on public.reports;
create policy "anyone can report" on public.reports for insert to anon, authenticated with check (true);

-- At most 300 an hour, 2,000 a day and 50,000 altogether, so nobody can fill the database up with them.
create or replace function private.reports_room() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if (select count(*) from public.reports where at > now() - interval '1 hour') >= 300
  or (select count(*) from public.reports where at > now() - interval '1 day') >= 2000
  or (select count(*) from public.reports) >= 50000 then
    raise exception 'Too many reports just now' using errcode = '53400';
  end if;
  return new;
end $$;
revoke all on function private.reports_room() from public, anon, authenticated;
drop trigger if exists reports_room on public.reports;
create trigger reports_room before insert on public.reports for each row execute function private.reports_room();


-- ---------- how many people are using it ----------
-- The site adds one the first time a device opens it each day. Nothing about the device or the person is kept.

create table if not exists public.visits (
  day     date   primary key,
  devices bigint not null
);
alter table public.visits enable row level security;
revoke all on public.visits from public, anon, authenticated;

create or replace function public.count_visit() returns void
language sql security definer set search_path = '' as $$
  insert into public.visits as v (day, devices) values ((now() at time zone 'Europe/London')::date, 1)
    on conflict (day) do update set devices = v.devices + 1;
$$;
revoke all on function public.count_visit() from public, anon, authenticated;
grant execute on function public.count_visit() to anon, authenticated;


-- ---------- when something breaks ----------
-- If the site goes wrong on somebody's device it says what broke and in which kind of browser, never who it was or what they'd
-- typed. The same fault on the same day is one row, with how many times it's happened. They're kept for 90 days.

create table if not exists public.faults (
  day     date   not null,
  version text   not null check (char_length(version) between 1 and 40),   -- of the site
  what    text   not null check (char_length(what) between 1 and 400),
  times   bigint not null,
  primary key (day, version, what)
);
alter table public.faults enable row level security;
revoke all on public.faults from public, anon, authenticated;

create or replace function public.count_fault(fault text, site text) returns void
language plpgsql security definer set search_path = '' as $$
declare
  d date := (now() at time zone 'Europe/London')::date;
  w text := left(trim(fault), 400);
  v text := left(trim(site), 40);
begin
  if coalesce(w, '') = '' or coalesce(v, '') = '' then return; end if;
  update public.faults f set times = f.times + 1 where f.day = d and f.version = v and f.what = w;
  if found then return; end if;
  if (select count(*) from public.faults f where f.day = d) >= 200 then return; end if;   -- nobody can fill the database up with them
  delete from public.faults f where f.day < d - 90;
  insert into public.faults as f (day, version, what, times) values (d, v, w, 1)
    on conflict (day, version, what) do update set times = f.times + 1;
end $$;
revoke all on function public.count_fault(text, text) from public, anon, authenticated;
grant execute on function public.count_fault(text, text) to anon, authenticated;
