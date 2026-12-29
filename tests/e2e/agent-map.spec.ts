import { expect, test } from "@playwright/test";
import { mapIsIdle, player, say, signUp } from "./helpers";
import { fakeTiles } from "./tiles";

test("the agent builds a map, and undo survives a reload", async ({ page }) => {
  await fakeTiles(page);
  await signUp(page);
  const legend = player(page).getByRole("list", { name: "Legend" });
  const map = page.getByRole("region", { name: "Map" });

  await say(page, "Make a map of coffee shops");
  await expect(page.getByText("Drawing Coffee shops")).toBeVisible(); // in the chat
  await expect(legend).toContainText("Coffee shop");
  await mapIsIdle(page);
  await expect(map).toContainText("Version 3");

  await player(page).locator("canvas").click();
  await expect(player(page).getByText("Kopi Malioboro")).toBeVisible();

  await page.getByRole("button", { name: "Undo" }).click();
  await expect(map).toContainText("Version 2");
  await expect(legend).toBeHidden();

  // The chat still holds change 3. It must not be played again on the older map.
  await page.reload();
  await mapIsIdle(page);
  await expect(map).toContainText("Version 2");
  await expect(player(page).getByRole("heading")).toHaveText("Coffee in Yogyakarta");
  await expect(legend).toBeHidden();
});

test("a second request continues on the same map", async ({ page }) => {
  await fakeTiles(page);
  await signUp(page);
  await say(page, "Make a map");
  await mapIsIdle(page);
  await expect(page.getByRole("button", { name: "Send" })).toBeVisible();
  await say(page, "Make the map again");
  await expect(page.getByRole("region", { name: "Map" })).toContainText("Version 6");
});

test("the map is still right after a visit to another chat", async ({ page }) => {
  await fakeTiles(page);
  await signUp(page);
  await say(page, "Hello");
  await expect(page.getByRole("link", { name: "Hello" })).toBeVisible();
  await page.getByRole("button", { name: "New chat" }).click();
  await expect(page.getByText("You said")).toBeHidden();
  await say(page, "Make a map");
  await mapIsIdle(page);
  const map = page.getByRole("region", { name: "Map" });
  await expect(map).toContainText("Version 3");

  const isRight = async () => {
    await mapIsIdle(page);
    await expect(map).toContainText("Version 3");
    await expect(player(page).getByRole("heading")).toHaveText("Coffee in Yogyakarta");
    await expect(player(page).getByRole("list", { name: "Legend" })).toBeVisible();
  };
  await page.getByRole("link", { name: "Hello" }).click();
  await expect(map).toBeHidden();
  await page.getByRole("link", { name: "Make a map" }).click();
  await isRight();

  await page.getByRole("link", { name: "Hello" }).click();
  await expect(map).toBeHidden();
  await page.goBack();
  await isRight();
});
