import { test, expect, type Page } from "@playwright/test";
import fs from "node:fs";
const groundTruth = JSON.parse(
  fs.readFileSync("data/character-example-ground-truth.json", "utf8"),
);
const first = groundTruth.characters[0];
async function openGame(page: Page, name: string) {
  await page
    .getByRole("button", { name, exact: false })
    .filter({ has: page.locator("h3") })
    .click();
  await expect(page.getByLabel("Player name", { exact: true })).toBeVisible();
}
async function start(page: Page, player: string) {
  await page.getByLabel("Player name", { exact: true }).fill(player);
  await page
    .getByRole("button", { name: "Start / Resume →", exact: true })
    .click();
}
async function guess(page: Page, word: string) {
  await page.getByLabel("Your guess", { exact: true }).fill(word);
  await page
    .getByRole("button", { name: "Submit guess →", exact: true })
    .click();
}
test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    const spoken: string[] = [];
    (window as unknown as { spoken: string[] }).spoken = spoken;
    Object.defineProperty(window, "SpeechSynthesisUtterance", {
      value: class {
        text: string;
        onend?: (event: Event) => void;
        constructor(text: string) {
          this.text = text;
        }
      },
    });
    Object.defineProperty(window, "speechSynthesis", {
      value: {
        getVoices: () => [
          { voiceURI: "test", name: "Test Mandarin", lang: "zh-CN" },
        ],
        addEventListener: () => {},
        removeEventListener: () => {},
        cancel: () => {},
        pause: () => {},
        resume: () => {},
        speak: (utterance: SpeechSynthesisUtterance) => {
          spoken.push(utterance.text);
          setTimeout(
            () => utterance.onend?.(new Event("end") as SpeechSynthesisEvent),
            0,
          );
        },
      },
    });
  });
  await page.goto("/");
  await expect(
    page.getByRole("button", { name: "Start practicing" }),
  ).toBeEnabled();
});
test("Enter submits top words, advances after reveal, and reads revealed words", async ({
  page,
}) => {
  await openGame(page, "Hanzi's top words");
  await page.getByLabel("Words to find").selectOption("2");
  await start(page, "Keyboard player");
  const input = page.getByLabel("Your guess", { exact: true });
  await input.fill(first.top5[0].chinese);
  await input.press("Enter");
  await expect(page.getByText("1 guesses · 1 of 2 words found")).toBeVisible();
  await input.fill(first.top5[1].chinese);
  await input.press("Enter");
  await expect(
    page.getByText("Score: 2 guesses", { exact: true }),
  ).toBeVisible();
  await expect
    .poll(() =>
      page.evaluate(() => (window as unknown as { spoken: string[] }).spoken),
    )
    .toEqual([first.top5[0].chinese, first.top5[1].chinese]);
  await page.keyboard.press("Enter");
  await expect(page.locator(".character-game-prompt")).toHaveText(
    groundTruth.characters[1].simp,
  );
  await page.getByRole("button", { name: "Give up and show answers" }).click();
  await expect(page.locator(".game-targets")).toContainText(
    groundTruth.characters[1].top5[1].chinese,
  );
  await expect
    .poll(() =>
      page.evaluate(() => (window as unknown as { spoken: string[] }).spoken),
    )
    .toEqual([
      first.top5[0].chinese,
      first.top5[1].chinese,
      groundTruth.characters[1].top5[0].chinese,
      groundTruth.characters[1].top5[1].chinese,
    ]);
});
test("open examples use only the name, show other entries, and resume in fixed order", async ({
  page,
}) => {
  await openGame(page, "Hanzi to word association");
  await expect(page.getByLabel("Questions", { exact: true })).toHaveCount(0);
  await expect(page.getByLabel("Character pool size")).toHaveCount(0);
  await expect(page.getByLabel("Words to find")).toHaveCount(0);
  await start(page, "Bob");
  await expect(page.locator(".character-game-prompt")).toHaveText(first.simp);
  await page
    .getByRole("button", { name: "Show character pinyin and English" })
    .click();
  await expect(page.locator(".character-prompt-info")).toContainText(
    first.pinyin,
  );
  await expect(page.locator(".character-prompt-info")).toContainText(
    first.english,
  );
  await page.getByLabel("Your example word").fill(first.top5[1].chinese);
  await page.getByRole("button", { name: "Save example →" }).click();
  await expect(
    page.getByText("Example saved. There is no single correct answer."),
  ).toBeVisible();
  await expect(page.locator(".character-game-prompt")).toHaveText(
    groundTruth.characters[1].simp,
  );
  await expect(page.locator(".association-feedback")).toContainText(
    first.top5[1].chinese,
  );
  await expect(page.getByLabel("Your example word")).toBeFocused();
  const feedbackIsAbovePrompt = await page.evaluate(
    () =>
      document
        .querySelector(".association-feedback")!
        .compareDocumentPosition(
          document.querySelector(".character-game-prompt")!,
        ) & Node.DOCUMENT_POSITION_FOLLOWING,
  );
  expect(feedbackIsAbovePrompt).toBeTruthy();
  await page.getByRole("button", { name: "← Player setup" }).click();
  await start(page, "Alice");
  await page.getByLabel("Your example word").fill(first.top5[0].chinese);
  await page.getByRole("button", { name: "Save example →" }).click();
  await page
    .locator(".association-feedback")
    .getByText("Other players entered")
    .click();
  await expect(page.locator(".other-player-examples")).toContainText("Bob");
  await expect(page.locator(".other-player-examples")).toContainText(
    first.top5[1].chinese,
  );
  await expect(page.locator(".character-game-prompt")).toHaveText(
    groundTruth.characters[1].simp,
  );
  await page.reload();
  await openGame(page, "Hanzi to word association");
  await start(page, " alice ");
  await expect(page.locator(".character-game-prompt")).toHaveText(
    groundTruth.characters[1].simp,
  );
});
test("association prompt defaults on, uses a smaller word, and requires a different matching reading", async ({
  page,
}) => {
  await openGame(page, "Hanzi to word association");
  const option = page.getByLabel("Show a mid-frequency prompt word");
  await expect(option).toBeChecked();
  await start(page, "Prompt player");
  const prompt = page.locator(".character-game-prompt-word");
  await expect(prompt).toHaveText("文件夹");
  const ratio = await page.evaluate(() => {
    const character = document.querySelector(".character-game-prompt")!;
    const word = document.querySelector(".character-game-prompt-word")!;
    return (
      parseFloat(getComputedStyle(word).fontSize) /
      parseFloat(getComputedStyle(character).fontSize)
    );
  });
  expect(ratio).toBeCloseTo(0.25, 2);
  await page.getByLabel("Your example word").fill("文件夹");
  await page.getByRole("button", { name: "Save example →" }).click();
  await expect(page.locator(".character-game-play [role=alert]")).toContainText(
    "Give a different word from the prompt word.",
  );
  await page.getByLabel("Your example word").fill("夹克");
  await page.getByRole("button", { name: "Save example →" }).click();
  await expect(page.locator(".character-game-play [role=alert]")).toContainText(
    "same pronunciation",
  );
  await page.getByLabel("Your example word").fill("夹子");
  await page.getByRole("button", { name: "Save example →" }).click();
  await expect(page.locator(".association-feedback")).toContainText("夹子");
  await expect(page.locator(".character-game-prompt")).toHaveText(
    groundTruth.characters[1].simp,
  );
  await page.getByRole("button", { name: "← Player setup" }).click();
  await option.uncheck();
  await start(page, "No prompt player");
  await expect(page.locator(".character-game-prompt-word")).toHaveCount(0);
  await page.getByLabel("Your example word").fill(first.top5[1].chinese);
  await page.getByRole("button", { name: "Save example →" }).click();
  await expect(page.locator(".character-game-prompt")).toHaveText(
    groundTruth.characters[1].simp,
  );
});
test("ranked top-two persists misses, resumes, analyzes all guesses, and clears only that game", async ({
  page,
}) => {
  await openGame(page, "Hanzi to word association");
  await start(page, "Alice");
  await page.getByLabel("Your example word").fill(first.top5[0].chinese);
  await page.getByRole("button", { name: "Save example →" }).click();
  await expect(page.locator(".association-feedback")).toContainText(
    first.top5[0].chinese,
  );
  await openGame(page, "Hanzi's top words");
  await page.getByLabel("Words to find").selectOption("2");
  await start(page, "Alice");
  await page
    .getByRole("button", { name: "Show character pinyin and English" })
    .click();
  await expect(page.locator(".character-prompt-info")).toContainText(
    first.pinyin,
  );
  await guess(page, first.top5[2].chinese);
  await guess(page, first.top5[0].chinese);
  await expect(page.getByText("2 guesses · 1 of 2 words found")).toBeVisible();
  await page.reload();
  await openGame(page, "Hanzi's top words");
  await page.getByLabel("Words to find").selectOption("2");
  await start(page, "Alice");
  await expect(page.locator(".character-game-prompt")).toHaveText(first.simp);
  await expect(page.getByText("2 guesses · 1 of 2 words found")).toBeVisible();
  await guess(page, first.top5[1].chinese);
  await expect(
    page.getByText("Score: 3 guesses", { exact: true }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Next character →" }).click();
  await expect(page.locator(".character-game-prompt")).toHaveText(
    groundTruth.characters[1].simp,
  );
  await page
    .getByRole("button", { name: "Analysis", exact: false })
    .filter({ hasNot: page.locator("h3") })
    .click();
  await page.getByLabel("Character", { exact: true }).selectOption(first.simp);
  await page.getByLabel("Game", { exact: true }).selectOption("top-example");
  await expect(page.locator(".example-response-list li")).toHaveCount(1);
  await expect(page.locator(".example-response-list")).toContainText(
    first.top5[2].chinese,
  );
  await page.getByLabel("Show", { exact: true }).selectOption("all");
  await expect(page.locator(".example-response-list li")).toHaveCount(3);
  await expect(page.locator(".guess-frequency-table tbody tr")).toHaveCount(3);
  await page.getByLabel("Player to clear").selectOption("Alice");
  await page.getByLabel("Games to clear").selectOption("top-example");
  page.once("dialog", (dialog) => dialog.accept());
  await page
    .getByRole("button", { name: "Clear player answers", exact: true })
    .click();
  await expect(page.getByText("Player answers cleared.")).toBeVisible();
  await expect(page.locator(".example-response-list li")).toHaveCount(0);
  await page.getByLabel("Game", { exact: true }).selectOption("examples");
  await expect(page.locator(".example-response-list")).toContainText(
    first.top5[0].chinese,
  );
  await page.reload();
  await openGame(page, "Hanzi's top words");
  await start(page, "Alice");
  await expect(page.locator(".character-game-prompt")).toHaveText(first.simp);
});
test("language switch persists and leaves the active character game intact", async ({
  page,
}) => {
  await page
    .getByRole("button", { name: "Switch interface to Chinese" })
    .click();
  await expect(page.locator("html")).toHaveAttribute("lang", "zh-Hans");
  await expect(page.getByRole("button", { name: /分析/ })).toBeVisible();
  await page
    .getByRole("button", { name: /汉字举例/ })
    .filter({ has: page.locator("h3") })
    .click();
  await page.getByLabel("玩家姓名").fill("小王");
  await page.getByRole("button", { name: "开始／继续 →" }).click();
  await expect(page.locator(".character-game-prompt")).toHaveText(first.simp);
  await page.getByRole("button", { name: "切换到英文界面" }).click();
  await expect(page.getByLabel("Your example word")).toBeVisible();
  await expect(page.locator(".character-game-prompt")).toHaveText(first.simp);
  await page
    .getByRole("button", { name: "Switch interface to Chinese" })
    .click();
  await page.reload();
  await expect(page.locator("html")).toHaveAttribute("lang", "zh-Hans");
  await expect(
    page.getByRole("heading", { name: "词汇", exact: true }),
  ).toBeVisible();
  await page.getByRole("button", { name: /设置/ }).click();
  await expect(page.getByRole("heading", { name: "普通话语音" })).toBeVisible();
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= window.innerWidth,
    ),
  ).toBe(true);
});
