import { sql } from "drizzle-orm";
import { user } from "@/shared/auth/auth.table";
import { db } from "@/shared/db";
import { chat } from "@/shared/db/chat.table";

export async function createTestUser() {
  const id = crypto.randomUUID();
  await db.insert(user).values({ id, name: "Test", email: `${id}@test.dev` });
  return { id };
}

export async function createTestChat(userId: string) {
  const id = crypto.randomUUID();
  await db.insert(chat).values({ id, userId, title: "Test" });
  return id;
}

/** A ready data file. Plain SQL, because shared code may not import the files feature. */
export async function createTestFile(userId: string, chatId: string) {
  const id = `file_${crypto.randomUUID()}`;
  const profile = { features: 1, skipped: 0, shapes: ["Point"], columns: [] };
  await db.execute(sql`
    insert into file (id, user_id, chat_id, name, kind, bytes, status, profile)
    values (${id}, ${userId}, ${chatId}, 'a.csv', 'csv', 1, 'ready', ${JSON.stringify(profile)})`);
  return id;
}
