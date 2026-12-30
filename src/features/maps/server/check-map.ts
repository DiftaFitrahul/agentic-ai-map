import "server-only";
import { validateStyleMin, type StyleSpecification } from "@maplibre/maplibre-gl-style-spec";
import type { FeatureCollection } from "geojson";
import { findBadPosition } from "@/shared/map/geojson";
import type { FileProfile } from "@/features/files";
import type { MapSource, MapSpec } from "@/shared/map/map.schema";
import { columnsIn, columnsOf } from "../columns";

const MAX = { sources: 10, layers: 20, characters: 300_000 };

const EMPTY: FeatureCollection = { type: "FeatureCollection", features: [] };

/** The data inside a source. For a file it is empty: the file was checked when it arrived. */
const inlineData = (source: MapSource) =>
  "data" in source ? (source.data as unknown as FeatureCollection) : EMPTY;

/** The part of the map that MapLibre understands. */
function toStyle(map: MapSpec): StyleSpecification {
  return {
    version: 8,
    glyphs: "https://example.com/{fontstack}/{range}.pbf", // only has to exist for the check
    sources: Object.fromEntries(
      map.sources.map((s) => [s.id, { type: "geojson", data: inlineData(s) }]),
    ),
    layers: map.layers.map(({ id, type, source, paint, layout, filter }) => ({
      ...{ id, type, source, paint, layout },
      ...(filter && { filter }),
    })) as StyleSpecification["layers"],
  };
}

/** Everything tha is wrong with a map, in sentences that an AI can act on */
export function checkMap(map: MapSpec, files = new Map<string, FileProfile>()): string[] {
  const problems: string[] = [];
  const sources = new Set(map.sources.map((s) => s.id));
  const layers = new Set(map.layers.map((l) => l.id));
  const known = (ids: Set<string>) => [...ids].join(", ") || "none";

  // MapLibre does not complain about a wrong column name. It just draws nothing.
  const columns = new Map(map.sources.map((s) => [s.id, columnsOf(s, files)]));
  const checkColumns = (where: string, sourceId: string | undefined, used: string[]) => {
    const available = columns.get(sourceId ?? "");
    for (const name of new Set(used)) {
      if (!available || available.has(name)) continue;
      problems.push(`${where}: there is no column "${name}". Known: ${known(available)}.`);
    }
  };

  for (const layer of map.layers) {
    if (!sources.has(layer.source)) {
      problems.push(
        `Layer "${layer.id}": source "${layer.source}" is missing. Known: ${known(sources)}.`,
      );
    }
    const used = columnsIn([layer.paint, layer.layout, layer.filter]);
    checkColumns(`Layer "${layer.id}"`, layer.source, used);
    // MapLibre also knows an old form without "get". We would not notice its typing mistakes.
    if (layer.filter && columnsIn(layer.filter).length === 0) {
      problems.push(`Layer "${layer.id}": the filter reads no column. Use ["get", "name"] in it.`);
    }
  }

  for (const popup of map.popups) {
    if (!layers.has(popup.layer)) {
      problems.push(`Popup: layer "${popup.layer}" is missing. Known: ${known(layers)}.`);
    }
    const layer = map.layers.find((l) => l.id === popup.layer);
    checkColumns(`Popup of "${popup.layer}"`, layer?.source, [popup.title, ...popup.fields]);
  }

  if ("fit" in map.view && !sources.has(map.view.fit)) {
    problems.push(`View: source "${map.view.fit}" is missing. Known: ${known(sources)}.`);
  }
  for (const source of map.sources) {
    if (!columns.get(source.id)) {
      problems.push(`Source "${source.id}": this file is not ready or not in this chat.`);
    }
    const bad = findBadPosition(inlineData(source));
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
