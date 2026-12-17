// Ground v2 runtime loader, phase 1 A/B (lane G2a #372; `?groundV2=1`, default off: G2b makes it the fast path).
//
// The worker builds the cell as today, then this swaps the surface layers for the baked GRD2 surface: every worker
// surface triangle the baked surface covers at the same height is dropped (so bridge-deck road tops over the water or
// over land, which v2 leaves to the overlays in phase 1, stay), and the baked layers are appended. Overlays (paint,
// tram, bollards, water, quays, decks, rails, hedges, furniture) are untouched. A file baked in another frame, version
// or rect is refused and the cell keeps the worker build (judgement ruling 2: never offset ground). This saves no
// worker CPU yet; it lets the look be judged ride by ride. G2b replaces it with buildCell({ surface: false }).
//
// Pure: no THREE, no DOM. The meshopt decoder is passed in (three's meshopt_decoder.module.js in the worker).

import type { BuiltCell, GroundLayer, PackedMesh } from './groundCell.js';
import type { Rect } from './groundStore.js';
import { sourceOfCode, type GroundSource } from './sourceTrace.js';
import { decodeGrd2, frameMismatch, grd2Layers, readGrd2Header, unitX, unitY, type GroundFrame, type Grd2Decoded, type Grd2Group, type MeshoptDecoderLike } from './groundV2Format.js';
import { rasterAt, type V2Keep } from './groundV2Keep.js';

/** Layers the baked surface owns in phase 1 (the partition's materials plus the kerb band and faces). */
export const V2_SURFACE_LAYERS: ReadonlySet<GroundLayer> = new Set<GroundLayer>(['land', 'park', 'wood', 'square', 'parking', 'lawn', 'bed', 'shrub', 'bark', 'sand', 'parkGravel', 'parkPath', 'pond', 'asphalt', 'klinker', 'brick', 'cycle', 'paving', 'gravel', 'garden', 'bare', 'kerb']);
/**
 * Worker triangle sources the bake owns (sourceTrace.ts). With the cell's sources traced, a covered worker triangle
 * is dropped only when it came from one of these; OSM street bands, junction fills, lane ribbons, paint, rails, water,
 * quays and decks stay (the partition reads no OSM ways in phase 1).
 */
export const V2_OWNED_SOURCES: ReadonlySet<GroundSource> = new Set<GroundSource>(['land', 'osmArea', 'park', 'bgtCarriage', 'bgtParking', 'bgtFoot', 'bgtPedestrian', 'bgtCycle', 'bgtDriveway', 'bgtIsland', 'bgtBerm', 'bgtVerge', 'bgtSquare', 'fietsstraat', 'bgtKerb', 'pocket']);
/** A worker surface triangle within this height of the baked surface under it is replaced by it (decks stand higher). */
export const V2_REPLACE_DZ_M = 0.6;
/**
 * The worker's fills past the cell's edge (and the outer parts of dropped triangles) are lowered this much: they are
 * the overhang a neighbour relies on where it has no surface of its own, and where a baked neighbour has one, that
 * one wins instead of tying with it (overhang over the neighbour's bake: p10-p90 within ±4 cm, Piet Kranenbergpad).
 */
export const V2_OVERHANG_SINK_M = 0.05;
const OVERHANG_SOURCES: ReadonlySet<GroundSource> = new Set<GroundSource>(['land', 'osmArea', 'park', 'pocket']);
const RES_M = 1;

export interface GroundV2Result { cell: BuiltCell; used: boolean; reason?: string; dropped?: number; /** Baked triangles not drawn: they touch the worker's own zone (groundV2Keep.ts). */ bakedDropped?: number; /** Covered worker triangles kept in that zone. */ own?: number; /** Covered worker triangles kept for their source (bands, fills, paint). */ kept?: number; triangles?: number; /** The decoded file (G2b: the worker builds the pose index from it). */ decoded?: Grd2Decoded }

/** Read a baked file and check its frame, rect and version: the decoded file, or why it is refused. */
export function readGroundV2(bytes: Uint8Array, decoder: MeshoptDecoderLike, frame: GroundFrame, rect: Rect): { decoded: Grd2Decoded } | { reason: string } {
  let header;
  try { header = readGrd2Header(bytes); } catch (e) { return { reason: String(e) }; }
  const why = frameMismatch(header, frame, rect);
  if (why) return { reason: `refused: ${why}` };
  return { decoded: decodeGrd2(bytes, decoder) };
}

/** The decoded file without the triangles `drop` marks (groups renumbered; vertices kept). */
export function withoutDropped(dec: Grd2Decoded, drop: Uint8Array): Grd2Decoded {
  const indices: number[] = [], groups: Grd2Group[] = [];
  for (const g of dec.groups) {
    const first = indices.length / 3;
    for (let t = g.first; t < g.first + g.count; t++) if (!drop[t]) indices.push(dec.indices[3 * t], dec.indices[3 * t + 1], dec.indices[3 * t + 2]);
    const count = indices.length / 3 - first;
    if (count) groups.push({ ...g, first, count });
  }
  return { ...dec, indices: Uint32Array.from(indices), groups };
}

/**
 * Swap a worker-built cell's surface for the baked one; `bytes` gunzipped, or the file already read (`readGroundV2`).
 * With `keep` (groundV2Keep.ts), the baked triangles it drops are not drawn and every worker triangle touching
 * `keep.keep` stays: there the worker's surface is the one on the decks, ramps and cuts.
 */
export function applyGroundV2(built: BuiltCell, bytes: Uint8Array | Grd2Decoded, decoder: MeshoptDecoderLike, frame: GroundFrame, rect: Rect, v2Keep?: V2Keep | null): GroundV2Result {
  let read: Grd2Decoded;
  if (bytes instanceof Uint8Array) { const r = readGroundV2(bytes, decoder, frame, rect); if ('reason' in r) return { cell: built, used: false, reason: r.reason }; read = r.decoded; }
  else { const why = frameMismatch(bytes.header, frame, rect); if (why) return { cell: built, used: false, reason: `refused: ${why}` }; read = bytes; }
  const dec = v2Keep && v2Keep.dropped ? withoutDropped(read, v2Keep.drop) : read, v2 = grd2Layers(dec);
  const own = v2Keep ? v2Keep.keep : null;
  // Coverage raster of the baked surface: the highest z per 1 m texel (NaN: not covered, the water).
  const nx = Math.ceil((rect[2] - rect[0]) / RES_M), ny = Math.ceil((rect[3] - rect[1]) / RES_M);
  const zTex = new Float32Array(nx * ny).fill(NaN);
  for (const g of dec.groups) {
    if (g.kind !== 0) continue;
    for (let t = g.first; t < g.first + g.count; t++) for (let j = 0; j < 3; j++) {
      const i = dec.indices[3 * t + j], x = unitX(rect, dec.u[i]), y = unitY(rect, dec.v[i]);
      const k = Math.min(ny - 1, Math.floor((y - rect[1]) / RES_M)) * nx + Math.min(nx - 1, Math.floor((x - rect[0]) / RES_M));
      const z = dec.zMm[i] / 1000; if (!(zTex[k] >= z)) zTex[k] = z;
    }
    // Fill each triangle's centroid texel too (large triangles span texels no vertex lands in).
    for (let t = g.first; t < g.first + g.count; t++) {
      const a = dec.indices[3 * t], b = dec.indices[3 * t + 1], c = dec.indices[3 * t + 2];
      const ax = unitX(rect, dec.u[a]), ay = unitY(rect, dec.v[a]), bx = unitX(rect, dec.u[b]), by = unitY(rect, dec.v[b]), cx = unitX(rect, dec.u[c]), cy = unitY(rect, dec.v[c]);
      const d = (bx - ax) * (cy - ay) - (cx - ax) * (by - ay); if (!d) continue;
      const i0 = Math.max(0, Math.floor((Math.min(ax, bx, cx) - rect[0]) / RES_M)), i1 = Math.min(nx - 1, Math.floor((Math.max(ax, bx, cx) - rect[0]) / RES_M));
      const j0 = Math.max(0, Math.floor((Math.min(ay, by, cy) - rect[1]) / RES_M)), j1 = Math.min(ny - 1, Math.floor((Math.max(ay, by, cy) - rect[1]) / RES_M));
      const za = dec.zMm[a] / 1000, zb = dec.zMm[b] / 1000, zc = dec.zMm[c] / 1000;
      for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
        const px = rect[0] + (i + 0.5) * RES_M, py = rect[1] + (j + 0.5) * RES_M;
        const w1 = ((bx - px) * (cy - py) - (cx - px) * (by - py)) / d, w2 = ((cx - px) * (ay - py) - (ax - px) * (cy - py)) / d, w3 = 1 - w1 - w2;
        if (w1 < 0 || w2 < 0 || w3 < 0) continue;
        const k = j * nx + i, z = w1 * za + w2 * zb + w3 * zc; if (!(zTex[k] >= z)) zTex[k] = z;
      }
    }
  }
  const covered = (x: number, y: number, z: number): boolean => {
    const i = Math.floor((x - rect[0]) / RES_M), j = Math.floor((y - rect[1]) / RES_M);
    if (i < 0 || j < 0 || i >= nx || j >= ny) return false; // outside the cell: the worker's overhang stays (its neighbour's v2 covers it there)
    const zt = zTex[j * nx + i];
    return zt === zt && z < zt + V2_REPLACE_DZ_M;
  };
  const layers: BuiltCell['layers'] = {};
  let dropped = 0, kept = 0, owned = 0;
  for (const [name, m] of Object.entries(built.layers) as [GroundLayer, PackedMesh][]) {
    if (!m) continue;
    if (!V2_SURFACE_LAYERS.has(name)) { layers[name] = m; continue; }
    const p = m.positions, keep: number[] = [], extra: Barycentric[] = [], n0 = p.length / 3, sink: number[] = [];
    // Traced sources, when they line up with the packed mesh (tunnel clipping can re-split triangles after tracing).
    const src = built.sources?.[name], traced = !!src && src.length === m.indices.length / 3;
    for (let t = 0; t < m.indices.length; t += 3) {
      const a = m.indices[t] * 3, b = m.indices[t + 1] * 3, c = m.indices[t + 2] * 3;
      const mx = (p[a] + p[b] + p[c]) / 3, my = (p[a + 1] + p[b + 1] + p[c + 1]) / 3;
      if (covered(mx, my, (p[a + 2] + p[b + 2] + p[c + 2]) / 3)) {
        if (own && (rasterAt(own, mx, my) || rasterAt(own, p[a], p[a + 1]) || rasterAt(own, p[b], p[b + 1]) || rasterAt(own, p[c], p[c + 1]))) { owned++; keep.push(m.indices[t], m.indices[t + 1], m.indices[t + 2]); continue; }
        const from = traced ? sourceOfCode(src![t / 3]) : null;
        if (!traced || (from !== null && V2_OWNED_SOURCES.has(from))) {
          dropped++;
          // A triangle across the cell's edge keeps its part outside: the overhang a worker-built neighbour (touch
          // detail, LOD 1, unbaked) leaves to this cell, as the full build drew it (the phone's Overschiestraat teeth).
          for (const piece of outsideRect(p, a / 3, b / 3, c / 3, rect)) { keep.push(n0 + extra.length, n0 + extra.length + 1, n0 + extra.length + 2); extra.push(...piece); }
          continue;
        }
        kept++;
      } else if (traced && (mx < rect[0] || mx >= rect[2] || my < rect[1] || my >= rect[3]) && OVERHANG_SOURCES.has(sourceOfCode(src![t / 3]) as GroundSource)) {
        // A fill past the edge: drawn as its own sunk copy.
        for (let k = 0; k < 3; k++) { const v = m.indices[t + k]; sink.push(n0 + extra.length); extra.push([v, v, v, 1, 0, 0]); }
        keep.push(sink[sink.length - 3], sink[sink.length - 2], sink[sink.length - 1]);
        continue;
      }
      keep.push(m.indices[t], m.indices[t + 1], m.indices[t + 2]);
    }
    if (keep.length) layers[name] = extra.length ? withVertices(m, extra, Uint32Array.from(keep), V2_OVERHANG_SINK_M) : { ...m, indices: Uint32Array.from(keep) };
  }
  // Append the baked layers: one packed mesh per layer over the vertices it uses (float normals, uv = x, y).
  let triangles = 0;
  for (const [name, l] of Object.entries(v2.layers) as [GroundLayer, { indices: Uint32Array }][]) {
    const map = new Map<number, number>(), pos: number[] = [], nor: number[] = [], uv: number[] = [], idx = new Uint32Array(l.indices.length);
    for (let i = 0; i < l.indices.length; i++) {
      const v = l.indices[i]; let n = map.get(v);
      if (n === undefined) { n = pos.length / 3; map.set(v, n); pos.push(v2.positions[3 * v], v2.positions[3 * v + 1], v2.positions[3 * v + 2]); nor.push(v2.normals[3 * v] / 127, v2.normals[3 * v + 1] / 127, v2.normals[3 * v + 2] / 127); uv.push(v2.positions[3 * v], v2.positions[3 * v + 1]); }
      idx[i] = n;
    }
    triangles += idx.length / 3;
    const mesh: PackedMesh = { positions: Float32Array.from(pos), normals: Float32Array.from(nor), uvs: Float32Array.from(uv), indices: idx };
    const prev = layers[name];
    if (prev && prev.positions.length) {
      const off = prev.positions.length / 3, cat = (a: Float32Array, b: Float32Array) => { const o = new Float32Array(a.length + b.length); o.set(a); o.set(b, a.length); return o; };
      const ind = new Uint32Array(prev.indices.length + idx.length); ind.set(prev.indices); for (let i = 0; i < idx.length; i++) ind[prev.indices.length + i] = idx[i] + off;
      // A layer with vertex colours (kerb) pads the baked vertices white.
      const colors = prev.colors ? cat(prev.colors, new Float32Array(pos.length).fill(1)) : undefined;
      layers[name] = { positions: cat(prev.positions, mesh.positions), normals: cat(prev.normals, mesh.normals), uvs: cat(prev.uvs, mesh.uvs), indices: ind, ...(colors ? { colors } : {}) };
    } else layers[name] = name === 'kerb' ? { ...mesh, colors: new Float32Array(pos.length).fill(1) } : mesh;
  }
  const { sources: _sources, ...rest } = built;
  return { cell: { ...rest, layers }, used: true, dropped, kept, triangles, decoded: dec, ...(v2Keep ? { bakedDropped: v2Keep.dropped, own: owned } : {}) };
}

/** A point of a triangle as its corners' vertex indices and weights. */
type Barycentric = [number, number, number, number, number, number];

/** The parts of triangle (a, b, c) outside `rect`, each a triangle of barycentric points (empty when it lies inside). */
export function outsideRect(p: ArrayLike<number>, a: number, b: number, c: number, rect: Rect): Barycentric[][] {
  const xs = [p[3 * a], p[3 * b], p[3 * c]], ys = [p[3 * a + 1], p[3 * b + 1], p[3 * c + 1]];
  if (xs.every(x => x >= rect[0] && x <= rect[2]) && ys.every(y => y >= rect[1] && y <= rect[3])) return [];
  // Four convex regions tile the outside: west, east, and south and north between them.
  const regions: [number, number, number][][] = [
    [[0, -1, -rect[0]]], [[0, 1, rect[2]]],
    [[0, 1, rect[0]], [0, -1, -rect[2]], [1, -1, -rect[1]]], [[0, 1, rect[0]], [0, -1, -rect[2]], [1, 1, rect[3]]],
  ];
  const out: Barycentric[][] = [];
  for (const planes of regions) {
    // Points as weights (wa, wb, wc); clip by sign * coord >= lim.
    let poly: [number, number, number][] = [[1, 0, 0], [0, 1, 0], [0, 0, 1]];
    for (const [axis, sign, lim] of planes) {
      const v = (w: [number, number, number]) => sign * (axis === 0 ? w[0] * xs[0] + w[1] * xs[1] + w[2] * xs[2] : w[0] * ys[0] + w[1] * ys[1] + w[2] * ys[2]) - lim;
      const next: [number, number, number][] = [];
      for (let i = 0; i < poly.length; i++) {
        const P = poly[i], Q = poly[(i + 1) % poly.length], vp = v(P), vq = v(Q);
        if (vp >= 0) next.push(P);
        if ((vp >= 0) !== (vq >= 0)) { const t = vp / (vp - vq); next.push([P[0] + t * (Q[0] - P[0]), P[1] + t * (Q[1] - P[1]), P[2] + t * (Q[2] - P[2])]); }
      }
      poly = next;
      if (poly.length < 3) break;
    }
    for (let i = 1; i + 1 < poly.length; i++) out.push([poly[0], poly[i], poly[i + 1]].map(w => [a, b, c, w[0], w[1], w[2]] as Barycentric) as unknown as Barycentric[]);
  }
  return out;
}

/** The mesh with `extra` vertices appended (attributes interpolated from their corners, z lowered by `sinkM`) and `indices`. */
function withVertices(m: PackedMesh, extra: readonly Barycentric[], indices: Uint32Array, sinkM: number): PackedMesh {
  const grow = (arr: Float32Array, k: number, dz = 0) => {
    const o = new Float32Array(arr.length + extra.length * k); o.set(arr);
    extra.forEach(([a, b, c, wa, wb, wc], i) => { for (let j = 0; j < k; j++) o[arr.length + i * k + j] = wa * arr[a * k + j] + wb * arr[b * k + j] + wc * arr[c * k + j] - (j === 2 ? dz : 0); });
    return o;
  };
  return { positions: grow(m.positions, 3, sinkM), normals: grow(m.normals, 3), uvs: grow(m.uvs, 2), indices, ...(m.colors ? { colors: grow(m.colors, 3) } : {}) };
}
