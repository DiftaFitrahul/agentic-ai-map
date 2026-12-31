import type { UIMessage, UIMessageChunk } from "ai";
import { beforeEach, expect, it, vi } from "vitest";
import { createPage, servePublished } from "@/features/builder/server";
import { takeMessage } from "@/features/usage/server";
import { env } from "@/shared/env";
import { finishUpload, startUpload } from "@/features/files/server";
import { createTestUser } from "@/shared/testing/db";
import { loadMap } from "@/features/maps/server";

const signedIn = vi.hoisted(() => ({ user: null as { id: string } | null }));
vi.mock("@/shared/auth/server", () => ({ getUser: async () => signedIn.user }));

import { createChat, listChats } from "./chat.repo";
import { handleChat } from "./handle-chat";
import { loadHistory } from "./history";
import { mapUpdatesIn } from "../map-updates";

const post = (body: object) =>
  handleChat(new Request("http://test/api/chat", { method: "POST", body: JSON.stringify(body) }));

const send = (chatId: string, text = "hello") =>
  post({ kind: "message", chatId, messageId: crypto.randomUUID(), text });

const approve = (chatId: string, approvalId: string, approved = true) =>
  post({ kind: "approval", chatId, messageId: "m1", approvalId, approved });

/** Reads the whole stream, like a browser would. */
async function readChunks(response: Response): Promise<UIMessageChunk[]> {
  const lines = (await response.text()).split("\n");
  return lines
    .filter((line) => line.startsWith("data: {"))
    .map((line) => JSON.parse(line.slice(6)));
}

/** Builds a page, asks to publish it, and stops at the approval. */
async function waitingForApproval() {
  const chatId = await createChat(signedIn.user!.id);
  await readChunks(await send(chatId, "make a website"));
  const chunks = await readChunks(await send(chatId, "publish it"));
  const request = chunks.find((c) => c.type === "tool-approval-request");
  const call = chunks.find((c) => c.type === "tool-input-available");
  const { pageId } = call?.input as { pageId: string };
  return { chatId, pageId, approvalId: request!.approvalId };
}

const replyText = (chunks: UIMessageChunk[]) =>
  chunks.map((c) => (c.type === "text-delta" ? c.delta : "")).join("");

const publicStatus = async (pageId: string) => (await servePublished(pageId)).status;

beforeEach(async () => {
  signedIn.user = await createTestUser();
});

it("refuses visitors who are not signed in", async () => {
  signedIn.user = null;
  expect((await send("any")).status).toBe(401);
});

it("refuses an empty message", async () => {
  const chatId = await createChat(signedIn.user!.id);
  expect((await send(chatId, "   ")).status).toBe(400);
});

it("hides another user's chat", async () => {
  const chatId = await createChat(signedIn.user!.id);
  signedIn.user = await createTestUser();
  expect((await send(chatId)).status).toBe(404);
});

it("streams a reply, saves both messages and names the chat", async () => {
  const userId = signedIn.user!.id;
  const chatId = await createChat(userId);
  await readChunks(await send(chatId, "hello agent"));

  const history = await loadHistory(userId, chatId);
  expect(history.map((m) => m.role)).toEqual(["user", "assistant"]);
  expect((await listChats(userId))[0]?.title).toBe("hello agent");
});

it("publishes only after approval", async () => {
  const { chatId, pageId, approvalId } = await waitingForApproval();
  expect(await publicStatus(pageId)).toBe(404);

  await readChunks(await approve(chatId, approvalId));
  expect(await publicStatus(pageId)).toBe(200);

  // The same answer cannot be used twice.
  expect((await approve(chatId, approvalId)).status).toBe(409);
});

it("does not publish when the user declines", async () => {
  const { chatId, pageId, approvalId } = await waitingForApproval();
  await readChunks(await approve(chatId, approvalId, false));
  expect(await publicStatus(pageId)).toBe(404);
});

it("refuses an approval sent by another user", async () => {
  const { pageId, approvalId } = await waitingForApproval();

  signedIn.user = await createTestUser();
  const theirChat = await createChat(signedIn.user.id);
  expect((await approve(theirChat, approvalId)).status).toBe(409);
  expect(await publicStatus(pageId)).toBe(404);
});

it("refuses an approval sent from another of the user's chats", async () => {
  const { pageId, approvalId } = await waitingForApproval();
  const otherChat = await createChat(signedIn.user!.id);
  expect((await approve(otherChat, approvalId)).status).toBe(409);
  expect(await publicStatus(pageId)).toBe(404);
});

it("refuses messages over the daily limit without saving them", async () => {
  const userId = signedIn.user!.id;
  const chatId = await createChat(userId);
  for (let i = 0; i < env.DAILY_MESSAGE_LIMIT; i++)
    await takeMessage(userId, env.DAILY_MESSAGE_LIMIT);

  expect((await send(chatId)).status).toBe(429);
  expect(await loadHistory(userId, chatId)).toEqual([]);
});

it("asks which page to publish when the chat has none", async () => {
  const chatId = await createChat(signedIn.user!.id);
  const chunks = await readChunks(await send(chatId, "publish it"));

  expect(chunks.some((c) => c.type === "tool-input-available")).toBe(false);
  expect(replyText(chunks)).toMatch(/which page/i);
});

it("never asks to publish a page that is missing or someone else's", async () => {
  const owner = await createTestUser();
  const { pageId } = await createPage(owner.id, { title: "Theirs", html: "<h1>Theirs</h1>" });
  const chatId = await createChat(signedIn.user!.id);

  for (const id of [pageId, "page_missing"]) {
    const chunks = await readChunks(await send(chatId, `publish ${id}`));
    expect(chunks.some((c) => c.type === "tool-approval-request")).toBe(false);
    expect(replyText(chunks)).toMatch(/not found/i);
  }
  expect(await publicStatus(pageId)).toBe(404);
});

it("builds a map in small versions", async () => {
  const userId = signedIn.user!.id;
  const chatId = await createChat(userId);
  await readChunks(await send(chatId, "make a map of coffee shops"));

  const saved = await loadMap(userId, chatId);
  expect(saved).toMatchObject({ version: 3, latest: 3 });
  expect(saved?.map.layers.map((l) => l.label)).toEqual(["Coffee shops"]);
});

it("shows the agent its mistake, so it can repair it", async () => {
  const userId = signedIn.user!.id;
  const chatId = await createChat(userId);
  const chunks = await readChunks(await send(chatId, "make a broken map"));

  const answers = chunks.filter((c) => c.type === "tool-output-available").map((c) => c.output);
  expect(answers).toHaveLength(4);
  expect(answers[1]).toMatchObject({ ok: false });
  expect(JSON.stringify(answers[1])).toContain("circle-colour");
  expect((await loadMap(userId, chatId))?.version).toBe(3); // the mistake was never saved
});

it("gives an image to the reader, and only from this chat", async () => {
  const chatId = await createChat(signedIn.user!.id);
  const body = Buffer.from("\x89PNG…", "latin1");
  const order = { chatId, name: "menu.png", bytes: body.length };
  const started = await startUpload(
    new Request("http://test/api/files", { method: "POST", body: JSON.stringify(order) }),
  );
  const { fileId, url, contentType } = await started.json();
  await fetch(url, { method: "PUT", body, headers: { "content-type": contentType } });
  await finishUpload(fileId);

  const chunks = await readChunks(await send(chatId, "read the menu"));
  const [, read] = chunks.filter((c) => c.type === "tool-output-available").map((c) => c.output);
  expect(read).toEqual({ answer: "I can see one file of the type image/png." });

  const otherChat = await createChat(signedIn.user!.id);
  const elsewhere = await readChunks(await send(otherChat, `read ${fileId}`));
  expect(JSON.stringify(elsewhere)).toContain("no image or PDF with this id in this chat");
});

/**
 * OpenAI strict mode sends `null` for "not set". Mastra drops it on the server, but the browser
 * gets the raw input. A saved change must still be played live, not only after a reload.
 */
it.each([
  ["null", "add a fill with a null layout"],
  ["{}", "add a fill with an empty layout"],
])("plays a saved map change live when the model sends layout %s", async (_, text) => {
  const userId = signedIn.user!.id;
  const chatId = await createChat(userId);
  const chunks = await readChunks(await send(chatId, text));
  const call = chunks.find((c) => c.type === "tool-input-available");
  const answer = chunks.find((c) => c.type === "tool-output-available");
  expect(answer?.output).toEqual({ ok: true, version: 1 });

  // What the browser holds: the raw input from the stream, next to the saved answer.
  const live = {
    id: "m1",
    role: "assistant",
    parts: [
      {
        type: "tool-updateMap",
        toolCallId: answer?.toolCallId,
        state: "output-available",
        input: call?.input,
        output: answer?.output,
      },
    ],
  } as UIMessage;

  // Live and saved agree: what the browser plays is what a reload would load.
  const [update] = mapUpdatesIn([live]);
  const saved = await loadMap(userId, chatId);
  expect(update?.version).toBe(saved?.version);
  expect(update?.steps.flatMap((s) => (s.kind === "layer" ? [s.layer] : []))).toEqual(
    saved?.map.layers,
  );
});
