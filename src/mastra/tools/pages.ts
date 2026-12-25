import { createTool } from "@mastra/core/tools";
import {
  createdPageSchema,
  newPageSchema,
  publishPageSchema,
  publishedPageSchema,
} from "@/features/builder";

import { createPage, publishPage } from "@/features/builder/server";
import { readUserId } from "../context";

export const createPageTool = createTool({
  id: "createPage",
  description: "Save a finished web page and show the user a preview",
  inputSchema: newPageSchema,
  outputSchema: createdPageSchema,
  execute: async (input, { requestContext }) => createPage(readUserId(requestContext), input),
});

export const publishPageTool = createTool({
  id: "publishPage",
  description: "Make a saved page public. Use it only when the user asks to publish.",
  inputSchema: publishPageSchema,
  outputSchema: publishedPageSchema,
  requireApproval: true,
  execute: async ({ pageId }, { requestContext }) => {
    // Approval answers "should we?". This check answers "may they?".
    const published = await publishPage(readUserId(requestContext), pageId);
    if (!published) throw new Error("Page not found");
    return { url: `/p/${pageId}` };
  },
});
