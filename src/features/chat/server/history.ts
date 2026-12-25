import "server-only";
import { toAISdkMessages } from "@mastra/ai-sdk/ui";
import { isToolUIPart, type UIMessage } from "ai";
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

/** True only while this exact question is still open in this exact chat. */
export async function isWaitingApproval(userId: string, chatId: string, approvalId: string) {
  const history = await loadHistory(userId, chatId);
  return history
    .flatMap((message) => message.parts.filter(isToolUIPart))
    .some((part) => part.state === "approval-requested" && part.approval.id === approvalId);
}
