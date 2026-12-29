"use server";

import { z } from "zod";
import { requireUser } from "@/shared/auth/server";
import { undoMap } from "./maps.repo";

/** A Server Action is a public endpoint, so it checks the input and the user itself. */
export async function undoMapAction(chatId: string) {
  const user = await requireUser();
  return undoMap(user.id, z.string().max(64).parse(chatId));
}
