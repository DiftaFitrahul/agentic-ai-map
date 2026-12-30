import type { MapSource, MapSpec, MapStep } from "./map.schema";

export const EMPTY_MAP: MapSpec = {
  format: 1,
  basemap: "light",
  view: { center: { lng: 118, lat: -2.5 }, zoom: 3.6, pitch: 0, bearing: 0 }, // Indonesia
  sources: [],
  layers: [],
  popups: [],
  legend: [],
};

/** Replaces the item with the same key, or adds it at the end. */
function put<T>(list: T[], item: T, key: (item: T) => string): T[] {
  const index = list.findIndex((other) => key(other) === key(item));
  return index === -1 ? [...list, item] : list.with(index, item);
}

/** old map + one step  = new map. The old map never changes */
export function applyStep(map: MapSpec, step: MapStep): MapSpec {
  switch (step.kind) {
    case "heading":
      return { ...map, heading: step.heading };
    case "basemap":
      return { ...map, basemap: step.basemap };
    case "view":
      return { ...map, view: step.view };
    case "source":
      return { ...map, sources: put(map.sources, step.source, (s) => s.id) };
    case "layer":
      return { ...map, layers: put(map.layers, step.layer, (l) => l.id) };
    case "filter":
      return {
        ...map,
        layers: map.layers.map((l) =>
          l.id === step.layer ? { ...l, filter: step.filter ?? undefined } : l,
        ),
      };
    case "popup":
      return { ...map, popups: put(map.popups, step.popup, (p) => p.layer) };
    case "legend":
      return { ...map, legend: step.legend };
    case "remove-layer":
      const newLayers = map.layers.filter((f) => f.id !== step.layer);
      const newPopups = map.popups.filter((f) => f.layer !== step.layer);
      return { ...map, layers: newLayers, popups: newPopups };
    default:
      return step satisfies never;
  }
}

export function applySteps(map: MapSpec, steps: MapStep[]): MapSpec {
  return steps.reduce(applyStep, map);
}

/** One short line for people: shown in the chat and on the map while it builds */
export function describeStep(step: MapStep): string {
  switch (step.kind) {
    case "heading":
      return `Title: ${step.heading.title}`;
    case "basemap":
      return `Basemap: ${step.basemap}`;
    case "view":
      return "Moving the camera";
    case "source":
      return `Loading ${step.source.id}`;
    case "layer":
      return `Drawing ${step.layer.label}`;
    case "filter":
      return step.filter ? `Filtering ${step.layer}` : `Showing all of ${step.layer}`;
    case "popup":
      return "Adding details on click";
    case "legend":
      return "Adding the legend";
    case "remove-layer":
      return `Removing ${step.layer}`;
    default:
      return step satisfies never;
  }
}

/** The map without its data: enough for the agent to change it, and cheap to read. */
export function outlineMap({ sources, ...rest }: MapSpec) {
  return {
    ...rest,
    sources: sources.map((source) => {
      if ("fileId" in source) return source;
      const { id, data } = source;
      const properties = Object.keys(data.features[0]?.properties ?? {});
      return { id, features: data.features.length, properties };
    }),
  };
}

/** The files a map needs before it can be drawn */
export function filesOf(sources: MapSource[]): string[] {
  return sources.flatMap((source) => ("fileId" in source ? [source.fileId] : []));
}
