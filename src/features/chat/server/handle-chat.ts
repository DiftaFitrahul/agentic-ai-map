import "server-only";
import { createUIMessageStreamResponse, streamText, toUIMessageStream } from "ai";
import { getModel } from "@/shared/ai/model";
import { chatRequestSchema } from "../chat.schema";

export async function handleChat(req: Request): Promise<Response> {
  const parsed = chatRequestSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return Response.json({ error: "Invalid request" }, { status: 400 });
  }
  const result = streamText({
    model: getModel(),
    prompt: parsed.data.text,
    abortSignal: req.signal, // the browser's Stop button ends up here.
  });

  return createUIMessageStreamResponse({
    stream: toUIMessageStream({
      stream: result.stream,
      onError: () => "The assistant could not answer",
    }),
  });
}
