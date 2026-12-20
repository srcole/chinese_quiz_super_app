import fs from "node:fs";
const path = "data/character-example-ground-truth.json";
const data = JSON.parse(fs.readFileSync(path, "utf8"));
const seen = new Set<string>();
for (const row of data.characters) {
  if (
    !/^\p{Script=Han}$/u.test(row.simp) ||
    seen.has(row.simp) ||
    row.id !== `han:${row.simp}`
  )
    throw new Error(`Invalid or duplicate character: ${row.simp}`);
  seen.add(row.simp);
  if (!row.pinyin?.trim() || !row.english?.trim())
    throw new Error(`Missing character gloss: ${row.simp}`);
  if (
    row.top5.length !== 5 ||
    new Set(row.top5.map((w: { chinese: string }) => w.chinese)).size !== 5
  )
    throw new Error(`${row.simp} must have five distinct ranked words.`);
  for (const word of row.top5)
    if (
      !word.chinese.includes(row.simp) ||
      !word.pinyin?.trim() ||
      !word.english?.trim()
    )
      throw new Error(`Incomplete example for ${row.simp}: ${word.chinese}`);
}
if (seen.size < 100)
  throw new Error("The catalog must contain at least 100 characters.");
console.log(
  `Catalog ready: ${seen.size} characters, ${seen.size * 5} ranked examples. Array order is play order.`,
);
