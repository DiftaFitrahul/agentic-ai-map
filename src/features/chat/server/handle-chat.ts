import "server-only";
import { handleChatStream } from "@mastra/ai-sdk";
import { createUIMessageStreamResponse, type UIMessage } from "ai";
import { takeMessage } from "@/features/usage/server";
import { mastra } from "@/mastra";
import { createAgentContext } from "@/mastra/context";
import { getUser } from "@/shared/auth/server";
import { env } from "@/shared/env";
import { chatRequestSchema, type ChatRequest } from "../chat.schema";
import { findOwnedChat, nameChatOnce } from "./chat.repo";
import { isWaitingApproval } from "./history";

const refuse = (status: number, error: string) => Response.json({ error }, { status });

export async function handleChat(req: Request): Promise<Response> {
  const user = await getUser();
  if (!user) return refuse(401, "Please sign in");

  const parsed = chatRequestSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return refuse(400, "invalid request");
  const request = parsed.data;
  const { chatId } = request;

  // 404, not 403: never confirm that someone else's chat exists.
  if (!(await findOwnedChat(user.id, chatId))) return refuse(404, "Chat not found");
  if (request.kind === "message") {
    if (!(await takeMessage(user.id, env.DAILY_MESSAGE_LIMIT))) {
      return refuse(429, "You have used all of today's messages");
    }
    await nameChatOnce(user.id, chatId, request.text);
  } else if (!(await isWaitingApproval(user.id, chatId, request.approvalId))) {
    return refuse(409, "This question is no longer open");
  }

  const stream = await handleChatStream({
    mastra,
    agentId: "assistant",
    version: "v7",
    params: {
      ...toAgentInput(request),
      memory: { thread: chatId, resource: user.id },
      requestContext: createAgentContext({ userId: user.id, chatId }),
      abortSignal: req.signal, // the browser's stop button ends up here,
      maxSteps: 20, // a map takes more small steps than a page
    },
    onError: (error) => {
      console.error(JSON.stringify({ event: "chat_failed", chatId, error: String(error) }));
      return "The assistant could not answer";
    },
  });
  return createUIMessageStreamResponse({ stream });
}

type AgentInput = {
  messages: UIMessage[];
  runId?: string;
  toolCallId?: string;
  resumeData?: { approved: boolean };
};

/** A new message starts a run. An approval continuous the run that is waiting for it. */
function toAgentInput(request: ChatRequest): AgentInput {
  if (request.kind === "message") {
    const { messageId: id, text } = request;
    return { messages: [{ id, role: "user", parts: [{ type: "text", text }] }] };
  }
  const split = request.approvalId.lastIndexOf("::");
  return {
    messages: [{ id: request.messageId, role: "assistant", parts: [] }],
    runId: request.approvalId.slice(0, split),
    toolCallId: request.approvalId.slice(split + 2),
    resumeData: { approved: request.approved },
  };
}
