import { expect, test, type Page } from "@playwright/test";
import { EMPTY_MAP } from "../../src/shared/map/map.logic";
import type { ToPlayer } from "../../src/shared/map/player-messages";
import { fakeTiles } from "./tiles";

const player = (page: Page) => page.frameLocator('iframe[title="Map"]');
const idle = (page: Page) =>
  expect(page.locator('[data-status="idle"]')).toBeVisible({ timeout: 20_000 });

/** Gives the player an order, exactly as our own code does. */
const tell = (page: Page, message: ToPlayer) =>
  page.evaluate((json) => {
    document.querySelector("iframe")!.contentWindow!.postMessage(JSON.parse(json), "*");
  }, JSON.stringify(message));

/** Something inside the map frame, as an attacker there would run it. */
const inside = <T>(page: Page, code: () => T | Promise<T>) =>
  page.frame({ url: /\/player$/ })!.evaluate(code);

test("builds the example step by step", async ({ page }) => {
  await fakeTiles(page);
  await page.goto("/example");
  await expect(player(page).getByRole("status")).toContainText("Drawing Places");
  await idle(page);

  await expect(player(page).getByRole("heading", { name: "A day in Yogyakarta" })).toBeVisible();
  await expect(player(page).getByRole("list", { name: "Legend" })).toContainText("Fewer");

  // The last step centres the map on Malioboro, so a click in the middle must hit it.
  await player(page).locator("canvas").click();
  await expect(player(page).getByText("Malioboro")).toBeVisible();
  await expect(player(page).getByText("2400")).toBeVisible();
});

test("still works when the tile server is down", async ({ page }) => {
  await fakeTiles(page, "down");
  await page.goto("/example");
  await idle(page);
  await player(page).locator("canvas").click();
  await expect(player(page).getByText("Malioboro")).toBeVisible();
});

test("the player cannot reach our cookies, storage or API", async ({ page }) => {
  await fakeTiles(page);
  await page.goto("/example");
  await idle(page);
  const result = await inside(page, async () => {
    const attempt = async (run: () => unknown) => {
      try {
        await run();
        return "allowed";
      } catch (error) {
        return (error as Error).name;
      }
    };
    return {
      cookie: await attempt(() => document.cookie),
      storage: await attempt(() => localStorage.length),
      api: await attempt(() => fetch("/api/health")),
      parent: await attempt(() => window.parent.document.title),
    };
  });
  expect(result).toEqual({
    cookie: "SecurityError",
    storage: "SecurityError",
    api: "TypeError",
    parent: "SecurityError",
  });
});

test("text can never become HTML", async ({ page }) => {
  await fakeTiles(page);
  await page.goto("/example");
  await idle(page);
  const title = `<img src=x onerror="document.title='hacked'">`;
  await tell(page, { kind: "load", map: { ...EMPTY_MAP, heading: { title, subtitle: "" } } });
  await expect(player(page).getByRole("heading")).toHaveText(title);
  expect(await inside(page, () => document.title)).toBe("Map");
});

test("orders are only accepted from the page around it", async ({ page }) => {
  await fakeTiles(page);
  await page.goto("/example");
  await idle(page);
  await inside(page, () => {
    window.postMessage({ kind: "play", steps: [{ kind: "heading", heading: { title: "Fake" } }] });
  });
  await page.waitForTimeout(500);
  await expect(player(page).getByRole("heading")).toHaveText("A day in Yogyakarta");
});

test("a layer can be replaced, for example to change its colour", async ({ page }) => {
  // MapLibre does not throw on a duplicate layer id: it logs an error and keeps the old layer.
  const errors: string[] = [];
  page.on("console", (message) => message.type() === "error" && errors.push(message.text()));
  await fakeTiles(page);
  await page.goto("/example");
  await idle(page);

  await tell(page, {
    kind: "play",
    steps: [
      {
        kind: "layer",
        layer: {
          id: "places",
          source: "places",
          type: "circle",
          label: "Places",
          paint: { "circle-color": "#000000" },
          layout: {},
        },
      },
      { kind: "heading", heading: { title: "Recoloured", subtitle: "" } },
    ],
  });
  await expect(player(page).getByRole("heading")).toHaveText("Recoloured");
  expect(errors.filter((text) => /already exists/.test(text))).toEqual([]);
});
