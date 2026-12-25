import { RequestContext } from "@mastra/core/request-context";

/** What the server tells tools about the caller, The model can neither see or change it */

type AgentContext = { userId: string };

export function createAgentContext(context: AgentContext) {
  return new RequestContext<AgentContext>([["userId", context.userId]]);
}

export function readUserId(context: { get(key: string): unknown } | undefined): string {
  const userId = context?.get("userId");
  if (typeof userId !== "string") throw new Error("Tool called without a signed-in user");
  return userId;
}
