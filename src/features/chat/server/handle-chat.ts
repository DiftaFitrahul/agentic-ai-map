import "server-only";
import { handleChatStream } from "@mastra/ai-sdk";
import { createUIMessageStreamResponse } from "ai";
import { mastra } from "@/mastra";
import { getUser } from "@/shared/auth/server";
import { chatRequestSchema } from "../chat.schema";
import { findOwnedChat, nameChatOnce } from "./chat.repo";

const refuse = (status: number, error: string) => Response.json({ error }, { status });

export async function handleChat(req: Request): Promise<Response> {
  const user = await getUser();
  if (!user) return refuse(401, "Please sign in");

  const parsed = chatRequestSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return refuse(400, "invalid request");
  const { chatId, messageId, text } = parsed.data;

  // 404, not 403: never confirm that someone else's chat exists.
  if (!(await findOwnedChat(user.id, chatId))) return refuse(404, "Chat not found");
  await nameChatOnce(user.id, chatId, text);

  const stream = await handleChatStream({
    mastra,
    agentId: "assistant",
    version: "v7",
    params: {
      messages: [{ id: messageId, role: "user", parts: [{ type: "text", text }] }],
      memory: { thread: chatId, resource: user.id },
      abortSignal: req.signal, // the browser's stop button ends up here,
      maxSteps: 8,
    },
    onError: (error) => {
      console.error(JSON.stringify({ event: "chat_failed", chatId, error: String(error) }));
      return "The assistant could not answer";
    },
  });
  return createUIMessageStreamResponse({ stream });
}
