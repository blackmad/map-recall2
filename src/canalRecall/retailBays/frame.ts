// A bay as a wall frame in a chunk's local metres (x east, y north from the origin), and live unit spans clipped to it.
import type { LngLat, RetailBay } from './types.js';

export const M_PER_DEG_LAT = 110_540;
export const mPerDegLng = (lat: number) => 111_320 * Math.cos(lat * Math.PI / 180);

/** The mesher's wall edge for a bay: from a (viewer's left) to b, outward normal toward the street. */
export interface BayEdge { x0: number; y0: number; x1: number; y1: number; len: number; nx: number; ny: number; hole: false }

/**
 * The bay's edge in local metres. The mesher's ring runs counter-clockwise with the outward normal on the right of
 * travel (nx, ny = dy, -dx over len). Facing the wall from the street, viewer's left to right runs the same way, so
 * the edge runs a -> b and its right-hand normal points to the street.
 */
export function bayEdge(bay: Pick<RetailBay, 'a' | 'b'>, origin: { lng: number; lat: number }): BayEdge {
  const kx = mPerDegLng(origin.lat);
  const x0 = (bay.a[0] - origin.lng) * kx, y0 = (bay.a[1] - origin.lat) * M_PER_DEG_LAT;
  const x1 = (bay.b[0] - origin.lng) * kx, y1 = (bay.b[1] - origin.lat) * M_PER_DEG_LAT;
  const len = Math.hypot(x1 - x0, y1 - y0) || 1e-9;
  return { x0, y0, x1, y1, len, nx: (y1 - y0) / len, ny: -(x1 - x0) / len, hole: false };
}

/** Where a point falls along the bay, m from `a` (may be outside [0, len]). */
export function alongBay(bay: Pick<RetailBay, 'a' | 'b'>, p: LngLat): number {
  const kx = mPerDegLng(bay.a[1]);
  const ux = (bay.b[0] - bay.a[0]) * kx, uy = (bay.b[1] - bay.a[1]) * M_PER_DEG_LAT, len = Math.hypot(ux, uy) || 1e-9;
  return ((p[0] - bay.a[0]) * kx * ux + (p[1] - bay.a[1]) * M_PER_DEG_LAT * uy) / len;
}
export const bayLengthM = (bay: Pick<RetailBay, 'a' | 'b'>): number => Math.hypot((bay.b[0] - bay.a[0]) * mPerDegLng(bay.a[1]), (bay.b[1] - bay.a[1]) * M_PER_DEG_LAT);

/** A point on the bay at `s` metres from a. */
export function pointOnBay(bay: Pick<RetailBay, 'a' | 'b'>, s: number): LngLat {
  const t = s / (bayLengthM(bay) || 1e-9);
  return [bay.a[0] + (bay.b[0] - bay.a[0]) * t, bay.a[1] + (bay.b[1] - bay.a[1]) * t];
}

/**
 * A live unit span [lng0, lat0, lng1, lat1] clipped to the bay: its piece inside [0.3, len - 0.3], at least `minM` long,
 * expressed back on the bay line; null when the unit does not reach the bay. Units more than `offM` off the line are
 * another wall's.
 */
export function clipUnitToBay(bay: Pick<RetailBay, 'a' | 'b'>, s: readonly [number, number, number, number], minM = 1.2, offM = 4): [number, number, number, number] | null {
  const L = bayLengthM(bay);
  const kx = mPerDegLng(bay.a[1]), ux = (bay.b[0] - bay.a[0]) * kx / L, uy = (bay.b[1] - bay.a[1]) * M_PER_DEG_LAT / L;
  const off = (p: LngLat) => Math.abs(-((p[0] - bay.a[0]) * kx) * uy + (p[1] - bay.a[1]) * M_PER_DEG_LAT * ux);
  const mid: LngLat = [(s[0] + s[2]) / 2, (s[1] + s[3]) / 2];
  if (off(mid) > offM) return null;
  const p = alongBay(bay, [s[0], s[1]]), q = alongBay(bay, [s[2], s[3]]);
  const lo = Math.max(0.3, Math.min(p, q)), hi = Math.min(L - 0.3, Math.max(p, q));
  if (hi - lo < minM) return null;
  const A = pointOnBay(bay, lo), B = pointOnBay(bay, hi);
  return [A[0], A[1], B[0], B[1]];
}

/** Metres per degree on the sphere the game places its models by (MapLibre's mean radius; nodeFrame/models.ts modelMatrix). */
export const MODEL_M_PER_DEG = Math.PI * 6_371_008.8 / 180;
/**
 * A sidecar's point, moved to where the game draws the model. Two slips, both applied here, once, by
 * scripts/retail-bays/build.ts (the sidecars keep the frame they were written in):
 *  - both sidecar writers (blockFace/retailBays.ts, scripts/landmarks/retail-bay-sidecar.ts) turn the model's metres into
 *    degrees with this file's 110,540 m, while a model is placed by a true metre (111,195 m a degree), 0.6 % off in the
 *    north: a bay 50 m from its anchor stood 0.3 m beside its opening;
 *  - the game moves a street chunk's anchor 0.3 m onto the building tiles' datum (streetChunks/chunkDatum.ts): `placed`
 *    is that anchor, `written` the one the sidecar was made with.
 * Taft, Kalverstraat 109, had a black gap left of both shopfronts from it.
 */
export function placedPoint(p: LngLat, written: readonly [number, number], placed: readonly [number, number] = written): LngLat {
  const r8 = (v: number) => Math.round(v * 1e8) / 1e8;
  return [r8(placed[0] + (p[0] - written[0]) * 111_320 / MODEL_M_PER_DEG), r8(placed[1] + (p[1] - written[1]) * M_PER_DEG_LAT / MODEL_M_PER_DEG)];
}
