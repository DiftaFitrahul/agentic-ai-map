import type { StyleSpecification } from "maplibre-gl";
import type { Basemap } from "@/shared/map/map.schema";

const TILES = "https://tiles.openfreemap.org";

/** The AI picks a name. Only this file knows the addresses */
const STYLE_URL: Record<Basemap, string> = {
  streets: `${TILES}/styles/liberty`,
  light: `${TILES}/styles/positron`,
  dark: `${TILES}/styles/dark`,
};

/** A plain background, so data still shows when the tile server is down. */
export const BLANK_STYLE: StyleSpecification = {
  version: 8,
  glyphs: `${TILES}/fonts/{fontstack}/{range}.pbf`,
  sources: {},
  layers: [{ id: "background", type: "background", paint: { "background-color": "#e8eaed" } }],
};

export async function loadBasemap(name: Basemap): Promise<StyleSpecification> {
  try {
    const response = await fetch(STYLE_URL[name], { signal: AbortSignal.timeout(8_000) });
    if (!response.ok) throw new Error(`Tile server answered ${response.status}`);
    return await response.json();
  } catch (error) {
    console.warn("Basemap unavailable, using a plain background", error);
    return BLANK_STYLE;
  }
}
