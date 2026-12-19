-- The character games use versioned JSON in the existing answer column.
-- Cleared answers retain empty tombstones so stale offline copies cannot restore them.
alter table public.attempts drop constraint if exists attempts_mode_check;
alter table public.attempts add constraint attempts_mode_check check (
  mode in ('vocabulary','idioms','tones','sentences','characters','grammar','examples','top-example')
);
notify pgrst, 'reload schema';
