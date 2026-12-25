import { servePublished } from "@/features/builder/server";

export async function GET(_: Request, ctx: RouteContext<"/p/[pageId]">) {
  return servePublished((await ctx.params).pageId);
}
