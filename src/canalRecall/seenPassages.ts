// Streets that run through a building with no passage tag in OpenStreetMap, proven by the city's own camera car: a street
// panorama taken inside a building's outline means the street goes through it. Pure; scripts/find-street-passages.ts asks
// the panorama service, scripts/cut-building-passages.ts opens the building.
import { CAR_HIGHWAYS } from './buildingPassages.js';

export type LngLat = readonly [number, number];
const KY = 111_320, kx = (lat: number): number => KY * Math.cos(lat * Math.PI / 180);

/** Metres from a point to a line. */
export function toLineM(p: LngLat, line: readonly LngLat[]): number {
  const k = kx(p[1]);
  let best = Infinity;
  for (let i = 1; i < line.length; i++) {
    const ax = (line[i - 1][0] - p[0]) * k, ay = (line[i - 1][1] - p[1]) * KY, bx = (line[i][0] - p[0]) * k, by = (line[i][1] - p[1]) * KY;
    const dx = bx - ax, dy = by - ay, l = dx * dx + dy * dy, t = l ? Math.max(0, Math.min(1, -(ax * dx + ay * dy) / l)) : 0;
    best = Math.min(best, Math.hypot(ax + t * dx, ay + t * dy));
  }
  return best;
}
const inRing = (p: LngLat, r: readonly LngLat[]): boolean => {
  let c = false;
  for (let i = 0, j = r.length - 1; i < r.length; j = i++) if ((r[i][1] > p[1]) !== (r[j][1] > p[1]) && p[0] < (r[j][0] - r[i][0]) * (p[1] - r[i][1]) / (r[j][1] - r[i][1]) + r[i][0]) c = !c;
  return c;
};
/** How far inside a footprint a point stands, in metres; 0 outside it or in a courtyard. */
export function depthInsideM(p: LngLat, polygons: readonly (readonly (readonly LngLat[])[])[]): number {
  for (const rings of polygons) if (inRing(p, rings[0]) && !rings.slice(1).some(h => inRing(p, h))) return Math.min(...rings.map(r => toLineM(p, [...r, r[0]])));
  return 0;
}

/** Deep enough that neither the camera's position nor the outline can be blamed. */
export const INSIDE_M = 1.5;
/** The camera drives the street, not a parallel one. */
export const ON_STREET_M = 5;
/** Older pictures may show the street before the building. */
export const SEEN_SINCE = 2019;
/** Motorways and through roads run in tunnels and under decks the ground layer draws. */
export const passable = (highway: string): boolean => !/^(motorway|trunk)/.test(highway) && (CAR_HIGHWAYS.has(highway) || /^(service|cycleway|pedestrian)$/.test(highway));

export interface CameraShot { at: LngLat; year: number }
/** The years the camera stood inside this building on this street, newest first; empty when the street is not proven to run through. */
export function seenThrough(line: readonly LngLat[], polygons: readonly (readonly (readonly LngLat[])[])[], built: number | null, shots: readonly CameraShot[]): number[] {
  const years = shots.filter(s => s.year >= SEEN_SINCE && (built === null || s.year > built) && toLineM(s.at, line) <= ON_STREET_M && depthInsideM(s.at, polygons) >= INSIDE_M).map(s => s.year);
  return [...new Set(years)].sort((a, b) => b - a);
}
