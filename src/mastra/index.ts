import "server-only";
import { Mastra } from "@mastra/core";
import { PostgresStore } from "@mastra/pg";
import { pool } from "@/shared/db";
import { assistant } from "./agents/assistant";
import { reader } from "./agents/reader";

export const mastra = new Mastra({
  agents: { assistant, reader },
  // Mastra keeps its tables in their own schema, away from ours.
  storage: new PostgresStore({ id: "mastra", pool, schemaName: "mastra" }),
});
