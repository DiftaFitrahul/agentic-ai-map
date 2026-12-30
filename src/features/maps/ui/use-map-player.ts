import { useCallback, useEffect, useRef, useState } from "react";
import { filesOf } from "@/shared/map/map.logic";
import type { MapSource, MapSpec, MapStep } from "@/shared/map/map.schema";
import type { FromPlayer, ToPlayer } from "@/shared/map/player-messages";

export type PlayerStatus = "loading" | "playing" | "idle" | "failed";

/** Where the owner's map gets its data. A published map uses another address. */
const ownFile = (fileId: string) => `/api/files/${fileId}/data`;

/**
 * Talks to the map player inside the iframe. Think of it as a platform channel:
 * two separate worlds that only exchange messages.
 */

export function useMapPlayer(fileUrl: (fileId: string) => string = ownFile) {
  const frameRef = useRef<HTMLIFrameElement>(null);
  const ready = useRef(false);
  const outbox = useRef<ToPlayer[]>([]); // orders given before the player is ready
  const sent = useRef(new Set<string>()); // the files that this player already has
  const [status, setStatus] = useState<PlayerStatus>("loading");

  const post = useCallback((message: ToPlayer) => {
    // "*" is needed: the sandboxed player has no origin that we could name here.
    if (ready.current) frameRef.current?.contentWindow?.postMessage(message, "*");
    else outbox.current.push(message);
  }, []);

  useEffect(() => {
    function onMessage(event: MessageEvent<FromPlayer>) {
      // Any page or extension can send message. Only listen to our own iframe.
      if (event.source !== frameRef.current?.contentWindow) return;
      switch (event.data.kind) {
        case "ready":
          ready.current = true;
          outbox.current.splice(0).forEach(post);
          return;
        case "idle":
          return setStatus("idle");
        case "failed":
          console.error("Map player:", event.data.message);
          return setStatus("failed");
      }
    }

    // Listen first, load the player second. The other way round could miss "ready".
    window.addEventListener("message", onMessage);
    sent.current.clear(); // a player that starts again has lost everything
    if (frameRef.current) frameRef.current.src = "/player";
    return () => {
      ready.current = false;
      setStatus("loading");
      window.removeEventListener("message", onMessage);
    };
  }, [post]);
  // Files take time to load. This line keeps all orders in the right sequence anyway.
  const line = useRef(Promise.resolve());

  const order = useCallback(
    (sources: MapSource[], message: ToPlayer) => {
      line.current = line.current
        .then(async () => {
          for (const fileId of filesOf(sources)) {
            if (sent.current.has(fileId)) continue;
            const response = await fetch(fileUrl(fileId));
            if (!response.ok) throw new Error(`File ${fileId}: ${response.status}`);
            post({ kind: "file", fileId, data: await response.json() });
            sent.current.add(fileId);
          }
          post(message);
        })
        .catch((error) => {
          console.error("Map data:", error);
          setStatus("failed");
        });
    },
    [post, fileUrl],
  );
  const load = useCallback((map: MapSpec) => order(map.sources, { kind: "load", map }), [order]);
  const play = useCallback(
    (steps: MapStep[]) => {
      setStatus("playing");
      const sources = steps.flatMap((step) => (step.kind === "source" ? [step.source] : []));
      order(sources, { kind: "play", steps });
    },
    [order],
  );
  return { frameRef, status, load, play };
}
