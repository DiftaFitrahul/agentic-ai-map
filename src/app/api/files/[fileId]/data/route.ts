import { serveData } from "@/features/files/server";

export async function GET(_: Request, ctx: RouteContext<"/api/files/[fileId]/data">) {
  return serveData((await ctx.params).fileId);
}
