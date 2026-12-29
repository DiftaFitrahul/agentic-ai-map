import { createTool } from "@mastra/core/tools";
import { z } from "zod";
import { mapResultSchema, updateMapSchema } from "@/features/maps";
import { loadMap, saveSteps } from "@/features/maps/server";
import { outlineMap } from "@/shared/map/map.logic";
import { readCaller } from "../context";

export const updateMapTool = createTool({
  id: "updateMap",
  description:
    "Change the map of this chat with one to five small steps. The user watches every step. " +
    "If the answer has problems, nothing was saved: fix them and send the steps again.",
  inputSchema: updateMapSchema,
  outputSchema: mapResultSchema,
  execute: async ({ steps }, { requestContext }) => {
    const { userId, chatId } = readCaller(requestContext);
    return saveSteps(userId, chatId, steps);
  },
});

export const readMapTool = createTool({
  id: "readMap",
  description: "See the map as it is now, without the data itself",
  inputSchema: z.object({}),
  execute: async (_, { requestContext }) => {
    const { userId, chatId } = readCaller(requestContext);
    const saved = await loadMap(userId, chatId);
    if (!saved) throw new Error("Chat not found");
    return outlineMap(saved.map);
  },
});
