import { useCallback, useEffect, useRef, useState } from "react";
import type { MapSpec, MapStep } from "@/shared/map/map.schema";
import type { FromPlayer, ToPlayer } from "@/shared/map/player-messages";

export type PlayerStatus = "loading" | "playing" | "idle" | "failed";

/**
 * Talks to the map player inside the iframe. Think of it as a platform channel:
 * two separate worlds that only exchange messages.
 */

export function useMapPlayer() {
  const frameRef = useRef<HTMLIFrameElement>(null);
  const ready = useRef(false);
  const outbox = useRef<ToPlayer[]>([]); // orders given before the player is ready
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
    if (frameRef.current) frameRef.current.src = "/player";
    return () => {
      ready.current = false;
      setStatus("loading");
      window.removeEventListener("message", onMessage);
    };
  }, [post]);
  const load = useCallback((map: MapSpec) => post({ kind: "load", map }), [post]);
  const play = useCallback(
    (steps: MapStep[]) => {
      setStatus("playing");
      post({ kind: "play", steps });
    },
    [post],
  );
  return { frameRef, status, load, play };
}
