"use server";

import { redirect } from "next/navigation";
import { requireUser } from "@/shared/auth/server";
import { createChat, deleteChat } from "./chat.repo";
import { z } from "zod";
import { refresh, revalidatePath } from "next/cache";
import { deleteHistory } from "./history";

export async function createChatAction() {
  const user = await requireUser();
  redirect(`/c/${await createChat(user.id)}`);
}

export async function deleteChatAction(formData: FormData) {
  const user = await requireUser();
  const chatId = z.uuid().parse(formData.get("chatId"));
  const deleted = await deleteChat(user.id, chatId);
  if (deleted) await deleteHistory(chatId);
  if (formData.get("isOpen") === "true") {
    revalidatePath("/", "layout"); // from next/cache, updates the sidebar
    redirect("/");
  }
  refresh();
}
