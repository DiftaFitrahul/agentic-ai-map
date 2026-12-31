import "server-only";
import { findBadPosition } from "@/shared/map/geojson";
import { readStored, store } from "@/shared/storage";
import { hasRightSignature } from "../data/signature";
import { parseCsv } from "../data/parse-csv";
import { parseGeoJson } from "../data/parse-geojson";
import { readText, type Parsed } from "../data/parsed";
import { profileOf } from "../data/profile";
import { isMapKind, type FileInfo, type FileKind, type MapKind } from "../files.schema";
import { markFailed, markReady } from "./files.repo";

export const originalKey = (fileId: string) => `${fileId}/original`;
export const dataKey = (fileId: string) => `${fileId}/data.json`;
const PARSERS: Record<MapKind, (text: string) => Parsed> = {
  csv: parseCsv,
  geojson: parseGeoJson,
};

/** Reads what the user sent, checks it, and saves a clean copy that the map can use. */
export async function readUpload(fileId: string, kind: FileKind): Promise<FileInfo> {
  const bytes = await readStored(originalKey(fileId));
  if (!hasRightSignature(kind, bytes)) {
    return markFailed(fileId, `This is not a real ${kind.toUpperCase()} file.`);
  }
  if (!isMapKind(kind)) return markReady(fileId, null); // the AI reads it later, on demand
  const parsed = PARSERS[kind](readText(bytes));
  if (!parsed.ok) return markFailed(fileId, parsed.problem);

  const bad = findBadPosition(parsed.data);
  if (bad) return markFailed(fileId, `Check the positions: ${bad}`);

  await store(dataKey(fileId), JSON.stringify(parsed.data), "application/json");
  return markReady(fileId, profileOf(parsed.data, parsed.skipped));
}
