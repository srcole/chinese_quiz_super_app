"""Track reviewed collocations and write a safe Supabase SQL update.

Usage:
  python3 scripts/collocations.py status
  python3 scripts/collocations.py pending > /tmp/collocations-pending.csv
  python3 scripts/collocations.py sql
"""

import csv
import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
SOURCE = ROOT / "data/mmd_20260909.csv"
REVIEWED = ROOT / "data/collocations-reviewed.csv"
MIGRATION = ROOT / "supabase/migrations/20261222_reviewed_collocations.sql"


def read_rows(path):
    with path.open(encoding="utf-8-sig", newline="") as handle:
        return list(csv.DictReader(handle))


def load():
    words = read_rows(SOURCE)
    reviewed = read_rows(REVIEWED)
    by_id = {word["id"]: word for word in words}
    if len(by_id) != len(words):
        raise ValueError("Duplicate IDs in vocabulary source")
    seen = set()
    for row in reviewed:
        identifier = row["id"]
        word = by_id.get(identifier)
        values = [part.strip() for part in row["common_collocations"].split(";")]
        if identifier in seen or word is None or word["chinese"] != row["chinese"]:
            raise ValueError(f"Unknown, mismatched, or duplicate word ID: {identifier}")
        if word["part_of_speech"] == "sentence":
            raise ValueError(f"Sentence has collocations: {identifier}")
        if len(values) != 3 or len(set(values)) != 3 or any(
            not value or word["chinese"] not in value for value in values
        ):
            raise ValueError(f"Expected three distinct collocations: {identifier}")
        seen.add(identifier)
    return words, reviewed, seen


def main():
    words, reviewed, seen = load()
    eligible = [word for word in words if word["part_of_speech"] != "sentence"]
    if sys.argv[1:] == ["status"]:
        print(f"Vocabulary entries: {len(eligible)}")
        print(f"Reviewed with three collocations: {len(reviewed)}")
        print(f"Still to review: {len(eligible) - len(reviewed)}")
        print(f"Sentence entries excluded: {len(words) - len(eligible)}")
    elif sys.argv[1:] == ["pending"]:
        writer = csv.writer(sys.stdout)
        writer.writerow(["id", "chinese", "english", "part_of_speech", "existing_collocations", "example_sentence"])
        for word in eligible:
            if word["id"] not in seen:
                writer.writerow([
                    word["id"], word["chinese"], word["english"],
                    word["part_of_speech"], word["common_collocations"], word["sentence"],
                ])
    elif sys.argv[1:] == ["sql"]:
        payload = [
            {"id": row["id"], "chinese": row["chinese"],
             "common_collocations": row["common_collocations"]}
            for row in reviewed
        ]
        json_text = json.dumps(payload, ensure_ascii=False, indent=2)
        if "$collocations$" in json_text:
            raise ValueError("Unsafe SQL dollar quote in data")
        sql = """-- Reviewed vocabulary collocations. Safe to rerun.
-- Updates only the collocation key on matching word payloads; no schema change.
BEGIN;
WITH reviewed AS (
  SELECT * FROM jsonb_to_recordset($collocations$
""" + json_text + """
$collocations$::jsonb) AS item(id text, chinese text, common_collocations text)
)
UPDATE public.study_content AS content
SET payload = jsonb_set(content.payload, '{common_collocations}',
                        to_jsonb(reviewed.common_collocations)),
    updated_at = now()
FROM reviewed
WHERE content.id = 'word:' || reviewed.id
  AND content.kind = 'word'
  AND content.active
  AND content.payload->>'chinese' = reviewed.chinese
  AND content.payload->>'part_of_speech' IS DISTINCT FROM 'sentence'
  AND content.payload->>'common_collocations' IS DISTINCT FROM reviewed.common_collocations;
COMMIT;
"""
        MIGRATION.write_text(sql, encoding="utf-8")
        print(f"Wrote {MIGRATION.relative_to(ROOT)} ({len(payload)} entries)")
    else:
        raise SystemExit("Usage: collocations.py [status|pending|sql]")


if __name__ == "__main__":
    main()
