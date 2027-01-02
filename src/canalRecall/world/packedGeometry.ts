/**
 * Building outlines as plain numbers (`?flatTables=0` keeps the nested arrays).
 *
 * The page holds the outlines of some 30,000 buildings all ride and reads a few dozen of them a second. As GeoJSON each corner
 * is an array of its own, and a full memory clean-up in Safari walks every one of them (docs: HISTORY.md, 2027-01-02). Here a
 * batch of buildings shares one list of numbers, and `coordinates` builds the nested arrays when somebody asks.
 *
 * A feature keeps one geometry object for as long as it lives, so comparing geometries by identity works as before. What
 * `coordinates` hands out is a copy: read it, do not write to it, and do not hold on to it. A worker message copies own fields
 * only, so features go out through `plainFeatures`.
 */
import type { Geometry } from './cellFormat.js';

/**
 * `shape`: per building 0 (no outline), or 1 (Polygon) / 2 (MultiPolygon) followed by its polygons, each a ring count followed by
 * a corner count per ring. `at`: where each building starts in `shape` and in `numbers`, in pairs.
 */
export interface PackedOutlines { numbers: Float64Array; shape: Uint16Array; at: Uint32Array }

/** Null when something in the batch is not plain longitude and latitude pairs, or too large: it then travels as it is. */
export function packOutlines(geometries: readonly (Geometry | null)[]): PackedOutlines | null {
  const numbers: number[] = [], shape: number[] = [], at = new Uint32Array(geometries.length * 2);
  for (let i = 0; i < geometries.length; i++) {
    const g = geometries[i];
    at[2 * i] = shape.length; at[2 * i + 1] = numbers.length;
    if (!g) { shape.push(0); continue; }
    if (g.type !== 'Polygon' && g.type !== 'MultiPolygon') return null;
    const polygons = g.type === 'Polygon' ? [g.coordinates] : g.coordinates;
    shape.push(g.type === 'Polygon' ? 1 : 2, polygons.length);
    for (const rings of polygons) {
      shape.push(rings.length);
      for (const ring of rings) {
        shape.push(ring.length);
        for (const p of ring) { if (p.length !== 2) return null; numbers.push(p[0], p[1]); }
      }
    }
  }
  if (shape.some(n => n > 65_535)) return null;
  return { numbers: Float64Array.from(numbers), shape: Uint16Array.from(shape), at };
}

/** The last outlines built, by place: a loop that asks for the same one again gets the same arrays. */
const RECENT = 256;
const recentOf: (PackedGeometry | null)[] = new Array(RECENT).fill(null), recentIs: unknown[] = new Array(RECENT).fill(null);
let places = 0;
/** The page's bundles each hold this module: a geometry made by one is known in another by this mark, not by its class. */
const PACKED = Symbol.for('canalRecall.packedOutline');
export const isPacked = (g: unknown): g is { toJSON(): Geometry } => !!g && typeof g === 'object' && PACKED in g;

export class PackedGeometry {
  readonly type: Geometry['type'];
  readonly #from: PackedOutlines;
  readonly #index: number;
  readonly #place = places++ % RECENT;
  constructor(from: PackedOutlines, index: number) { this.#from = from; this.#index = index; this.type = from.shape[from.at[2 * index]] === 1 ? 'Polygon' : 'MultiPolygon'; }

  get coordinates(): Geometry['coordinates'] {
    if (recentOf[this.#place] === this) return recentIs[this.#place] as Geometry['coordinates'];
    const { numbers, shape, at } = this.#from;
    let s = at[2 * this.#index] + 1, n = at[2 * this.#index + 1];
    const polygons: number[][][][] = [];
    for (let p = shape[s++]; p > 0; p--) {
      const rings: number[][][] = [];
      for (let r = shape[s++]; r > 0; r--) {
        const ring: number[][] = [];
        for (let c = shape[s++]; c > 0; c--, n += 2) ring.push([numbers[n], numbers[n + 1]]);
        rings.push(ring);
      }
      polygons.push(rings);
    }
    const out = this.type === 'Polygon' ? polygons[0] : polygons;
    recentOf[this.#place] = this; recentIs[this.#place] = out;
    return out;
  }
  get [PACKED](): true { return true; }
  toJSON(): Geometry { return { type: this.type, coordinates: this.coordinates } as Geometry; }
}

export const unpackOutlines = (from: PackedOutlines): (Geometry | null)[] =>
  Array.from({ length: from.at.length / 2 }, (_, i) => from.shape[from.at[2 * i]] ? new PackedGeometry(from, i) as unknown as Geometry : null);

/** Features as a worker can receive them. `seen` across the lists of one message: one geometry stays one geometry there. */
export function plainFeatures<T extends { geometry?: unknown }>(features: readonly T[], seen: Map<unknown, unknown> = new Map()): T[] {
  return features.map(f => {
    if (!isPacked(f.geometry)) return f;
    let copy = seen.get(f) as T | undefined;
    if (!copy) {
      let geometry = seen.get(f.geometry);
      if (!geometry) seen.set(f.geometry, geometry = f.geometry.toJSON());
      seen.set(f, copy = { ...f, geometry });
    }
    return copy;
  });
}
