import { connection } from "next/server";
import { pool } from "@/shared/db";

export async function GET() {
  await connection(); // run on every request, never at build time
  try {
    await pool.query("select 1");
    return Response.json({ ok: true });
  } catch {
    return Response.json({ ok: false }, { status: 503 });
  }
}
