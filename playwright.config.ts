import { defineConfig, devices } from "@playwright/test";

// Not 3000: `next dev` may already run there, against the dev database.
const port = 3100;
const baseURL = `http://localhost:${port}`;

export default defineConfig({
  testDir: "./e2e",
  fullyParallel: true, // each test signs up its own user, so tests share nothing
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  use: { baseURL, trace: "retain-on-failure" },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
  webServer: {
    // A production build: Next allows only one `next dev` per project.
    command: `npm run db:migrate && npm run build && npm run start -- --port ${port}`,
    url: `${baseURL}/api/health`, // 503 until the database answers
    timeout: 300_000,
    reuseExistingServer: !process.env.CI,
    env: {
      DATABASE_URL:
        process.env.TEST_DATABASE_URL ?? "postgresql://app:app@localhost:5432/rexma_agentic_test",
      BETTER_AUTH_URL: baseURL,
      BETTER_AUTH_SECRET: "only-for-tests-only-for-tests-only-for-tests",
      MODEL_CHAT: "fake",
    },
  },
});
