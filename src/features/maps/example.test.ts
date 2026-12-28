import { expect, it } from "vitest";
import { applySteps, EMPTY_MAP } from "@/shared/map/map.logic";
import { mapSpecSchema, mapStepSchema } from "@/shared/map/map.schema";
import { EXAMPLE_STEPS } from "./example";

it("follows the contract, step by step and as a whole", () => {
  for (const step of EXAMPLE_STEPS) expect(mapStepSchema.parse(step)).toEqual(step);
  expect(mapSpecSchema.safeParse(applySteps(EMPTY_MAP, EXAMPLE_STEPS)).success).toBe(true);
});
