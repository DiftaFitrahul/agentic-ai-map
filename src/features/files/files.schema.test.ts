import { expect, it } from "vitest";
import { kindOf } from "./files.schema";

it("knows a kind by its ending, in any case", () => {
  expect(kindOf("Shops.CSV")).toBe("csv");
  expect(kindOf("roads.json")).toBe("geojson");
  expect(kindOf("roads.geojson")).toBe("geojson");
});

it("looks only at the last ending", () => {
  expect(kindOf("shops.csv.exe")).toBeUndefined();
  expect(kindOf("csv")).toBeUndefined();
});
