import { z } from "zod";

export const messageTextSchema = z.string().trim().min(1).max(8_000);

/** The contract between browser and server. */
export const chatRequestSchema = z.object({
    chatId: z.string().min(1).max(64),
    messageId: z.string().min(1).max(64),
    text: messageTextSchema
});

export type ChatRequest = z.infer<typeof chatRequestSchema>;