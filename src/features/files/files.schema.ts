import { z } from "zod";

const MB = 1024 * 1024;

/**
 * Everything we accept. The server picks the content type; browsers often guess it wrong.
 * There is no SVG: it looks like an image, but it can contain scripts.
 */
export const FILE_KINDS = {
  csv: { endings: [".csv"], contentType: "text/csv", maxBytes: 10 * MB },
  geojson: {
    endings: [".geojson", ".json"],
    contentType: "application/geo+json",
    maxBytes: 10 * MB,
  },
  png: { endings: [".png"], contentType: "image/png", maxBytes: 5 * MB },
  jpeg: { endings: [".jpg", ".jpeg"], contentType: "image/jpeg", maxBytes: 5 * MB },
  webp: { endings: [".webp"], contentType: "image/webp", maxBytes: 5 * MB },
  pdf: { endings: [".pdf"], contentType: "application/pdf", maxBytes: 10 * MB },
} as const;

export type FileKind = keyof typeof FILE_KINDS;
export const fileKindSchema = z.enum(Object.keys(FILE_KINDS) as [FileKind, ...FileKind[]]);
/** For <input accept="…">. It helps people choose. It protects nothing.*/
export const ACCEPT = Object.values(FILE_KINDS)
  .flatMap((kind) => kind.endings)
  .join(",");

/** These become map data. All others are read by the AI. */
export type MapKind = "csv" | "geojson";
export const isMapKind = (kind: FileKind): kind is MapKind => kind === "csv" || kind === "geojson";

export function kindOf(name: string): FileKind | undefined {
  const lower = name.toLowerCase();
  return fileKindSchema.options.find((kind) =>
    FILE_KINDS[kind].endings.some((ending) => lower.endsWith(ending)),
  );
}

export const newFileSchema = z.object({
  chatId: z.string().min(1).max(64),
  name: z.string().trim().min(1).max(200),
  bytes: z.number().int().positive(),
});

/** What the browser gets back: where to send the bytes, and with which type. */
export const uploadTicketSchema = z.object({
  fileId: z.string(),
  url: z.url(),
  contentType: z.string(),
});

const columnSchema = z.discriminatedUnion("type", [
  z.object({
    name: z.string(),
    type: z.literal("number"),
    min: z.number(),
    max: z.number(),
    quintiles: z.array(z.number()).describe("Splits the values into five groups of equal size"),
  }),
  z.object({
    name: z.string(),
    type: z.literal("text"),
    distinct: z.number().int(),
    examples: z.array(z.string()),
  }),
]);

/** What a data file holds, small enough to show to people and to the agent. */
export const profileSchema = z.object({
  features: z.number().int(),
  skipped: z.number().int(),
  shapes: z.array(z.string()),
  columns: z.array(columnSchema),
});

export type FileProfile = z.infer<typeof profileSchema>;
export type FileColumn = z.infer<typeof columnSchema>;

/** One file as the browser and the agent see it. */
export const fileInfoSchema = z.object({
  id: z.string(),
  name: z.string(),
  kind: fileKindSchema,
  status: z.enum(["waiting", "ready", "failed"]),
  problem: z.string().nullable(),
  profile: profileSchema.nullable().describe("Only CSV and GeoJSON files have one"),
});

export type FileInfo = z.infer<typeof fileInfoSchema>;
