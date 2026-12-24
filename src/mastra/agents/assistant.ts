import { Agent } from "@mastra/core/agent";
import { Memory } from "@mastra/memory";
import { getModel } from "@/shared/ai/model";

export const assistant = new Agent({
  id: "assistant",
  name: "Rexma assistant",
  instructions: `You help people plan and build small web pages.
Ask at most one question, and only when you cannot start without the answer.
Answer in the user's language. Keep answers short.`,
  model: getModel(),
  memory: new Memory({ options: { lastMessages: 20 } }),
});
