import test from "node:test";
import assert from "node:assert/strict";
import {
  associationPromptWord,
  characterCatalog,
  characterReading,
  characterComplete,
  clearPlayerGameAttempts,
  decodeGameAnswer,
  gameResponses,
  guessFrequencies,
  playerResponses,
  responseGuesses,
  type GameAnswer,
} from "../lib/character-games";
import { mergeAttempts, type Attempt } from "../lib/study";
const date = "2026-12-20T00:00:00.000Z";
function record(
  id: string,
  player: string,
  mode: Attempt["mode"],
  words: string[],
  character = "见",
): Attempt {
  const answer: GameAnswer = {
    kind: "character-game",
    version: 2,
    player,
    character,
    targetCount: 2,
    completed: false,
    guesses: words.map((word, index) => ({
      word,
      at: new Date(Date.parse(date) + index).toISOString(),
    })),
  };
  return {
    id,
    item_id: `han:${character}`,
    mode,
    direction: "fixed",
    answer: JSON.stringify(answer),
    correct: false,
    overridden: false,
    created_at: date,
    updated_at: date,
  };
}
test("fixed catalog has five distinct containing words with pinyin and English", () => {
  assert.ok(characterCatalog.length >= 100);
  assert.equal(
    new Set(characterCatalog.map((c) => c.id)).size,
    characterCatalog.length,
  );
  for (const row of characterCatalog) {
    assert.equal(row.top5.length, 5);
    assert.equal(new Set(row.top5.map((w) => w.chinese)).size, 5);
    assert.ok(
      row.top5.every(
        (w) =>
          w.chinese.includes(row.simp) && w.pinyin.trim() && w.english.trim(),
      ),
    );
  }
});
test("association prompt prefers a mid-frequency word and keeps its reading", () => {
  const entry = characterCatalog[0];
  const prompt = associationPromptWord(entry, [
    {
      id: "common",
      chinese: "夹住",
      pinyin: "jiā zhù",
      english: "grip",
      commonness: "2",
      priority: "2",
      part_of_speech: "verb",
    },
    {
      id: "middle",
      chinese: "文件夹",
      pinyin: "wén jiàn jiā",
      english: "folder",
      commonness: "5",
      priority: "4",
      part_of_speech: "noun",
    },
  ]);
  assert.equal(prompt.chinese, "文件夹");
  assert.equal(characterReading(prompt, entry.simp), "jiā");
  assert.equal(
    characterReading(
      { chinese: "夹克", pinyin: "jiá kè", english: "jacket" },
      entry.simp,
    ),
    "jiá",
  );
  assert.equal(associationPromptWord(entry, []).chinese, entry.top5[3].chinese);
});
test("completion depends on player, game and requested targets; mistakes do not complete", () => {
  const entry = characterCatalog.find((row) => row.simp === "见")!;
  const other = characterCatalog.find((row) => row.simp === "夹")!;
  const attempts = [
    record("a", " Alice ", "top-example", ["见面", "看见"]),
    record("b", "Bob", "examples", ["见识"]),
  ];
  const alice = playerResponses(attempts, "alice", "top-example");
  assert.equal(characterComplete(entry, alice, "top-example", 1), true);
  assert.equal(characterComplete(entry, alice, "top-example", 2), false);
  assert.equal(characterComplete(entry, alice, "examples", 1), false);
  assert.equal(
    characterComplete(
      entry,
      playerResponses(attempts, "Bob", "examples"),
      "examples",
      1,
    ),
    true,
  );
  assert.equal(characterComplete(other, alice, "top-example", 1), false);
});
test("first/all analysis retains wrong guesses and counts words and distinct people", () => {
  const rows = gameResponses([
    record("a", "Alice", "top-example", ["见面", "见面", "看见"]),
    record("b", "Bob", "examples", ["见面"]),
  ]);
  const first = responseGuesses(rows, "见", "both", true);
  assert.equal(first.length, 2);
  assert.deepEqual(
    guessFrequencies(first, "见").map((f) => [f.word, f.count, f.players.size]),
    [["见面", 2, 2]],
  );
  const all = responseGuesses(rows, "见", "both", false);
  assert.equal(all.length, 4);
  assert.deepEqual(
    guessFrequencies(all, "见").map((f) => [f.word, f.count, f.players.size]),
    [
      ["见面", 3, 2],
      ["看见", 1, 1],
    ],
  );
});
test("reset is player/game scoped and stale merges cannot restore cleared guesses", () => {
  const original = [
    record("a", "Alice", "examples", ["见面"]),
    record("b", "Alice", "top-example", ["看见"]),
    record("c", "Bob", "examples", ["看见"]),
  ];
  const reset = clearPlayerGameAttempts(
    original,
    " alice ",
    "examples",
    "2026-12-21T00:00:00.000Z",
  );
  assert.equal(decodeGameAnswer(reset[0])?.guesses.length, 0);
  assert.equal(gameResponses(mergeAttempts(reset, original)).length, 2);
  assert.equal(decodeGameAnswer(reset[1])?.guesses[0].word, "看见");
  assert.equal(decodeGameAnswer(reset[2])?.player, "Bob");
});
test("legacy examples and ranked strings migrate without losing first guesses", () => {
  const old = {
    ...record("old", "unused", "top-example", []),
    item_id: "char:7",
    answer: "Alice | 3 guesses | 见面 / 见识 / 看见",
  };
  const decoded = decodeGameAnswer(old, [{ idx: "7", simp: "见" }]);
  assert.equal(decoded?.character, "见");
  assert.deepEqual(
    decoded?.guesses.map((g) => g.word),
    ["见面", "见识", "看见"],
  );
  assert.equal(
    decodeGameAnswer(record("new", "A | B", "examples", ["看见"]))?.player,
    "A | B",
  );
});
test("top five accepts any order, counts duplicates as guesses, and exposes missing targets", () => {
  const entry = characterCatalog.find((row) => row.simp === "见")!;
  const reversed = entry.top5.map((w) => w.chinese).reverse();
  const a = record("five", "Alice", "top-example", [...reversed, reversed[0]]);
  const rows = gameResponses([a]);
  assert.equal(characterComplete(entry, rows, "top-example", 5), true);
  assert.equal(rows[0].guesses.length, 6);
  const missing = gameResponses([
    record(
      "four",
      "Alice",
      "top-example",
      entry.top5.slice(0, 4).map((w) => w.chinese),
    ),
  ]);
  assert.equal(characterComplete(entry, missing, "top-example", 4), true);
  assert.equal(characterComplete(entry, missing, "top-example", 5), false);
});
test("reset beats a future-dated imported record", () => {
  const original = {
    ...record("future", "Alice", "examples", ["看见"]),
    updated_at: "2027-01-01T00:00:00.000Z",
  };
  const cleared = clearPlayerGameAttempts([original], "Alice", "both", date);
  assert.ok(
    Date.parse(cleared[0].updated_at) > Date.parse(original.updated_at),
  );
  assert.equal(gameResponses(mergeAttempts(cleared, [original])).length, 0);
});
