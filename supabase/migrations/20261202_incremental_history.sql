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
