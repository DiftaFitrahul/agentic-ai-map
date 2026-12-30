import { expect, it } from "vitest";
import { parseCsv } from "./parse-csv";

const features = (text: string) => {
  const result = parseCsv(text);
  if (!result.ok) throw new Error(result.problem);
  return result.data.features;
};
const problem = (text: string) => {
  const result = parseCsv(text);
  return result.ok ? undefined : result.problem;
};

it("turns rows into points, with longitude first", () => {
  const [first] = features("name,lat,lng,cups\nKopi Tugu,-7.7829,110.3671,80\n");
  expect(first?.geometry).toEqual({ type: "Point", coordinates: [110.3671, -7.7829] });
  expect(first?.properties).toEqual({ name: "Kopi Tugu", cups: 80 });
});

it("reads a file that Excel saved in Indonesia", () => {
  const text = "\uFEFFNama;Lintang;Bujur;Omzet\r\nKopi Tugu;-7,7829;110,3671;1.250.000\r\n";
  const [first] = features(text);
  expect(first?.geometry).toEqual({ type: "Point", coordinates: [110.3671, -7.7829] });
  expect(first?.properties).toEqual({ Nama: "Kopi Tugu", Omzet: 1_250_000 });
});

it("handles quotes, commas and line breaks inside a value", () => {
  const [first] = features('name,lat,lng\n"Tugu, ""old""\ntown",-7.78,110.36\n');
  expect(first?.properties?.name).toBe('Tugu, "old"\ntown');
});

it("skips rows without a position and counts them", () => {
  const result = parseCsv("name,lat,lng\nA,-7.78,110.36\nB,,\n");
  expect(result).toMatchObject({ ok: true, skipped: 1 });
});

it("explains what is missing", () => {
  expect(problem("name,address\nA,Jl. Mangkubumi\n")).toContain("Found: name, address");
  expect(problem("name,lat,lng\nA,south,east\n")).toContain("only numbers");
  expect(problem("name,lat,lng\n")).toContain("no rows");
  expect(problem("")).toContain("no rows");
});

it("is safe with a column that is named like a trap", () => {
  const [first] = features("__proto__,lat,lng\nx,-7.78,110.36\n");
  expect(Object.getPrototypeOf(first?.properties)).toBe(Object.prototype);
});
