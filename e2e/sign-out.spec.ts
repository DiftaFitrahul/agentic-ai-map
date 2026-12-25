import { expect, test } from "@playwright/test";
import { signUp } from "./sign-up";

test("the next user can sign out too", async ({ page }) => {
  await signUp(page);
  await page.getByRole("button", { name: "Sign out" }).click();
  await expect(page).toHaveURL("/login");

  await signUp(page);
  await expect(page.getByRole("button", { name: "Sign out" })).toBeEnabled();
});
