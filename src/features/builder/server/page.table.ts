import { index, pgTable, text, timestamp } from "drizzle-orm/pg-core";
import { user } from "@/shared/auth/auth.table";

export const page = pgTable(
  "page",
  {
    id: text("id").primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    title: text("title").notNull(),
    html: text("html").notNull(),
    publishedAt: timestamp("published_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("page_user_idx").on(t.userId)],
);
