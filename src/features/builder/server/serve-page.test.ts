import { beforeEach, expect, it, vi } from "vitest";
import { createTestUser } from "@/shared/testing/db";

const signedIn = vi.hoisted(() => ({ user: null as { id: string } | null }));
vi.mock("@/shared/auth/server", () => ({ getUser: async () => signedIn.user }));

import { createPage, listPages, publishPage, unpublishPage } from "./page.repo";
import { servePreview, servePublished } from "./serve-page";

const draft = { title: "Hi", html: "<h1>Hi</h1>" };

beforeEach(async () => {
  signedIn.user = await createTestUser();
});

it("shows a preview to its owner only", async () => {
  const { pageId } = await createPage(signedIn.user!.id, draft);
  expect((await servePreview(pageId)).status).toBe(200);

  signedIn.user = await createTestUser();
  expect((await servePreview(pageId)).status).toBe(404);
});

it("cannot be published by another user", async () => {
  const { pageId } = await createPage(signedIn.user!.id, draft);
  const other = await createTestUser();
  expect(await publishPage(other.id, pageId)).toBe(false);
  expect((await servePublished(pageId)).status).toBe(404);
});

it("runs AI-written HTML in its own origin", async () => {
  const { pageId } = await createPage(signedIn.user!.id, draft);
  const policy = (await servePreview(pageId)).headers.get("content-security-policy");
  expect(policy).toContain("sandbox allow-scripts;");
  expect(policy).not.toContain("allow-same-origin");
});

it("serves a page publicly only once it is published, still sandboxed", async () => {
  const { pageId } = await createPage(signedIn.user!.id, draft);
  expect((await servePublished(pageId)).status).toBe(404);

  expect(await publishPage(signedIn.user!.id, pageId)).toBe(true);
  const response = await servePublished(pageId);
  expect(response.status).toBe(200);
  expect(response.headers.get("content-security-policy")).toContain("sandbox allow-scripts;");
});

it("can be unpublished by its owner only", async () => {
  const { pageId } = await createPage(signedIn.user!.id, draft);
  await publishPage(signedIn.user!.id, pageId);

  const stranger = await createTestUser();
  expect(await unpublishPage(stranger.id, pageId)).toBe(false);
  expect((await servePublished(pageId)).status).toBe(200);

  expect(await unpublishPage(signedIn.user!.id, pageId)).toBe(true);
  expect((await servePublished(pageId)).status).toBe(404);
});

it("lists only your own pages, with their status", async () => {
  const me = signedIn.user!.id;
  const draftPage = await createPage(me, draft);
  const live = await createPage(me, { ...draft, title: "Live" });
  await publishPage(me, live.pageId);
  await createPage((await createTestUser()).id, draft);

  const pages = await listPages(me);
  expect(pages.map((p) => [p.id, p.published])).toEqual([
    [live.pageId, true],
    [draftPage.pageId, false],
  ]);
});
