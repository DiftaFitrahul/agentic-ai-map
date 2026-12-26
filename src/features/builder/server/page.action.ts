"use server";

import { refresh } from "next/cache";
import { z } from "zod";
import { requireUser } from "@/shared/auth/server";
import { unpublishPage } from "./page.repo";

export async function unpublishPageAction(formData: FormData) {
  const user = await requireUser();
  const pageId = z.string().min(1).max(64).parse(formData.get("pageId"));
  await unpublishPage(user.id, pageId);
  refresh();
}
