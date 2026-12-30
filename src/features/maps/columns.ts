import type { FileProfile } from "@/features/files";
import type { MapSource } from "@/shared/map/map.schema";

/** The columns a source has, or undefined when its file is missing. */
export function columnsOf(
  source: MapSource,
  files: Map<string, FileProfile>,
): Set<string> | undefined {
  if ("fileId" in source) {
    const profile = files.get(source.fileId);
    return profile && new Set(profile.columns.map((column) => column.name));
  }
  return new Set(source.data.features.flatMap((f) => Object.keys(f.properties ?? {})));
}

/** Finds every column that a style reads:  ["get", "x"], ["has", "x"] and "{x}", however deep.*/
export function columnsIn(value: unknown): string[] {
  if (typeof value === "string") return [...value.matchAll(/{([^{}]+)}/g)].map((m) => m[1]!);
  if (Array.isArray(value)) {
    const [name, column] = value;
    if ((name === "get" || name === "has") && typeof column === "string") return [column];
    return value.flatMap(columnsIn);
  }
  if (typeof value === "object" && value !== null) return Object.values(value).flatMap(columnsIn);
  return [];
}
