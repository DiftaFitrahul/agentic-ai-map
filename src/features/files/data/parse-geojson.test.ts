import { expect, it } from "vitest";
import { parseGeoJson } from "./parse-geojson";

const point = { type: "Point", coordinates: [110.36, -7.78] };
const file = (features: unknown[], extra = {}) =>
  JSON.stringify({ type: "FeatureCollection", features, ...extra });
const problem = (text: string) => {
  const result = parseGeoJson(text);
  return result.ok ? undefined : result.problem;
};

it("keeps shapes and simple properties", () => {
  const text = file([{ type: "Feature", geometry: point, properties: { name: "A", tags: ["x"] } }]);
  const result = parseGeoJson(text);
  expect(result.ok && result.data.features[0]?.properties).toEqual({ name: "A", tags: '["x"]' });
});

it("skips features without a shape", () => {
  const text = file([
    { geometry: point, properties: null },
    { geometry: null, properties: {} },
  ]);
  expect(parseGeoJson(text)).toMatchObject({ ok: true, skipped: 1 });
});

it("explains what is wrong", () => {
  expect(problem("{")).toContain("not valid JSON");
  expect(problem('{"type":"Topology"}')).toContain("not a GeoJSON");
  expect(problem(file([{ geometry: null }]))).toContain("no shapes");
  const crs = { type: "name", properties: { name: "urn:ogc:def:crs:EPSG::32749" } };
  expect(problem(file([{ geometry: point }], { crs }))).toContain("EPSG:4326");
});
