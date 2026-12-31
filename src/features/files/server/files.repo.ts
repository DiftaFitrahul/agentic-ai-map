import "server-only";
import { and, asc, count, eq, inArray, ne } from "drizzle-orm";
import { db } from "@/shared/db";
import { chat } from "@/shared/db/chat.table";
import type { FileInfo, FileProfile } from "../files.schema";
import { file } from "./files.table";

const MAX_FILES_PER_CHAT = 20;

const info = {
  id: file.id,
  name: file.name,
  kind: file.kind,
  status: file.status,
  problem: file.problem,
  profile: file.profile,
};

type NewFile = { chatId: string; name: string; kind: FileInfo["kind"]; bytes: number };

/** Returns the new id, or undefined when the chat is not theirs or already holds enough. */
export async function addFile(userId: string, input: NewFile): Promise<string | undefined> {
  return db.transaction(async (tx) => {
    // The lock stops 50 parallel requests from all seeing "19 files".
    const [mine] = await tx
      .select({ id: chat.id })
      .from(chat)
      .where(and(eq(chat.id, input.chatId), eq(chat.userId, userId)))
      .for("update");
    if (!mine) return undefined;

    const [used] = await tx
      .select({ files: count() })
      .from(file)
      .where(and(eq(file.chatId, input.chatId), ne(file.status, "failed")));
    if ((used?.files ?? 0) >= MAX_FILES_PER_CHAT) return undefined;

    const id = `file_${crypto.randomUUID()}`;
    await tx.insert(file).values({ id, userId, ...input });
    return id;
  });
}

export async function findOwnedFile(userId: string, fileId: string) {
  const [row] = await db
    .select()
    .from(file)
    .where(and(eq(file.id, fileId), eq(file.userId, userId)));
  return row;
}
export function listFiles(userId: string, chatId: string): Promise<FileInfo[]> {
  return db
    .select(info)
    .from(file)
    .where(and(eq(file.chatId, chatId), eq(file.userId, userId), ne(file.status, "waiting")))
    .orderBy(asc(file.createdAt));
}
export async function markReady(fileId: string, profile: FileProfile | null): Promise<FileInfo> {
  return update(fileId, { status: "ready", profile, problem: null });
}

export async function markFailed(fileId: string, problem: string): Promise<FileInfo> {
  return update(fileId, { status: "failed", problem });
}

async function update(fileId: string, values: Partial<typeof file.$inferInsert>) {
  const [row] = await db.update(file).set(values).where(eq(file.id, fileId)).returning(info);
  if (!row) throw new Error("The file was deleted meanwhile");
  return row;
}

/** The summaries of the data files that a map wants to use. Missing ones are simply not in it. */
export async function findProfiles(userId: string, chatId: string, fileIds: string[]) {
  if (fileIds.length === 0) return new Map<string, FileProfile>();
  const rows = await db
    .select({ id: file.id, profile: file.profile })
    .from(file)
    .where(
      and(
        inArray(file.id, fileIds),
        eq(file.chatId, chatId),
        eq(file.userId, userId),
        eq(file.status, "ready"),
      ),
    );
  return new Map(rows.flatMap((row) => (row.profile ? [[row.id, row.profile] as const] : [])));
}
