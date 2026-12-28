import "server-only";
import { env } from "@/shared/env";

const APP = new URL(env.BETTER_AUTH_URL).origin;
const TILES = "https://tiles.openfreemap.org";

/** `sandbox` without `allow-same-origin`: the map has no cookies, no storage and no API access. */
const POLICY = [
  "sandbox allow-scripts allow-popups allow-popups-to-escape-sandbox",
  "default-src 'none'",
  `script-src ${APP}/player/`,
  `style-src ${APP}/player/`,
  `img-src data: blob: ${TILES}`,
  `connect-src ${APP}/player/ ${TILES}`,
  "worker-src data:", // MapLibre starts its worker this way when a page has no origin
  "form-action 'none'",
  "base-uri 'none'",
  `frame-ancestors ${APP}`,
].join("; ");

const PAGE = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>Map</title>
    <link rel="stylesheet" href="/player/player.css" />
  </head>
  <body>
    <div id="map"></div>
    <header id="heading" hidden><h1 id="title"></h1><p id="subtitle"></p></header>
    <ul id="legend" aria-label="Legend" hidden></ul>
    <p id="caption" role="status" hidden></p>
    <script src="/player/player.js"></script>
  </body>
</html>`;

export function servePlayer(): Response {
  return new Response(PAGE, {
    headers: {
      "content-type": "text/html; charset=utf-8",
      "content-security-policy": POLICY,
      "x-content-type-options": "nosniff",
      "referrer-policy": "no-referrer",
      "cache-control": "no-cache",
    },
  });
}
