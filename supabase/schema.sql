-- Run once in the Supabase SQL Editor. Safe to rerun.
create table if not exists public.study_content (
  id text primary key,
  kind text not null check (kind in ('word', 'character', 'rule')),
  payload jsonb not null,
  active boolean not null default true,
  updated_at timestamptz not null default now()
);
alter table public.study_content enable row level security;
drop policy if exists "Read active study content" on public.study_content;
create policy "Read active study content" on public.study_content for select to authenticated using (active);
create table if not exists public.attempts (
  id uuid primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  item_id text not null,
  mode text not null check (mode in ('vocabulary','idioms','tones','sentences','characters','grammar','examples','top-example')),
  direction text not null,
  answer text not null,
  correct boolean not null,
  overridden boolean not null default false,
  multiple_choice boolean not null default false,
  created_at timestamptz not null,
  updated_at timestamptz not null
);
alter table public.attempts add column if not exists multiple_choice boolean not null default false;
create index if not exists attempts_user_history on public.attempts(user_id, item_id, mode, direction, created_at);
alter table public.attempts enable row level security;
drop policy if exists "Read own attempts" on public.attempts;
create policy "Read own attempts" on public.attempts for select to authenticated using ((select auth.uid()) = user_id);
drop policy if exists "Insert own attempts" on public.attempts;
create policy "Insert own attempts" on public.attempts for insert to authenticated with check ((select auth.uid()) = user_id);
drop policy if exists "Update own attempts" on public.attempts;
create policy "Update own attempts" on public.attempts for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
-- Atomic imports: removed content becomes inactive; learning history is retained.
create or replace function public.replace_study_content(items jsonb)
returns void language plpgsql security definer
set search_path = public
set statement_timeout = '60s' as $$
begin
  if items is null or jsonb_typeof(items) <> 'array' then
    raise exception 'Refusing non-array content import';
  end if;
  if jsonb_array_length(items) = 0 then
    raise exception 'Refusing empty content import';
  end if;
  perform pg_advisory_xact_lock(734029);

  -- Parse the large JSON payload once. An indexed staging table avoids repeatedly
  -- scanning/parsing it while checking which of the existing rows were removed.
  create temporary table incoming_study_content (
    id text primary key,
    kind text not null check (kind in ('word', 'character', 'rule')),
    payload jsonb not null
  ) on commit drop;
  insert into pg_temp.incoming_study_content(id,kind,payload)
    select x.id,x.kind,x.payload
    from jsonb_to_recordset(items) as x(id text,kind text,payload jsonb);
  analyze pg_temp.incoming_study_content;

  insert into public.study_content as existing(id,kind,payload,active,updated_at)
    select id,kind,payload,true,now() from pg_temp.incoming_study_content
    on conflict(id) do update
      set kind=excluded.kind,payload=excluded.payload,active=true,updated_at=now()
      where existing.kind is distinct from excluded.kind
         or existing.payload is distinct from excluded.payload
         or not existing.active;

  update public.study_content as existing set active=false,updated_at=now()
    where existing.active and not exists (
      select 1 from pg_temp.incoming_study_content as incoming
      where incoming.id = existing.id
    );
  drop table pg_temp.incoming_study_content;
end;
$$;
revoke all on function public.replace_study_content(jsonb) from public, anon, authenticated;
grant execute on function public.replace_study_content(jsonb) to service_role;
-- A delayed offline upload must not overwrite a newer grading override.
create or replace function public.keep_newer_attempt()
returns trigger language plpgsql set search_path = public as $$
begin
  if new.updated_at < old.updated_at then return old; end if;
  return new;
end;
$$;
drop trigger if exists keep_newer_attempt on public.attempts;
create trigger keep_newer_attempt before update on public.attempts
for each row execute function public.keep_newer_attempt();
-- Learner-written examples are separate from graded quiz attempts.
create table if not exists public.written_sentences (
  id uuid primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  word_id text not null,
  chinese text not null,
  pinyin text not null default '',
  english text not null default '',
  priority text not null default '',
  sentence text not null check (length(trim(sentence)) > 0),
  created_at timestamptz not null
);
create index if not exists written_sentences_user_history on public.written_sentences(user_id, created_at);
alter table public.written_sentences enable row level security;
drop policy if exists "Read own written sentences" on public.written_sentences;
create policy "Read own written sentences" on public.written_sentences for select to authenticated using ((select auth.uid()) = user_id);
drop policy if exists "Insert own written sentences" on public.written_sentences;
create policy "Insert own written sentences" on public.written_sentences for insert to authenticated with check ((select auth.uid()) = user_id);
notify pgrst, 'reload schema';
alter table public.written_sentences
  add column if not exists feedback_copied_at timestamptz,
  add column if not exists updated_at timestamptz;
update public.written_sentences set updated_at = created_at where updated_at is null;
alter table public.written_sentences alter column updated_at set default now();
alter table public.written_sentences alter column updated_at set not null;
drop policy if exists "Update own written sentences" on public.written_sentences;
create policy "Update own written sentences" on public.written_sentences for update to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create or replace function public.keep_newer_written_sentence()
returns trigger language plpgsql set search_path = public as $$
begin
  if new.updated_at <= old.updated_at then return old; end if;
  return new;
end;
$$;
drop trigger if exists keep_newer_written_sentence on public.written_sentences;
create trigger keep_newer_written_sentence before update on public.written_sentences
for each row execute function public.keep_newer_written_sentence();
notify pgrst, 'reload schema';
-- Personal priority history, independent of replace_study_content.
-- Reset events use null; the latest event for each word wins.
create table if not exists public.priority_changes (
  id uuid primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  word_id text not null,
  chinese text not null,
  original_priority text not null default '',
  new_priority integer check (new_priority between 1 and 10),
  updated_at timestamptz not null
);
create index if not exists priority_changes_user_history
  on public.priority_changes(user_id, word_id, updated_at, id);
alter table public.priority_changes enable row level security;
revoke all on public.priority_changes from anon, authenticated;
grant select, insert on public.priority_changes to authenticated;
drop policy if exists "Read own priority changes" on public.priority_changes;
create policy "Read own priority changes" on public.priority_changes
  for select to authenticated using ((select auth.uid()) = user_id);
drop policy if exists "Insert own priority changes" on public.priority_changes;
create policy "Insert own priority changes" on public.priority_changes
  for insert to authenticated with check ((select auth.uid()) = user_id);
notify pgrst, 'reload schema';
-- Apply before deploying the incremental-sync frontend, then reload open tabs.
-- Client updated_at remains the conflict-resolution clock. This separate server
-- revision tracks late/offline uploads without relying on device clocks.
begin;
create sequence if not exists public.history_sync_revision_seq;

create or replace function public.stamp_history_revision()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  -- Readers take the same transaction lock, so their cursor cannot pass an
  -- allocated revision whose transaction has not committed yet.
  perform pg_advisory_xact_lock(hashtextextended(new.user_id::text, 61202));
  new.sync_revision := nextval('public.history_sync_revision_seq');
  return new;
end;
$$;
revoke all on function public.stamp_history_revision() from public;

do $$
declare t text;
begin
  foreach t in array array['attempts', 'written_sentences', 'priority_changes'] loop
    execute format('alter table public.%I add column if not exists sync_revision bigint not null default 0', t);
    execute format('create index if not exists %I on public.%I (user_id, sync_revision)', t || '_sync_revision', t);
    -- z sorts after existing keep_newer_* conflict-resolution triggers.
    execute format('drop trigger if exists z_stamp_history_revision on public.%I', t);
    execute format('create trigger z_stamp_history_revision before insert or update on public.%I for each row execute function public.stamp_history_revision()', t);
  end loop;
end;
$$;

create or replace function public.pull_history_changes(history_table text, after_revision bigint default -1)
returns jsonb language plpgsql security invoker set search_path = public as $$
declare
  owner_id uuid := auth.uid();
  latest bigint;
  records jsonb;
begin
  if owner_id is null then raise exception 'Authentication required'; end if;
  if history_table not in ('attempts', 'written_sentences', 'priority_changes') then
    raise exception 'Invalid history table';
  end if;
  perform pg_advisory_xact_lock(hashtextextended(owner_id::text, 61202));
  execute format('select coalesce(max(sync_revision), 0) from public.%I where user_id = $1', history_table)
    into latest using owner_id;
  -- A single JSON result bypasses the API row limit, including initial syncs
  -- with more than 1,000 records. RLS and an explicit owner filter both apply.
  execute format('select coalesce(jsonb_agg(to_jsonb(h) - ''sync_revision'' - ''user_id''), ''[]''::jsonb) from public.%I h where user_id = $1 and sync_revision > $2 and sync_revision <= $3', history_table)
    into records using owner_id, after_revision, latest;
  return jsonb_build_object('cursor', latest::text, 'rows', records);
end;
$$;
revoke all on function public.pull_history_changes(text, bigint) from public, anon;
grant execute on function public.pull_history_changes(text, bigint) to authenticated;
notify pgrst, 'reload schema';
commit;

-- Enable the character games on existing installations too.
-- The character games use versioned JSON in the existing answer column.
-- Cleared answers retain empty tombstones so stale offline copies cannot restore them.
alter table public.attempts drop constraint if exists attempts_mode_check;
alter table public.attempts add constraint attempts_mode_check check (
  mode in ('vocabulary','idioms','tones','sentences','characters','grammar','examples','top-example')
);
notify pgrst, 'reload schema';
