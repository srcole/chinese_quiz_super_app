import type { Mode, Word } from "./study";

export function quizCollocations(word: Word, mode: Mode): string[] {
  if (mode === "sentences" || word.part_of_speech === "sentence") return [];
  return (word.common_collocations || "")
    .split(";")
    .map((item) => item.trim())
    .filter(Boolean);
}

export function quizCollocationPairs(word: Word, mode: Mode) {
  const chinese = quizCollocations(word, mode);
  const english = (word.common_collocations_english || "")
    .split(";")
    .map((item) => item.trim());
  return chinese.map((item, index) => ({
    chinese: item,
    english: english.length === chinese.length ? english[index] : "",
  }));
}

export function wordFeedbackSpeech(
  word: Word,
  mode: Mode,
  correct: boolean,
  readCollocations: boolean,
): string[] {
  return [
    ...(!correct && mode !== "sentences" ? [word.chinese] : []),
    word.sentence,
    ...(readCollocations ? quizCollocations(word, mode) : []),
  ].filter(Boolean);
}
