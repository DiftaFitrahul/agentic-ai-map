import { finishUpload } from "@/features/files/server";

export const maxDuration = 60;

export async function POST(_: Request, ctx: RouteContext<"/api/files/[fileId]/finish">) {
  return finishUpload((await ctx.params).fileId);
}
