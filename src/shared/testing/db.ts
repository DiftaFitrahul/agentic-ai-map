import { user } from "@/shared/auth/auth.table";
import { db } from "@/shared/db";

export async function createTestUser() {
  const id = crypto.randomUUID();
  await db.insert(user).values({ id, name: "Test", email: `${id}@test.dev` });
  return { id };
}
