/**
 * The posts along the kerbs (lane street-realism, 2026-12-23): Amsterdammertjes where the city's panoramas show them, found by
 * scripts/street-life/read-posts.ts, judged by post-model.py, built by build-street-posts.ts. Pure: no IO, no three.js.
 */
import type { CarMesh, V3 } from '../parkedCars/carModels.js';
import { tileKeyAt, tileOrigin, type CarPaint } from '../parkedCars/extract.js';
import { fromLocal } from '../terraces/extract.js';

export const STREET_POSTS_EXTRACT = 'street-posts-v1';
/** x and y of each post one after the other, centimetres from the tile's corner. */
export interface PostTile { version: 1; posts: number[] }
export interface PostItem { model: 'amsterdammertje'; paint: CarPaint; lng: number; lat: number; yaw: number }

export function encodePosts(places: readonly (readonly [number, number])[]): Map<string, PostTile> {
  const by = new Map<string, [number, number][]>();
  for (const [x, y] of places) { const key = tileKeyAt(x, y), [ox, oy] = tileOrigin(key), p: [number, number] = [Math.round((x - ox) * 100), Math.round((y - oy) * 100)], l = by.get(key); if (l) l.push(p); else by.set(key, [p]); }
  return new Map([...by].map(([k, l]) => [k, { version: 1 as const, posts: l.sort((a, b) => a[0] - b[0] || a[1] - b[1]).flat() }]));
}
export function decodePosts(key: string, tile: PostTile): PostItem[] {
  const [ox, oy] = tileOrigin(key), out: PostItem[] = [];
  for (let i = 0; i + 1 < tile.posts.length; i += 2) { const [lng, lat] = fromLocal(ox + tile.posts[i] / 100, oy + tile.posts[i + 1] / 100); out.push({ model: 'amsterdammertje', paint: 'black', lng, lat, yaw: (tile.posts[i] * 7 % 60) / 60 }); }
  return out;
}

const lin = (hex: string): V3 => [1, 3, 5].map(i => (parseInt(hex.slice(i, i + 2), 16) / 255) ** 2.2) as unknown as V3;
/** The city's brown-red paint, as on the panoramas in shade and sun; the foot is dustier. */
const PAINT = lin('#4f2e2d'), FOOT = lin('#4b3631'), TOP = lin('#5c3835');
/** Radius at each height: the foot flares, a ring under the round top. */
const SHAPE: readonly (readonly [number, number, V3])[] = [[0, 0.105, FOOT], [0.1, 0.1, FOOT], [0.16, 0.082, PAINT], [0.82, 0.066, PAINT], [0.85, 0.08, TOP], [0.89, 0.08, TOP], [0.91, 0.064, PAINT], [0.97, 0.058, TOP], [1.01, 0.036, TOP], [1.025, 0, TOP]];
const FAR = [0, 2, 3, 5, 7, 9];
const cache = new Map<boolean, CarMesh>();
export function postMesh(lo = false): CarMesh {
  const hit = cache.get(lo); if (hit) return hit;
  const rows = lo ? FAR.map(i => SHAPE[i]) : SHAPE, sides = lo ? 5 : 10, p: number[] = [], n: number[] = [], c: number[] = [];
  for (let k = 0; k + 1 < rows.length; k++) {
    const [z0, r0, col0] = rows[k], [z1, r1, col1] = rows[k + 1], slope = (r0 - r1) / (z1 - z0), l = Math.hypot(1, slope);
    for (let i = 0; i < sides; i++) {
      const at = (j: number, z: number, r: number, col: V3) => { const t = j / sides * Math.PI * 2, x = Math.cos(t), y = Math.sin(t); p.push(x * r, y * r, z); n.push(x / l, y / l, slope / l); c.push(...col); };
      at(i, z0, r0, col0); at(i + 1, z0, r0, col0); at(i + 1, z1, r1, col1);
      if (r1 > 0) { at(i, z0, r0, col0); at(i + 1, z1, r1, col1); at(i, z1, r1, col1); }
    }
  }
  const mesh: CarMesh = { positions: Float32Array.from(p), normals: Float32Array.from(n), colours: Float32Array.from(c), triangles: p.length / 9 }; cache.set(lo, mesh); return mesh;
}
/** Its dark patch on the ground: length, depth, offset. */
export const POST_SHADE = [0.34, 0.34, 0] as const;
