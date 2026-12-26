import { expect, test } from "@playwright/test";
import { signUp } from "./sign-up";

test("back after signing in does not return to the login page", async ({ page }) => {
  await page.goto("/");
  await page.waitForURL("**/login"); // signed out: redirected, after the page has streamed
  await signUp(page);

  await page.goBack();
  await expect(page).not.toHaveURL(/\/login/);
});

test("a signed-in user who opens /login lands on the welcome page", async ({ page }) => {
  await signUp(page);

  await page.goto("/login");
  await expect(page).toHaveURL("/");
});
