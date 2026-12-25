import { servePreview } from "@/features/builder/server";

export async function GET(_: Request, ctx: RouteContext<"/api/pages/[pageId]/preview">) {
  return servePreview((await ctx.params).pageId);
}
