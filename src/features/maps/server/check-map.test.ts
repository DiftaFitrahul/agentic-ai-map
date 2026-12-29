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
