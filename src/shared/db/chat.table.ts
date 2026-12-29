import { index, integer, pgTable, text, timestamp } from "drizzle-orm/pg-core";
import { user } from "@/shared/auth/auth.table";

export const chat = pgTable(
  "chat",
  {
    id: text("id").primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    title: text("title").notNull(),
    /** The map version on screen, like HEAD in Git. 0 means an empty map. */
    currentMap: integer("current_map").notNull().default(0),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  // Matches the sidebar query exactly: one user, newest first
  (t) => [index("chat_user_created_idx").on(t.userId, t.createdAt.desc())],
);
