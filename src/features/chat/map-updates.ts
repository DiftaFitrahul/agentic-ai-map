import { getToolName, isToolUIPart, type UIMessage } from "ai";
import { mapResultSchema, updateMapSchema, type MapUpdate } from "@/features/maps";

/** Finds every map change that worked. The steps are in the input, the version in the output.*/
export function mapUpdatesIn(messages: UIMessage[]): MapUpdate[] {
  return messages
    .flatMap((message) => message.parts.filter(isToolUIPart))
    .flatMap((part) => {
      if (getToolName(part) !== "updateMap" || part.state !== "output-available") return [];
      const request = updateMapSchema.safeParse(part.input);
      const result = mapResultSchema.safeParse(part.output);
      if (!request.success || !result.success || !result.data.ok) return [];
      return [{ version: result.data.version, steps: request.data.steps }];
    })
    .sort((a, b) => a.version - b.version);
}
