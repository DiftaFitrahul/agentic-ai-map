import { z } from "zod";

export const messageTextSchema = z.string().trim().min(1).max(8_000);

const ids = { chatId: z.string().min(1).max(64), messageId: z.string().min(1).max(64) };

/** The contract between browser and server. */
export const chatRequestSchema = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("message"), ...ids, text: messageTextSchema }),
  z.object({
    kind: z.literal("approval"),
    ...ids,
    approvalId: z
      .string()
      .regex(/^.+::.+$/)
      .max(300), // "<runId>::<toolCallId>"
    approved: z.boolean(),
  }),
]);

export type ChatRequest = z.infer<typeof chatRequestSchema>;
