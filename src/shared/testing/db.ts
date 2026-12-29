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
