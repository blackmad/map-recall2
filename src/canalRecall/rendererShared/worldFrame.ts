// The one lng/lat ↔ Web Mercator conversion the own engine draws with (lane point-frame-20261201).
//
// The buildings, the baked cells and the own ground are meshed in the linear local frame (ownMap/frame.ts `toLocal`:
// 111,320·cos(52.37) m per degree east, 110,540 m per degree north about ORIGIN) and drawn through
// `buildingMercatorFromLocal(ORIGIN)`. That is Web Mercator linearised at the origin: exact there, and off by the
// second-order term ½·tan φ·d²/R north–south away from it (−0.5 m in the Pijp, −0.9 m in Zuid, −4 m in Zuidoost,
// ~6 m at 52.30). The point layers (trees, street furniture, GLB landmarks, the rider, labels) used exact Mercator
// (`MercatorCoordinate.fromLngLat`), so they stood that far north of the buildings and the ground they belong on:
// trees in ditches, crowns on roofs (docs/handoffs/systemic-browse-20261201.md item 1).
//
// Everything that turns a lng/lat into a drawn position goes through here instead: the engine's camera
// (engine/cameraMap.ts `mercatorX`/`mercatorY`), hence the `MercatorCoordinate` shim every participant calls, the
// overview and route lines, and the highlight marker. The building frame is unchanged; only the point layers and the
// camera move onto it. Do not copy this maths: import it.

import { ORIGIN, KX, KY, toLocal } from '../ownMap/frame';
import { buildingMercatorFromLocal } from '../buildingProjectionScale';

/** Column-major local metres (toLocal, z up) → Mercator: the buildings' and the ground's transform. */
export const FRAME_MERCATOR_FROM_LOCAL: readonly number[] = Object.freeze(buildingMercatorFromLocal(ORIGIN));

const M = FRAME_MERCATOR_FROM_LOCAL;
/** Mercator units per degree of longitude / latitude in the frame (the latter negative: Mercator y grows south). */
const X_PER_DEG = M[0] * KX, Y_PER_DEG = M[5] * KY;
const X0 = M[12] - ORIGIN.lng * X_PER_DEG, Y0 = M[13] - ORIGIN.lat * Y_PER_DEG;

/** Drawn Mercator x of a longitude (the building frame's). */
export const frameMercatorX = (lng: number): number => X0 + lng * X_PER_DEG;
/** Drawn Mercator y of a latitude (the building frame's). */
export const frameMercatorY = (lat: number): number => Y0 + lat * Y_PER_DEG;
/** Longitude drawn at Mercator x. */
export const lngOfFrameMercatorX = (x: number): number => (x - X0) / X_PER_DEG;
/** Latitude drawn at Mercator y. */
export const latOfFrameMercatorY = (y: number): number => (y - Y0) / Y_PER_DEG;

/** Drawn Mercator [x, y] of a lng/lat. */
export const frameMercatorOf = (lng: number, lat: number): [number, number] => [frameMercatorX(lng), frameMercatorY(lat)];

/** The same point through the building transform itself (toLocal, then FRAME_MERCATOR_FROM_LOCAL): what the gate compares against. */
export function buildingFrameMercatorOf(lng: number, lat: number): [number, number] {
  const [x, y] = toLocal(lng, lat);
  return [M[0] * x + M[12], M[5] * y + M[13]];
}

/** Exact Web Mercator (MapLibre's `MercatorCoordinate.fromLngLat`), for measuring the drift the frame removes. */
export function exactMercatorOf(lng: number, lat: number): [number, number] {
  return [(180 + lng) / 360, (180 - (180 / Math.PI) * Math.log(Math.tan(Math.PI / 4 + (lat * Math.PI) / 360))) / 360];
}

/**
 * Metres (east, north) from Mercator point `a` to `b` at `lat` (equatorial metres, as the building transform uses).
 * `frameDriftM` in the audit is `metresBetween(buildingFrame, drawn)`.
 */
export function metresBetween(a: readonly [number, number], b: readonly [number, number], lat: number): { east: number; north: number } {
  const u = 1 / (2 * Math.PI * 6_378_137 * Math.cos((lat * Math.PI) / 180));
  return { east: (b[0] - a[0]) / u, north: -(b[1] - a[1]) / u };
}
