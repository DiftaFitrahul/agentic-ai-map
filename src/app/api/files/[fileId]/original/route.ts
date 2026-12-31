import { serveOriginal } from "@/features/files/server";

export async function GET(_: Request, ctx: RouteContext<"/api/files/[fileId]/original">) {
  return serveOriginal((await ctx.params).fileId);
}
