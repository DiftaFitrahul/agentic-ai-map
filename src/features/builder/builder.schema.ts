import { z } from "zod";

export const newPageSchema = z.object({
  title: z.string().min(1).max(80).describe("Short page title"),
  html: z
    .string()
    .min(1)
    .max(200_000)
    .describe("One complete HTML document with inline css and js. No external files."),
});

export const createdPageSchema = z.object({ pageId: z.string(), title: z.string() });
export const publishPageSchema = z.object({
  pageId: z.string().describe("The id returned by createdPage"),
});
export const publishedPageSchema = z.object({ url: z.string() });
