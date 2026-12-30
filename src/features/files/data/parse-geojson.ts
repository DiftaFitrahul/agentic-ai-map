import type { Feature, Geometry } from "geojson";
import { z } from "zod";
import { MAX_COLUMNS, MAX_FEATURES, type Parsed } from "./parsed";

const SHAPES = ["Point", "MultiPoint", "LineString", "MultiLineString", "Polygon", "MultiPolygon"];

const geometrySchema = z.object({ type: z.enum(SHAPES), coordinates: z.array(z.unknown()) });
const collectionSchema = z.object({
  type: z.literal("FeatureCollection"),
  crs: z
    .object({ properties: z.object({ name: z.string() }) })
    .optional()
    .catch(undefined),
  features: z.array(
    z.object({ properties: z.record(z.string(), z.unknown()).nullish(), geometry: z.unknown() }),
  ),
});

const fail = (problem: string): Parsed => ({ ok: false, problem });

/** Keeps text, numbers and yes/no. A list or an object inside a property becomes text. */
function flatten(properties: Record<string, unknown> | null | undefined) {
  return Object.fromEntries(
    Object.entries(properties ?? {})
      .slice(0, MAX_COLUMNS)
      .map(([name, value]) => [
        name,
        typeof value === "object" && value !== null ? JSON.stringify(value) : value,
      ]),
  );
}
export function parseGeoJson(text: string): Parsed {
  let json: unknown;
  try {
    json = JSON.parse(text);
  } catch {
    return fail("This is not valid JSON. The file may be cut off.");
  }
  const parsed = collectionSchema.safeParse(json);
  if (!parsed.success) return fail("This is not a GeoJSON FeatureCollection.");

  // Old GIS exports can use metres. GeoJSON today always means longitude and latitude.
  const crs = parsed.data.crs?.properties.name;
  if (crs && !/CRS84|EPSG:{1,2}4326$/i.test(crs)) {
    return fail(`The file uses ${crs}. Export it again as WGS 84 (EPSG:4326).`);
  }
  if (parsed.data.features.length > MAX_FEATURES) {
    return fail(`Use at most ${MAX_FEATURES} features.`);
  }

  const features = parsed.data.features.flatMap((feature): Feature[] => {
    const geometry = geometrySchema.safeParse(feature.geometry);
    if (!geometry.success) return []; // no geometry, or a kind that a layer cannot draw
    return [
      {
        type: "Feature",
        geometry: geometry.data as Geometry,
        properties: flatten(feature.properties),
      },
    ];
  });
  if (features.length === 0) return fail("The file has no shapes that can be drawn.");

  return {
    ok: true,
    data: { type: "FeatureCollection", features },
    skipped: parsed.data.features.length - features.length,
  };
}
