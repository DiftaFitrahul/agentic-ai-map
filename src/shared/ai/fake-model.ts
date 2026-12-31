import { MockLanguageModelV4 } from "ai/test";
import { think, type ModelV4, type Reply } from "./fake-brain";

type Stream = Awaited<ReturnType<ModelV4["doStream"]>>["stream"];
type Chunk = Stream extends ReadableStream<infer C> ? C : never;

const usage = {
  inputTokens: { total: 10, noCache: 10, cacheRead: 0, cacheWrite: 0 },
  outputTokens: { total: 10, text: 10, reasoning: 0 },
};
const finished = (unified: "stop" | "tool-calls") => ({ unified, raw: undefined });

function toChunks(reply: Reply): Chunk[] {
  if ("tool" in reply) {
    return [
      { type: "stream-start", warnings: [] },
      {
        type: "tool-call",
        toolCallId: `call_${crypto.randomUUID()}`,
        toolName: reply.tool,
        input: JSON.stringify(reply.input),
      },
      { type: "finish", finishReason: finished("tool-calls"), usage },
    ];
  }
  return [
    { type: "stream-start", warnings: [] },
    { type: "text-start", id: "t" },
    ...reply.text.split(/(?<= )/).map((delta): Chunk => ({ type: "text-delta", id: "t", delta })),
    { type: "text-end", id: "t" },
    { type: "finish", finishReason: finished("stop"), usage },
  ];
}

/** A free, predictable model for learning, tests and load tests. */
export function createFakeModel({ delayMs = 30 } = {}): ModelV4 {
  return new MockLanguageModelV4({
    provider: "fake",
    modelId: "fake",
    // The whole answer at once. Only the reader works this way, and it never calls tools.
    doGenerate: async (options) => {
      const reply = think(options);
      const text = "text" in reply ? reply.text : "";
      return {
        content: [{ type: "text", text }],
        finishReason: finished("stop"),
        usage,
        warnings: [],
      };
    },
    doStream: async (options) => {
      const chunks = toChunks(think(options));
      const stream: Stream = new ReadableStream<Chunk>({
        async pull(controller) {
          if (options.abortSignal?.aborted) {
            return controller.error(options.abortSignal.reason);
          }
          const chunk = chunks.shift();
          if (!chunk) return controller.close();
          await new Promise((resolve) => setTimeout(resolve, delayMs));
          controller.enqueue(chunk);
        },
      });
      return { stream };
    },
  });
}
