import "server-only";
import { db } from "@/shared/db";
import { dailyUsage } from "./usage.table";
import { lt, sql } from "drizzle-orm";

export async function takeMessage(userId: string, limit: number): Promise<boolean> {
  if (limit < 1) return false;

  const utcDay = new Date().toISOString().slice(0, 10);
  const rows = await db
    .insert(dailyUsage)
    .values({ userId, day: utcDay, messages: 1 })
    .onConflictDoUpdate({
      target: [dailyUsage.userId, dailyUsage.day],
      set: { messages: sql`${dailyUsage.messages} + 1` },
      setWhere: lt(dailyUsage.messages, limit),
    })
    .returning({ messages: dailyUsage.messages });

  return rows.length === 1;
}
