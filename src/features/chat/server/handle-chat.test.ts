import { beforeEach, expect, it, vi } from "vitest";
import { createTestUser } from "@/shared/testing/db";

const signedIn = vi.hoisted(() => ({ user: null as { id: string } | null }));
vi.mock("@/shared/auth/server", () => ({ getUser: async () => signedIn.user }));

import { createChat, listChats } from "./chat.repo";
import { handleChat } from "./handle-chat";
import { loadHistory } from "./history";

function send(chatId: string, text = "hello") {
  const body = JSON.stringify({ chatId, messageId: crypto.randomUUID(), text });
  return handleChat(new Request("http://test/api/chat", { method: "POST", body }));
}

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

  const response = await send(chatId, "hello agent");
  expect(response.status).toBe(200);
  expect(await response.text()).toContain("agent"); // read to the end, so saving finishes

  const history = await loadHistory(userId, chatId);
  expect(history.map((m) => m.role)).toEqual(["user", "assistant"]);
  expect((await listChats(userId))[0]?.title).toBe("hello agent");
});
