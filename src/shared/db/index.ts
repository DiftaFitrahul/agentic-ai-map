import "server-only";
import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import { env } from "@/shared/env";

// 'next dev' reloads modules on every save. Without this, each reload leaks a pool
const globals = globalThis as unknown as { pool?: Pool };

export const pool = (globals.pool ??= new Pool({
  connectionString: env.DATABASE_URL,
  max: 5,
}));

export const db = drizzle(pool);
