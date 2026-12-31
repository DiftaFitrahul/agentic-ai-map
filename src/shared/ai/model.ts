import "server-only";
import { env } from "@/shared/env";
import { createFakeModel } from "./fake-model";

/** One name per job, so a cheap model can do the easy job */
const MODELS = {
  chat: env.MODEL_CHAT,
  vision: env.MODEL_VISION ?? env.MODEL_CHAT,
};

/** The only place that decides which model answers. */
export function getModel(job: keyof typeof MODELS) {
  return MODELS[job] === "fake" ? createFakeModel() : MODELS[job];
}
