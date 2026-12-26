import { expect, test } from "@playwright/test";
import { signUp } from "./sign-up";

test.use({ viewport: { width: 390, height: 844 } });

test("on a phone, the menu opens the sidebar and closes after choosing a link", async ({ page }) => {
  await signUp(page);
  const sidebar = page.getByRole("navigation", { name: "Chats" });
  await expect(sidebar).toBeHidden();

  await page.getByRole("button", { name: "Open menu" }).click();
  await sidebar.getByRole("link", { name: "My pages" }).click();

  await expect(page).toHaveURL("/pages");
  await expect(sidebar).toBeHidden();
});
