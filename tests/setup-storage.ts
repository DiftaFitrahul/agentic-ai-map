import type { TestProject } from "vitest/node";

/** Runs once before all tests: a bucket of its own, so tests never touch your files. */
export default async function setup({ config }: TestProject) {
  Object.assign(process.env, config.env);
  const { setupStorage } = await import("../scripts/setup-storage.mjs");
  await setupStorage(config.env.S3_BUCKET!, config.env.BETTER_AUTH_URL!);
}
