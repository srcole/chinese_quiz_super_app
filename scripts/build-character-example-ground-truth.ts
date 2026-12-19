import fs from "node:fs";
import Papa from "papaparse";

type Row = Record<string, string>;
type Entry = { id: string; chinese: string; english: string };
const words = Papa.parse<Row>(
  fs.readFileSync("data/mmd_20260909.csv", "utf8"),
  {
    header: true,
    skipEmptyLines: "greedy",
  },
).data;
const characters = Papa.parse<Row>(
  fs.readFileSync("data/trad_to_simp_char.csv", "utf8"),
  { header: true, skipEmptyLines: "greedy" },
).data;
const wordRank = (word: Row) =>
  Number(word.commonness) > 0 ? Number(word.commonness) : 99;
const priorityRank = (word: Row) =>
  Number(word.priority) > 0 ? Number(word.priority) : 99;
const candidatesFor = (character: string) =>
  words
    .filter(
      (word) =>
        !["sentence", "proper_noun", "phrase"].includes(word.part_of_speech) &&
        /^[\u3400-\u9fff]{2,6}$/.test(word.chinese || "") &&
        word.chinese.includes(character),
    )
    .sort(
      (a, b) =>
        wordRank(a) - wordRank(b) ||
        priorityRank(a) - priorityRank(b) ||
        Array.from(a.chinese).length - Array.from(b.chinese).length ||
        Number(a.id) - Number(b.id),
    );

const selected = [...characters]
  .sort(
    (a, b) =>
      (Number(a.priority) || 99) - (Number(b.priority) || 99) ||
      Number(a.idx) - Number(b.idx),
  )
  .map((character) => ({
    character,
    candidates: candidatesFor(character.simp),
  }))
  .filter((row) => row.candidates.length >= 5)
  .slice(0, 100);
if (selected.length !== 100)
  throw new Error(
    `Only ${selected.length} characters have five matching words.`,
  );

const output = {
  version: 1,
  source:
    "Bundled vocabulary ranked by commonness, then study priority, word length, and ID.",
  characters: selected.map(({ character, candidates }) => ({
    idx: character.idx,
    simp: character.simp,
    top5: candidates.slice(0, 5).map((word): Entry => ({
      id: word.id,
      chinese: word.chinese,
      english: word.english,
    })),
  })),
};
fs.writeFileSync(
  "data/character-example-ground-truth.json",
  `${JSON.stringify(output, null, 2)}\n`,
);
console.log(
  `Wrote ranked examples for ${output.characters.length} characters.`,
);
