import test from "node:test";
import assert from "node:assert/strict";
import { quizCollocations, wordFeedbackSpeech } from "../lib/quiz-collocations";

const word = {
  chinese: "房贷",
  common_collocations: " 申请房贷 ; 偿还房贷;房贷利率 ",
  part_of_speech: "noun",
  sentence: "他正在偿还房贷。",
};

test("quiz feedback reads each visible collocation before the sentence", () => {
  const collocations = quizCollocations(word, "vocabulary");
  assert.deepEqual(collocations, ["申请房贷", "偿还房贷", "房贷利率"]);
  assert.deepEqual(wordFeedbackSpeech(word, "vocabulary", true, true), [
    ...collocations,
    word.sentence,
  ]);
  assert.deepEqual(wordFeedbackSpeech(word, "vocabulary", false, true), [
    word.chinese,
    ...collocations,
    word.sentence,
  ]);
});

test("turning off collocation reading keeps sentence playback", () => {
  assert.deepEqual(wordFeedbackSpeech(word, "vocabulary", true, false), [
    word.sentence,
  ]);
  assert.deepEqual(wordFeedbackSpeech(word, "sentences", true, true), [
    word.sentence,
  ]);
  assert.deepEqual(quizCollocations(word, "sentences"), []);
});
