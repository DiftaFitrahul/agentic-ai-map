import type { Page } from "@playwright/test";

/** A basemap without the internet: one plain green style instead of real tiles. */
export async function fakeTiles(page: Page, answer: "green" | "down" = "green") {
  await page.route("https://tiles.openfreemap.org/**", (route) =>
    answer === "down"
      ? route.fulfill({ status: 503 })
      : route.fulfill({
          headers: { "access-control-allow-origin": "*" },
          json: {
            version: 8,
            glyphs: "https://tiles.openfreemap.org/fonts/{fontstack}/{range}.pbf",
            sources: {},
            layers: [{ id: "land", type: "background", paint: { "background-color": "#8fce9b" } }],
          },
        }),
  );
}
