import { beforeEach, expect, it } from "vitest";
import { createTestChat, createTestFile, createTestUser } from "@/shared/testing/db";
import { addFile, findProfiles, listFiles, markFailed } from "./files.repo";

const csv = { name: "a.csv", kind: "csv" as const, bytes: 5 };

let userId: string;
let chatId: string;
beforeEach(async () => {
  userId = (await createTestUser()).id;
  chatId = await createTestChat(userId);
});

it("lists the files of this chat, but not one that is still on its way", async () => {
  const ready = await createTestFile(userId, chatId);
  await addFile(userId, { chatId, ...csv }); // waiting: the browser has not finished
  await createTestFile(userId, await createTestChat(userId)); // the same user, another chat

  expect((await listFiles(userId, chatId)).map((f) => f.id)).toEqual([ready]);
});

it("lists nothing of somebody else's chat", async () => {
  await createTestFile(userId, chatId);
  const stranger = (await createTestUser()).id;
  expect(await listFiles(stranger, chatId)).toEqual([]);
});

it("finds profiles only of ready files in this chat of this user", async () => {
  const mine = await createTestFile(userId, chatId);
  const otherChat = await createTestFile(userId, await createTestChat(userId));
  const failed = await createTestFile(userId, chatId);
  await markFailed(failed, "broken"); // keeps its old profile, so only the status hides it
  const strangerId = (await createTestUser()).id;
  const theirs = await createTestFile(strangerId, await createTestChat(strangerId));

  const found = await findProfiles(userId, chatId, [mine, otherChat, failed, theirs]);
  expect([...found.keys()]).toEqual([mine]);
  expect((await findProfiles(strangerId, chatId, [mine])).size).toBe(0);
});

it("does not count failed files against the limit", async () => {
  for (let i = 0; i < 20; i++) await markFailed((await addFile(userId, { chatId, ...csv }))!, "x");
  expect(await addFile(userId, { chatId, ...csv })).toBeDefined();
});
