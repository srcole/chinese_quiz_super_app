import test from "node:test";
import assert from "node:assert/strict";
import {
  quizCollocationPairs,
  quizCollocations,
  wordFeedbackSpeech,
} from "../lib/quiz-collocations";

const word = {
  chinese: "房贷",
  common_collocations: " 申请房贷 ; 偿还房贷;房贷利率 ",
  part_of_speech: "noun",
  sentence: "他正在偿还房贷。",
};

test("quiz feedback reads the sentence before each visible collocation", () => {
  const collocations = quizCollocations(word, "vocabulary");
  assert.deepEqual(collocations, ["申请房贷", "偿还房贷", "房贷利率"]);
  assert.deepEqual(wordFeedbackSpeech(word, "vocabulary", true, true), [
    word.sentence,
    ...collocations,
  ]);
  assert.deepEqual(wordFeedbackSpeech(word, "vocabulary", false, true), [
    word.chinese,
    word.sentence,
    ...collocations,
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

test("English translations stay aligned with displayed Chinese collocations", () => {
  assert.deepEqual(
    quizCollocationPairs(
      {
        ...word,
        common_collocations_english:
          "apply for a mortgage;repay a mortgage;mortgage interest rate",
      },
      "vocabulary",
    ),
    [
      { chinese: "申请房贷", english: "apply for a mortgage" },
      { chinese: "偿还房贷", english: "repay a mortgage" },
      { chinese: "房贷利率", english: "mortgage interest rate" },
    ],
  );
  assert.equal(quizCollocationPairs(word, "sentences").length, 0);
});
