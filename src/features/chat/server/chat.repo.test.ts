import { expect, it } from "vitest";
import { createTestUser } from "@/shared/testing/db";
import { createChat, deleteChat, findOwnedChat, listChats, nameChatOnce } from "./chat.repo";

it("deletes your own chat", async () => {
  const me = await createTestUser();
  const chatId = await createChat(me.id);
  expect(await deleteChat(me.id, chatId)).toBe(true);
  expect(await findOwnedChat(me.id, chatId)).toBeUndefined();
});

it("does not delete someone else's chat", async () => {
  const [me, other] = [await createTestUser(), await createTestUser()];
  const chatId = await createChat(me.id);
  expect(await deleteChat(other.id, chatId)).toBe(false);
  expect(await findOwnedChat(me.id, chatId)).toBeDefined();
});

it("does not find someone else's chat", async () => {
  const [me, other] = [await createTestUser(), await createTestUser()];
  const chatId = await createChat(me.id);
  expect(await findOwnedChat(other.id, chatId)).toBeUndefined();
});

it("lists a chat only after its first message", async () => {
  const me = await createTestUser();
  const chatId = await createChat(me.id);
  expect(await listChats(me.id)).toEqual([]);

  await nameChatOnce(me.id, chatId, "build me a site");
  expect(await listChats(me.id)).toEqual([{ id: chatId, title: "build me a site" }]);
});
