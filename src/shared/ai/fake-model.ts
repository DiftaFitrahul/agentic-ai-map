import type { LanguageModel } from "ai";
import { MockLanguageModelV3, MockLanguageModelV4 } from "ai/test";

type ModelV4 = Extract<LanguageModel, { specificationVersion: "v4" }>;
type DoStream = MockLanguageModelV4["doStream"];
type Options = Parameters<DoStream>[0];
type Stream = Awaited<ReturnType<DoStream>>["stream"];
type Chunk = Stream extends ReadableStream<infer C> ? C : never;
type Reply = { text: string } | { tool: string; input: object };

const PAGE = `<!doctype html><html><body style="font-family:system-ui;padding:3rem">
<h1>Kopi Senja</h1><p>Fresh coffee, slow evenings.</p>
<button onclick="this.textContent='Thanks!'">Order</button></body></html>`;

/** Decides what "AI" does next, from the last message only. */
function plan({ prompt, tools }: Options): Reply {
  const offers = (name: string) => tools?.some((t) => t.name === name) ?? false;
  const last = prompt.at(-1);

  if (last?.role == "tool") {
    const result = last.content.find((p) => p.type === "tool-result");
    const output = JSON.stringify(result?.output ?? "");
    const error = output.match(/"error":"([^"]+)"/)?.[1];
    if (error) return { text: `Sorry, that didn't work: ${error}.` };
    // The page id comes back from the createPage tool. Remember it for publishing.
    const id = output.match(/page_[\w-]+/)?.[0];
    return { text: `Done. ${id ? `The page is ${id}.` : "Anything else?"}` };
  }

  const text =
    last?.role === "user"
      ? last.content.map((p) => (p.type === "text" ? p.text : "")).join(" ")
      : "";

  if (/fail/i.test(text)) throw new Error("Fake provider is down");
  if (/publish/i.test(text) && offers("publishPage")) {
    const pageId = JSON.stringify(prompt).match(/page_[\w-]+/g)?.at(-1);
    if (!pageId) return { text: "Which page? Let's make one first." };
    return { tool: "publishPage", input: { pageId } };
  }
  if (/website|page/i.test(text) && offers("createPage")) {
    return { tool: "createPage", input: { title: "Kopi Senja", html: PAGE } };
  }
  if (/slow/i.test(text)) return { text: "tick ".repeat(200) };
  return { text: `You said: ${text}` };
}

function toChunk(reply: Reply): Chunk[] {
  const usage = {
    inputTokens: { total: 10, noCache: 10, cacheRead: 0, cacheWrite: 0 },
    outputTokens: { total: 10, text: 10, reasoning: 0 },
  };

  if ("tool" in reply) {
    return [
      { type: "stream-start", warnings: [] },
      {
        type: "tool-call",
        toolCallId: `call_${crypto.randomUUID()}`,
        toolName: reply.tool,
        input: JSON.stringify(reply.input),
      },
      { type: "finish", finishReason: { unified: "tool-calls", raw: undefined }, usage },
    ];
  }
  return [
    { type: "stream-start", warnings: [] },
    { type: "text-start", id: "t" },
    ...reply.text.split(/(?<= )/).map((delta): Chunk => ({ type: "text-delta", id: "t", delta })),
    { type: "text-end", id: "t" },
    { type: "finish", finishReason: { unified: "stop", raw: undefined }, usage },
  ];
}

/** A free, predictable model for learning, tests and load tests. */
export function createFakeModel({ delayMs = 30 } = {}): ModelV4 {
  return new MockLanguageModelV4({
    provider: "fake",
    modelId: "fake",
    doStream: async (options) => {
      const chunks = toChunk(plan(options));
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
