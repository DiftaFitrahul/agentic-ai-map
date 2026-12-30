import { expect, it } from "vitest";
import { columnsIn } from "./columns";

it("finds columns however deep they are", () => {
  const paint = {
    "circle-radius": ["interpolate", ["linear"], ["get", "cups"], 0, 4, 100, 20],
    "circle-color": ["case", ["has", "open"], "#ffffff", ["get", "color"]],
    "circle-opacity": 0.8,
  };
  expect(columnsIn([paint, { "text-field": "{name} ({city})" }])).toEqual([
    "cups",
    "open",
    "color",
    "name",
    "city",
  ]);
});

it("finds nothing in plain values", () => {
  expect(columnsIn([{ "circle-color": "#d9480f" }, undefined, null, 5])).toEqual([]);
});
