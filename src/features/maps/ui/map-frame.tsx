import type { RefObject } from "react";
import type { PlayerStatus } from "./use-map-player";

type Props = { frameRef: RefObject<HTMLIFrameElement | null>; status: PlayerStatus };
/** The iframe itself. `src` is missing on purpose: useMapPlayer sets it when it is listening. */
export function MapFrame({ frameRef, status }: Props) {
  return (
    <div className="relative h-full min-h-72 w-full" data-status={status}>
      <iframe
        ref={frameRef}
        title="Map"
        // No "allow-same-origin" here. The server sends the same rule, so both must agree.
        sandbox="allow-scripts allow-popups allow-popups-to-escape-sandbox"
        className="h-full w-full border-0"
      />
      {status === "failed" && (
        <p role="alert" className="absolute inset-x-3 top-3 rounded-lg bg-white p-2 text-red-600">
          The map could not be drawn. Reload the page to try again.
        </p>
      )}
    </div>
  );
}
