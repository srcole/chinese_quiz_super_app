# Collocations work in progress

## Scope and current state

The canonical vocabulary file is `data/mmd_20260909.csv` and contains 9,199 records. Of these, 8,077 have a part of speech other than `sentence`; the other 1,122 are excluded. The live Supabase database was read on 2026-12-22 and also had 9,199 active `word` records.

The reviewed overlay is `data/collocations-reviewed.csv`. IDs 1–180 currently have exactly three collocations each. **7,897 eligible entries still need review.** The original CSV's `common_collocations` values are mostly blank; its populated values generally contain only one or two examples. The overlay takes precedence over those values when bundled content is built.

The app now shows the collocations as a numbered list in word feedback, under 常用搭配 in Chinese, and omits the field for sentence entries and sentence questions. The `study_content.payload` JSON already supports this key; no database schema migration is required.

## How to resume

1. Run `python3 scripts/collocations.py status` for counts.
2. Run `python3 scripts/collocations.py pending > /tmp/collocations-pending.csv` for the next entries. Work in source ID order so the stopping point is obvious.
3. Add rows to `data/collocations-reviewed.csv` with `id,chinese,common_collocations`. Separate exactly three distinct Chinese collocations with semicolons. Each should include the full headword. Check them for natural usage and the supplied English sense; do not use generic templates merely to reach three.
4. Run `python3 scripts/collocations.py sql` to regenerate `supabase/migrations/20261222_reviewed_collocations.sql`. This SQL updates only `payload.common_collocations` for matching active word IDs and headwords. It is safe to rerun, and it does not affect sentence rows, answers, or progress.
5. Run `npm run content:prepare` and `npm run typecheck`. The content preparation step also validates the overlay and updates the bundled fallback `public/content.json` (which is ignored by Git).

The SQL migration is **partial until all 8,077 eligible entries are reviewed**. The user requested one SQL command for the full database; give them the final generated SQL only once coverage is complete. Do not claim full coverage or run the partial migration as a complete solution.

## Quality note

No AI API key or external reviewed collocation source is available. The first 180 entries were composed during this task using the headword, gloss, source examples, and Chinese usage knowledge. They do not use the external dictionary that was briefly downloaded for a coverage check; that download and all temporary candidate files were deleted on 2026-12-23. The 180 entries have been structurally checked by the script but have not been independently checked against a corpus. The remaining 7,897 entries require the same editorial work or a trustworthy source.
