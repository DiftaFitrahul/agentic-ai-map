import { fileInfoSchema, uploadTicketSchema, type FileInfo } from "../files.schema";

/** Reads our own error format: {"error": "..."}. */
async function errorOf(response: Response): Promise<Error> {
  const body: unknown = await response.json().catch(() => null);
  const known = typeof body === "object" && body !== null && "error" in body;
  return new Error(known ? String(body.error) : "The upload failed. Please try again.");
}

/** Ask, send, confirm. The bytes go straight to storage and never through our server.*/
export async function uploadFile(chatId: string, file: File): Promise<FileInfo> {
  const asked = await fetch("/api/files", {
    method: "POST",
    body: JSON.stringify({ chatId, name: file.name, bytes: file.size }),
  });
  if (!asked.ok) throw await errorOf(asked);
  const ticket = uploadTicketSchema.parse(await asked.json());

  const sent = await fetch(ticket.url, {
    method: "PUT",
    body: file,
    headers: { "content-type": ticket.contentType },
  });
  if (!sent.ok) throw new Error("The upload was interrupted. Please try again.");
  const finished = await fetch(`/api/files/${ticket.fileId}/finish`, { method: "POST" });
  if (!finished.ok) throw await errorOf(finished);
  return fileInfoSchema.parse(await finished.json());
}
