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
  test: { include: ["src/**/*.test.ts"] },
});