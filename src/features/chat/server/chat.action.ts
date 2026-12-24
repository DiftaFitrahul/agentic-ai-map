"use server";

import { redirect } from "next/navigation";
import { requireUser } from "@/shared/auth/server";
import { createChat } from "./chat.repo";

export async function createChatAction() {
  const user = await requireUser();
  redirect(`/c/${await createChat(user.id)}`);
}
