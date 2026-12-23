import "server-only";
import { z } from "zod";

const schema = z.object({
  /** "fake" costs nothing, Real ones look like "openai/gpt-6-luna". */
  MODEL_CHAT: z.string().min(1).default("fake"),
});

/** Parsed once at startup, so a missing variable fails early with a clear message. */
export const env = schema.parse(process.env);
