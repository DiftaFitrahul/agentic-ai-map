import "server-only";
import { z } from "zod";

const schema = z.object({
  DATABASE_URL: z.url(),
  BETTER_AUTH_URL: z.url(),
  BETTER_AUTH_SECRET: z.string().min(32),
  S3_ENDPOINT: z.url(),
  S3_REGION: z.string().min(1),
  S3_BUCKET: z.string().min(1),
  S3_ACCESS_KEY_ID: z.string().min(1),
  S3_SECRET_ACCESS_KEY: z.string().min(1),
  /** "fake" costs nothing, Real ones look like "openai/gpt-6-luna". */
  MODEL_CHAT: z.string().min(1).default("fake"),
  /** Reads images and PDFs. Without it, MODEL_CHAT does this too. */
  MODEL_VISION: z.string().min(1).optional(),
  DAILY_MESSAGE_LIMIT: z.coerce.number().int().positive().default(50),
});

/** Parsed once at startup, so a missing variable fails early with a clear message. */
export const env = schema.parse(process.env);
