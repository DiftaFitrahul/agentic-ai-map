import { FeatureCollection } from "geojson";
import {
  GeoJSONSource,
  Map as Maplibre,
  Popup,
  setWorkerUrl,
  type LayerSpecification,
} from "maplibre-gl";
import { boundsOf } from "@/shared/map/geojson";
import { applyStep, EMPTY_MAP } from "@/shared/map/map.logic";
import type { MapLayer, MapSource, MapSpec, MapStep, MapView } from "@/shared/map/map.schema";
import { BLANK_STYLE, loadBasemap } from "./basemaps";
import { popupContent, showOverlay } from "./overlay";

const FADE_MS = 700;
const FLY_MS = 1_800;

const FADES: Record<MapLayer["type"], string[]> = {
  circle: ["circle-opacity", "circle-stroke-opacity"],
  line: ["line-opacity"],
  fill: ["fill-opacity"],
  heatmap: ["heatmap-opacity"],
  symbol: ["text-opacity"],
};

const NOTHING: FeatureCollection = { type: "FeatureCollection", features: [] };

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
export function createMapView(container: HTMLElement) {
  setWorkerUrl(new URL("/player/maplibre-gl-worker.mjs", location.href).href);

  const map = new Maplibre({
    container,
    style: BLANK_STYLE,
    attributionControl: { compact: true },
  });

  const calm = matchMedia("(prefers-reduced-motion: reduce)");
  const files = new Map<string, FeatureCollection>(); // the app sends these, see addFile
  let current: MapSpec = EMPTY_MAP;

  function dataOf(source: MapSource): FeatureCollection {
    if ("fileId" in source) return files.get(source.fileId) ?? NOTHING;
    return source.data as unknown as FeatureCollection; // the server checked the inside
  }

  /** A click shows the popup of the top layer that has one */
  const popup = new Popup({ maxWidth: "280px" });
  map.on("click", (event) => {
    const layers = current.popups.map((p) => p.layer).filter((id) => map.getLayer(id));
    const feature = layers.length
      ? map.queryRenderedFeatures(event.point, { layers })[0]
      : undefined;
    const settings = current.popups.find((p) => p.layer === feature?.layer.id);
    if (!feature || !settings) return void popup.remove();
    popup
      .setLngLat(event.lngLat)
      .setDOMContent(popupContent(settings, feature.properties))
      .addTo(map);
  });

  function putSource(source: MapSource) {
    const data = dataOf(source);
    const existing = map.getSource(source.id);
    if (existing instanceof GeoJSONSource) existing.setData(data);
    else map.addSource(source.id, { type: "geojson", data });
  }

  /** Adds or replaces a layer. With `fade` it starts invisible and appears slowly. */
  function putLayer(layer: MapLayer, fade: boolean) {
    const above = map.getLayer(layer.id) ? layerAbove(layer.id) : undefined;
    if (map.getLayer(layer.id)) map.removeLayer(layer.id);

    const { id, source, type, paint, layout, filter } = layer;
    const hidden: Record<string, unknown> = {};
    for (const property of fade ? FADES[type] : []) {
      hidden[property] = 0;
      hidden[`${property}-transition`] = { duration: FADE_MS };
    }
    const spec = { id, source, type, layout, paint: { ...paint, ...hidden } };
    if (filter) Object.assign(spec, { filter });
    map.addLayer(spec as unknown as LayerSpecification, above);

    if (!fade) return;
    // One frame later, so MapLibre sees a change from 0 and animates it.
    map.once("render", () => {
      if (!map.getLayer(id)) return;
      for (const property of FADES[type]) {
        map.setPaintProperty(id, property as never, (paint[property] ?? 1) as never);
      }
    });
  }

  function layerAbove(id: string) {
    const order = map.getLayersOrder();
    return order[order.indexOf(id) + 1];
  }

  async function moveTo(view: MapView, animate: boolean) {
    const duration = animate && !calm.matches ? FLY_MS : 0;
    if ("fit" in view) {
      const source = current.sources.find((s) => s.id === view.fit);
      const bounds = source && boundsOf(dataOf(source));
      if (!bounds) return;
      map.fitBounds(bounds, { padding: 60, maxZoom: 15, duration });
    } else {
      map.flyTo({ ...view, duration });
    }
    if (duration) await sleep(duration + 50);
  }

  /** Draws the whole map again. Needed after a new basemap, which wipes our layers. */
  async function redraw() {
    const style = await loadBasemap(current.basemap);
    await new Promise<void>((resolve) => {
      map.once("style.load", () => resolve());
      map.setStyle(style, { diff: false });
    });
    for (const source of current.sources) putSource(source);
    for (const layer of current.layers) putLayer(layer, false);
    showOverlay(current);
  }
  return {
    /** Waits until everything is on the screen, but not forever: tiles can be slow */

    async settled() {
      if (map.loaded()) return;
      await Promise.race([new Promise((resolve) => map.once("idle", resolve)), sleep(5_000)]);
    },

    /** The player has no cookies, so it cannot fetch files. The app does that and hands them over. */
    addFile(fileId: string, data: FeatureCollection) {
      files.set(fileId, data);
    },
    async load(next: MapSpec) {
      popup.remove();
      current = next;
      await redraw();
      await moveTo(current.view, false);
    },
    async play(step: MapStep) {
      current = applyStep(current, step); // the same function as on the server
      switch (step.kind) {
        case "basemap":
          return redraw();
        case "view":
          return moveTo(step.view, true);
        case "source":
          return putSource(step.source);
        case "layer":
          putLayer(step.layer, !calm.matches);
          return sleep(calm.matches ? 0 : FADE_MS);
        case "filter":
          popup.remove();
          if (map.getLayer(step.layer)) map.setFilter(step.layer, step.filter as never);
          return;
        case "remove-layer":
          popup.remove();
          if (map.getLayer(step.layer)) map.removeLayer(step.layer);
          return;
        case "heading":
        case "legend":
          showOverlay(current);
          return sleep(calm.matches ? 0 : 400);
        case "popup":
          return;
        default:
          return step satisfies never;
      }
    },
  };
}
