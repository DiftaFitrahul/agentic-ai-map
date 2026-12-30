import { expect, it } from "vitest";
import { readNumbers } from "./read-numbers";

it("reads plain numbers and keeps gaps", () => {
  expect(readNumbers("price", ["1", "", "-2.5"])).toEqual([1, null, -2.5]);
});

it("reads Indonesian numbers", () => {
  expect(readNumbers("harga", ["1.250.000", "7,5"], ";")).toEqual([1_250_000, 7.5]);
});

it("reads English thousands", () => {
  expect(readNumbers("price", ["1,250,000", "7.5"])).toEqual([1_250_000, 7.5]);
});

it("uses the delimiter when a number could mean two things", () => {
  expect(readNumbers("x", ["1,234"], ",")).toEqual([1234]);
  expect(readNumbers("x", ["1,234"], ";")).toEqual([1.234]);
});

it("keeps codes as text", () => {
  expect(readNumbers("kode_pos", ["55281"])).toBeUndefined();
  expect(readNumbers("area", ["0341", "0274"])).toBeUndefined();
});

it("is text when one value is text", () => {
  expect(readNumbers("price", ["1", "free"])).toBeUndefined();
});
