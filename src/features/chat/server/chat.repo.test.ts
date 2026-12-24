import { expect, it } from "vitest";
import { createTestUser } from "@/shared/testing/db";
import { createChat, deleteChat, findOwnedChat } from "./chat.repo";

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
