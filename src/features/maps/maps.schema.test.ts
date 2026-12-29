import { expect, it } from "vitest";
import { parseMapRequest } from "./maps.schema";

const fill = (layer: object) => ({
  steps: [
    {
      kind: "layer",
      layer: { id: "a", source: "s", type: "fill", label: "A", paint: {}, layout: {}, ...layer },
    },
  ],
});

it("reads a null in an optional field as 'not set', like the server does", () => {
  const request = parseMapRequest(fill({ layout: null, paint: null }));
  expect(request.success && request.data.steps[0]).toMatchObject({
    layer: { layout: {}, paint: {} },
  });
});

it("still refuses a null where a value is required", () => {
  expect(parseMapRequest(fill({ source: null })).success).toBe(false);
});

it("keeps a null that the schema allows", () => {
  const feature = {
    type: "Feature",
    properties: null,
    geometry: { type: "Point", coordinates: [0, 0] },
  };
  const source = { id: "s", data: { type: "FeatureCollection", features: [feature] } };
  const request = parseMapRequest({ steps: [{ kind: "source", source }] });
  expect(request.success && request.data.steps[0]).toMatchObject({
    source: { data: { features: [{ properties: null }] } },
  });
});
