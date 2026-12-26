import type { FeatureCollection, Geometry } from "geojson";
import { expect, it } from "vitest";
import { boundsOf } from "./geojson";

const collection = (...geometries: Geometry[]): FeatureCollection => ({
  type: "FeatureCollection",
  features: geometries.map((geometry) => ({ type: "Feature", properties: {}, geometry })),
});

it("covers points, lines and polygons", () => {
  const data = collection(
    { type: "Point", coordinates: [110.36, -7.8] },
    {
      type: "LineString",
      coordinates: [
        [110.3, -7.7],
        [110.5, -7.9],
      ],
    },
    {
      type: "Polygon",
      coordinates: [
        [
          [110.4, -7.6],
          [110.41, -7.6],
          [110.41, -7.61],
          [110.4, -7.6],
        ],
      ],
    },
  );
  expect(boundsOf(data)).toEqual([110.3, -7.9, 110.5, -7.6]);
});

it("has no bounds without data", () => {
  expect(boundsOf(collection())).toBeUndefined();
});
