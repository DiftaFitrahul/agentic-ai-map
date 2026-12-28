"use client";

import { useEffect } from "react";
import { EMPTY_MAP } from "@/shared/map/map.logic";
import { EXAMPLE_STEPS } from "../example";
import { MapFrame } from "./map-frame";
import { useMapPlayer } from "./use-map-player";

export function ExampleMap() {
  const { frameRef, status, load, play } = useMapPlayer();

  // Runs once after the page appears: an empty map, then the steps on top.
  useEffect(() => {
    load(EMPTY_MAP);
    play(EXAMPLE_STEPS);
  }, [load, play]);

  return (
    <main className="flex h-dvh flex-col">
      <div className="flex items-center justify-between gap-4 p-3">
        <h1 className="font-semibold">Watch a map being built</h1>
        <button
          className="rounded-lg border px-3 py-1 disabled:opacity-40"
          disabled={status === "loading" || status === "playing"}
          onClick={() => {
            load(EMPTY_MAP);
            play(EXAMPLE_STEPS);
          }}
        >
          Play again
        </button>
      </div>
      <div className="min-h-0 flex-1">
        <MapFrame frameRef={frameRef} status={status} />
      </div>
    </main>
  );
}
