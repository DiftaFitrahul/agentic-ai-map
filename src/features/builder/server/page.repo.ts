import "server-only";
import { and, eq, isNotNull } from "drizzle-orm";
import { db } from "@/shared/db";
import { page } from "./page.table";

export async function createPage(userId: string, input: { title: string; html: string }) {
  const id = `page_${crypto.randomUUID()}`;
  await db.insert(page).values({ id, userId, title: input.title, html: input.html });
  return { pageId: id, title: input.title };
}

export async function findOwnedPage(userId: string, pageId: string) {
  const [row] = await db
    .select()
    .from(page)
    .where(and(eq(page.id, pageId), eq(page.userId, userId)));
  return row;
}

/** Ownership is a part of UPDATE. so there is no gap between check and write */
export async function publishPage(userId: string, pageId: string): Promise<boolean> {
  const rows = await db
    .update(page)
    .set({ publishedAt: new Date() })
    .where(and(eq(page.id, pageId), eq(page.userId, userId)))
    .returning({ id: page.id });
  return rows.length === 1;
}

export async function findPublishedPage(pageId: string) {
  const [row] = await db
    .select()
    .from(page)
    .where(and(eq(page.id, pageId), isNotNull(page.publishedAt)));
  return row;
}
