import { createTool } from "@mastra/core/tools";
import { z } from "zod";
import { fileInfoSchema } from "@/features/files";
import { listFiles, openFile } from "@/features/files/server";
import { reader } from "../agents/reader";
import { readCaller } from "../context";
export const listFilesTool = createTool({
  id: "listFiles",
  description:
    "List the files the user added to this chat. CSV and GeoJSON files come with their columns " +
    "and value ranges. Use the file id as fileId in a map source. You never need to see the rows.",
  inputSchema: z.object({}),
  outputSchema: z.object({ files: z.array(fileInfoSchema) }),
  execute: async (_, { requestContext }) => {
    const { userId, chatId } = readCaller(requestContext);
    return { files: await listFiles(userId, chatId) };
  },
});

export const readFileTool = createTool({
  id: "readFile",
  description:
    "Ask one precise question about an image or a PDF from listFiles. " +
    "Ask for everything you need at once, because every call costs time and money.",
  inputSchema: z.object({ fileId: z.string().max(64), question: z.string().min(1).max(1_000) }),
  outputSchema: z.object({ answer: z.string() }),
  execute: async ({ fileId, question }, { requestContext, abortSignal }) => {
    const { userId, chatId } = readCaller(requestContext);
    const file = await openFile(userId, chatId, fileId);
    if (!file) return { answer: "There is no image or PDF with this id in this chat." };

    const { text } = await reader.generate(
      [
        {
          role: "user",
          content: [
            { type: "file", data: file.bytes, mediaType: file.contentType, filename: file.name },
            { type: "text", text: question },
          ],
        },
      ],
      { abortSignal, modelSettings: { maxOutputTokens: 4_000 } },
    );
    return { answer: text };
  },
});
