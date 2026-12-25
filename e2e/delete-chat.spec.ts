import { expect, test, type Page } from "@playwright/test";
import { signUp } from "./sign-up";

async function newChat(page: Page) {
  const before = new URL(page.url()).pathname;
  await page.getByRole("button", { name: "New chat", exact: true }).click();
  // Wait for a NEW chat url: we may already be on /c/<another chat>.
  await page.waitForURL((url) => url.pathname.startsWith("/c/") && url.pathname !== before);
  const path = new URL(page.url()).pathname;
  // A chat joins the sidebar only after its first message.
  await expect(chatRow(page, path)).toHaveCount(0);
  await page.getByRole("textbox", { name: "Message" }).fill("build me a site");
  await page.getByRole("button", { name: "Send" }).click();
  await expect(chatRow(page, path)).toHaveCount(1);
  return path;
}

function chatRow(page: Page, path: string) {
  return page
    .getByRole("navigation", { name: "Chats" })
    .getByRole("listitem")
    .filter({ has: page.locator(`a[href="${path}"]`) });
}

async function deleteChat(page: Page, path: string) {
  const row = chatRow(page, path);
  await row.hover();
  await row.getByRole("button", { name: /^Options for/ }).click();
  await row.getByRole("button", { name: "Delete" }).click();
}

test("deleting another chat only removes it from the sidebar", async ({ page }) => {
  await signUp(page);
  const other = await newChat(page);
  const open = await newChat(page);

  await deleteChat(page, other);

  await expect(chatRow(page, other)).toHaveCount(0);
  await expect(chatRow(page, open)).toHaveCount(1);
  await expect(page).toHaveURL(open);
});

test("deleting the open chat goes back to the welcome page", async ({ page }) => {
  await signUp(page);
  const open = await newChat(page);

  await deleteChat(page, open);

  await expect(page).toHaveURL("/");
  await expect(page.getByRole("heading", { name: /what should we build/ })).toBeVisible();
  await expect(chatRow(page, open)).toHaveCount(0);
});
