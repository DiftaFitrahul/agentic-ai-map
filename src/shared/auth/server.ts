import "server-only";
import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { nextCookies } from "better-auth/next-js";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import { db } from "@/shared/db";
import { env } from "@/shared/env";
import * as schema from "./auth.table";

export const auth = betterAuth({
  baseURL: env.BETTER_AUTH_URL,
  secret: env.BETTER_AUTH_SECRET,
  database: drizzleAdapter(db, { provider: "pg", schema }),
  emailAndPassword: { enabled: true, minPasswordLength: 10 },
  plugins: [nextCookies()], // must stay last
});

/** The signed-in user, or null. 'cache' means one lookup per request */
export const getUser = cache(async () => {
  const session = await auth.api.getSession({ headers: await headers() });
  return session?.user ?? null;
});

/** For pages and actions: sends visitors to the login page. */
export async function requireUser() {
  return (await getUser()) ?? redirect("/login");
}
