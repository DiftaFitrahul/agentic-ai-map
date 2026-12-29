import { integer, jsonb, pgTable, primaryKey, text, timestamp } from "drizzle-orm/pg-core";
import { chat } from "@/shared/db/chat.table";
import type { MapSpec } from "@/shared/map/map.schema";

/** Every state a map has ever had. Rows are added and never changed */
export const mapVersion = pgTable(
  "map_version",
  {
    chatId: text("chat_id")
      .notNull()
      .references(() => chat.id, { onDelete: "cascade" }),
    number: integer("number").notNull(),
    parent: integer("parent").notNull(), // the version it was built on
    map: jsonb("map").$type<MapSpec>().notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [primaryKey({ columns: [t.chatId, t.number] })],
);
