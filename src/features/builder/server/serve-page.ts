import "server-only";
/**
 * AI-written HTML is untrusted code. `sandbox` without `allow-same-origin` gives it an
 * origin of its own, so its scripts run but cannot use our cookies, storage or API.
 */
import { getUser } from "@/shared/auth/server";
import { findOwnedPage, findPublishedPage } from "./page.repo";

const POLICY = [
  "sandbox allow-scripts",
  "default-src 'none'",
  "script-src 'unsafe-inline'",
  "style-src 'unsafe-inline'",
  "img-src data:",
  "font-src data:",
  "form-action 'none'",
  "frame-ancestors 'self'",
].join("; ");

function serve(row: { html: string } | undefined, cache: string): Response {
  if (!row) return new Response("Page not found", { status: 404 });
  return new Response(row.html, {
    headers: {
      "content-type": "text/html; charset=utf-8",
      "content-security-policy": POLICY,
      "x-content-type-options": "nosniff",
      "referrer-policy": "no-referrer",
      "cache-control": cache,
    },
  });
}

export async function servePreview(pageId: string): Promise<Response> {
  const user = await getUser();
  return serve(user ? await findOwnedPage(user.id, pageId) : undefined, "private, no-store");
}

export async function servePublished(pageId: string): Promise<Response> {
  return serve(await findPublishedPage(pageId), "no-cache");
}
