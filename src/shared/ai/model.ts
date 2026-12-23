import "server-only";
import { env } from "@/shared/env";
import { createFakeModel } from "./fake-model";

/** The only place that decides which model answers. */
export function getModel() {
  return env.MODEL_CHAT === "fake" ? createFakeModel() : env.MODEL_CHAT;
}
