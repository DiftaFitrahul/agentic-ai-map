import { describe, expect, it } from "vitest";
import { applyStep, applySteps, describeStep, EMPTY_MAP, outlineMap } from "./map.logic";
import { mapSpecSchema, mapStepSchema, type MapStep } from "./map.schema";

const source: MapStep = {
  kind: "source",
  source: { id: "shops", data: { type: "FeatureCollection", features: [] } },
};
const layer = (label: string): MapStep => ({
  kind: "layer",
  layer: { id: "shops", source: "shops", type: "circle", label, paint: {}, layout: {} },
});
const popup: MapStep = { kind: "popup", popup: { layer: "shops", title: "name", fields: [] } };

describe("applyStep", () => {
  it("never changes the old map", () => {
    const before = structuredClone(EMPTY_MAP);
    applySteps(EMPTY_MAP, [source, layer("Shops"), popup]);
    expect(EMPTY_MAP).toEqual(before);
  });

  it("replaces a layer with the same id and keeps its place", () => {
    const other: MapStep = {
      kind: "layer",
      layer: { id: "roads", source: "shops", type: "line", label: "Roads", paint: {}, layout: {} },
    };
    const map = applySteps(EMPTY_MAP, [source, layer("Old"), other, layer("New")]);
    expect(map.layers.map((l) => l.label)).toEqual(["New", "Roads"]);
  });

  it("removes a layer together with its popup", () => {
    const map = applySteps(EMPTY_MAP, [
      source,
      layer("Shops"),
      popup,
      { kind: "remove-layer", layer: "shops" },
    ]);
    expect(map.layers).toEqual([]);
    expect(map.popups).toEqual([]);
    expect(map.sources).toHaveLength(1); // other layers may still use it
  });

  it("replaces the whole legend", () => {
    const first = applyStep(EMPTY_MAP, {
      kind: "legend",
      legend: [{ label: "A", color: "#000000" }],
    });
    expect(applyStep(first, { kind: "legend", legend: [] }).legend).toEqual([]);
  });
});
describe("the filter step", () => {
  const filter = [">", ["get", "cups"], 100];
  const filtered = applySteps(EMPTY_MAP, [
    source,
    layer("Shops"),
    { kind: "filter", layer: "shops", filter },
  ]);

  it("changes only the filter of that layer", () => {
    const [shops] = filtered.layers;
    expect(shops).toEqual({ ...applySteps(EMPTY_MAP, [source, layer("Shops")]).layers[0], filter });
  });

  it("shows everything again with null", () => {
    const all = applyStep(filtered, { kind: "filter", layer: "shops", filter: null });
    expect(all.layers[0]?.filter).toBeUndefined();
  });
});
describe("mapStepSchema", () => {
  it("refuses a latitude that is really a longitude", () => {
    const step = { kind: "view", view: { center: { lng: -7.8, lat: 110.4 }, zoom: 10 } };
    expect(mapStepSchema.safeParse(step).success).toBe(false);
  });

  it("refuses an id that could be a path or a prototype key", () => {
    for (const id of ["../x", "__proto__", "", "A"]) {
      const step = { kind: "remove-layer", layer: id };
      expect(mapStepSchema.safeParse(step).success).toBe(false);
    }
  });

  it("refuses an empty or endless filter, and a null one inside a layer", () => {
    const filter = (value: unknown) => ({ kind: "filter", layer: "shops", filter: value });
    expect(mapStepSchema.safeParse(filter([])).success).toBe(false);
    expect(mapStepSchema.safeParse(filter(Array(51).fill(1))).success).toBe(false);
    const shops = { id: "shops", source: "shops", type: "circle", label: "Shops", filter: null };
    expect(mapStepSchema.safeParse({ kind: "layer", layer: shops }).success).toBe(false);
  });
});

it("still reads a map saved before files and filters existed", () => {
  const savedOnDay5 = {
    format: 1,
    basemap: "streets",
    view: { center: { lng: 110.36, lat: -7.79 }, zoom: 12 },
    sources: [{ id: "shops", data: { type: "FeatureCollection", features: [] } }],
    layers: [
      { id: "shops", source: "shops", type: "circle", label: "Shops", paint: {}, layout: {} },
    ],
    popups: [],
    legend: [],
  };
  expect(mapSpecSchema.safeParse(savedOnDay5).success).toBe(true);
});

it("describes a step for people", () => {
  expect(describeStep(layer("Coffee shops"))).toBe("Drawing Coffee shops");
});
it("outlines a map without its data", () => {
  const data = {
    type: "FeatureCollection" as const,
    features: [
      {
        type: "Feature" as const,
        properties: { name: "Secret place" },
        geometry: { type: "Point" as const, coordinates: [110, -7] },
      },
    ],
  };
  const outline = outlineMap(
    applyStep(EMPTY_MAP, { kind: "source", source: { id: "shops", data } }),
  );
  expect(outline.sources).toEqual([{ id: "shops", features: 1, properties: ["name"] }]);
  expect(JSON.stringify(outline)).not.toContain("Secret place");
});
