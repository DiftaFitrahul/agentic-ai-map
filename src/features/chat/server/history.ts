import "server-only";
import { toAISdkMessages } from "@mastra/ai-sdk/ui";
import type { UIMessage } from "ai";
import { mastra } from "@/mastra";

/** Check that the user owns the chat BEFORE calling this. */
export async function loadHistory(userId: string, chatId: string): Promise<UIMessage[]> {
  const memory = await mastra.getAgentById("assistant").getMemory();
  if (!(await memory?.getThreadById({ threadId: chatId }))) return []; // no messages yet

  const saved = await memory?.recall({ threadId: chatId, resourceId: userId, perPage: 100 });
  return toAISdkMessages(saved?.messages ?? [], { version: "v7" });
}

export async function deleteHistory(chatId: string) {
  const memory = await mastra.getAgentById("assistant").getMemory();
  if (!(await memory?.getThreadById({ threadId: chatId }))) return;
  await memory?.deleteThread(chatId);
}
