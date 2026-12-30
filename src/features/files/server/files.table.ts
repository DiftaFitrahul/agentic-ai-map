import { index, integer, jsonb, pgTable, text, timestamp } from "drizzle-orm/pg-core";
import { user } from "@/shared/auth/auth.table";
import { chat } from "@/shared/db/chat.table";
import type { FileInfo, FileProfile } from "../files.schema";

/** Facts about a file. The bytes themselves are in storage, under the same id. */
export const file = pgTable(
  "file",
  {
    id: text("id").primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    chatId: text("chat_id")
      .notNull()
      .references(() => chat.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    kind: text("kind").$type<FileInfo["kind"]>().notNull(),
    bytes: integer("bytes").notNull(),
    status: text("status").$type<FileInfo["status"]>().notNull().default("waiting"),
    problem: text("problem"),
    profile: jsonb("profile").$type<FileProfile>(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("file_chat_idx").on(t.chatId)],
);
