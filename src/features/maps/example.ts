import type { MapStep } from "@/shared/map/map.schema";

const place = (name: string, visitors: number, lng: number, lat: number) => ({
  type: "Feature" as const,
  properties: { name, visitors },
  geometry: { type: "Point" as const, coordinates: [lng, lat] },
});

/** Exactly what the agent will send on Day 5, but written by hand. Visitor numbers are invented. */
export const EXAMPLE_STEPS: MapStep[] = [
  { kind: "heading", heading: { title: "A day in Yogyakarta", subtitle: "Example data" } },
  {
    kind: "source",
    source: {
      id: "places",
      data: {
        type: "FeatureCollection",
        features: [
          place("Tugu", 900, 110.3671, -7.7829),
          place("Malioboro", 2400, 110.3658, -7.7926),
          place("Kraton", 1500, 110.3642, -7.8053),
          place("Taman Sari", 1100, 110.3594, -7.8101),
        ],
      },
    },
  },
  { kind: "view", view: { fit: "places" } },
  {
    kind: "layer",
    layer: {
      id: "places",
      source: "places",
      type: "circle",
      label: "Places",
      paint: {
        "circle-radius": ["interpolate", ["linear"], ["get", "visitors"], 900, 9, 2400, 22],
        "circle-color": ["case", [">=", ["get", "visitors"], 1500], "#d9480f", "#1971c2"],
        "circle-stroke-color": "#ffffff",
        "circle-stroke-width": 2,
      },
      layout: {},
    },
  },
  { kind: "popup", popup: { layer: "places", title: "name", fields: ["visitors"] } },
  {
    kind: "legend",
    legend: [
      { label: "1,500 visitors or more", color: "#d9480f" },
      { label: "Fewer", color: "#1971c2" },
    ],
  },
  // End close to Malioboro, a little tilted.
  {
    kind: "view",
    view: { center: { lng: 110.3658, lat: -7.7926 }, zoom: 14, pitch: 40, bearing: -15 },
  },
];
