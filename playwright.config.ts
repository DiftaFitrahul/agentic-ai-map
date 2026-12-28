import { defineConfig } from "@playwright/test";

const PORT = 3100;
const url = `http://localhost:${PORT}`;

export default defineConfig({
  testDir: "./tests/e2e",
  use: {
    baseURL: url,
    trace: "retain-on-failure",
    channel: process.env.PW_CHANNEL,
    // Test computers have no graphics card. This lets Chrome draw maps without one.
    launchOptions: { args: ["--enable-unsafe-swiftshader"] },
  },
  webServer: {
    command: `npm run build && npm run start -- -p ${PORT}`,
    url: `${url}/api/health`,
    timeout: 180_000,
    env: {
      DATABASE_URL:
        process.env.TEST_DATABASE_URL ?? "postgresql://app:app@localhost:5432/rexma_agentic_test",
      BETTER_AUTH_URL: url,
      BETTER_AUTH_SECRET: "only-for-tests-only-for-tests-only-for-tests",
      MODEL_CHAT: "fake",
    },
  },
});
