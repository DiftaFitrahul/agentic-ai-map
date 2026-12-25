import { expect, type Page } from "@playwright/test";

/** Signs up a fresh user and waits for the welcome page. */
export async function signUp(page: Page) {
  // Better Auth limits sign-ups per IP. Parallel tests come from one machine, so each gets its own.
  const ip = () => Math.floor(Math.random() * 254) + 1;
  await page.setExtraHTTPHeaders({ "x-forwarded-for": `10.${ip()}.${ip()}.${ip()}` });
  // No reload when already there: a real user signs up in the same tab after signing out.
  if (new URL(page.url(), "http://x").pathname !== "/login") await page.goto("/login");
  await page.getByRole("button", { name: "I need an account" }).click();
  await page.getByLabel("Email").fill(`${crypto.randomUUID()}@e2e.dev`);
  await page.getByLabel("Password").fill("password-for-e2e");
  await page.getByRole("button", { name: "Create account" }).click();
  await expect(page.getByRole("heading", { name: /what should we build/ })).toBeVisible();
}
