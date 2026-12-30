import Papa from "papaparse";
import { MAX_COLUMNS, MAX_FEATURES, type Parsed } from "./parsed";
import { readNumbers } from "./read-numbers";

const LATITUDE = /^(lat|latitude|lintang|y)$/i;
const LONGITUDE = /^(lng|lon|long|longitude|bujur|x)$/i;

const fail = (problem: string): Parsed => ({ ok: false, problem });

/** One row becomes one point. Column names decide which numbers are the position. */
export function parseCsv(text: string): Parsed {
  const { data: rows, meta } = Papa.parse<string[]>(text, { skipEmptyLines: "greedy" });
  const names = (rows.shift() ?? []).map((name) => name.trim());
  if (rows.length === 0) return fail("The file has no rows under the first line.");
  if (rows.length > MAX_FEATURES) return fail(`Use at most ${MAX_FEATURES} rows.`);

  const column = (index: number) => rows.map((row) => row[index] ?? "");
  const numbers = (index: number) => readNumbers("", column(index), meta.delimiter);

  const latAt = names.findIndex((name) => LATITUDE.test(name));
  const lngAt = names.findIndex((name) => LONGITUDE.test(name));
  if (latAt === -1 || lngAt === -1) {
    return fail(
      `No position found. Name two columns "latitude" and "longitude". Found: ${names.join(", ")}.`,
    );
  }
  const lats = numbers(latAt);
  const lngs = numbers(lngAt);
  if (!lats || !lngs) {
    return fail(`The columns "${names[latAt]}" and "${names[lngAt]}" must hold only numbers.`);
  }

  // Everything else becomes a property. Read whole columns, so each has one type.
  const properties = names
    .map((name, index) => ({ name, index }))
    .filter(({ name, index }) => name && index !== latAt && index !== lngAt)
    .slice(0, MAX_COLUMNS)
    .map(({ name, index }) => {
      const texts = column(index);
      return { name, values: readNumbers(name, texts, meta.delimiter) ?? texts };
    });

  const features = rows.flatMap((_, i) => {
    const [lat, lng] = [lats[i], lngs[i]];
    if (typeof lat !== "number" || typeof lng !== "number") return []; // an empty position
    return [
      {
        type: "Feature" as const,
        geometry: { type: "Point" as const, coordinates: [lng, lat] },
        properties: Object.fromEntries(properties.map((p) => [p.name, p.values[i] ?? null])),
      },
    ];
  });
  return {
    ok: true,
    data: { type: "FeatureCollection", features },
    skipped: rows.length - features.length,
  };
}
