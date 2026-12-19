import { test, expect, type Page } from "@playwright/test";

async function openGame(page: Page, name: string) {
  await page.getByRole("button", { name, exact: false }).filter({has: page.locator("h3")}).click();
  await expect(page.getByLabel("Player name", { exact: true })).toBeVisible();
}
async function start(page: Page, player: string) {
  await page.getByLabel("Player name", { exact: true }).fill(player);
  await page.getByRole("button", { name: "Start / Resume →", exact: true }).click();
}
async function guess(page: Page, word: string) {
  await page.getByLabel("Your guess", { exact: true }).fill(word);
  await page.getByRole("button", { name: "Submit guess →", exact: true }).click();
}
test.beforeEach(async ({page}) => {
  await page.goto("/");
  await expect(page.getByRole("button", { name: "Start practicing" })).toBeEnabled();
});

test("open examples use only the name, accept an unranked example, and resume in fixed order", async ({page}) => {
  await openGame(page,"Character examples");
  await expect(page.getByLabel("Questions", {exact:true})).toHaveCount(0);
  await expect(page.getByLabel("Character pool size")).toHaveCount(0);
  await expect(page.getByLabel("Words to find")).toHaveCount(0);
  await start(page,"Alice");
  await expect(page.locator(".character-game-prompt")).toHaveText("见");
  await page.getByLabel("Your example word").fill("见习");
  await page.getByRole("button", {name:"Save example →"}).click();
  await expect(page.getByText("Example saved. There is no single correct answer.")).toBeVisible();
  await page.getByRole("button", {name:"Next character →"}).click();
  await expect(page.locator(".character-game-prompt")).toHaveText("生");
  await page.reload();
  await openGame(page,"Character examples");
  await start(page," alice ");
  await expect(page.locator(".character-game-prompt")).toHaveText("生");
  await page.getByRole("button", {name:"← Player setup"}).click();
  await start(page,"Bob");
  await expect(page.locator(".character-game-prompt")).toHaveText("见");
});

test("ranked top-two persists misses, resumes, analyzes all guesses, and clears only the selected game", async ({page}) => {
  await openGame(page,"Character examples");
  await start(page,"Alice");
  await page.getByLabel("Your example word").fill("见识");
  await page.getByRole("button", {name:"Save example →"}).click();
  await openGame(page,"Guess the top example");
  await page.getByLabel("Words to find").selectOption("2");
  await start(page,"Alice");
  await guess(page,"见面");
  await guess(page,"看见");
  await expect(page.getByText("2 guesses · 1 of 2 words found")).toBeVisible();
  await page.reload();
  await openGame(page,"Guess the top example");
  await page.getByLabel("Words to find").selectOption("2");
  await start(page,"Alice");
  await expect(page.locator(".character-game-prompt")).toHaveText("见");
  await expect(page.getByText("2 guesses · 1 of 2 words found")).toBeVisible();
  await guess(page,"再见");
  await expect(page.getByText("Score: 3 guesses",{exact:true})).toBeVisible();
  await page.getByRole("button", {name:"Next character →"}).click();
  await expect(page.locator(".character-game-prompt")).toHaveText("生");
  await page.getByRole("button",{name:"Analysis",exact:false}).filter({hasNot: page.locator("h3")}).click();
  await page.getByLabel("Character",{exact:true}).selectOption("见");
  await page.getByLabel("Game",{exact:true}).selectOption("top-example");
  await expect(page.locator(".example-response-list li")).toHaveCount(1);
  await expect(page.locator(".example-response-list")).toContainText("见面");
  await page.getByLabel("Show",{exact:true}).selectOption("all");
  await expect(page.locator(".example-response-list li")).toHaveCount(3);
  await expect(page.locator(".guess-frequency-table tbody tr")).toHaveCount(3);
  await page.getByLabel("Player to clear").selectOption("Alice");
  await page.getByLabel("Games to clear").selectOption("top-example");
  page.once("dialog",dialog=>dialog.accept());
  await page.getByRole("button",{name:"Clear player answers",exact:true}).click();
  await expect(page.getByText("Player answers cleared.")).toBeVisible();
  await expect(page.locator(".example-response-list li")).toHaveCount(0);
  await page.getByLabel("Game",{exact:true}).selectOption("examples");
  await expect(page.locator(".example-response-list")).toContainText("见识");
  await page.reload();
  await openGame(page,"Guess the top example");
  await start(page,"Alice");
  await expect(page.locator(".character-game-prompt")).toHaveText("见");
});

test("language switch updates the interface, survives reload, and preserves the active game", async ({page}) => {
  await page.getByRole("button",{name:"Switch interface to Chinese"}).click();
  await expect(page.locator("html")).toHaveAttribute("lang","zh-Hans");
  await expect(page.getByRole("button",{name:/分析/})).toBeVisible();
  await page.getByRole("button",{name:/汉字举例/}).filter({has:page.locator("h3")}).click();
  await page.getByLabel("玩家姓名").fill("小王");
  await page.getByRole("button",{name:"开始／继续 →"}).click();
  await expect(page.locator(".character-game-prompt")).toHaveText("见");
  await page.getByRole("button",{name:"切换到英文界面"}).click();
  await expect(page.getByLabel("Your example word")).toBeVisible();
  await expect(page.locator(".character-game-prompt")).toHaveText("见");
  await page.getByRole("button",{name:"Switch interface to Chinese"}).click();
  await page.reload();
  await expect(page.locator("html")).toHaveAttribute("lang","zh-Hans");
  await expect(page.getByRole("heading",{name:"词汇",exact:true})).toBeVisible();
  await page.getByRole("button",{name:/设置/}).click();
  await expect(page.getByRole("heading",{name:"普通话语音"})).toBeVisible();
  const fits = await page.evaluate(()=>document.documentElement.scrollWidth <= window.innerWidth);
  expect(fits).toBe(true);
});
