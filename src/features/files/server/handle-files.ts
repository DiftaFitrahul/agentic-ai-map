import "server-only";
import { getUser } from "@/shared/auth/server";
import { signUpload, storedSize, streamStored } from "@/shared/storage";
import { FILE_KINDS, fileInfoSchema, kindOf, newFileSchema } from "../files.schema";
import { addFile, findOwnedFile, markFailed } from "./files.repo";
import { dataKey, originalKey, readUpload } from "./read-upload";

const refuse = (status: number, error: string) => Response.json({ error }, { status });

/** Step 1: may this person send this file? if so, hand out a link for exactly that file. */
export async function startUpload(req: Request): Promise<Response> {
  const user = await getUser();
  if (!user) return refuse(401, "Please sign in");

  const parsed = newFileSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return refuse(400, "Invalid request");
  const { chatId, name, bytes } = parsed.data;

  const kind = kindOf(name);
  if (!kind) return refuse(415, "Use a CSV or GeoJSON file");
  const { contentType, maxBytes } = FILE_KINDS[kind];
  if (bytes > maxBytes) return refuse(413, `Use a file up to ${maxBytes / 1024 / 1024} MB`);

  const fileId = await addFile(user.id, { chatId, name, kind, bytes });
  if (!fileId) return refuse(404, "This chat is missing or has too many files");

  const url = await signUpload(originalKey(fileId), { contentType, bytes });
  return Response.json({ fileId, url, contentType });
}

/** Step3: the browser says that it is done. Believe only what is really in storage. */
export async function finishUpload(fileId: string): Promise<Response> {
  const user = await getUser();
  if (!user) return refuse(401, "Please sign in");
  const file = await findOwnedFile(user.id, fileId);
  if (!file) return refuse(404, "File not found");
  // asked twice: same answer, and only the fields the browser may see
  if (file.status !== "waiting") return Response.json(fileInfoSchema.parse(file));

  if ((await storedSize(originalKey(fileId))) !== file.bytes) {
    return Response.json(await markFailed(fileId, "The upload did not finish. Please try again."));
  }

  return Response.json(await readUpload(fileId, file.kind));
}

/** The clean GeoJSON, for the owner's map. */
export async function serveData(fileId: string): Promise<Response> {
  const user = await getUser();
  const file = user && (await findOwnedFile(user.id, fileId));
  if (file?.status !== "ready") return refuse(404, "File not found");
  return new Response(await streamStored(dataKey(fileId)), {
    headers: {
      "content-type": "application/json",
      // The data behind an id never changes, so the browser may keep it for an hour.
      "cache-control": "private, max-age=3600",
    },
  });
}
