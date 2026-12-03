import { test } from "node:test";
import assert from "node:assert/strict";
import { recentPromptIds } from "../lib/prompt-history";
import type { Attempt } from "../lib/study";

const now = Date.parse("2026-12-03T12:00:00Z");
const day = 24 * 60 * 60 * 1000;
test("cooldown excludes shown words until the exact day boundary", () => {
  const prompts = {
    recent: now - day,
    boundary: now - 2 * day,
    older: now - 3 * day,
  };
  assert.deepEqual([...recentPromptIds(prompts, [], 2, now)], ["recent"]);
  assert.equal(recentPromptIds(prompts, [], 0, now).size, 0);
  assert.equal(recentPromptIds(prompts, [], 0.5, now).size, 0);
  assert.equal(
    recentPromptIds({ unanswered: now }, [], 0.5, now).has("unanswered"),
    true,
  );
});
test("existing attempts count across modes and directions using creation, not override time", () => {
  const attempts = [
    {
      item_id: "word:1",
      mode: "tones",
      direction: "fixed",
      created_at: new Date(now - day).toISOString(),
    },
    {
      item_id: "word:2",
      mode: "vocabulary",
      direction: "zh-en",
      created_at: new Date(now - 3 * day).toISOString(),
      updated_at: new Date(now).toISOString(),
    },
  ] as Attempt[];
  assert.deepEqual([...recentPromptIds({}, attempts, 2, now)], ["word:1"]);
});
