# Collocation translation SQL Editor batches

Run each SQL file below separately in the Supabase SQL Editor, in order. Each batch is safe to rerun. All 5070 records are included.
A successful batch returns equal values for `reviewed_word_count` and `words_with_expected_translations`.
If you stop, resume with the next unchecked batch. The original 1.16 MB migration file is too large for the SQL Editor.

After the last batch, you can check the total with:

```sql
SELECT count(*) AS translated_words
FROM public.study_content
WHERE kind = 'word' AND active
  AND nullif(payload->>'common_collocations_english', '') IS NOT NULL;
```

The result should be at least 5,070 if this is the same active word inventory.

- [ ] [batch-01.sql](batch-01.sql) — 845 records, IDs 1–938
- [ ] [batch-02.sql](batch-02.sql) — 845 records, IDs 939–2411
- [ ] [batch-03.sql](batch-03.sql) — 845 records, IDs 2412–4692
- [ ] [batch-04.sql](batch-04.sql) — 845 records, IDs 4693–6281
- [ ] [batch-05.sql](batch-05.sql) — 845 records, IDs 6282–7733
- [ ] [batch-06.sql](batch-06.sql) — 845 records, IDs 7735–9315
