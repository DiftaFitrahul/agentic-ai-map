import "server-only";
import { validateStyleMin, type StyleSpecification } from "@maplibre/maplibre-gl-style-spec";
import type { FeatureCollection } from "geojson";
import { findBadPosition } from "@/shared/map/geojson";
import type { MapSpec } from "@/shared/map/map.schema";

const MAX = { sources: 10, layers: 20, characters: 300_000 };

/** The part of the map that MapLibre understands. */
function toStyle(map: MapSpec): StyleSpecification {
  return {
    version: 8,
    glyphs: "https://example.com/{fontstack}/{range}.pbf", // only has to exist for the check
    sources: Object.fromEntries(
      map.sources.map((s) => [
        s.id,
        { type: "geojson", data: s.data as unknown as FeatureCollection },
      ]),
    ),
    layers: map.layers.map(({ id, type, source, paint, layout }) => ({
      ...{ id, type, source, paint, layout },
    })) as StyleSpecification["layers"],
  };
}

/** Everything tha is wrong with a map, in sentences that an AI can act on */
export function checkMap(map: MapSpec): string[] {
  const problems: string[] = [];
  const sources = new Set(map.sources.map((s) => s.id));
  const layers = new Set(map.layers.map((l) => l.id));
  const known = (ids: Set<string>) => [...ids].join(", ") || "none";

  for (const layer of map.layers) {
    if (!sources.has(layer.source)) {
      problems.push(
        `Layer "${layer.id}": source "${layer.source}" is missing. Known: ${known(sources)}.`,
      );
    }
  }

  for (const popup of map.popups) {
    if (!layers.has(popup.layer)) {
      problems.push(`Popup: layer "${popup.layer}" is missing. Known: ${known(layers)}.`);
    }
  }

  if ("fit" in map.view && !sources.has(map.view.fit)) {
    problems.push(`View: source "${map.view.fit}" is missing. Known: ${known(sources)}.`);
  }
  for (const source of map.sources) {
    const bad = findBadPosition(source.data as unknown as FeatureCollection);
    if (bad) problems.push(`Source "${source.id}": ${bad}`);
  }

  if (sources.size > MAX.sources) problems.push(`Use at most ${MAX.sources} sources.`);
  if (layers.size > MAX.layers) problems.push(`Use at most ${MAX.layers} layers.`);
  if (JSON.stringify(map).length > MAX.characters) problems.push("The map holds too much data.");
  if (problems.length > 0) return problems.slice(0, 5);

  return validateStyleMin(toStyle(map))
    .slice(0, 5)
    .map(({ message }) =>
      // "layers[0].paint…" means nothing to the agent. Its own layer name does.
      message.replace(/^layers\[(\d+)\]/, (_, i) => `Layer "${map.layers[Number(i)]?.id}"`),
    );
}
