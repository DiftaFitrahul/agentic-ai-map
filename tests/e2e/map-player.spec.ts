import { expect, test, type Page } from "@playwright/test";
import { EMPTY_MAP } from "../../src/shared/map/map.logic";
import type { ToPlayer } from "../../src/shared/map/player-messages";
import { fakeTiles } from "./tiles";
import { mapIsIdle, player } from "./helpers";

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
  await mapIsIdle(page);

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
  await mapIsIdle(page);
  await player(page).locator("canvas").click();
  await expect(player(page).getByText("Malioboro")).toBeVisible();
});

test("the player cannot reach our cookies, storage or API", async ({ page }) => {
  await fakeTiles(page);
  await page.goto("/example");
  await mapIsIdle(page);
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
  await mapIsIdle(page);
  const title = `<img src=x onerror="document.title='hacked'">`;
  await tell(page, { kind: "load", map: { ...EMPTY_MAP, heading: { title, subtitle: "" } } });
  await expect(player(page).getByRole("heading")).toHaveText(title);
  expect(await inside(page, () => document.title)).toBe("Map");
});

test("orders are only accepted from the page around it", async ({ page }) => {
  await fakeTiles(page);
  await page.goto("/example");
  await mapIsIdle(page);
  await inside(page, () => {
    window.postMessage({ kind: "play", steps: [{ kind: "heading", heading: { title: "Fake" } }] });
  });
  await page.waitForTimeout(500);
  await expect(player(page).getByRole("heading")).toHaveText("A day in Yogyakarta");
});

test("a filter hides features, and null brings them back", async ({ page }) => {
  await fakeTiles(page);
  await page.goto("/example");
  await mapIsIdle(page);
  const filter = (value: unknown[] | null) =>
    tell(page, { kind: "play", steps: [{ kind: "filter", layer: "places", filter: value }] });
  const malioboro = player(page).getByText("Malioboro");

  await filter(["<", ["get", "visitors"], 1000]);
  await page.waitForTimeout(500);
  await player(page).locator("canvas").click();
  await expect(malioboro).toBeHidden();

  await filter(null);
  await page.waitForTimeout(500);
  await player(page).locator("canvas").click();
  await expect(malioboro).toBeVisible();
});

test("a layer can be replaced, for example to change its colour", async ({ page }) => {
  // MapLibre does not throw on a duplicate layer id: it logs an error and keeps the old layer.
  const errors: string[] = [];
  page.on("console", (message) => message.type() === "error" && errors.push(message.text()));
  await fakeTiles(page);
  await page.goto("/example");
  await mapIsIdle(page);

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
