import { expect, it } from "vitest";
import { applySteps, EMPTY_MAP } from "@/shared/map/map.logic";
import type { MapLayer, MapStep } from "@/shared/map/map.schema";
import { EXAMPLE_STEPS } from "../example";
import { checkMap } from "./check-map";

const example = applySteps(EMPTY_MAP, EXAMPLE_STEPS);
const withLayer = (changes: Partial<MapLayer>) => {
  const layer = { ...example.layers[0]!, ...changes };
  return checkMap(applySteps(example, [{ kind: "layer", layer } satisfies MapStep]));
};

it("accepts the empty map and the example", () => {
  expect(checkMap(EMPTY_MAP)).toEqual([]);
  expect(checkMap(example)).toEqual([]);
});

it("names the layer and the property that MapLibre does not know", () => {
  const [problem] = withLayer({ paint: { "circle-colour": "#ff0000" } });
  expect(problem).toContain('Layer "places"');
  expect(problem).toContain("circle-colour");
});

it("checks expressions too", () => {
  expect(withLayer({ paint: { "circle-radius": ["get"] } })).toHaveLength(1);
  expect(
    withLayer({ paint: { "circle-color": ["match", ["get", "x"], "a", "#fff"] } }),
  ).toHaveLength(1);
});

it("lists the known sources when one is missing", () => {
  expect(withLayer({ source: "shops" })[0]).toContain("Known: places");
});

it("notices a popup for a layer that is gone", () => {
  const popup = { layer: "nothing", title: "name", fields: [] };
  expect(checkMap({ ...example, popups: [popup] })[0]).toContain('"nothing" is missing');
});

const shops = (steps: MapStep[]) =>
  applySteps(EMPTY_MAP, [{ kind: "source", source: { id: "shops", fileId: "file_1" } }, ...steps]);
const layer = (paint: MapLayer["paint"]): MapStep => ({
  kind: "layer",
  layer: {
    id: "dots",
    source: "shops",
    type: "circle",
    label: "Shops",
    paint,
    layout: {},
    filter: [],
  },
});
const files = new Map([
  [
    "file_1",
    {
      features: 2,
      skipped: 0,
      shapes: ["Point"],
      columns: [{ name: "cups", type: "number" as const, min: 1, max: 9, quintiles: [2, 4, 6, 8] }],
    },
  ],
]);

it("knows the columns of an uploaded file", () => {
  const byCups = layer({ "circle-radius": ["get", "cups"] });
  expect(checkMap(shops([byCups]), files)).toEqual([]);
  const wrong = layer({ "circle-color": ["step", ["get", "Cups"], "#fff", 5, "#000"] });
  expect(checkMap(shops([wrong]), files)).toEqual([
    'Layer "dots": there is no column "Cups". Known: cups.',
  ]);
});

it("refuses a file that is not in this chat", () => {
  expect(checkMap(shops([]))[0]).toContain("not in this chat");
});

it("checks a filter like any other expression", () => {
  const filtered = (filter: unknown[]) =>
    checkMap(shops([layer({}), { kind: "filter", layer: "dots", filter }]), files);
  expect(filtered([">", ["get", "cups"], 5])).toEqual([]);
  expect(filtered([">", ["get", "price"], 5])[0]).toContain('no column "price"');
  expect(filtered(["bigger", ["get", "cups"], 5])).toHaveLength(1);
  expect(filtered(["==", "cups", 5])[0]).toContain("reads no column"); // the old form
});
