import { z } from "zod";

/** Names the AI invents for its sources and layers. Short and safe to use as object keys. */
export const mapIdSchema = z.string().regex(/^[a-z][a-z0-9-]{0,39}$/);
/** A MapLibre expression that is true or false, like [">", ["get", "cups"], 100]. */
const filterSchema = z.array(z.unknown()).min(1).max(50);

/** Named axes on purpose: people and AI models often swap [lng, lat] */
const positionSchema = z.object({
  lng: z.number().min(-180).max(180),
  lat: z.number().min(-90).max(90),
});

const jsonRecordSchema = z.record(z.string(), z.unknown());

export const viewSchema = z.union([
  z.object({
    center: positionSchema,
    zoom: z.number().min(0).max(20),
    pitch: z.number().min(0).max(70).default(0),
    bearing: z.number().min(-180).max(180).default(0),
  }),
  z.object({ fit: mapIdSchema.describe("Show all data of this source") }),
]);

export const basemapSchema = z.enum(["streets", "light", "dark"]);

const featureSchema = z.object({
  type: z.literal("Feature"),
  properties: jsonRecordSchema.nullable(),
  geometry: z.object({
    type: z.enum([
      "Point",
      "MultiPoint",
      "LineString",
      "MultiLineString",
      "Polygon",
      "MultiPolygon",
    ]),
    coordinates: z.array(z.unknown()).describe("GeoJSON order: [longitude, latitude]"),
  }),
});

/** Small data travels inside the map. Big data stays in a file, and the map only names it */
export const sourceSchema = z.union([
  z.object({
    id: mapIdSchema,
    data: z.object({
      type: z.literal("FeatureCollection"),
      features: z.array(featureSchema).max(200),
    }),
  }),
  z.object({
    id: mapIdSchema,
    fileId: z.string().max(64).describe("The id of an uploaded file, from listFiles"),
  }),
]);

export const layerSchema = z.object({
  id: mapIdSchema,
  source: mapIdSchema,
  type: z.enum(["circle", "line", "fill", "heatmap", "symbol"]),
  label: z.string().min(1).max(60).describe("What this layer shows, for people"),
  paint: jsonRecordSchema.default({}).describe("MapLibre paint properties"),
  filter: filterSchema.optional().describe("Show only the features where this is true"),
  layout: jsonRecordSchema.default({}).describe("MapLibre layout properties"),
});

export const popupSchema = z.object({
  layer: mapIdSchema,
  title: z.string().min(1).max(80).describe("The property shown as the title"),
  fields: z.array(z.string().max(80)).max(8).default([]).describe("Other properties to list"),
});

export const headingSchema = z.object({
  title: z.string().min(1).max(80),
  subtitle: z.string().max(160).default(""),
});

export const legendSchema = z
  .array(
    z.object({
      label: z.string().min(1).max(60),
      color: z.string().regex(/^#[0-9a-f]{6}$/i),
    }),
  )
  .max(12);

/** One small change to a map. The agent sends these, and the player animates them. */
export const mapStepSchema = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("heading"), heading: headingSchema }),
  z.object({ kind: z.literal("basemap"), basemap: basemapSchema }),
  z.object({ kind: z.literal("view"), view: viewSchema }),
  z.object({ kind: z.literal("source"), source: sourceSchema }),
  z.object({ kind: z.literal("layer"), layer: layerSchema }),
  z.object({ kind: z.literal("popup"), popup: popupSchema }),
  z.object({ kind: z.literal("legend"), legend: legendSchema }),
  z.object({
    kind: z.literal("filter"),
    layer: mapIdSchema,
    filter: filterSchema.nullable().describe("null shows everything again"),
  }),
  z.object({ kind: z.literal("remove-layer"), layer: mapIdSchema }),
]);

/** The whole map as data. This is what we save, load and publish. */
export const mapSpecSchema = z.object({
  format: z.literal(1), // saved specs live for years, so they carry their format
  heading: headingSchema.optional(),
  basemap: basemapSchema,
  view: viewSchema,
  sources: z.array(sourceSchema),
  layers: z.array(layerSchema),
  popups: z.array(popupSchema),
  legend: legendSchema,
});

export type MapStep = z.infer<typeof mapStepSchema>;
export type MapSpec = z.infer<typeof mapSpecSchema>;
export type MapLayer = z.infer<typeof layerSchema>;
export type MapSource = z.infer<typeof sourceSchema>;
export type MapView = z.infer<typeof viewSchema>;
export type Basemap = z.infer<typeof basemapSchema>;
