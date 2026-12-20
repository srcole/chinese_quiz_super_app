import csv
import json
import re
from collections import defaultdict
from pathlib import Path

catalog_path = Path("data/character-example-ground-truth.json")
catalog = json.loads(catalog_path.read_text(encoding="utf-8"))
existing = {row["simp"] for row in catalog["characters"]}
sources = [
    "data/mmd_20260909.csv",
    "data/mmd_update_20261027.csv",
    "data/mmd_update_20261124.csv",
]
vocabulary = []
for path in sources:
    with open(path, encoding="utf-8", newline="") as source:
        vocabulary.extend(csv.DictReader(source))

char_info = {}
with open("data/trad_to_simp_char.csv", encoding="utf-8", newline="") as source:
    char_info = {row["simp"]: row for row in csv.DictReader(source)}

by_character = defaultdict(list)
for word in vocabulary:
    chinese = word.get("chinese", "")
    if (
        not 2 <= len(chinese) <= 5
        or not re.fullmatch(r"[\u3400-\u9fff]+", chinese)
        or not word.get("pinyin", "").strip()
        or not word.get("english", "").strip()
    ):
        continue
    for character in set(chinese):
        if character not in existing:
            by_character[character].append(word)

def rank(word):
    try:
        commonness = float(word.get("commonness") or 99)
    except ValueError:
        commonness = 99
    try:
        priority = float(word.get("priority") or 99)
    except ValueError:
        priority = 99
    return commonness, priority, len(word["chinese"]), word["chinese"]

def gloss_from_components(character, words):
    for word in words:
        explanation = word.get("component_explanation", "")
        match = re.search(rf"(?:^|[+→])\s*{re.escape(character)}\s*\(([^)]+)\)", explanation)
        if match:
            return match.group(1).strip()
    return ""

def pinyin_from_word(character, words):
    for word in words:
        syllables = word.get("pinyin", "").strip().split()
        chinese = word["chinese"]
        if len(syllables) == len(chinese):
            index = chinese.index(character)
            return syllables[index]
    return ""

candidates = []
for character, words in by_character.items():
    unique = {word["chinese"]: word for word in words}
    if len(unique) < 5:
        continue
    ordered = sorted(unique.values(), key=rank)
    metadata = char_info.get(character, {})
    pinyin = metadata.get("pinyin", "").strip() or pinyin_from_word(character, ordered)
    english = metadata.get("English", "").strip() or gloss_from_components(character, ordered)
    if pinyin and english:
        candidates.append((character, ordered, pinyin, english))

# Keep the generated prompts away from the most grammatical single-character
# items, while still choosing familiar words with reliable source glosses.
avoid_early = set("的一不了我你他她它们是有在和很就都也要来去说大中小人上下面")
candidates.sort(
    key=lambda row: (
        row[0] in avoid_early,
        -len(row[1]),
        row[0],
    )
)
selected = candidates[:100]
if len(selected) != 100:
    raise SystemExit(f"Only found {len(selected)} suitable new characters")

for character, words, pinyin, english in selected:
    top5 = []
    for word in words[:5]:
        top5.append(
            {
                "id": word["id"],
                "chinese": word["chinese"],
                "pinyin": word["pinyin"].strip(),
                "english": word["english"].strip(),
            }
        )
    catalog["characters"].append(
        {
            "id": f"han:{character}",
            "idx": f"han:{character}",
            "simp": character,
            "top5": top5,
            "pinyin": pinyin,
            "english": english,
        }
    )

catalog["version"] += 1
catalog["source"] = (
    "Editorial estimates of familiar everyday usages, ranked by bundled vocabulary "
    "commonness and study priority. Array order is the fixed game order. Each row "
    "includes character pinyin/English and five ranked word pinyin/English entries."
)
catalog_path.write_text(
    json.dumps(catalog, ensure_ascii=False, indent=2) + "\n", encoding="utf-8"
)
print(f"Appended {len(selected)} characters; catalog now has {len(catalog['characters'])}.")
