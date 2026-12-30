import { createTool } from "@mastra/core/tools";
import { z } from "zod";
import { fileInfoSchema } from "@/features/files";
import { listFiles } from "@/features/files/server";
import { readCaller } from "../context";
export const listFilesTool = createTool({
  id: "listFiles",
  description:
    "List the files the user added to this chat, with their columns and value ranges. " +
    "Use the file id as fileId in a map source. You never need to see the rows.",
  inputSchema: z.object({}),
  outputSchema: z.object({ files: z.array(fileInfoSchema) }),
  execute: async (_, { requestContext }) => {
    const { userId, chatId } = readCaller(requestContext);
    return { files: await listFiles(userId, chatId) };
  },
});
