import type { FeatureCollection } from "geojson";
import type { MapSpec, MapStep } from "./map.schema";

/** What the app may say to the map player. */
export type ToPlayer =
  | { kind: "file"; fileId: string; data: FeatureCollection } // needed by a later load or play
  | { kind: "load"; map: MapSpec } // show it at once, no animation
  | { kind: "play"; steps: MapStep[] }; // animate these on top of the current map

/** What the player answers. */
export type FromPlayer =
  | { kind: "ready" }
  | { kind: "idle" } // everything it was asked for is on the screen
  | { kind: "failed"; message: string };
