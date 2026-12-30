import type { FeatureCollection } from "geojson";
import { expect, it } from "vitest";
import { profileOf } from "./profile";

const data = (...rows: Record<string, unknown>[]): FeatureCollection => ({
  type: "FeatureCollection",
  features: rows.map((properties) => ({
    type: "Feature",
    properties,
    geometry: { type: "Point", coordinates: [110, -7] },
  })),
});

it("describes numbers with their range and five equal groups", () => {
  const rows = Array.from({ length: 11 }, (_, i) => ({ cups: i * 10 }));
  expect(profileOf(data(...rows), 2)).toEqual({
    features: 11,
    skipped: 2,
    shapes: ["Point"],
    columns: [{ name: "cups", type: "number", min: 0, max: 100, quintiles: [20, 40, 60, 80] }],
  });
});

it("describes text with a few examples only", () => {
  const rows = Array.from({ length: 40 }, (_, i) => ({ city: `City ${i % 20}` }));
  const [column] = profileOf(data(...rows), 0).columns;
  expect(column).toMatchObject({ type: "text", distinct: 20 });
  expect(column?.type === "text" && column.examples).toHaveLength(12);
});

it("calls a mixed column text, and ignores gaps", () => {
  const { columns } = profileOf(data({ a: 1, b: 1 }, { a: "x", b: null }), 0);
  expect(columns.map((c) => c.type)).toEqual(["text", "number"]);
});
