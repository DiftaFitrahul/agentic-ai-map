import { date, integer, pgTable, primaryKey, text } from "drizzle-orm/pg-core";
import { user } from "@/shared/auth/auth.table";

export const dailyUsage = pgTable(
  "daily_usage",
  {
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    day: date("day").notNull(),
    messages: integer("messages").notNull(),
  },
  (t) => [primaryKey({ columns: [t.userId, t.day] })],
);
