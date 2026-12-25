/**
 * The iron covers of the sewer's manholes and the hydrants, at the places the registers give (lane street-realism, 2026-12-23).
 * Built by scripts/street-life/build-road-covers.ts. Pure: no IO, no three.js.
 */
import type { CarMesh, V3 } from '../parkedCars/carModels.js';
import { LIFT } from '../ownGround/streets.js';
import { SIDEWALK_TOP } from '../ownGround/roadSurfaces.js';
import { decodeStanding, encodeStanding, type BinTile, type Placed, type StandingItem } from '../streetBins/extract.js';

export const ROAD_COVERS_EXTRACT = 'road-covers-v1';
/** The square lid of a manhole and the small one of a hydrant, on the road, on a cycle path or on the pavement. */
export const COVER_IDS = ['manhole-road', 'manhole-path', 'manhole-pavement', 'hydrant-road', 'hydrant-path', 'hydrant-pavement'] as const;
export type CoverId = (typeof COVER_IDS)[number];
/** Metres over the relief: the plane of what it lies in, and a little. */
const OVER_M = 0.006, LEVEL: Record<string, number> = { road: LIFT.carriageway + OVER_M, path: LIFT.path + OVER_M, pavement: SIDEWALK_TOP + OVER_M };
export const encodeCovers = (l: readonly Placed<CoverId>[]): Map<string, BinTile> => encodeStanding(COVER_IDS, l);
export const decodeCovers = (key: string, tile: BinTile): (StandingItem<CoverId> & { z: number })[] => decodeStanding(COVER_IDS, key, tile).map(i => ({ ...i, z: LEVEL[i.model.split('-')[1]] }));

const lin = (hex: string): V3 => [1, 3, 5].map(i => (parseInt(hex.slice(i, i + 2), 16) / 255) ** 2.2) as unknown as V3;
const IRON = lin('#565655'), GROOVE = lin('#3b3b3b'), WORN = lin('#74736f');
const cache = new Map<string, CarMesh>();
/** Flat, facing up: a manhole's square frame with a round lid and its grid, a hydrant's small lid. */
export function coverMesh(id: string, lo = false): CarMesh {
  const kind = id.split('-')[0], key = `${kind}${lo}`, hit = cache.get(key); if (hit) return hit;
  const p: number[] = [], c: number[] = [], tri = (q: readonly (readonly [number, number])[], z: number, col: V3): void => { for (const [x, y] of q) { p.push(x, y, z); c.push(...col); } };
  const quad = (x0: number, y0: number, x1: number, y1: number, z: number, col: V3): void => { tri([[x0, y0], [x1, y0], [x1, y1]], z, col); tri([[x0, y0], [x1, y1], [x0, y1]], z, col); };
  if (kind === 'manhole') {
    const h = 0.35; quad(-h, -h, h, h, 0, IRON);
    if (!lo) {
      for (let k = -3; k <= 3; k++) { const at = k * 0.093; quad(at - 0.007, -h + 0.02, at + 0.007, h - 0.02, 0.001, GROOVE); quad(-h + 0.02, at - 0.007, h - 0.02, at + 0.007, 0.001, GROOVE); }
      const n = 16, ring = (k: number, r: number): [number, number] => [Math.cos(k / n * 2 * Math.PI) * r, Math.sin(k / n * 2 * Math.PI) * r];
      for (let k = 0; k < n; k++) { tri([ring(k, 0.285), ring(k, 0.305), ring(k + 1, 0.305)], 0.002, WORN); tri([ring(k, 0.285), ring(k + 1, 0.305), ring(k + 1, 0.285)], 0.002, WORN); }
    }
  } else { quad(-0.2, -0.14, 0.2, 0.14, 0, IRON); if (!lo) { quad(-0.17, -0.11, 0.17, 0.11, 0.001, GROOVE); quad(-0.155, -0.095, 0.155, 0.095, 0.002, IRON); } }
  const mesh: CarMesh = { positions: Float32Array.from(p), normals: Float32Array.from(p.map((_, i) => i % 3 === 2 ? 1 : 0)), colours: Float32Array.from(c), triangles: p.length / 9 }; cache.set(key, mesh); return mesh;
}
