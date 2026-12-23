/**
 * The posts along the kerbs (lane street-realism, 2026-12-23): Amsterdammertjes in the centre and the plainer posts of the
 * later city, where the panoramas show them, found by
 * scripts/street-life/read-posts.ts, judged by post-model.py, built by build-street-posts.ts. Pure: no IO, no three.js.
 */
import type { CarMesh, V3 } from '../parkedCars/carModels.js';
import { tileKeyAt, tileOrigin, type CarPaint } from '../parkedCars/extract.js';
import { fromLocal } from '../terraces/extract.js';

export const STREET_POSTS_EXTRACT = 'street-posts-v1';
/** The Amsterdammertje, a brown tube, a blue-black post with a cap, a stout stone one, a wide dark one, and thin tubes of bare or dark steel. */
export const POST_KINDS = ['amsterdammertje', 'tube', 'capped', 'stout', 'pillar', 'steel', 'dark'] as const;
export type PostKind = (typeof POST_KINDS)[number];
/** x and y of each post one after the other, centimetres from the tile's corner: the Amsterdammertjes, and the other kinds apart. */
export interface PostTile { version: 1; posts: number[]; others?: Partial<Record<PostKind, number[]>> }
export interface PostItem { model: PostKind; paint: CarPaint; lng: number; lat: number; yaw: number }

export function encodePosts(places: readonly (readonly [number, number, PostKind?])[]): Map<string, PostTile> {
  const by = new Map<string, Map<PostKind, [number, number][]>>();
  for (const [x, y, kind = 'amsterdammertje'] of places) {
    const key = tileKeyAt(x, y), [ox, oy] = tileOrigin(key), of = by.get(key) ?? by.set(key, new Map()).get(key)!, l = of.get(kind) ?? of.set(kind, []).get(kind)!;
    l.push([Math.round((x - ox) * 100), Math.round((y - oy) * 100)]);
  }
  const flat = (l: [number, number][] = []): number[] => l.sort((a, b) => a[0] - b[0] || a[1] - b[1]).flat();
  return new Map([...by].map(([k, of]) => { const others = POST_KINDS.slice(1).filter(n => of.has(n)).map(n => [n, flat(of.get(n))] as const); return [k, { version: 1 as const, posts: flat(of.get('amsterdammertje')), ...(others.length ? { others: Object.fromEntries(others) } : {}) }]; }));
}
export function decodePosts(key: string, tile: PostTile): PostItem[] {
  const [ox, oy] = tileOrigin(key), out: PostItem[] = [];
  for (const model of POST_KINDS) {
    const l = model === 'amsterdammertje' ? tile.posts : tile.others?.[model] ?? [];
    for (let i = 0; i + 1 < l.length; i += 2) { const [lng, lat] = fromLocal(ox + l[i] / 100, oy + l[i + 1] / 100); out.push({ model, paint: 'black', lng, lat, yaw: (l[i] * 7 % 60) / 60 }); }
  }
  return out;
}

const lin = (hex: string): V3 => [1, 3, 5].map(i => (parseInt(hex.slice(i, i + 2), 16) / 255) ** 2.2) as unknown as V3;
/** The city's brown-red paint, as on the panoramas in shade and sun; the foot is dustier. */
const PAINT = lin('#4f2e2d'), FOOT = lin('#4b3631'), TOP = lin('#5c3835');
const TUBE = lin('#573a35'), CAPPED = lin('#262c38'), STOUT = lin('#5b5a55'), STEEL = lin('#8b8f8e'), PILLAR = lin('#3c4245'), DARK = lin('#30353b');
type Row = readonly [number, number, V3];
/** Radius at each height, and which of these rows a far post keeps. The Amsterdammertje's foot flares and it has a ring under its round top. */
const SHAPES: Record<PostKind, { rows: readonly Row[]; far: readonly number[] }> = {
  amsterdammertje: { rows: [[0, 0.105, FOOT], [0.1, 0.1, FOOT], [0.16, 0.082, PAINT], [0.82, 0.066, PAINT], [0.85, 0.08, TOP], [0.89, 0.08, TOP], [0.91, 0.064, PAINT], [0.97, 0.058, TOP], [1.01, 0.036, TOP], [1.025, 0, TOP]], far: [0, 2, 3, 5, 7, 9] },
  tube: { rows: [[0, 0.048, TUBE], [0.93, 0.048, TUBE], [0.95, 0.036, TUBE], [0.952, 0, TUBE]], far: [0, 1, 3] },
  capped: { rows: [[0, 0.075, CAPPED], [0.68, 0.07, CAPPED], [0.7, 0.095, CAPPED], [0.75, 0.095, CAPPED], [0.8, 0.055, CAPPED], [0.815, 0, CAPPED]], far: [0, 1, 3, 5] },
  stout: { rows: [[0, 0.12, STOUT], [0.6, 0.105, STOUT], [0.71, 0.088, STOUT], [0.78, 0.05, STOUT], [0.8, 0, STOUT]], far: [0, 1, 4] },
  steel: { rows: [[0, 0.045, STEEL], [0.92, 0.045, STEEL], [0.935, 0.038, STEEL], [0.937, 0, STEEL]], far: [0, 1, 3] },
  pillar: { rows: [[0, 0.11, PILLAR], [0.86, 0.11, PILLAR], [0.885, 0.095, PILLAR], [0.89, 0, PILLAR]], far: [0, 1, 3] },
  dark: { rows: [[0, 0.045, DARK], [0.92, 0.045, DARK], [0.935, 0.038, DARK], [0.937, 0, DARK]], far: [0, 1, 3] },
};
const cache = new Map<string, CarMesh>();
export function postMesh(lo = false, kind: PostKind = 'amsterdammertje'): CarMesh {
  const hit = cache.get(`${kind}${lo}`); if (hit) return hit;
  const { rows: all, far } = SHAPES[kind], rows = lo ? far.map(i => all[i]) : all, sides = lo ? 5 : 10, p: number[] = [], n: number[] = [], c: number[] = [];
  for (let k = 0; k + 1 < rows.length; k++) {
    const [z0, r0, col0] = rows[k], [z1, r1, col1] = rows[k + 1], slope = (r0 - r1) / (z1 - z0), l = Math.hypot(1, slope);
    for (let i = 0; i < sides; i++) {
      const at = (j: number, z: number, r: number, col: V3) => { const t = j / sides * Math.PI * 2, x = Math.cos(t), y = Math.sin(t); p.push(x * r, y * r, z); n.push(x / l, y / l, slope / l); c.push(...col); };
      at(i, z0, r0, col0); at(i + 1, z0, r0, col0); at(i + 1, z1, r1, col1);
      if (r1 > 0) { at(i, z0, r0, col0); at(i + 1, z1, r1, col1); at(i, z1, r1, col1); }
    }
  }
  const mesh: CarMesh = { positions: Float32Array.from(p), normals: Float32Array.from(n), colours: Float32Array.from(c), triangles: p.length / 9 }; cache.set(`${kind}${lo}`, mesh); return mesh;
}
/** Its dark patch on the ground: length, depth, offset. */
export const POST_SHADE = [0.34, 0.34, 0] as const;
