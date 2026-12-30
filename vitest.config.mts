import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

const path = (p: string) => fileURLToPath(new URL(p, import.meta.url));

export default defineConfig({
  resolve: {
    alias: {
      "@": path("./src"),
      // "server-only" throws outside Next.js, so tests get an empty file.
      "server-only": path("./tests/empty.ts"),
    },
  },
  test: {
    include: ["src/**/*.test.ts"],
    globalSetup: ["./tests/setup-db.ts", "./tests/setup-storage.ts"],
    env: {
      DATABASE_URL:
        process.env.TEST_DATABASE_URL ?? "postgresql://app:app@localhost:5432/rexma_agentic_test",
      BETTER_AUTH_URL: "http://localhost:3000",
      BETTER_AUTH_SECRET: "only-for-tests-only-for-tests-only-for-tests",
      MODEL_CHAT: "fake",
      S3_ENDPOINT: "http://localhost:9000",
      S3_REGION: "us-east-1",
      S3_BUCKET: "rexma-test",
      S3_ACCESS_KEY_ID: "rexma",
      S3_SECRET_ACCESS_KEY: "rexma-secret",
    },
    fileParallelism: false, // the files share one database
  },
});
