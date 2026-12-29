import type { FeatureCollection, Geometry, Position } from "geojson";

export type Bounds = [west: number, south: number, east: number, north: number];

/** Visits every position of a geometry, however deep the arrays are nested */
export function eachPosition(geometry: Geometry | null, visit: (position: Position) => void) {
  if (!geometry) return;
  if (geometry.type === "GeometryCollection") {
    for (const child of geometry.geometries) eachPosition(child, visit);
    return;
  }
  const walk = (value: unknown): void => {
    if (!Array.isArray(value)) return;
    if (typeof value[0] === "number") visit(value as Position);
    else value.forEach(walk);
  };
  walk(geometry.coordinates);
}

/** The smallest box around all features, or undefined when there is nothing to show */
export function boundsOf(data: FeatureCollection): Bounds | undefined {
  let bounds: Bounds | undefined;
  for (const feature of data.features) {
    eachPosition(feature.geometry, ([lng, lat]) => {
      if (lng === undefined || lat === undefined) return;
      bounds = bounds
        ? [
            Math.min(bounds[0], lng),
            Math.min(bounds[1], lat),
            Math.max(bounds[2], lng),
            Math.max(bounds[3], lat),
          ]
        : [lng, lat, lng, lat];
    });
  }
  return bounds;
}
/** Explains the first position that cannot be on a map, or returns undefined. */
export function findBadPosition(data: FeatureCollection): string | undefined {
  for (const [index, feature] of data.features.entries()) {
    let count = 0;
    let bad: string | undefined;
    eachPosition(feature.geometry, ([lng, lat]) => {
      count++;
      if (typeof lng !== "number" || typeof lat !== "number") bad ??= "needs two numbers";
      else if (Math.abs(lat) > 90 && Math.abs(lng) <= 90)
        bad ??= "has latitude first. Use [lng, lat]";
      else if (Math.abs(lng) > 180 || Math.abs(lat) > 90) bad ??= "is not in degrees";
    });
    if (count === 0) return `feature ${index + 1} has no position.`;
    if (bad) return `a position in feature ${index + 1} ${bad}.`;
  }
}
