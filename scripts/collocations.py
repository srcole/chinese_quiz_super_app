"""Track reviewed collocations and write a safe Supabase SQL update.

Usage:
  python3 scripts/collocations.py status
  python3 scripts/collocations.py pending > /tmp/collocations-pending.csv
  python3 scripts/collocations.py target-status
  python3 scripts/collocations.py target-pending > /tmp/collocations-target-pending.csv
  python3 scripts/collocations.py sql
  python3 scripts/collocations.py target-sql
  python3 scripts/collocations.py p6-status
  python3 scripts/collocations.py p6-pending > /tmp/collocations-p6-pending.csv
  python3 scripts/collocations.py p6-sql
"""

import csv
import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
SOURCE = ROOT / "data/mmd_20260909.csv"
REVIEWED = ROOT / "data/collocations-reviewed.csv"
MIGRATION = ROOT / "supabase/migrations/20261222_reviewed_collocations.sql"
TARGET_MIGRATION = ROOT / "supabase/migrations/20261229_priority_1_to_5_word_collocations.sql"
P6_MIGRATION = ROOT / "supabase/migrations/20261229_priority_6_word_collocations.sql"
TARGET_PRIORITIES = {"1", "2", "3", "4", "5"}
TARGET_EXCLUDED_PARTS = {"phrase", "idiom", "sentence"}
# Source records classified as words but containing a typo, label, or phrase.
TARGET_EXCLUDED_IDS = {
    "2745",  # 其本上: typo for 基本上
    "5247",  # 行 (表格): disambiguation label
    "1556",  # 柴米油盐酱醋茶: fixed expression
    "8646",  # 白勺的: mnemonic for 的
    "8709",  # 朝九晚五: fixed expression
    "8963",  # 换句话说: discourse phrase
    "3076",  # 溜一圈: verb phrase
    "3192",  # 我靠/个斑马: combined alternatives, not a headword
    "5217",  # 射了: inflected verb phrase
    "5312",  # 呀米呀米: repeated interjection phrase
    "6191",  # 有眼光: adjectival phrase
    "6290",  # 好喽: conversational phrase
    "6493",  # 又红又肿: adjectival phrase
    "7887",  # 热衷于: verb phrase
    "7893",  # 金发碧眼: fixed expression
    "8240",  # 从零开始: verb phrase
    "8659",  # 去你的: interjection phrase
    "8866",  # 破防了: inflected verb phrase
    "8924",  # 戴上耳机: verb phrase
    "9304",  # 见鬼了: interjection phrase
}
P6_EXCLUDED_IDS = {
    "1564",  # 渐行渐远: fixed expression
    "1972",  # 方打包盒: nonstandard menu label
    "2576",  # 勤俭朴实: adjectival phrase
    "2624",  # 改革开放初期: noun phrase
    "3906",  # 掉头就走: verb phrase
    "5364",  # 蜷着: inflected verb form
    "5690",  # 天生劳碌命: sentence-like phrase
    "6671",  # 东波: source-specific person name
    "6672",  # 季凌姐: source-specific person name
    "6888",  # 有所不同: adjectival phrase
    "7348",  # 身体健康: greeting phrase
    "7578",  # 人傻钱多: fixed expression
    "7640",  # 另有所图: fixed expression
    "7656",  # 高风险高回报: fixed expression
    "7709",  # 相比之下: discourse phrase
    "7810",  # 吸引眼球: verb phrase
    "7867",  # 进入正题: verb phrase
    "7976",  # 或多或少: fixed expression
    "7987",  # 奥德赛时期: source-specific label
    "8064",  # 转念一想: discourse phrase
    "8286",  # 凭感觉: verb phrase
    "8316",  # 重新做人: verb phrase
    "8377",  # 没话找话: fixed expression
    "8447",  # 有意识地: adverbial phrase
    "8757",  # 被泄漏: passive verb phrase
    "8906",  # 字如其人: fixed expression
}


def target_word(word):
    return (word["priority"].strip() in TARGET_PRIORITIES
            and word["part_of_speech"].strip().lower() not in TARGET_EXCLUDED_PARTS
            and word["id"] not in TARGET_EXCLUDED_IDS)


def p6_word(word):
    return (word["priority"].strip() == "6"
            and word["part_of_speech"].strip().lower() not in TARGET_EXCLUDED_PARTS
            and word["id"] not in P6_EXCLUDED_IDS)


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
    elif sys.argv[1:] == ["target-status"]:
        target = [word for word in words if target_word(word)]
        target_reviewed = sum(word["id"] in seen for word in target)
        print(f"Priority 1–5 words (excluding phrases, idioms, sentences, source exceptions): {len(target)}")
        print(f"Reviewed with three collocations: {target_reviewed}")
        print(f"Still to review: {len(target) - target_reviewed}")
        for priority in sorted(TARGET_PRIORITIES):
            subset = [word for word in target if word["priority"].strip() == priority]
            done = sum(word["id"] in seen for word in subset)
            print(f"Priority {priority}: {done}/{len(subset)} reviewed")
    elif sys.argv[1:] == ["p6-status"]:
        target = [word for word in words if p6_word(word)]
        done = sum(word["id"] in seen for word in target)
        print(f"Priority 6 words (excluding phrases, idioms, sentences, source exceptions): {len(target)}")
        print(f"Reviewed with three collocations: {done}")
        print(f"Still to review: {len(target) - done}")
    elif sys.argv[1:] == ["pending"]:
        writer = csv.writer(sys.stdout)
        writer.writerow(["id", "chinese", "english", "part_of_speech", "existing_collocations", "example_sentence"])
        for word in eligible:
            if word["id"] not in seen:
                writer.writerow([
                    word["id"], word["chinese"], word["english"],
                    word["part_of_speech"], word["common_collocations"], word["sentence"],
                ])
    elif sys.argv[1:] == ["target-pending"]:
        writer = csv.writer(sys.stdout)
        writer.writerow(["id", "chinese", "english", "priority", "part_of_speech", "existing_collocations", "example_sentence"])
        pending = [word for word in words if target_word(word) and word["id"] not in seen]
        for word in sorted(pending, key=lambda row: int(row["priority"])):
            writer.writerow([
                word["id"], word["chinese"], word["english"], word["priority"],
                word["part_of_speech"], word["common_collocations"], word["sentence"],
            ])
    elif sys.argv[1:] == ["p6-pending"]:
        writer = csv.writer(sys.stdout)
        writer.writerow(["id", "chinese", "english", "priority", "part_of_speech", "existing_collocations", "example_sentence"])
        for word in words:
            if p6_word(word) and word["id"] not in seen:
                writer.writerow([
                    word["id"], word["chinese"], word["english"], word["priority"],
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
    elif sys.argv[1:] in (["target-sql"], ["p6-sql"]):
        priority_6 = sys.argv[1] == "p6-sql"
        scope = p6_word if priority_6 else target_word
        migration = P6_MIGRATION if priority_6 else TARGET_MIGRATION
        label = "6" if priority_6 else "1–5"
        by_id = {word["id"]: word for word in words}
        target_ids = {word["id"] for word in words if scope(word)}
        missing = target_ids - seen
        if missing:
            raise ValueError(f"Target words still missing collocations: {len(missing)}")
        payload = [
            {
                "id": row["id"],
                "chinese": row["chinese"],
                "priority": by_id[row["id"]]["priority"].strip(),
                "part_of_speech": by_id[row["id"]]["part_of_speech"],
                "common_collocations": row["common_collocations"],
            }
            for row in reviewed if row["id"] in target_ids
        ]
        json_text = json.dumps(payload, ensure_ascii=False, separators=(",", ":"))
        if "$collocations$" in json_text:
            raise ValueError("Unsafe SQL dollar quote in data")
        sql = f"""-- Complete priority {label} word collocations ({len(payload)} source records).
-- Run all of this file in the Supabase SQL Editor. Safe to rerun.
-- The transaction aborts if any active word differs in ID, spelling, priority, or part of speech.
BEGIN;
CREATE TEMP TABLE reviewed_collocations ON COMMIT DROP AS
SELECT * FROM jsonb_to_recordset($collocations$
{json_text}
$collocations$::jsonb)
  AS item(id text, chinese text, priority text, part_of_speech text, common_collocations text);

DO $check$
DECLARE matched_count integer;
BEGIN
  SELECT count(*) INTO matched_count
  FROM pg_temp.reviewed_collocations AS reviewed
  JOIN public.study_content AS content
    ON content.id = 'word:' || reviewed.id
   AND content.kind = 'word'
   AND content.active
   AND content.payload->>'chinese' = reviewed.chinese
   AND content.payload->>'priority' = reviewed.priority
   AND content.payload->>'part_of_speech' = reviewed.part_of_speech;
  IF matched_count <> {len(payload)} THEN
    RAISE EXCEPTION 'Expected {len(payload)} matching active words, found %; no changes applied', matched_count;
  END IF;
END
$check$;

UPDATE public.study_content AS content
SET payload = jsonb_set(content.payload, '{{common_collocations}}',
                        to_jsonb(reviewed.common_collocations)),
    updated_at = now()
FROM pg_temp.reviewed_collocations AS reviewed
WHERE content.id = 'word:' || reviewed.id
  AND content.kind = 'word'
  AND content.active
  AND content.payload->>'chinese' = reviewed.chinese
  AND content.payload->>'priority' = reviewed.priority
  AND content.payload->>'part_of_speech' = reviewed.part_of_speech
  AND content.payload->>'common_collocations' IS DISTINCT FROM reviewed.common_collocations;

SELECT count(*) AS reviewed_word_count,
       count(*) FILTER (WHERE content.payload->>'common_collocations' = reviewed.common_collocations)
         AS words_with_expected_collocations
FROM pg_temp.reviewed_collocations AS reviewed
JOIN public.study_content AS content ON content.id = 'word:' || reviewed.id;
COMMIT;
"""
        migration.write_text(sql, encoding="utf-8")
        print(f"Wrote {migration.relative_to(ROOT)} ({len(payload)} entries)")
    else:
        raise SystemExit("Usage: collocations.py [status|pending|target-status|target-pending|sql|target-sql|p6-status|p6-pending|p6-sql]")


if __name__ == "__main__":
    main()
