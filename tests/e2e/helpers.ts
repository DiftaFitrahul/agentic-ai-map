import { expect, type Page } from "@playwright/test";

export async function signUp(page: Page) {
  // Better Auth allows only a few sign-ups in a row from one address. Look like a new visitor.
  const address = Array.from({ length: 4 }, () => Math.floor(Math.random() * 250) + 1).join(".");
  await page.route("**/api/auth/**", (route) =>
    route.continue({ headers: { ...route.request().headers(), "x-forwarded-for": address } }),
  );

  await page.goto("/login");
  await page.getByRole("button", { name: "I need an account" }).click();
  await page.getByLabel("Email").fill(`${crypto.randomUUID()}@test.dev`);
  await page.getByLabel("Password").fill("correct-horse-battery");
  await page.getByRole("button", { name: "Create account" }).click();
  await page.getByRole("button", { name: "Start a chat" }).click();
  await page.waitForURL("**/c/*");
}

export async function say(page: Page, text: string) {
  await page.getByRole("textbox", { name: "Message" }).fill(text);
  await page.getByRole("button", { name: "Send" }).click();
}

/** The world inside the map iframe. */
export const player = (page: Page) => page.frameLocator('iframe[title="Map"]');

export const mapIsIdle = (page: Page) =>
  expect(page.locator('[data-status="idle"]')).toBeVisible({ timeout: 20_000 });
