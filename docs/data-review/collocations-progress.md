# Collocations review and Supabase import

## Scope and checkpoint

The reviewed targets are vocabulary **words with shared priorities 1–5 and 6**, excluding entries marked `phrase`, `idiom`, or `sentence` and source records that are typos, labels, or phrases despite their part-of-speech labels. Proper nouns generally remain in scope. The canonical source is `data/mmd_20260909.csv`; personal priority overrides do not change this shared-content target.

On 2026-12-28, live Supabase had 9,199 active `word` records. Of those, 338 had a nonempty `common_collocations` value. The priority 1–5 target had 3,587 records: 273 had a value, 3,314 were blank, and none had three semicolon-separated collocations. Live Supabase has not received the three-item reviewed overlay.

The reviewed overlay is `data/collocations-reviewed.csv`. It now holds **5,036** three-item entries: **all 3,567 eligible priority 1–5 words**, **all 1,457 eligible priority 6 words**, and 12 entries outside these scopes. Priority 1–5 coverage is 434/434, 914/914, 910/910, 797/797, and 512/512. Priority 6 had 1,483 records after the part-of-speech filter; 26 more source records were excluded as non-word labels, phrases, or inflected forms. There are no eligible words pending through priority 6.

The 20 priority 1–5 and 26 priority 6 excluded IDs are listed with reasons in `scripts/collocations.py` (`TARGET_EXCLUDED_IDS` and `P6_EXCLUDED_IDS`). Examples include ID 2745 `其本上` (a typo for `基本上`), ID 5247 `行 (表格)` (a disambiguation label), and priority 6 ID 1564 `渐行渐远` (a fixed expression). They are intentionally absent from the SQL. The source also has invisible characters in ID 238 (`哈密​​瓜`) and mixed script in ID 383 (`內裤`); the overlay matches their source spellings.

The app overlays this CSV on the source when building `public/content.json`. It shows collocations as a numbered list in word feedback and omits them from sentence questions. The `study_content.payload` JSON already supports this field, so no schema change is needed.

## Supabase import

Run the complete `supabase/migrations/20261229_priority_1_to_5_word_collocations.sql` file in the Supabase SQL Editor. It requires 3,567 matching active records by ID, Chinese spelling, priority, and part of speech. A mismatch aborts the transaction without applying a partial import. It then updates only `payload.common_collocations` (and `updated_at`) and reports the number of words with the expected values. The query is safe to rerun. No schema change is needed.

For priority 6, run the complete `supabase/migrations/20261229_priority_6_word_collocations.sql` file in the Supabase SQL Editor. It checks all 1,457 active records by ID, spelling, priority, and part of speech before updating them. This is a separate, rerunnable transaction; it does not repeat the priority 1–5 update.

Regenerate the files after any CSV change with `python3 scripts/collocations.py target-sql` or `python3 scripts/collocations.py p6-sql`. The older `sql` command rewrites a partial 2026-12-22 migration and is not a complete priority update.

## Quality note

No AI API key or external reviewed collocation source was used. The entries were composed from the headword, gloss, source examples, and Chinese usage knowledge. They passed structural validation and the app content build, but have no independent corpus review. The earlier 180 entries did not use the external dictionary that was briefly downloaded and deleted on 2026-12-23.
