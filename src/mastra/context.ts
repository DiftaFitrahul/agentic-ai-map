import { RequestContext } from "@mastra/core/request-context";

/** What the server tells tools about the caller, The model can neither see or change it */
export type Caller = { userId: string; chatId: string };

export function createAgentContext({ userId, chatId }: Caller) {
  return new RequestContext<Caller>([
    ["userId", userId],
    ["chatId", chatId],
  ]);
}

export function readCaller(context: { get(key: string): unknown } | undefined): Caller {
  const userId = context?.get("userId");
  const chatId = context?.get("chatId");
  if (typeof userId !== "string" || typeof chatId !== "string") {
    throw new Error("Tool called without a signed-in user");
  }
  return { userId, chatId };
}
