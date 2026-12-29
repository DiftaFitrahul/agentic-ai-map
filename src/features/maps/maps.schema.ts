import { z } from "zod";
import { mapStepSchema } from "@/shared/map/map.schema";

export const updateMapSchema = z.object({
  steps: z.array(mapStepSchema).min(1).max(5).describe("Played in this order"),
});

/** A mistake is a normal answer, not a crash: the agent reads the problems and tries again */
export const mapResultSchema = z.discriminatedUnion("ok", [
  z.object({ ok: z.literal(true), version: z.number().int() }),
  z.object({ ok: z.literal(false), problems: z.array(z.string()) }),
]);

export type MapResult = z.infer<typeof mapResultSchema>;

type Node = Record<PropertyKey, unknown>;

/**
 * Checks the model's raw input the way Mastra does on the server: OpenAI strict mode sends `null`
 * for "not set", so each null that fails the check is dropped, and the input is checked again.
 * The browser must use this, or it skips changes that the server saved.
 */
export function parseMapRequest(input: unknown) {
  const first = updateMapSchema.safeParse(input);
  if (first.success) return first;
  const copy: unknown = structuredClone(input);
  for (const { path } of first.error.issues) {
    const key = path.at(-1);
    const parent = path.slice(0, -1).reduce<unknown>((node, k) => (node as Node | null)?.[k], copy);
    if (key !== undefined && (parent as Node | null)?.[key] === null) delete (parent as Node)[key];
  }
  return updateMapSchema.safeParse(copy);
}
