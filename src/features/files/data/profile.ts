import type { FeatureCollection } from "geojson";
import type { FileColumn, FileProfile } from "../files.schema";

const MAX_EXAMPLES = 12;

/** Four borders that split sorted values into five groups with the same number of members. */
function quintiles(sorted: number[]): number[] {
  return [0.2, 0.4, 0.6, 0.8].map((part) => sorted[Math.floor(part * (sorted.length - 1))] ?? 0);
}

function describeColumn(name: string, values: unknown[]): FileColumn {
  const filled = values.filter((value) => value !== null && value !== undefined && value !== "");
  if (filled.length > 0 && filled.every((value) => typeof value === "number")) {
    const sorted = filled.toSorted((a, b) => a - b);
    return {
      name,
      type: "number",
      min: sorted[0]!,
      max: sorted.at(-1)!,
      quintiles: quintiles(sorted),
    };
  }
  const distinct = [...new Set(filled.map(String))];
  return {
    name,
    type: "text",
    distinct: distinct.length,
    examples: distinct.slice(0, MAX_EXAMPLES).map((value) => value.slice(0, 60)),
  };
}

/** A small summary. The agent reads this instead of the file, which could be 10 MB. */
export function profileOf(data: FeatureCollection, skipped: number): FileProfile {
  const names = new Set(data.features.flatMap((f) => Object.keys(f.properties ?? {})));
  return {
    features: data.features.length,
    skipped,
    shapes: [...new Set(data.features.map((f) => f.geometry.type))],
    columns: [...names].map((name) =>
      describeColumn(
        name,
        data.features.map((f) => f.properties?.[name]),
      ),
    ),
  };
}
