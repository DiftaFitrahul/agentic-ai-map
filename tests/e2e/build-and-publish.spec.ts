import { expect, test, type Page } from "@playwright/test";

async function signUp(page: Page) {
  await page.goto("/login");
  await page.getByRole("button", { name: "I need an account" }).click();
  await page.getByLabel("Email").fill(`${crypto.randomUUID()}@test.dev`);
  await page.getByLabel("Password").fill("correct-horse-battery");
  await page.getByRole("button", { name: "Create account" }).click();
  await page.getByRole("button", { name: "Start a chat" }).click();
  await page.waitForURL("**/c/*");
}

async function say(page: Page, text: string) {
  await page.getByRole("textbox", { name: "Message" }).fill(text);
  await page.getByRole("button", { name: "Send" }).click();
}

test("build a page, publish it, and keep it private from others", async ({ page, browser }) => {
  await signUp(page);

  await say(page, "Make a website for my coffee shop");
  const preview = page.frameLocator("iframe");
  await expect(preview.getByRole("heading", { name: "Kopi Senja" })).toBeVisible();
  await preview.getByRole("button", { name: "Order" }).click(); // its scripts do run
  await expect(preview.getByRole("button", { name: "Thanks!" })).toBeVisible();

  await say(page, "Publish it");
  await expect(page.getByRole("group", { name: "Approval needed" })).toBeVisible();
  await page.reload(); // the question must survive a refresh
  await page.getByRole("button", { name: "Publish", exact: true }).click();

  const link = page.getByRole("link", { name: "Open the published page" });
  await expect(link).toBeVisible();

  const stranger = await (await browser.newContext()).newPage();
  await stranger.goto((await link.getAttribute("href"))!);
  await expect(stranger.getByRole("heading", { name: "Kopi Senja" })).toBeVisible();

  await signUp(stranger);
  await stranger.goto(page.url());
  await expect(stranger.getByText("This page could not be found")).toBeVisible();
});

test("stop ends the reply and keeps what arrived", async ({ page }) => {
  await signUp(page);
  await say(page, "slow please");
  await expect(page.getByText(/tick tick/)).toBeVisible();
  await page.getByRole("button", { name: "Stop" }).click();
  await expect(page.getByRole("button", { name: "Send" })).toBeVisible();

  // The server saves the partial reply just after the stream closes.
  await expect(async () => {
    await page.reload();
    await expect(page.getByText(/tick tick/)).toBeVisible({ timeout: 1_000 });
  }).toPass();
});
