import "maplibre-gl/dist/maplibre-gl.css";
import "./player.css";
import { describeStep } from "@/shared/map/map.logic";
import type { FromPlayer, ToPlayer } from "@/shared/map/player-messages";
import { createMapView } from "./map-view";
import { showCaption } from "./overlay";

const view = createMapView(document.getElementById("map")!);

// We have no origin of our own, so the browser cannot check who are we. It holds nothing secret.
const send = (message: FromPlayer) => window.parent.postMessage(message, "*");

let queue = Promise.resolve(); // one thing at a time, in order
let waiting = 0;
let batch = 0; // goues up when a new `load` makes older steps pointless

async function handle(message: ToPlayer, startedIn: number) {
  if (message.kind === "file") return view.addFile(message.fileId, message.data);
  if (message.kind === "load") return view.load(message.map);
  for (const step of message.steps) {
    if (startedIn != batch) return;
    showCaption(describeStep(step));
    await view.play(step);
  }
}

window.addEventListener("message", (event: MessageEvent<ToPlayer>) => {
  if (event.source !== window.parent) return; // only the page that holds may give orders
  if (event.data.kind === "load") batch++;
  const startedIn = batch;
  waiting++;
  queue = queue
    .then(() => handle(event.data, startedIn))
    .catch((error) => send({ kind: "failed", message: String(error) }))
    .finally(() => {
      if (--waiting > 0) return;
      showCaption("");
      // Maplibre draws data a moment after we ask for it. "idle" means that people can see it.
      void view.settled().then(() => waiting === 0 && send({ kind: "idle" }));
    });
});

send({ kind: "ready" });
