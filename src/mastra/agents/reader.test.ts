import { expect, it } from "vitest";
import { reader } from "./reader";

// This test looks too simple. It is here for the day somebody gives the reader "just one tool".
it("can answer, and do nothing else", async () => {
  expect(Object.keys(await reader.listTools())).toEqual([]);
  expect(reader.hasOwnMemory()).toBe(false);
});
