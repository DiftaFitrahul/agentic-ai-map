import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

// Imports with these shapes break the architecture.
const insideFeature = {
  group: ["@/features/*/*", "!@/features/*/server"],
  message: "Import a feature through its index.ts or server.ts only.",
};
const upwards = (folders) => ({
  group: folders,
  message: "Dependencies point down: app → features → shared.",
});
const restrict = (files, patterns) => ({
  files,
  rules: { "no-restricted-imports": ["error", { patterns }] },
});

export default defineConfig([
  ...nextVitals,
  ...nextTs,
  { rules: { "@typescript-eslint/no-explicit-any": "error" } },
  restrict(["src/app/**", "src/mastra/**"], [insideFeature]),
  restrict(["src/features/**"], [insideFeature, upwards(["@/app/*", "../../*"])]),
  restrict(["src/shared/**"], [upwards(["@/app/*", "@/features/*", "@/mastra/*", "@/mastra"])]),
  restrict(["src/player/**"], [upwards(["@/app/*", "@/features/*", "@/mastra/*", "@/mastra"])]),
  globalIgnores([".next/**", "out/**", "build/**", "next-env.d.ts", "labs/**", "public/player/**"]),
]);
