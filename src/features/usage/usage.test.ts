import { expect, it } from "vitest";
import { createTestUser } from "@/shared/testing/db";
import { takeMessage } from "./server";

it("never allows more than the limit, even in parallel", async () => {
  const { id } = await createTestUser();
  const answers = await Promise.all(Array.from({ length: 20 }, () => takeMessage(id, 5)));
  expect(answers.filter(Boolean)).toHaveLength(5);
});

it("counts each user separately", async () => {
  const full = await createTestUser();
  const fresh = await createTestUser();
  await takeMessage(full.id, 1);
  expect(await takeMessage(full.id, 1)).toBe(false);
  expect(await takeMessage(fresh.id, 1)).toBe(true);
});
