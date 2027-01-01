import fs from "node:fs";
import Papa from "papaparse";
import { cleanWord } from "../lib/study";
import type { Content, Rule, Word } from "../lib/study";
import { loadRadicals } from "./radical-data";
export function loadContent(): Content {
  function csv(path: string, id: string): Word[] {
    const parsed = Papa.parse<Word>(fs.readFileSync(path, "utf8"), {
      header: true,
      skipEmptyLines: "greedy",
    });
    if (parsed.errors.length)
      throw new Error(`${path}: ${JSON.stringify(parsed.errors)}`);
    const seen = new Set<string>();
    for (const row of parsed.data) {
      if (!row[id] || seen.has(row[id]))
        throw new Error(`Missing/duplicate ${id} in ${path}: ${row[id]}`);
      seen.add(row[id]);
    }
    return parsed.data;
  }
  const grammar = JSON.parse(
    fs.readFileSync("data/grammar_content/grammar-exercises.json", "utf8"),
  );
  const rules: Rule[] = grammar.rules;
  const reviewedCollocations = csv("data/collocations-reviewed.csv", "id");
  const collocationsById = new Map(
    reviewedCollocations.map((row) => [row.id, row]),
  );
  const translatedCollocations = csv("data/collocations-translated.csv", "id");
  const translationsById = new Map(
    translatedCollocations.map((row) => [row.id, row]),
  );
  const baseWords = csv(process.env.VOCAB_CSV || "data/mmd_20260909.csv", "id");
  const baseWordsById = new Map(baseWords.map((word) => [word.id, word]));
  for (const row of reviewedCollocations) {
    const word = baseWordsById.get(row.id);
    const values = row.common_collocations
      ?.split(";")
      .map((value) => value.trim());
    if (
      !word ||
      word.chinese !== row.chinese ||
      word.part_of_speech === "sentence" ||
      values?.length !== 3 ||
      values.some((value) => !value || !value.includes(word.chinese)) ||
      new Set(values).size !== 3
    ) {
      throw new Error(`Invalid reviewed collocations for word ${row.id}`);
    }
  }
  for (const row of translatedCollocations) {
    const word = baseWordsById.get(row.id);
    const effectiveCollocations =
      collocationsById.get(row.id)?.common_collocations ||
      word?.common_collocations;
    const chinese =
      effectiveCollocations
        ?.split(";")
        .map((value) => value.trim())
        .filter((value) => value && value !== "-") || [];
    const english = row.common_collocations_english?.trim()
      ? row.common_collocations_english.split(";").map((value) => value.trim())
      : [];
    if (
      !word ||
      word.part_of_speech === "sentence" ||
      row.chinese !== word.chinese ||
      row.common_collocations !== effectiveCollocations ||
      !chinese.length ||
      (english.length > 0 &&
        (english.length !== chinese.length || english.some((value) => !value)))
    ) {
      throw new Error(`Invalid collocation translations for word ${row.id}`);
    }
  }
  const ids = new Set<string>();
  for (const r of rules) {
    if (ids.has(r.id)) throw new Error(`Duplicate rule ${r.id}`);
    ids.add(r.id);
    const exerciseIds = new Set(r.exercises.map((e) => e.id));
    for (const e of r.exercises) {
      if (
        ids.has(e.id) ||
        !e.accepted_answers.includes(e.expected.chinese) ||
        e.feedback_example_ids.some((id) => !exerciseIds.has(id) || id === e.id)
      )
        throw new Error(`Invalid exercise ${e.id}`);
      ids.add(e.id);
    }
  }
  return {
    words: baseWords.map((word) =>
      cleanWord({
        ...word,
        common_collocations:
          collocationsById.get(word.id)?.common_collocations ||
          word.common_collocations,
        common_collocations_english:
          translationsById.get(word.id)?.common_collocations_english ||
          word.common_collocations_english,
      }),
    ),
    characters: csv("data/trad_to_simp_char.csv", "idx"),
    rules,
    generatedAt: new Date().toISOString(),
  };
}
const content = loadContent();
fs.mkdirSync("public", { recursive: true });
fs.writeFileSync("public/content.json", JSON.stringify(content));
fs.writeFileSync("public/radicals.json", JSON.stringify(loadRadicals()));
console.log(
  `Prepared ${content.words.length} words, ${content.characters.length} characters, ${content.rules.length} rules.`,
);
