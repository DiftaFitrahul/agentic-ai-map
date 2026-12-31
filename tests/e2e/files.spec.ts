import { expect, test } from "@playwright/test";
import { mapIsIdle, player, say, signUp } from "./helpers";
import { fakeTiles } from "./tiles";

const CSV = `name,lat,lng,cups
Kopi Tugu,-7.7829,110.365,80
Kopi Kraton,-7.8053,110.365,120
Kopi Gejayan,,,50
`;
const csv = (name: string, text: string) => ({
  name,
  mimeType: "text/csv",
  buffer: Buffer.from(text),
});

test("a CSV becomes a map, and the map is still there after a reload", async ({ page }) => {
  await fakeTiles(page);
  await signUp(page);
  await page.getByLabel("Add files").setInputFiles(csv("shops.csv", CSV));
  const files = page.getByRole("list", { name: "Files" });
  await expect(files).toContainText("shops.csv: 2 places, 1 without a position");

  await say(page, "Make a map of my data");
  const legend = player(page).getByRole("list", { name: "Legend" });
  await expect(legend).toContainText("100 cups or more");
  await mapIsIdle(page);

  await page.reload();
  await mapIsIdle(page);
  await expect(files).toContainText("shops.csv: 2 places");
  await expect(legend).toContainText("100 cups or more");

  // The camera fits both shops, 60 pixels from the edges. Kraton is the southern one.
  const canvas = player(page).locator("canvas");
  const box = (await canvas.boundingBox())!;
  await canvas.click({ position: { x: box.width / 2, y: box.height - 60 } });
  await expect(player(page).getByText("Kopi Kraton")).toBeVisible();

  // The same after a visit to another chat.
  await page.getByRole("button", { name: "New chat" }).click();
  await expect(files).toBeHidden(); // an empty list
  await page.goBack();
  await mapIsIdle(page);
  await canvas.click({ position: { x: box.width / 2, y: box.height - 60 } });
  await expect(player(page).getByText("Kopi Kraton")).toBeVisible();
});

test("a file that cannot be used says why", async ({ page }) => {
  await signUp(page);
  await page.getByLabel("Add files").setInputFiles(csv("people.csv", "name,city\nBudi,Sleman\n"));
  await expect(page.getByRole("list", { name: "Files" }).getByRole("alert")).toContainText(
    'Name two columns "latitude" and "longitude"',
  );
});

test("the agent reads an image, and the image opens in a tab of its own", async ({ page }) => {
  await signUp(page);
  await page.getByLabel("Add files").setInputFiles("tests/e2e/menu.png");
  const link = page.getByRole("link", { name: "menu.png" });

  const opened = page.waitForEvent("popup");
  await link.click();
  await expect((await opened).locator("img")).toBeVisible(); // Chrome shows an image in an <img>

  await say(page, "Read the menu");
  await expect(page.getByText("Done. Anything else?")).toBeVisible();
});
