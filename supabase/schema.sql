-- Swotbook: everything the site needs in the database, and the rules that protect it.
-- Paste all of this into Supabase > SQL Editor > New query, then click Run.
-- Safe to run more than once: nothing already saved is changed.
--
-- The site is allowed to do as little as possible. Nobody can reach a table, not even their own rows in it: everything goes through
-- one of these, and each one checks who's asking, and what it's been given, before it does anything:
--
--   save            saves somebody's own progress, up to limits that stop anyone filling the database up
--   load            gives it back to them
--   delete_account  what the "Delete my account" button calls
--   report          a mistake somebody has found. Read them in Supabase > Table Editor > reports
--   count_visit     how many devices opened the site each day: one number a day, nothing about who. Table Editor > visits
--   count_fault     what has broken on people's devices, and how many times. Table Editor > faults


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

-- Nobody can touch the table, signed in or not: progress goes through save() and load(), below. Row Level Security is a second lock on the
-- same door. If anybody were let in to look one day, by mistake or on purpose, they'd still only see their own rows.
revoke all on public.items from public, anon, authenticated;
alter table public.items enable row level security;
drop policy if exists "read own items" on public.items;
create policy "read own items" on public.items for select to authenticated using ((select auth.uid()) = user_id);

-- How it was done before: straight into the table, and out of it.
drop policy   if exists "add own items"    on public.items;
drop policy   if exists "change own items" on public.items;
drop policy   if exists "delete own items" on public.items;
drop trigger  if exists items_keep_newest  on public.items;
drop trigger  if exists items_room_new     on public.items;
drop trigger  if exists items_room_changed on public.items;
drop trigger  if exists items_added        on public.items;
drop trigger  if exists items_changed      on public.items;
drop trigger  if exists items_removed      on public.items;
drop function if exists public.items_keep_newest();
drop function if exists public.items_room();
alter table public.items drop constraint if exists items_key_size;
alter table public.items drop constraint if exists items_value_size;

-- The database tidies up old copies of things sooner than it otherwise would, so less room is wasted.
alter table public.items set (autovacuum_vacuum_scale_factor = 0.05, autovacuum_vacuum_threshold = 500,
                              toast.autovacuum_vacuum_scale_factor = 0.05, toast.autovacuum_vacuum_threshold = 200);


-- ---------- limits, so nobody can fill the database up ----------
-- An account can hold 12 MB. That's years of revision, and more than a phone or a laptop will keep for one website.
--
-- It can also only save so much in a day. Every time something is saved over, the old copy takes up room until the database has tidied
-- up, so somebody saving the same thing again and again could fill it, and a free database that fills its disk stops altogether. The
-- limit is 12 MB a day, or 5 MB in an account's first week, and both get smaller as the database fills up. All the new accounts together
-- have a limit as well, but each can always save a day's revision while there's plenty of room. So however many accounts somebody makes,
-- they can't use up the last of the room, and everyone who was here before them can carry on.
--
-- And it can only be sent 25 MB a day, because Supabase counts what goes out as well. Everything a keen student has comes to about 2.

-- The site can't reach anything in here.
create schema if not exists private;
revoke all on schema private from public, anon, authenticated;
drop function if exists private.items_added();
drop function if exists private.items_changed();
drop function if exists private.items_removed();
drop table    if exists private.items_held;

-- How big the whole database is, looked at about once a second while people are saving.
create table if not exists private.house (
  one   boolean     primary key default true check (one),   -- there's only ever one row
  most  bigint      not null default 450000000,             -- how big it should get: Supabase's free plan includes 500 MB. After moving to
                                                            -- Pro, run this:  update private.house set most = 7000000000 where one;
  size  bigint      not null default 0,                     -- how big it is
  fresh bigint      not null default 0,                     -- how much accounts in their first week have saved today, altogether
  at    timestamptz not null default '-infinity'            -- when it was last looked at
);
insert into private.house (one) values (true) on conflict do nothing;

create table if not exists private.accounts (
  id    uuid        primary key references auth.users (id) on delete cascade,
  held  bigint      not null,                               -- how much it holds, or a bit more: things saved over are counted twice until it's
                                                            -- counted again
  since timestamptz not null default now(),                 -- when it first saved something
  day   date        not null default current_date,
  wrote bigint      not null default 0,                     -- how much it's saved that day
  sent  bigint      not null default 0                      -- and how much it's been sent
);
alter table private.house    enable row level security;
alter table private.accounts enable row level security;
revoke all on private.house, private.accounts from public, anon, authenticated;

-- What's there already. (Accounts from before these limits don't count as new.)
insert into private.accounts (id, held, since)
  select user_id, sum(coalesce(pg_column_size(value), 0) + 200), now() - interval '30 days' from public.items group by user_id
  on conflict (id) do update set held = excluded.held;

-- Who's asking. It has to be somebody who's signed in, and whose sign-in hasn't been ended since, by them or by a new password: the pass a
-- browser holds would go on working for up to an hour otherwise.
create or replace function private.me() returns uuid
language plpgsql stable set search_path = '' as $$
declare me uuid := auth.uid();  pass uuid := (auth.jwt() ->> 'session_id')::uuid;  live boolean := true;
begin
  if me is null then
    raise exception 'Not signed in' using errcode = '42501';
  end if;
  begin
    select exists (select 1 from auth.sessions s where s.id = pass and s.user_id = me) into live;
  exception when insufficient_privilege or undefined_table or undefined_column then
    live := true;   -- if Supabase stops allowing this one day, everything else still works
  end;
  if not live then
    raise exception 'Signed out' using errcode = '42501';
  end if;
  return me;
end $$;
revoke all on function private.me() from public, anon, authenticated;


-- ---------- saving ----------
-- Saves some of your progress: a list of {key, value, deleted, updated_at}. It can only ever be your own, whatever you send. When
-- something here is newer than what's sent, the newer one stays. The answer is the time it was saved, by the database's clock.

create or replace function public.save(things jsonb) returns timestamptz
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := private.me();
  today date := (now() at time zone 'utc')::date;
  n bigint;  size bigint;  bad boolean;  spare bigint;  room bigint;  sorry text;
  a private.accounts;  h private.house;
begin
  -- 1. Look at what's been sent. Anything wrong with it is found here, before anything is written.
  if pg_column_size(things) > 2000000 then
    raise exception 'Too much at once' using errcode = '54000';
  end if;
  -- 200 for each thing, on top of what's in it: about what the database needs to keep track of it
  select count(*), coalesce(sum(coalesce(pg_column_size(x.value), 0) + 200), 0),
         coalesce(bool_or(x.key is null or char_length(x.key) not between 1 and 300 or x.updated_at is null
                          or pg_column_size(x.value) > 300000), false)
    into n, size, bad
    from jsonb_to_recordset(things) as x(key text, value jsonb, updated_at timestamptz, deleted boolean);
  if n = 0 then
    return now();
  end if;
  if bad or n > 1000 then
    raise exception 'Not something that can be saved' using errcode = '23514';
  end if;

  -- 2. Is there room for it? If there isn't, it stops before anything's written.
  select * into h from private.house where one;
  if h.at < now() - interval '1 second' then   -- one save goes and looks, and the rest don't wait for it
    perform 1 from private.house where one and at < now() - interval '1 second' for update skip locked;
    if found then
      update private.house set at = now(), size = pg_database_size(current_database()),
        fresh = (select coalesce(sum(x.wrote), 0) from private.accounts x where x.day = today and x.since > now() - interval '7 days')
       where one returning * into h;
    end if;
  end if;
  select * into a from private.accounts x where x.id = me;
  spare := greatest(0, h.most - h.size);
  -- The disk itself must never fill up, or the database stops altogether. A free one is 2 GB, and the database's own journal can take 1.
  -- (When it's nearly full, Supabase asks everything to stop writing. What comes in from the site carries on all the same, so look.)
  room := case when h.size > h.most * 1.8 or current_setting('default_transaction_read_only')::boolean then 0
               when coalesce(a.since, now()) > now() - interval '7 days'
                    then greatest(case when spare > h.most / 4 then 400000 else 0 end, least(5000000, spare / 100, h.most / 5 - h.fresh))
               else greatest(200000, least(12000000, spare / 40)) end;
  sorry := case when room < 50000 then 'No room just now' else 'Too much saved today' end;
  if size + (case when a.day = today then a.wrote else 0 end) > room then
    raise exception '%', sorry using errcode = '53400';
  end if;
  insert into private.accounts as x (id, held, day, wrote) values (me, size, today, size)   -- an account that's been deleted stops here
    on conflict (id) do update set held = x.held + size, wrote = case when x.day = today then x.wrote else 0 end + size,
                                   sent = case when x.day = today then x.sent else 0 end, day = today
    returning * into a;
  if a.wrote > room then   -- a few came at once
    raise exception '%', sorry using errcode = '53400';
  end if;
  if a.held > 12000000 and size > 200 * n then   -- taking things away is always all right
    select coalesce(sum(coalesce(pg_column_size(i.value), 0) + 200), 0) + size into a.held from public.items i where i.user_id = me;
    if a.held > 12000000 then
      raise exception 'This account is full' using errcode = '53400';
    end if;
    update private.accounts x set held = a.held where x.id = me;
  end if;

  -- 3. Save it.
  insert into public.items as i (user_id, key, value, deleted, updated_at, server_at)
    select distinct on (x.key) me, x.key, case when x.deleted then null else x.value end, coalesce(x.deleted, false), x.updated_at, now()
      from jsonb_to_recordset(things) as x(key text, value jsonb, updated_at timestamptz, deleted boolean)
     order by x.key, x.updated_at desc
    on conflict (user_id, key) do update
      set value = excluded.value, deleted = excluded.deleted, updated_at = excluded.updated_at, server_at = excluded.server_at
      where excluded.updated_at >= i.updated_at;
  return now();
end $$;
revoke all on function public.save(jsonb) from public, anon, authenticated;
grant execute on function public.save(jsonb) to authenticated;

-- Gives your progress back: what the server received from `since` on, oldest first, starting after the thing called `after` if there's
-- more than one from that moment. It sends up to 1,000 things or about a megabyte at a time, so ask again from the last one until `more`
-- is false. `now` is the time here, to ask from the next time.
create or replace function public.load(since timestamptz default '-infinity', after text default '') returns jsonb
language plpgsql security definer set search_path = '' as $$
#variable_conflict use_column
declare
  me uuid := private.me();
  today date := (now() at time zone 'utc')::date;
  found_rows jsonb;  n bigint;  all_n bigint;  size bigint;
begin
  -- Just the question itself: a search can be hung on the end of it, and one can be made that takes the database for ever to answer.
  if current_query() ~ '~|@@' then
    raise exception 'Not something that can be asked' using errcode = '22023';
  end if;
  if (select x.sent from private.accounts x where x.id = me and x.day = today) > 25000000 then
    raise exception 'Too much sent today' using errcode = '53400';
  end if;
  with mine as (
    select i.key, i.value, i.deleted, i.updated_at, i.server_at, coalesce(pg_column_size(i.value), 0) + 200 as size
      from public.items i
     where i.user_id = me and i.server_at >= load.since and (i.server_at, i.key) > (load.since, load.after)
     order by i.server_at, i.key limit 1001
  ), added_up as (
    select *, row_number() over w as nth, sum(size) over w as total from mine window w as (order by server_at, key)
  ), page as (
    select * from added_up where nth = 1 or (nth <= 1000 and total <= 1000000)
  )
  select coalesce(jsonb_agg(jsonb_build_object('key', key, 'value', value, 'deleted', deleted, 'updated_at', updated_at,
                                               'server_at', server_at) order by nth), '[]'),
         count(*), (select count(*) from mine), coalesce(max(total), 0)
    into found_rows, n, all_n, size from page;
  if size > 5000 then   -- the usual answer is next to nothing, and isn't worth writing down
    update private.accounts x set sent = case when x.day = today then x.sent else 0 end + size,
                                  wrote = case when x.day = today then x.wrote else 0 end, day = today
     where x.id = me;
  end if;
  return jsonb_build_object('rows', found_rows, 'more', n < all_n, 'now', now());
end $$;
revoke all on function public.load(timestamptz, text) from public, anon, authenticated;
grant execute on function public.load(timestamptz, text) to authenticated;

-- An account can have details of its own kept with it, up to about a million letters of them. Swotbook doesn't use any, so there's no
-- reason for them to be big.
create or replace function private.big_details() returns trigger
language plpgsql set search_path = '' as $$
begin
  raise exception 'Too many details' using errcode = '53400';
end $$;
revoke all on function private.big_details() from public, anon, authenticated;
do $$
begin
  drop trigger if exists small_details_only on auth.users;
  create trigger small_details_only before insert or update of raw_user_meta_data on auth.users
    for each row when (octet_length(new.raw_user_meta_data::text) > 4000) execute function private.big_details();
exception when insufficient_privilege then
  null;   -- if Supabase stops allowing this one day, everything else still works
end $$;


-- ---------- deleting your account ----------
-- Deletes whoever is signed in, and everything they've saved, for good. It can't be pointed at anybody else.

create or replace function public.delete_account() returns void
language plpgsql security definer set search_path = '' as $$
declare me uuid := private.me();
begin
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
drop policy   if exists "anyone can report" on public.reports;   -- how it was done before
drop trigger  if exists reports_room on public.reports;
drop function if exists private.reports_room();

-- At most 200 an hour, 1,000 a day and 5,000 altogether, so nobody can fill the database up with them. Once there are 5,000, the ones
-- you've ticked make way for new ones.
create or replace function public.report(about text, problem text, note text default null, words text default null,
                                          version text default null) returns void
language plpgsql security definer set search_path = '' as $$
#variable_conflict use_variable
begin
  if coalesce(trim(about), '') = '' or coalesce(trim(problem), '') = '' then
    return;
  end if;
  if (select count(*) from public.reports r where r.at > now() - interval '1 hour') >= 200
  or (select count(*) from public.reports r where r.at > now() - interval '1 day') >= 1000 then
    raise exception 'Too many reports just now' using errcode = '53400';
  end if;
  if (select count(*) from public.reports) >= 5000 then
    delete from public.reports r where r.id in (select d.id from public.reports d where d.done order by d.id limit 500);
    if not found then
      raise exception 'Too many reports just now' using errcode = '53400';
    end if;
  end if;
  insert into public.reports (about, problem, note, words, version)
    values (left(trim(about), 200), left(trim(problem), 40), left(note, 1000), left(words, 3000), left(version, 40));
end $$;
revoke all on function public.report(text, text, text, text, text) from public, anon, authenticated;
grant execute on function public.report(text, text, text, text, text) to anon, authenticated;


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
