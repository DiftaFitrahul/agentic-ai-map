const PLAIN = /^-?\d+(\.\d+)?$/; // 1234.5
const COMMA_DECIMAL = /^-?(\d{1,3}(\.\d{3})+|\d+)(,\d+)?$/; // 1.234,5 as Excel writes it in Indonesia
const COMMA_GROUPS = /^-?(\d{1,3}(,\d{3})+|\d+)(\.\d+)?$/; // 1,234.5

/** Codes look like numbers but are names: "0341" must not become 341, nor "34.10" become 34.1. */
const IS_CODE = /(^|[\s_])(id|kode|code|nik|npwp|hp|telp|telepon|phone|zip|pos)($|[\s_])/i;

/**
 * Turns a whole column into numbers, or returns undefined when it is text.
 * It looks at all values together, because "1,234" alone could mean two things.
 */
export function readNumbers(
  name: string,
  values: string[],
  delimiter = ",",
): (number | null)[] | undefined {
  const filled = values.map((v) => v.trim()).filter(Boolean);
  if (filled.length === 0 || IS_CODE.test(name)) return undefined;
  if (filled.some((v) => /^-?0\d/.test(v))) return undefined; // a leading zero is a code

  const convert = (toPlain: (value: string) => string) =>
    values.map((v) => (v.trim() ? Number(toPlain(v.trim())) : null));
  const all = (format: RegExp) => filled.every((v) => format.test(v));

  if (all(PLAIN)) return convert((v) => v);
  // A file with ";" between columns uses "," inside numbers.
  if (delimiter !== ";" && all(COMMA_GROUPS)) return convert((v) => v.replaceAll(",", ""));
  if (all(COMMA_DECIMAL)) return convert((v) => v.replaceAll(".", "").replace(",", "."));
  return undefined;
}
