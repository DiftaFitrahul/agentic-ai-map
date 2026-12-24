import { drizzle } from "drizzle-orm/node-postgres";
import { migrate } from "drizzle-orm/node-postgres/migrator";
import type { TestProject } from "vitest/node";

/** Runs once before all tests: a clean database with the real migrations. */
export default async function setup({ config }: TestProject) {
  const db = drizzle(config.env.DATABASE_URL!);
  await db.execute("drop schema if exists public cascade; drop schema if exists drizzle cascade");
  await db.execute("drop schema if exists mastra cascade; create schema public");
  await migrate(db, { migrationsFolder: "./drizzle" });
  await db.$client.end();
}
