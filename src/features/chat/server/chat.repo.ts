import "server-only";
import { and, desc, eq, ne } from "drizzle-orm";
import { db } from "@/shared/db";
import { deriveTitle } from "../chat.logic";
import { chat } from "@/shared/db/chat.table";

const UNTITLED = deriveTitle("");

export async function createChat(userId: string): Promise<string> {
  const id = crypto.randomUUID();
  await db.insert(chat).values({ id, userId, title: UNTITLED });
  return id;
}

export function listChats(userId: string) {
  return (
    db
      .select({ id: chat.id, title: chat.title })
      .from(chat)
      // A chat shows up once its first message has named it.
      // shortcut: a first message of exactly "New chat" keeps it hidden; add a started_at column if that matters.
      .where(and(eq(chat.userId, userId), ne(chat.title, UNTITLED)))
      .orderBy(desc(chat.createdAt))
      .limit(50)
  );
}

/** Returns undefined both when the chat is missing and when it is someine else's */
export async function findOwnedChat(userId: string, chatId: string) {
  const [row] = await db
    .select()
    .from(chat)
    .where(and(eq(chat.id, chatId), eq(chat.userId, userId)));
  return row;
}

/** Names the chat after its first message. Later calls change nothing. */
export async function nameChatOnce(userId: string, chatId: string, text: string) {
  await db
    .update(chat)
    .set({ title: deriveTitle(text) })
    .where(and(eq(chat.id, chatId), eq(chat.userId, userId), eq(chat.title, UNTITLED)));
}

export async function deleteChat(userId: string, chatId: string): Promise<boolean> {
  const deletedChat = await db
    .delete(chat)
    .where(and(eq(chat.id, chatId), eq(chat.userId, userId)))
    .returning({ id: chat.id });
  return deletedChat.length === 1;
}
