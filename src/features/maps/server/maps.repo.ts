import "server-only";
import { and, eq, gt, max, sql } from "drizzle-orm";
import { db } from "@/shared/db";
import { chat } from "@/shared/db/chat.table";
import { findProfiles } from "@/features/files/server";
import { applySteps, EMPTY_MAP, filesOf } from "@/shared/map/map.logic";
import type { MapSpec, MapStep } from "@/shared/map/map.schema";
import type { MapResult } from "../maps.schema";
import { checkMap } from "./check-map";
import { mapVersion } from "./maps.table";

export type SavedMap = {
  map: MapSpec;
  version: number; // what the use sees now
  latest: number;
};

type Tx = Parameters<Parameters<typeof db.transaction>[0]>[0];
const owned = (userId: string, chatId: string) => and(eq(chat.id, chatId), eq(chat.userId, userId));

async function readVersion(tx: Tx | typeof db, chatId: string, version: number): Promise<SavedMap> {
  const ofChat = eq(mapVersion.chatId, chatId);
  const [newest] = await tx
    .select({ number: max(mapVersion.number) })
    .from(mapVersion)
    .where(ofChat);
  const [row] = await tx
    .select({ map: mapVersion.map })
    .from(mapVersion)
    .where(and(ofChat, eq(mapVersion.number, version)));
  return { map: row?.map ?? EMPTY_MAP, version, latest: newest?.number ?? 0 };
}

/** The current map, or undefined when the chat is missing or someone else's. */
export async function loadMap(userId: string, chatId: string): Promise<SavedMap | undefined> {
  const [row] = await db
    .select({ version: chat.currentMap })
    .from(chat)
    .where(owned(userId, chatId));
  return row && readVersion(db, chatId, row.version);
}

/** Applies the steps to the current map and saves the result as a new version, or saves nothing. */
export async function saveSteps(
  userId: string,
  chatId: string,
  steps: MapStep[],
): Promise<MapResult> {
  return db.transaction(async (tx) => {
    // `for update` makes a second change to the same chat wait here until we are done.
    // Without it, two changes could both read version 4 and both write version 5.
    const [row] = await tx
      .select({ version: chat.currentMap })
      .from(chat)
      .where(owned(userId, chatId))
      .for("update");
    if (!row) throw new Error("Chat not found");

    const saved = await readVersion(tx, chatId, row.version);
    const map = applySteps(saved.map, steps);
    const files = await findProfiles(userId, chatId, filesOf(map.sources));
    const problems = checkMap(map, files);
    if (problems.length > 0) return { ok: false, problems };

    const number = saved.latest + 1;
    await tx.insert(mapVersion).values({ chatId, number, parent: saved.version, map });
    await tx.update(chat).set({ currentMap: number }).where(eq(chat.id, chatId));
    return { ok: true, version: number };
  });
}

export async function undoMap(userId: string, chatId: string): Promise<SavedMap | undefined> {
  const parent = db
    .select({ parent: mapVersion.parent })
    .from(mapVersion)
    .where(and(eq(mapVersion.chatId, chatId), eq(mapVersion.number, chat.currentMap)));
  await db
    .update(chat)
    .set({ currentMap: sql`(${parent})` })
    .where(and(owned(userId, chatId), gt(chat.currentMap, 0)));
  return loadMap(userId, chatId);
}
