import type { FeatureCollection, Geometry } from "geojson";
import { describe, expect, it } from "vitest";
import { boundsOf, findBadPosition } from "./geojson";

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

describe("findBadPosition", () => {
  const point = (...coordinates: number[]) => collection({ type: "Point", coordinates });

  it("accepts Yogyakarta", () => {
    expect(findBadPosition(point(110.37, -7.8))).toBeUndefined();
  });
  it("notices swapped axes", () => {
    expect(findBadPosition(point(-7.8, 110.37))).toContain("latitude first");
  });
  it("notices metres instead of degrees", () => {
    expect(findBadPosition(point(430_000, 9_138_000))).toContain("not in degrees");
  });
  it("notices an empty geometry", () => {
    expect(findBadPosition(point())).toContain("no position");
  });
});
