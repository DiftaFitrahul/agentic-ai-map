"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { applySteps } from "@/shared/map/map.logic";
import type { MapSpec, MapStep } from "@/shared/map/map.schema";
import { undoMapAction } from "../server/maps.actions";
import { MapFrame } from "./map-frame";
import { useMapPlayer } from "./use-map-player";

export type MapUpdate = { version: number; steps: MapStep[] };

type Props = {
  chatId: string;
  /** The map when the page was opened. Later changes arrive through  `updates`*/
  initial: { map: MapSpec; version: number; latest: number };
  /** Every change that the agent made in this chat, oldest first. */
  updates: MapUpdate[];
  /** True while the agent works. Undo waits until it is done. */
  busy: boolean;
};

export function MapPanel({ chatId, initial, updates, busy }: Props) {
  const { frameRef, status, load, play } = useMapPlayer();
  const [undoing, startUndo] = useTransition();

  const [version, setVersion] = useState(initial.version);
  const shown = useRef(initial.map); // what the player shows, or will show in a moment.
  const seen = useRef(initial.latest); // the last version that was sent to the player

  // Runs at the start, and again when the user comes back from another chat: Next.js keeps
  // this page alive in the background, but the browser starts the iframe from zero.
  useEffect(() => load(shown.current), [load]);

  // Play what is new, and only once
  useEffect(() => {
    for (const update of updates) {
      if (update.version <= seen.current) continue;
      seen.current = update.version;
      shown.current = applySteps(shown.current, update.steps);
      play(update.steps);
    }
  }, [updates, play]);

  // After an undo, `version` is lower. A new change by the agent takes over again
  const newest = updates.at(-1)?.version ?? 0;
  const [handled, setHandled] = useState(initial.latest);
  if (newest > handled) {
    setHandled(newest);
    setVersion(newest);
  }

  function undo() {
    startUndo(async () => {
      const saved = await undoMapAction(chatId);
      if (!saved) return;
      setVersion(saved.version);
      shown.current = saved.map;
      load(saved.map);
    });
  }
  return (
    <section aria-label="Map" className="flex h-full flex-col">
      <div className="flex items-center justify-between border-b p-2 text-sm">
        <span>{version === 0 ? "Empty map" : `Version ${version}`}</span>
        <button
          className="rounded-lg border px-3 py-1 disabled:opacity-40"
          disabled={busy || undoing || version === 0}
          onClick={undo}
        >
          Undo
        </button>
      </div>
      <div className="min-h-0 flex-1">
        <MapFrame frameRef={frameRef} status={status} />
      </div>
    </section>
  );
}
