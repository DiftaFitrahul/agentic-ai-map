import { createTool } from "@mastra/core/tools";
import {
  createdPageSchema,
  newPageSchema,
  publishPageSchema,
  publishedPageSchema,
} from "@/features/builder";

import { createPage, findOwnedPage, publishPage } from "@/features/builder/server";
import { readCaller } from "../context";

export const createPageTool = createTool({
  id: "createPage",
  description: "Save a finished web page and show the user a preview",
  inputSchema: newPageSchema,
  outputSchema: createdPageSchema,
  execute: async (input, { requestContext }) =>
    createPage(readCaller(requestContext).userId, input),
});

export const publishPageTool = createTool({
  id: "publishPage",
  description: "Make a saved page public. Use it only when the user asks to publish.",
  inputSchema: publishPageSchema,
  outputSchema: publishedPageSchema,
  requireApproval: true,
  // A missing or foreign page never reaches the person: the model gets this answer instead.
  beforeApproval: async ({ pageId }, { requestContext }) => {
    const userId = readCaller(new Map(Object.entries(requestContext ?? {}))).userId;
    if (!(await findOwnedPage(userId, pageId))) {
      return { proceed: false, output: { error: "Page not found" } };
    }
  },
  execute: async ({ pageId }, { requestContext }) => {
    // Approval answers "should we?". This check answers "may they?".
    const published = await publishPage(readCaller(requestContext).userId, pageId);
    if (!published) throw new Error("Page not found");
    return { url: `/p/${pageId}` };
  },
});
