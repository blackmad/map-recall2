/**
 * A finished ground cell on disk (`?finishedGround=1`, a trial, off by default): what a worker sends the page after
 * minutes of clipping, seams and looks, packed small enough to fetch instead of compute.
 *
 * Size is the whole point, so the file holds no vertex the triangles can tell by themselves:
 *   points     each place once, x and y on the world's 1/256 m grid, z in millimetres, so welded edges stay welded;
 *              Only the miss against a guess is stored: the far corner of the parallelogram on the edge shared with
 *              an earlier triangle, else the nearest known corner;
 *   triangles  over those points. A layer with colours or looks keeps the builder's order (a later coplanar triangle
 *              still draws over an earlier one); in a plain layer the order cannot be seen, so the smallest is taken;
 *   corners    one byte each: the normal is the triangle's own, or the last one read at this point, or a new one (as it differs from the triangle's own); colour
 *              and paving look likewise. Most of the ground is flat-shaded, so most normals cost nothing.
 * The vertices are put together again on reading, equal ones shared. Pure: the meshopt codec is handed in.
 */
import type { BuiltCell, GroundLayer, GroundMask } from './groundCell.js';
import type { CompactMesh } from './compactMesh.js';

export const FINISHED_VERSION = 2;
const MAGIC = 0x4c454346; // 'FCEL'
/** Heights are whole millimetres. */
const Z_PER_M = 1000;
/** x, y steps a metre, counted from the world's origin so two cells name a shared place alike. 256 is the grid the repair pass (groundWhole) already stands on, so its corners are kept exactly; other cells may ask for finer. */
export const GRID_XY = 256;
/** A stored normal may be this many 127ths off the built one on an axis before it is written out. */
const NORMAL_SLACK = 3;

export interface FinishedEncoder {
  encodeIndexBuffer(source: Uint8Array, count: number, size: number): Uint8Array;
  /** Puts the triangles of `indices` in a better order in place and renumbers their points; the first answer maps old numbers to new. */
  reorderMesh(indices: Uint32Array, triangles: boolean, optsize: boolean): [Uint32Array, number];
}
export interface FinishedDecoder {
  decodeIndexBuffer(target: Uint8Array, count: number, size: number, source: Uint8Array): void;
}

/** How long parts of the build took: left out of the file, so equal ground is an equal file and keeps its name. */
const untimed = (key: string, value: unknown): unknown => (key === 'ms' || key === 'buildMs' ? 0 : key === 'phases' ? {} : value);
export const finishedJson = (facts: unknown): string => JSON.stringify(facts, untimed);

interface LayerHead { name: string; points: number; triangles: number; normals: number; colours: number; palette: number; looks: number; lookSize: number; uv: boolean; bytes: number[] }
interface Head { v: number; sign: string; perM: number; cell: Omit<BuiltCell, 'layers' | 'mask' | 'tiles' | 'sources'>; mask: Omit<GroundMask, 'texels'> & { bytes: number } | null; layers: LayerHead[] }

// A corner's byte: two bits each for the normal, the colour and the look; N_LAST is a bit of its own, the last normal read anywhere.
const N_FACE = 0, N_BACK = 1, N_POINT = 2, N_NEW = 3, N_LAST = 64;
const A_LAST = 0, A_POINT = 1, A_NEW = 2;

const copyOf = (a: Uint8Array): ArrayBuffer => new Uint8Array(a).buffer;
const bytesOf = (a: ArrayBufferView): Uint8Array => new Uint8Array(a.buffer, a.byteOffset, a.byteLength);

/** The triangle's own unit normal in 127ths, from the stored points; false when it has no area. */
function faceNormal(p: Int32Array, perM: number, a: number, b: number, c: number, out: Int32Array): boolean {
  const flat = Z_PER_M / perM;
  const ux = (p[b * 3] - p[a * 3]) * flat, uy = (p[b * 3 + 1] - p[a * 3 + 1]) * flat, uz = p[b * 3 + 2] - p[a * 3 + 2];
  const vx = (p[c * 3] - p[a * 3]) * flat, vy = (p[c * 3 + 1] - p[a * 3 + 1]) * flat, vz = p[c * 3 + 2] - p[a * 3 + 2];
  const x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx, l = Math.sqrt(x * x + y * y + z * z);
  if (!(l > 0)) { out[0] = out[1] = out[2] = 0; return false; }
  out[0] = Math.round(x / l * 127); out[1] = Math.round(y / l * 127); out[2] = Math.round(z / l * 127);
  return true;
}

/** The third part of a unit normal in 127ths, from the first two (its size; the file holds what is left over). */
const thirdOf = (x: number, y: number): number => Math.round(Math.sqrt(Math.max(0, 127 * 127 - x * x - y * y)));

/** The third corner of the last triangle seen on each edge (open addressing: a Map of 400,000 edges is slow to read). */
class Edges {
  private readonly mask: number; private readonly lo: Int32Array; private readonly hi: Int32Array; private readonly far: Int32Array;
  constructor(edges: number) { let n = 16; while (n < edges * 2) n *= 2; this.mask = n - 1; this.lo = new Int32Array(n).fill(-1); this.hi = new Int32Array(n); this.far = new Int32Array(n); }
  private slot(lo: number, hi: number): number {
    let i = (Math.imul(lo, 0x9e3779b1) ^ Math.imul(hi, 0x85ebca6b)) >>> 7 & this.mask;
    while (this.lo[i] >= 0 && !(this.lo[i] === lo && this.hi[i] === hi)) i = i + 1 & this.mask;
    return i;
  }
  set(a: number, b: number, far: number): void { const lo = Math.min(a, b), hi = Math.max(a, b), i = this.slot(lo, hi); this.lo[i] = lo; this.hi[i] = hi; this.far[i] = far; }
  get(a: number, b: number): number { const i = this.slot(Math.min(a, b), Math.max(a, b)); return this.lo[i] < 0 ? -1 : this.far[i]; }
}

/** Bytes of a stored miss per axis: 24 bits hold 32 km on the finest grid in use. */
const LANES = 3;
const signed = (v: number): number => (v & 1 ? -(v >>> 1) - 1 : v >>> 1), folded = (d: number): number => (d < 0 ? -d * 2 - 1 : d * 2);
/** Steps a metre of a stored uv (rails and their ballast: metres along the line). */
const UV_PER_M = 1000, UV_LANES = 4;
/** Steeper than this the plane of a triangle says nothing useful about the ground beside it. */
const PLANE_STEEP = 1;
/** Fills `plane` with the slopes of the triangle over three points (height per step of x and of y); false: too steep, or no area. */
function planeOf(xyz: Int32Array, perM: number, a: number, b: number, c: number, plane: Float64Array): boolean {
  const ux = xyz[b * 3] - xyz[a * 3], uy = xyz[b * 3 + 1] - xyz[a * 3 + 1], uz = xyz[b * 3 + 2] - xyz[a * 3 + 2], vx = xyz[c * 3] - xyz[a * 3], vy = xyz[c * 3 + 1] - xyz[a * 3 + 1], vz = xyz[c * 3 + 2] - xyz[a * 3 + 2], det = ux * vy - uy * vx;
  if (det === 0) return false;
  plane[0] = (uz * vy - uy * vz) / det; plane[1] = (ux * vz - uz * vx) / det;
  return Math.max(Math.abs(plane[0]), Math.abs(plane[1])) * perM < PLANE_STEEP * Z_PER_M;
}
/**
 * Walks the triangles and visits every point once, in number order, with where it is guessed to be from the points
 * before it. `visit` writes the miss (packing) or the point itself (reading), so both sides guess from the same values.
 * x and y are settled first; the height is then guessed on the plane of the triangle over the shared edge: two pieces of
 * one surface, cut anywhere, lie on one plane.
 */
function eachPoint(tri: Uint32Array, points: number, xyz: Int32Array, perM: number, visit: (p: number, axis: number, guess: number) => void): void {
  const edges = new Edges(Math.ceil(tri.length / 2) + points), plane = new Float64Array(2);
  let known = 0;
  for (let t = 0; t < tri.length; t += 3) {
    const a = tri[t], b = tri[t + 1], c = tri[t + 2];
    while (known < points) {
      const p = known === a || known === b || known === c ? known++ : -1;
      if (p < 0) break;
      const q = p === a ? b : p === b ? c : a, r = p === a ? c : p === b ? a : b;
      const far = q < p && r < p ? edges.get(q, r) : -1, near = q < p && r < p ? Math.max(q, r) : q < p ? q : r < p ? r : p - 1;
      const X = p * 3, Q = q * 3, R = r * 3, F = far * 3, N = near * 3;
      for (let k = 0; k < 2; k++) visit(p, k, far >= 0 ? xyz[Q + k] + xyz[R + k] - xyz[F + k] : near >= 0 ? xyz[N + k] : 0);
      if (far >= 0 && planeOf(xyz, perM, q, r, far, plane)) visit(p, 2, Math.round(xyz[Q + 2] + (xyz[X] - xyz[Q]) * plane[0] + (xyz[X + 1] - xyz[Q + 1]) * plane[1]));
      else visit(p, 2, far >= 0 ? xyz[Q + 2] + xyz[R + 2] - xyz[F + 2] : near >= 0 ? xyz[N + 2] : 0);
    }
    edges.set(a, b, c); edges.set(b, c, a); edges.set(c, a, b);
  }
}

function packPoints(tri: Uint32Array, points: number, xyz: Int32Array, perM: number): Uint8Array {
  const out = new Uint8Array(points * 3 * LANES);
  eachPoint(tri, points, xyz, perM, (p, k, guess) => {
    const v = folded(xyz[p * 3 + k] - guess);
    if (v >= 1 << 24) throw new Error('finished cell: a point too far from its neighbours');
    for (let l = 0; l < LANES; l++) out[(k * LANES + l) * points + p] = v >>> 8 * l;
  });
  return out;
}

function readPoints(tri: Uint32Array, points: number, perM: number, from: Uint8Array): Int32Array {
  const xyz = new Int32Array(points * 3);
  eachPoint(tri, points, xyz, perM, (p, k, guess) => { const o = k * LANES * points + p; xyz[p * 3 + k] = guess + signed(from[o] | from[o + points] << 8 | from[o + 2 * points] << 16); });
  return xyz;
}

/** Texture places in whole steps, each as its miss against the one last seen at that point, else against the corner before it. `visit` answers the place itself. */
function eachUv(tri: Uint32Array, points: number, visit: (c: number, axis: number, guess: number) => number): void {
  const at = new Int32Array(points * 2), known = new Uint8Array(points), last = [0, 0];
  for (let c = 0; c < tri.length; c++) {
    const p = tri[c];
    for (let k = 0; k < 2; k++) at[p * 2 + k] = last[k] = visit(c, k, known[p] ? at[p * 2 + k] : last[k]);
    known[p] = 1;
  }
}

function packUvs(tri: Uint32Array, points: number, uv: Int32Array): Uint8Array {
  const n = tri.length, out = new Uint8Array(n * 2 * UV_LANES);
  eachUv(tri, points, (c, k, guess) => {
    const v = folded(uv[c * 2 + k] - guess);
    if (v >= 2 ** 32) throw new Error('finished cell: a texture place too far from its neighbours');
    for (let l = 0; l < UV_LANES; l++) out[(k * UV_LANES + l) * n + c] = v >>> 8 * l;
    return uv[c * 2 + k];
  });
  return out;
}

function readUvs(tri: Uint32Array, points: number, from: Uint8Array): Int32Array {
  const n = tri.length, uv = new Int32Array(n * 2);
  eachUv(tri, points, (c, k, guess) => { const o = k * UV_LANES * n + c; return uv[c * 2 + k] = guess + signed(from[o] | from[o + n] << 8 | from[o + 2 * n] << 16 | from[o + 3 * n] << 24); });
  return uv;
}

class Bytes {
  private a = new Uint8Array(1024); length = 0;
  push(v: number): void { if (this.length === this.a.length) { const b = new Uint8Array(this.a.length * 2); b.set(this.a); this.a = b; } this.a[this.length++] = v; }
  done(): Uint8Array { return this.a.slice(0, this.length); }
}

/** The triangles (vertex numbers) in the codec's own order; ones over the same three points keep their order. */
function reordered(corners: readonly number[], pointOf: Uint32Array, enc: FinishedEncoder): number[] {
  const tri = Uint32Array.from(corners, v => pointOf[v]), key = (t: number): string => [tri[t], tri[t + 1], tri[t + 2]].sort((a, b) => a - b).join(), waiting = new Map<string, number[]>();
  for (let t = 0; t < tri.length; t += 3) { const k = key(t), l = waiting.get(k); if (l) l.push(t); else waiting.set(k, [t]); }
  // reorderMesh renumbers the points too; its map (old to new) leads back.
  const back = new Uint32Array(pointOf.length), [remap] = enc.reorderMesh(tri, true, false);
  for (let i = 0; i < remap.length; i++) if (remap[i] !== 0xffffffff) back[remap[i]] = i;
  for (let i = 0; i < tri.length; i++) tri[i] = back[tri[i]];
  const out: number[] = [];
  for (let t = 0; t < tri.length; t += 3) { const from = waiting.get(key(t))!.shift()!; out.push(corners[from], corners[from + 1], corners[from + 2]); }
  return out;
}

function packLayer(name: string, m: CompactMesh, rect: BuiltCell['rect'], perM: number, enc: FinishedEncoder, dec: FinishedDecoder): { head: LayerHead; parts: Uint8Array[] } | null {
  const x0 = Math.round(rect[0] * perM), y0 = Math.round(rect[1] * perM);
  const n = m.positions.length / 3, at = new Map<string, number>(), pointOf = new Uint32Array(n), found: number[] = [];
  for (let i = 0; i < n; i++) {
    const x = Math.round(m.positions[i * 3] * perM) - x0, y = Math.round(m.positions[i * 3 + 1] * perM) - y0, z = Math.round(m.positions[i * 3 + 2] * Z_PER_M);
    const key = `${x},${y},${z}`;
    let p = at.get(key);
    if (p === undefined) { at.set(key, p = at.size); found.push(x, y, z); }
    pointOf[i] = p;
  }
  // Points in the order the triangles first use them: close in the file is close on the ground, which is what packs well.
  const order = new Int32Array(at.size).fill(-1);
  let corners: number[] = [], points = 0;
  for (let t = 0; t < m.indices.length; t += 3) {
    const a = m.indices[t], b = m.indices[t + 1], c = m.indices[t + 2];
    // Under a grid step wide: no picture of it exists.
    if (pointOf[a] !== pointOf[b] && pointOf[b] !== pointOf[c] && pointOf[a] !== pointOf[c]) corners.push(a, b, c);
  }
  if (!corners.length) return null;
  if (!m.colors && !m.look) corners = reordered(corners, pointOf, enc);
  for (const v of corners) if (order[pointOf[v]] < 0) order[pointOf[v]] = points++;
  const xyz = new Int32Array(points * 3);
  for (let i = 0; i < order.length; i++) if (order[i] >= 0) for (let k = 0; k < 3; k++) xyz[order[i] * 3 + k] = found[i * 3 + k];
  const tri = Uint32Array.from(corners, v => order[pointOf[v]]);
  const triBytes = enc.encodeIndexBuffer(bytesOf(tri), tri.length, 4);
  // The codec may start a triangle at another corner: the corner bytes follow what the reader will see.
  const read = new Uint32Array(tri.length);
  dec.decodeIndexBuffer(bytesOf(read), read.length, 4, triBytes);
  const lookSize = m.look ? m.look.length / n : 0, flags = new Uint8Array(tri.length), face = new Int32Array(3);
  const nx = new Bytes(), ny = new Bytes(), nz = new Bytes(), palette: number[] = [], inPalette = new Map<string, number>(), colours: number[] = [], looks = new Bytes();
  const pointNormal = new Int32Array(points * 3), hasNormal = new Uint8Array(points), pointColour = new Int32Array(points).fill(-1), pointLook = new Map<number, string>();
  const uv = m.uvs ? new Int32Array(tri.length * 2) : null;
  let lastColour = -1, lastLook = '';
  const lastNormal = [0, 0, 0], near = (a: ArrayLike<number>, o: number, x: number, y: number, z: number): boolean => Math.max(Math.abs(x - a[o]), Math.abs(y - a[o + 1]), Math.abs(z - a[o + 2])) <= NORMAL_SLACK;
  for (let t = 0; t < tri.length; t += 3) {
    let turn = 0;
    while (turn < 3 && !(read[t] === tri[t + turn] && read[t + 1] === tri[t + (turn + 1) % 3])) turn++;
    if (turn === 3) throw new Error(`finished cell: ${name} triangle ${t / 3} changed in the codec`);
    const flat = faceNormal(xyz, perM, read[t], read[t + 1], read[t + 2], face);
    for (let c = 0; c < 3; c++) {
      const v = corners[t + (turn + c) % 3], p = read[t + c], x = m.normals[v * 3], y = m.normals[v * 3 + 1], z = m.normals[v * 3 + 2];
      const off = (s: number) => Math.max(Math.abs(x - s * face[0]), Math.abs(y - s * face[1]), Math.abs(z - s * face[2]));
      let f: number;
      if (flat && off(1) <= NORMAL_SLACK) f = N_FACE;
      else if (flat && off(-1) <= NORMAL_SLACK) f = N_BACK;
      else if (hasNormal[p] && near(pointNormal, p * 3, x, y, z)) f = N_POINT;
      else if (near(lastNormal, 0, x, y, z)) f = N_LAST;
      else { f = N_NEW; hasNormal[p] = 1; pointNormal[p * 3] = lastNormal[0] = x; pointNormal[p * 3 + 1] = lastNormal[1] = y; pointNormal[p * 3 + 2] = lastNormal[2] = z; nx.push(x - face[0] & 255); ny.push(y - face[1] & 255); const third = thirdOf(x, y); nz.push(z < 0 ? (-z - third << 1 | 1) & 255 : (z - third << 1) & 255); }
      if (m.colors) {
        const key = `${m.colors[v * 3]},${m.colors[v * 3 + 1]},${m.colors[v * 3 + 2]}`;
        let i = inPalette.get(key);
        if (i === undefined) { inPalette.set(key, i = inPalette.size); palette.push(m.colors[v * 3], m.colors[v * 3 + 1], m.colors[v * 3 + 2]); }
        if (i === lastColour) f |= A_LAST << 2; else if (i === pointColour[p]) f |= A_POINT << 2; else { f |= A_NEW << 2; colours.push(i); }
        lastColour = pointColour[p] = i;
      }
      if (m.look) {
        const l = m.look.subarray(v * lookSize, (v + 1) * lookSize), key = l.join();
        if (key === lastLook) f |= A_LAST << 4; else if (key === pointLook.get(p)) f |= A_POINT << 4; else { f |= A_NEW << 4; for (const b of l) looks.push(b); }
        lastLook = key; pointLook.set(p, key);
      }
      if (uv) { for (let k = 0; k < 2; k++) uv[(t + c) * 2 + k] = Math.round(m.uvs![v * 2 + k] * UV_PER_M); }
      flags[t + c] = f;
    }
  }
  const colourBytes = palette.length > 65536 * 3 ? null : Uint16Array.from(colours);
  if (!colourBytes) throw new Error(`finished cell: ${name} has over 65,536 colours`);
  const parts = [packPoints(read, points, xyz, perM), triBytes, flags, nx.done(), ny.done(), nz.done(), bytesOf(Uint16Array.from(palette)), bytesOf(colourBytes), looks.done(), uv ? packUvs(read, points, uv) : new Uint8Array(0)];
  return { head: { name, points, triangles: tri.length / 3, normals: nx.length, colours: colours.length, palette: palette.length / 3, looks: looks.length, lookSize, uv: !!uv, bytes: parts.map(p => p.length) }, parts };
}

/** Pack a compact cell (compactMesh.ts, looks applied). `sign` names what it was built from: the reader refuses another. */
export function packFinishedCell(cell: BuiltCell, sign: string, enc: FinishedEncoder, dec: FinishedDecoder, perM = GRID_XY): Uint8Array {
  const { layers, mask, tiles: _tiles, sources: _sources, ...rest } = cell, heads: LayerHead[] = [], parts: Uint8Array[] = [];
  for (const [name, m] of Object.entries(layers) as unknown as [string, CompactMesh | undefined][]) {
    const packed = m && packLayer(name, m, cell.rect, perM, enc, dec);
    if (packed) { heads.push(packed.head); parts.push(...packed.parts); }
  }
  let maskHead: Head['mask'] = null;
  if (mask) { const { texels, ...m } = mask; const b = bytesOf(texels); maskHead = { ...m, bytes: b.length }; parts.push(b); }
  const head: Head = { v: FINISHED_VERSION, sign, perM, cell: rest, mask: maskHead, layers: heads }, json = new TextEncoder().encode(finishedJson(head));
  const out = new Uint8Array(8 + json.length + parts.reduce((a, p) => a + p.length, 0)), view = new DataView(out.buffer);
  view.setUint32(0, MAGIC, true); view.setUint32(4, json.length, true); out.set(json, 8);
  let o = 8 + json.length;
  for (const p of parts) { out.set(p, o); o += p.length; }
  return out;
}

function readLayer(h: LayerHead, part: (i: number) => Uint8Array, rect: BuiltCell['rect'], perM: number, dec: FinishedDecoder): CompactMesh {
  const count = h.triangles * 3, tri = new Uint32Array(count), face = new Int32Array(3);
  dec.decodeIndexBuffer(bytesOf(tri), count, 4, part(1));
  const xyz = readPoints(tri, h.points, perM, part(0));
  const flags = part(2), nx = part(3), ny = part(4), nz = part(5), palette = new Uint16Array(copyOf(part(6))), colours = new Uint16Array(copyOf(part(7))), looks = part(8), uv = h.uv ? readUvs(tri, h.points, part(9)) : null;
  // One vertex per different corner at a point: `first` and `next` chain a point's vertices.
  const first = new Int32Array(h.points).fill(-1), next = new Int32Array(count), vPoint = new Uint32Array(count), vNormal = new Int32Array(count), vColour = new Int32Array(count), vLook = new Int32Array(count), vCorner = uv ? new Uint32Array(count) : null;
  const pointNormal = new Int32Array(h.points), pointColour = new Int32Array(h.points), pointLook = new Int32Array(h.points);
  let vertices = 0, ni = 0, ci = 0, li = -1, lastColour = 0, lastLook = 0, lastNormal = 0;
  for (let t = 0; t < count; t += 3) {
    faceNormal(xyz, perM, tri[t], tri[t + 1], tri[t + 2], face);
    const up = (face[0] & 255) << 16 | (face[1] & 255) << 8 | face[2] & 255, down = (-face[0] & 255) << 16 | (-face[1] & 255) << 8 | -face[2] & 255;
    for (let c = t; c < t + 3; c++) {
      const p = tri[c], f = flags[c], nf = f & (3 | N_LAST);
      let normal: number;
      if (nf === N_FACE) normal = up; else if (nf === N_BACK) normal = down; else if (nf === N_POINT) normal = pointNormal[p]; else if (nf === N_LAST) normal = lastNormal;
      else {
        const x = nx[ni] + face[0] << 24 >> 24, y = ny[ni] + face[1] << 24 >> 24, r = nz[ni++] << 24 >> 24, z = thirdOf(x, y) + (r >> 1);
        normal = lastNormal = pointNormal[p] = (x & 255) << 16 | (y & 255) << 8 | (r & 1 ? -z : z) & 255;
      }
      if (h.palette) { const k = f >> 2 & 3; if (k === A_POINT) lastColour = pointColour[p]; else if (k === A_NEW) lastColour = colours[ci++]; pointColour[p] = lastColour; }
      if (h.lookSize) { const k = f >> 4 & 3; if (k === A_POINT) lastLook = pointLook[p]; else if (k === A_NEW) lastLook = ++li; pointLook[p] = lastLook; }
      let v = first[p];
      while (v >= 0 && !(vNormal[v] === normal && vColour[v] === lastColour && vLook[v] === lastLook && (!uv || uv[vCorner![v] * 2] === uv[c * 2] && uv[vCorner![v] * 2 + 1] === uv[c * 2 + 1]))) v = next[v];
      if (v < 0) { v = vertices++; next[v] = first[p]; first[p] = v; vPoint[v] = p; vNormal[v] = normal; vColour[v] = lastColour; vLook[v] = lastLook; if (vCorner) vCorner[v] = c; }
      tri[c] = v;
    }
  }
  const out: CompactMesh = { positions: new Float32Array(vertices * 3), normals: new Int8Array(vertices * 3), indices: vertices <= 65536 ? Uint16Array.from(tri) : tri };
  const x0 = Math.round(rect[0] * perM), y0 = Math.round(rect[1] * perM);
  for (let v = 0; v < vertices; v++) {
    const p = vPoint[v] * 3, n = vNormal[v];
    out.positions[v * 3] = (x0 + xyz[p]) / perM; out.positions[v * 3 + 1] = (y0 + xyz[p + 1]) / perM; out.positions[v * 3 + 2] = xyz[p + 2] / Z_PER_M;
    out.normals[v * 3] = n >> 16; out.normals[v * 3 + 1] = n >> 8; out.normals[v * 3 + 2] = n;
  }
  if (h.palette) { out.colors = new Uint16Array(vertices * 3); for (let v = 0; v < vertices; v++) for (let k = 0; k < 3; k++) out.colors[v * 3 + k] = palette[vColour[v] * 3 + k]; }
  if (h.lookSize) { out.look = new Uint8Array(vertices * h.lookSize); for (let v = 0; v < vertices; v++) for (let k = 0; k < h.lookSize; k++) out.look[v * h.lookSize + k] = looks[vLook[v] * h.lookSize + k]; }
  if (uv) { out.uvs = new Float32Array(vertices * 2); for (let v = 0; v < vertices; v++) { out.uvs[v * 2] = uv[vCorner![v] * 2] / UV_PER_M; out.uvs[v * 2 + 1] = uv[vCorner![v] * 2 + 1] / UV_PER_M; } }
  return out;
}

/** Read a finished cell; throws when it is not one, is another version, or was built from something else than `sign`. */
export function readFinishedCell(file: Uint8Array, sign: string, dec: FinishedDecoder): BuiltCell {
  const view = new DataView(file.buffer, file.byteOffset, file.byteLength);
  if (file.length < 8 || view.getUint32(0, true) !== MAGIC) throw new Error('not a finished cell');
  const size = view.getUint32(4, true), head = JSON.parse(new TextDecoder().decode(file.subarray(8, 8 + size))) as Head;
  if (head.v !== FINISHED_VERSION) throw new Error(`finished cell version ${head.v}`);
  if (head.sign !== sign) throw new Error('finished cell built from other data or settings');
  let o = 8 + size;
  const layers: Record<string, CompactMesh> = {};
  for (const h of head.layers) {
    const starts = h.bytes.map(b => { const s = o; o += b; return s; });
    layers[h.name] = readLayer(h, i => file.subarray(starts[i], starts[i] + h.bytes[i]), head.cell.rect, head.perM, dec);
  }
  let mask: GroundMask | null = null;
  if (head.mask) { const { bytes, ...m } = head.mask; mask = { ...m, texels: new Uint8Array(copyOf(file.subarray(o, o + bytes))) } as GroundMask; }
  return { ...head.cell, layers: layers as unknown as Partial<Record<GroundLayer, never>>, mask };
}
