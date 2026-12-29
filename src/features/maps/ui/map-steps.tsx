import { describeStep } from "@/shared/map/map.logic";
import { mapResultSchema, updateMapSchema } from "../maps.schema";

/** The list in the chat that sows what one updateMap call did. */
export function MapSteps({ input, output }: { input: unknown; output: unknown }) {
  const request = updateMapSchema.safeParse(input);
  const result = mapResultSchema.safeParse(output);
  if (!request.success || !result.success) return null;
  // The agent sees the problems and tries again. People only need to know that it goes on.
  if (!result.data.ok) return <p className="text-neutral-500">Fixing a small mistake…</p>;
  return (
    <ul className="border-l-2 pl-3 text-sm text-neutral-500">
      {request.data.steps.map((step, i) => (
        <li key={i}>{describeStep(step)}</li>
      ))}
    </ul>
  );
}
