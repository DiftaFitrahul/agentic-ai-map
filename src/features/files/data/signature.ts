import type { FileKind } from "../files.schema";

/** Real files of these kinds always begin with the same bytes. A changed name does not. */
export function hasRightSignature(kind: FileKind, bytes: Uint8Array): boolean {
  const text = (from: number, to: number) => String.fromCharCode(...bytes.subarray(from, to));
  switch (kind) {
    case "png":
      return text(0, 4) === "\x89PNG";
    case "jpeg":
      return text(0, 3) === "\xFF\xD8\xFF";
    case "webp":
      return text(0, 4) === "RIFF" && text(8, 12) === "WEBP";
    case "pdf":
      return text(0, 5) === "%PDF-";
    case "csv":
    case "geojson":
      return true; // plain text has no signature, and the parser checks it anyway
    default:
      return kind satisfies never;
  }
}
