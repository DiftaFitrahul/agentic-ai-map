import { copyFile, mkdir, rm } from "node:fs/promises";
import { build, context } from "esbuild";

const out = "public/player";
const maplibre = "node_modules/maplibre-gl/dist";

await rm(out, { recursive: true, force: true });
await mkdir(out, { recursive: true });
await copyFile(`${maplibre}/maplibre-gl-worker.mjs`, `${out}/maplibre-gl-worker.mjs`);

/** @type {import("esbuild").BuildOptions} */
const options = {
  entryPoints: { player: "src/player/main.ts" },
  outdir: out,
  bundle: true,
  minify: true,
  format: "iife", // one classic script: no imports to load inside the sandbox
  target: "es2022",
  logLevel: "warning",
  logOverride: { "empty-import-meta": "silent" }, // we set the worker address ourselves
};

if (process.argv.includes("--watch")) {
  const watcher = await context(options);
  await watcher.watch();
  console.log("Watching src/player");
} else {
  await build(options);
}
