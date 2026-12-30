import type { FeatureCollection } from "geojson";

export const MAX_FEATURES = 50_000;
export const MAX_COLUMNS = 60;

/** Bad data is normal. The problem is a sentence for the person who uploaded the file. */
export type Parsed =
  { ok: true; data: FeatureCollection; skipped: number } | { ok: false; problem: string };

/** Excel on Windows does not always save UTF-8 */
export function readText(bytes: Uint8Array): string {
  try {
    return new TextDecoder("utf-8", { fatal: true }).decode(bytes);
  } catch {
    return new TextDecoder("windows-1252").decode(bytes);
  }
}
