"""Track and export English translations of every displayed collocation.

Usage:
  python3 scripts/collocation-translations.py init
  python3 scripts/collocation-translations.py status
  python3 scripts/collocation-translations.py pending
  python3 scripts/collocation-translations.py apply data/collocation-translations-batch.txt
  python3 scripts/collocation-translations.py sql
  python3 scripts/collocation-translations.py sql-batches
"""

import csv
import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
SOURCE = ROOT / "data/mmd_20260909.csv"
COLLOCATIONS = ROOT / "data/collocations-reviewed.csv"
TRANSLATIONS = ROOT / "data/collocations-translated.csv"
MIGRATION = ROOT / "supabase/migrations/20261231_collocation_translations.sql"
BATCH_DIR = ROOT / "supabase/sql-editor/collocation-translations"
BATCH_SIZE = 845


def read_rows(path):
    with path.open(encoding="utf-8-sig", newline="") as handle:
        return list(csv.DictReader(handle))


def phrases(value):
    return [item.strip() for item in value.split(";") if item.strip() and item.strip() != "-"]


def target_rows():
    reviewed = {row["id"]: row for row in read_rows(COLLOCATIONS)}
    target = []
    for word in read_rows(SOURCE):
        if word["part_of_speech"].strip().lower() == "sentence":
            continue
        collocations = reviewed.get(word["id"], word)["common_collocations"]
        if phrases(collocations):
            target.append({
                "id": word["id"],
                "chinese": word["chinese"],
                "priority": word["priority"].strip(),
                "part_of_speech": word["part_of_speech"],
                "common_collocations": collocations,
            })
    return target


def load_translations(target):
    rows = read_rows(TRANSLATIONS)
    by_id = {row["id"]: row for row in rows}
    if len(by_id) != len(rows) or set(by_id) != {row["id"] for row in target}:
        raise ValueError("Translation IDs do not match current collocation inventory")
    for word in target:
        row = by_id[word["id"]]
        if row["chinese"] != word["chinese"] or row["common_collocations"] != word["common_collocations"]:
            raise ValueError(f"Stale collocation text for word {word['id']}")
        translated = row["common_collocations_english"].strip()
        if translated:
            values = [part.strip() for part in translated.split(";")]
            if len(values) != len(phrases(word["common_collocations"])) or any(not part for part in values):
                raise ValueError(f"Translation count mismatch for word {word['id']}")
    return rows


def render_sql(payload, heading, instructions):
    data = json.dumps(payload, ensure_ascii=False, separators=(",", ":"))
    if "$translations$" in data:
        raise ValueError("Unsafe SQL dollar quote in data")
    expected = len(payload)
    return f"""-- {heading}
-- {instructions}
-- Also writes common_collocations, so earlier collocation imports are not required.
BEGIN;
CREATE TEMP TABLE reviewed_collocation_translations ON COMMIT DROP AS
SELECT * FROM jsonb_to_recordset($translations$
{data}
$translations$::jsonb)
  AS item(id text, chinese text, priority text, part_of_speech text,
          common_collocations text, common_collocations_english text);

DO $check$
DECLARE matched_count integer;
BEGIN
  SELECT count(*) INTO matched_count
  FROM pg_temp.reviewed_collocation_translations AS reviewed
  JOIN public.study_content AS content
    ON content.id = 'word:' || reviewed.id
   AND content.kind = 'word'
   AND content.active
   AND content.payload->>'chinese' = reviewed.chinese
   AND content.payload->>'priority' = reviewed.priority
   AND content.payload->>'part_of_speech' = reviewed.part_of_speech;
  IF matched_count <> {expected} THEN
    RAISE EXCEPTION 'Expected {expected} matching active words, found %; no changes applied', matched_count;
  END IF;
END
$check$;

UPDATE public.study_content AS content
SET payload = jsonb_set(
      jsonb_set(content.payload, '{{common_collocations}}', to_jsonb(reviewed.common_collocations)),
      '{{common_collocations_english}}', to_jsonb(reviewed.common_collocations_english)
    ),
    updated_at = now()
FROM pg_temp.reviewed_collocation_translations AS reviewed
WHERE content.id = 'word:' || reviewed.id
  AND content.kind = 'word'
  AND content.active
  AND content.payload->>'chinese' = reviewed.chinese
  AND content.payload->>'priority' = reviewed.priority
  AND content.payload->>'part_of_speech' = reviewed.part_of_speech
  AND (content.payload->>'common_collocations' IS DISTINCT FROM reviewed.common_collocations
    OR content.payload->>'common_collocations_english' IS DISTINCT FROM reviewed.common_collocations_english);

SELECT count(*) AS reviewed_word_count,
       count(*) FILTER (WHERE content.payload->>'common_collocations' = reviewed.common_collocations
                         AND content.payload->>'common_collocations_english' = reviewed.common_collocations_english)
         AS words_with_expected_translations
FROM pg_temp.reviewed_collocation_translations AS reviewed
JOIN public.study_content AS content ON content.id = 'word:' || reviewed.id;
COMMIT;
"""


def main():
    target = target_rows()
    command = sys.argv[1:] or ["status"]
    if command == ["init"]:
        if TRANSLATIONS.exists():
            raise SystemExit(f"Already exists: {TRANSLATIONS}")
        with TRANSLATIONS.open("w", encoding="utf-8", newline="") as handle:
            writer = csv.DictWriter(handle, fieldnames=["id", "chinese", "common_collocations", "common_collocations_english"])
            writer.writeheader()
            writer.writerows({
                "id": row["id"],
                "chinese": row["chinese"],
                "common_collocations": row["common_collocations"],
                "common_collocations_english": "",
            } for row in target)
        print(f"Created {TRANSLATIONS.relative_to(ROOT)} with {len(target)} rows")
        return
    rows = load_translations(target)
    complete = [row for row in rows if row["common_collocations_english"].strip()]
    slots = sum(len(phrases(row["common_collocations"])) for row in target)
    if len(command) == 2 and command[0] == "apply":
        by_id = {row["id"]: row for row in rows}
        changes = 0
        with Path(command[1]).open(encoding="utf-8") as handle:
            for number, line in enumerate(handle, 1):
                line = line.strip()
                if not line or line.startswith("#"):
                    continue
                if "|" not in line:
                    raise ValueError(f"Batch line {number} lacks ID separator")
                identifier, english = line.split("|", 1)
                row = by_id.get(identifier.strip())
                if row is None or row["common_collocations_english"].strip():
                    raise ValueError(f"Unknown or previously translated ID: {identifier}")
                parts = [part.strip() for part in english.split(";")]
                if len(parts) != len(phrases(row["common_collocations"])) or any(not part for part in parts):
                    raise ValueError(f"Translation count mismatch for ID {identifier}")
                row["common_collocations_english"] = ";".join(parts)
                changes += 1
        temporary = TRANSLATIONS.with_suffix(".tmp")
        with temporary.open("w", encoding="utf-8", newline="") as handle:
            writer = csv.DictWriter(handle, fieldnames=rows[0].keys())
            writer.writeheader()
            writer.writerows(rows)
        temporary.replace(TRANSLATIONS)
        load_translations(target)
        print(f"Saved {changes} translated rows ({len(complete) + changes}/{len(target)})")
    elif command == ["status"]:
        print(f"Rows with collocations: {len(target)}")
        print(f"Translated rows: {len(complete)}")
        print(f"Pending rows: {len(target) - len(complete)}")
        print(f"Collocation phrases: {slots}")
    elif command == ["pending"]:
        writer = csv.DictWriter(sys.stdout, fieldnames=rows[0].keys())
        writer.writeheader()
        writer.writerows(row for row in rows if not row["common_collocations_english"].strip())
    elif command in (["sql"], ["sql-batches"]):
        if len(complete) != len(target):
            raise ValueError(f"Cannot export SQL: {len(target) - len(complete)} rows are untranslated")
        by_id = {row["id"]: row for row in target}
        payload = [
            {**by_id[row["id"]], "common_collocations_english": row["common_collocations_english"]}
            for row in rows
        ]
        if command == ["sql"]:
            sql = render_sql(
                payload,
                f"Chinese collocations with aligned English translations ({len(payload)} active nonsentence records).",
                "Run with psql or a migration runner; this file exceeds the Supabase SQL Editor size limit. Safe to rerun.",
            )
            MIGRATION.write_text(sql, encoding="utf-8")
            print(f"Wrote {MIGRATION.relative_to(ROOT)} ({len(payload)} entries)")
        else:
            BATCH_DIR.mkdir(parents=True, exist_ok=True)
            batches = [payload[start:start + BATCH_SIZE] for start in range(0, len(payload), BATCH_SIZE)]
            expected_files = set()
            checklist = [
                "# Collocation translation SQL Editor batches",
                "",
                f"Run each SQL file below separately in the Supabase SQL Editor, in order. Each batch is safe to rerun. All {len(payload)} records are included.",
                "A successful batch returns equal values for `reviewed_word_count` and `words_with_expected_translations`.",
                "If you stop, resume with the next unchecked batch. The original 1.16 MB migration file is too large for the SQL Editor.",
                "",
                "After the last batch, you can check the total with:",
                "",
                "```sql",
                "SELECT count(*) AS translated_words",
                "FROM public.study_content",
                "WHERE kind = 'word' AND active",
                "  AND nullif(payload->>'common_collocations_english', '') IS NOT NULL;",
                "```",
                "",
                "The result should be at least 5,070 if this is the same active word inventory.",
                "",
            ]
            for number, batch in enumerate(batches, 1):
                name = f"batch-{number:02d}.sql"
                expected_files.add(name)
                sql = render_sql(
                    batch,
                    f"Collocation translation batch {number}/{len(batches)} ({len(batch)} records, IDs {batch[0]['id']} to {batch[-1]['id']}).",
                    "Run this file by itself in the Supabase SQL Editor. Safe to rerun.",
                )
                (BATCH_DIR / name).write_text(sql, encoding="utf-8")
                checklist.append(f"- [ ] [{name}]({name}) — {len(batch)} records, IDs {batch[0]['id']}–{batch[-1]['id']}")
            for old_file in BATCH_DIR.glob("batch-*.sql"):
                if old_file.name not in expected_files:
                    old_file.unlink()
            (BATCH_DIR / "README.md").write_text("\n".join(checklist) + "\n", encoding="utf-8")
            print(f"Wrote {len(batches)} SQL Editor batches to {BATCH_DIR.relative_to(ROOT)} ({len(payload)} entries)")
    else:
        raise SystemExit("Usage: collocation-translations.py [init|status|pending|apply FILE|sql|sql-batches]")


if __name__ == "__main__":
    main()
