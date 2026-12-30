import { beforeEach, expect, it } from "vitest";
import type { MapStep } from "@/shared/map/map.schema";
import { createTestChat, createTestFile, createTestUser } from "@/shared/testing/db";
import { loadMap, saveSteps, undoMap } from "./maps.repo";

const titled = (title: string): MapStep[] => [
  { kind: "heading", heading: { title, subtitle: "" } },
];
const broken: MapStep[] = [
  {
    kind: "layer",
    layer: {
      id: "a",
      source: "nowhere",
      type: "circle",
      label: "A",
      paint: {},
      layout: {},
      filter: [],
    },
  },
];

let userId: string;
let chatId: string;
beforeEach(async () => {
  userId = (await createTestUser()).id;
  chatId = await createTestChat(userId);
});

it("starts empty and counts versions", async () => {
  expect(await loadMap(userId, chatId)).toMatchObject({ version: 0, latest: 0 });
  expect(await saveSteps(userId, chatId, titled("One"))).toEqual({ ok: true, version: 1 });
  expect(await saveSteps(userId, chatId, titled("Two"))).toEqual({ ok: true, version: 2 });
  expect((await loadMap(userId, chatId))?.map.heading?.title).toBe("Two");
});

it("saves nothing when the result would be broken", async () => {
  await saveSteps(userId, chatId, titled("Good"));
  expect(await saveSteps(userId, chatId, [...titled("Bad"), ...broken])).toMatchObject({
    ok: false,
  });
  expect(await loadMap(userId, chatId)).toMatchObject({
    version: 1,
    map: { heading: { title: "Good" } },
  });
});

it("loses no change when ten arrive at once", async () => {
  const add = (i: number): MapStep[] => [
    { kind: "source", source: { id: `s${i}`, data: { type: "FeatureCollection", features: [] } } },
  ];
  const results = await Promise.all(
    Array.from({ length: 10 }, (_, i) => saveSteps(userId, chatId, add(i))),
  );
  expect(results.every((r) => r.ok)).toBe(true);
  expect((await loadMap(userId, chatId))?.map.sources).toHaveLength(10);
});

it("belongs to one user", async () => {
  await saveSteps(userId, chatId, titled("Mine"));
  const other = await createTestUser();
  expect(await loadMap(other.id, chatId)).toBeUndefined();
  await expect(saveSteps(other.id, chatId, titled("Stolen"))).rejects.toThrow("Chat not found");
  expect(await undoMap(other.id, chatId)).toBeUndefined();
  expect((await loadMap(userId, chatId))?.map.heading?.title).toBe("Mine");
});

it("goes back step by step, and never past the empty map", async () => {
  await saveSteps(userId, chatId, titled("One"));
  await saveSteps(userId, chatId, titled("Two"));
  expect((await undoMap(userId, chatId))?.map.heading?.title).toBe("One");
  expect((await undoMap(userId, chatId))?.map.heading).toBeUndefined();
  expect((await undoMap(userId, chatId))?.version).toBe(0);
});

it("continues from the version you went back to", async () => {
  await saveSteps(userId, chatId, titled("One"));
  await saveSteps(userId, chatId, titled("Two"));
  await undoMap(userId, chatId);

  expect(await saveSteps(userId, chatId, titled("Three"))).toEqual({ ok: true, version: 3 });
  expect((await undoMap(userId, chatId))?.map.heading?.title).toBe("One"); // not "Two"
});

it("accepts a file of this chat, and no file of another one", async () => {
  const mine = await createTestFile(userId, chatId);
  const elsewhere = await createTestFile(userId, await createTestChat(userId));
  const use = (fileId: string): MapStep[] => [{ kind: "source", source: { id: "a", fileId } }];
  expect(await saveSteps(userId, chatId, use(mine))).toMatchObject({ ok: true });
  expect(await saveSteps(userId, chatId, use(elsewhere))).toMatchObject({ ok: false });
});

it("keeps the maps of two chats apart", async () => {
  const otherChat = await createTestChat(userId);
  await saveSteps(userId, chatId, titled("A"));
  expect(await saveSteps(userId, otherChat, titled("B"))).toEqual({ ok: true, version: 1 });
  await undoMap(userId, otherChat);

  expect(await loadMap(userId, chatId)).toMatchObject({
    version: 1,
    latest: 1,
    map: { heading: { title: "A" } },
  });
});
