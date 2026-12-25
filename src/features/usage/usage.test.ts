import { expect, it } from "vitest";
import { createTestUser } from "@/shared/testing/db";
import { takeMessage } from "./server";

it("never allows more than the limit, even in parallel", async () => {
  const { id } = await createTestUser();
  const answers = await Promise.all(Array.from({ length: 20 }, () => takeMessage(id, 5)));
  expect(answers.filter(Boolean)).toHaveLength(5);
});
