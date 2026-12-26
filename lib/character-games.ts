import catalog from "@/data/character-example-ground-truth.json";
import type { Attempt, Word } from "./study";

export type CharacterGameMode = "examples" | "top-example";
export type RankedCharacter = (typeof catalog.characters)[number];
export const characterCatalog = catalog.characters;
type PromptWord = { chinese: string; pinyin: string; english: string };

export function characterReading(word: Word | PromptWord, character: string) {
  const characters = Array.from(word.chinese);
  const syllables = word.pinyin.trim().split(/\s+/);
  const index = characters.indexOf(character);
  if (
    index < 0 ||
    characters.lastIndexOf(character) !== index ||
    characters.length !== syllables.length
  )
    return null;
  return syllables[index].normalize("NFC").toLowerCase();
}

export function associationPromptWord(
  entry: RankedCharacter,
  words: Word[],
): Word | PromptWord {
  const readings = new Set(
    entry.pinyin
      .split("/")
      .map((reading) => reading.trim().normalize("NFC").toLowerCase()),
  );
  const ranked = new Map(
    entry.top5.map((word, index) => [word.chinese, index]),
  );
  const candidates = words.filter((word) => {
    const commonness = Number(word.commonness);
    return (
      commonness >= 4 &&
      commonness <= 6 &&
      ["noun", "verb", "adjective", "adverb", "phrase"].includes(
        word.part_of_speech,
      ) &&
      word.is_adult !== "1" &&
      word.is_slang !== "1" &&
      /^[\p{Script=Han}]{2,4}$/u.test(word.chinese) &&
      readings.has(characterReading(word, entry.simp) || "")
    );
  });
  if (candidates.length) {
    const score = (word: Word) => {
      const rank = ranked.get(word.chinese);
      return (
        Math.abs(Number(word.commonness) - 5) * 10 +
        (rank === 2 ? 0 : rank === 3 ? 1 : rank === 4 ? 2 : 4) +
        (Array.from(word.chinese).length === 4 ? 2 : 0) +
        Math.abs((Number(word.priority) || 5) - 5) / 10
      );
    };
    return [...candidates].sort(
      (a, b) => score(a) - score(b) || a.id.localeCompare(b.id),
    )[0];
  }
  const fallback = [
    entry.top5[3],
    entry.top5[2],
    entry.top5[4],
    entry.top5[1],
    entry.top5[0],
  ];
  return (
    fallback.find((word) =>
      readings.has(characterReading(word, entry.simp) || ""),
    ) || fallback[0]
  );
}
export type GameGuess = { word: string; at: string };
export type GameAnswer = {
  kind: "character-game";
  version: 2;
  player: string;
  character: string;
  targetCount: number;
  guesses: GameGuess[];
  completed: boolean;
  surrendered?: boolean;
  maxGuesses?: number;
  cleared?: boolean;
};
export type GameResponse = GameAnswer & { attempt: Attempt };
export function isCharacterGame(mode: string): mode is CharacterGameMode {
  return mode === "examples" || mode === "top-example";
}
export function playerKey(player: string) {
  return player.normalize("NFKC").trim().replace(/\s+/g, " ").toLowerCase();
}
export function cleanExample(word: string, character: string) {
  const clean = word
    .normalize("NFKC")
    .trim()
    .replace(/[\s\p{P}]/gu, "");
  return clean.endsWith(`的${character}`)
    ? clean.slice(0, -`的${character}`.length)
    : clean;
}
export function decodeGameAnswer(
  attempt: Attempt,
  legacyCharacters: Word[] = [],
): GameAnswer | null {
  if (!isCharacterGame(attempt.mode)) return null;
  try {
    const data = JSON.parse(attempt.answer);
    if (
      data?.kind === "character-game" &&
      data.version === 2 &&
      typeof data.player === "string" &&
      typeof data.character === "string" &&
      Array.isArray(data.guesses) &&
      data.guesses.every(
        (g: GameGuess) =>
          typeof g.word === "string" && typeof g.at === "string",
      )
    )
      return data;
  } catch {
    /* Legacy answers used a display string. */
  }
  const separator = attempt.answer.indexOf(" | ");
  if (separator < 0) return null;
  const player = attempt.answer.slice(0, separator).trim();
  const raw = attempt.answer.slice(separator + 3);
  const words =
    attempt.mode === "top-example"
      ? raw.replace(/^\d+ guesses? \| /, "").split(" / ")
      : [raw];
  const character =
    legacyCharacters.find((c) => `char:${c.idx}` === attempt.item_id)?.simp ||
    characterCatalog.find((c) => `char:${c.idx}` === attempt.item_id)?.simp ||
    attempt.item_id.replace(/^han:/, "");
  return {
    kind: "character-game",
    version: 2,
    player,
    character,
    targetCount: 1,
    guesses: words
      .filter((w) => w.trim())
      .map((word) => ({ word: word.trim(), at: attempt.created_at })),
    completed: true,
  };
}
export function isClearedGameAttempt(attempt: Attempt) {
  return decodeGameAnswer(attempt)?.cleared === true;
}
export function gameResponses(
  attempts: Attempt[],
  legacyCharacters: Word[] = [],
): GameResponse[] {
  return attempts
    .flatMap((attempt) => {
      const data = decodeGameAnswer(attempt, legacyCharacters);
      return data && !data.cleared ? [{ ...data, attempt }] : [];
    })
    .sort(
      (a, b) =>
        a.attempt.created_at.localeCompare(b.attempt.created_at) ||
        a.attempt.id.localeCompare(b.attempt.id),
    );
}
export function matchedTargets(
  entry: RankedCharacter,
  guesses: GameGuess[],
  targetCount: number,
) {
  const words = new Set(guesses.map((g) => cleanExample(g.word, entry.simp)));
  return entry.top5
    .slice(0, targetCount)
    .filter((word) => words.has(word.chinese));
}
export function characterComplete(
  entry: RankedCharacter,
  responses: GameResponse[],
  mode: CharacterGameMode,
  targetCount: number,
) {
  const rows = responses.filter(
    (r) => r.character === entry.simp && r.attempt.mode === mode,
  );
  if (mode === "examples") return rows.some((r) => r.guesses.length > 0);
  if (rows.some((r) => r.surrendered)) return true;
  return (
    matchedTargets(
      entry,
      rows.flatMap((r) => r.guesses),
      targetCount,
    ).length === targetCount
  );
}
export function playerResponses(
  attempts: Attempt[],
  player: string,
  mode: CharacterGameMode,
  legacyCharacters: Word[] = [],
) {
  return gameResponses(attempts, legacyCharacters).filter(
    (r) => playerKey(r.player) === playerKey(player) && r.attempt.mode === mode,
  );
}
export function clearPlayerGameAttempts(
  attempts: Attempt[],
  player: string,
  mode: CharacterGameMode | "both",
  at: string,
) {
  return attempts.map((attempt) => {
    const data = decodeGameAnswer(attempt);
    if (
      !data ||
      data.cleared ||
      playerKey(data.player) !== playerKey(player) ||
      (mode !== "both" && attempt.mode !== mode)
    )
      return attempt;
    return {
      ...attempt,
      correct: false,
      overridden: false,
      updated_at: new Date(
        Math.max(Date.parse(at), Date.parse(attempt.updated_at) + 1),
      ).toISOString(),
      // Keep a versioned empty tombstone so offline copies cannot restore cleared answers.
      answer: JSON.stringify({
        ...data,
        guesses: [],
        completed: false,
        cleared: true,
      }),
    };
  });
}
export function renamePlayerGameAttempts(
  attempts: Attempt[],
  previousName: string,
  nextName: string,
  at: string,
) {
  const previousKey = playerKey(previousName);
  const name = nextName.normalize("NFKC").trim().replace(/\s+/g, " ");
  const currentName = previousName
    .normalize("NFKC")
    .trim()
    .replace(/\s+/g, " ");
  if (!previousKey || !name || currentName === name) return attempts;
  return attempts.map((attempt) => {
    const data = decodeGameAnswer(attempt);
    if (!data || data.cleared || playerKey(data.player) !== previousKey)
      return attempt;
    return {
      ...attempt,
      updated_at: new Date(
        Math.max(Date.parse(at), Date.parse(attempt.updated_at) + 1),
      ).toISOString(),
      answer: JSON.stringify({ ...data, player: name }),
    };
  });
}
export function responseGuesses(
  responses: GameResponse[],
  character: string,
  mode: CharacterGameMode | "both",
  firstOnly: boolean,
) {
  const rows = responses
    .filter(
      (r) =>
        r.character === character &&
        (mode === "both" || r.attempt.mode === mode),
    )
    .flatMap((r) =>
      r.guesses.map((guess, index) => ({
        ...guess,
        player: r.player,
        mode: r.attempt.mode,
        id: `${r.attempt.id}:${index}`,
      })),
    )
    .sort((a, b) => a.at.localeCompare(b.at) || a.id.localeCompare(b.id));
  if (!firstOnly) return rows;
  const seen = new Set<string>();
  return rows.filter((row) => {
    const key = playerKey(row.player);
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}
export function guessFrequencies(
  rows: ReturnType<typeof responseGuesses>,
  character: string,
) {
  const counts = new Map<
    string,
    { word: string; count: number; players: Set<string> }
  >();
  for (const row of rows) {
    const word = cleanExample(row.word, character);
    const group = counts.get(word) || {
      word,
      count: 0,
      players: new Set<string>(),
    };
    group.count++;
    group.players.add(playerKey(row.player));
    counts.set(word, group);
  }
  return [...counts.values()].sort(
    (a, b) => b.count - a.count || a.word.localeCompare(b.word, "zh-Hans"),
  );
}
