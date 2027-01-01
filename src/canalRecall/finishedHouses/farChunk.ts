// A far shell (`coarse:`, the plain houses beyond the detail) as a file for phones: half the size of the same chunk in
// finishedChunk.ts, and every vertex where it was, in the same order.
//
// A shell is walls and roof planes written one after another, so nearly every number was there a few vertices ago: the
// two upper corners of a wall stand on its lower ones, its four corners look alike, the next wall starts where this one
// ends. So each column is written as "the same as so many vertices back" or the difference to the last new value, every
// kind of number in a stream of its own, and gzip does the rest.
//
// Places are whole steps of the 32-bit float a place of that size has (a quarter of a millimetre 2 km from the middle
// of the map), so they come back as the numbers the worker made, but for the last bits near a zero line.
import { Writer } from '../world/cellFormat.js';
import type { Chunk } from '../threeBuildingMesh.js';

const MAGIC = 0x31534346; // "FCS1"
export const FAR_UV_UNIT = 1 / 4096;
/** A height is at most this fine (m): a float's own steps near the ground are far smaller than anything seen. */
export const FAR_HEIGHT_UNIT = 2 ** -14;
const BACK = 7, RECENT = 15;
const COLUMNS = ['xy', 'dx', 'dy', 'z', 'dz', 'u', 'du', 'v', 'dv', 'look', 'layer', 'shade', 'tint', 'accent', 'alpha', 'thin', 'index'] as const;
type Columns<T> = Record<(typeof COLUMNS)[number], T>;
const ARRAYS = new Set(['positions', 'uvs', 'layers', 'tints', 'accents', 'indices', 'thin']);
interface Head { n: number; indices: number; units: number[]; thin: boolean; lengths: number[]; rest: Record<string, unknown> }

/**
 * What a far shell was made from, as marks (houseMark): its houses in the order of the chunk's ranges, then those that drew
 * nothing, and the houses round it. A square of these holds a thousand houses and is on the page before its last border
 * houses are, so unlike a detail chunk it is not compared as a whole: every house the page has must be one the file knows,
 * and what the page does not have yet is left out (`onlyThese`).
 */
export interface FarOrigin { houses: number[]; bare: number[]; neighbours: number[] }

/** The step between 32-bit floats of this size. */
export const floatStep = (size: number): number => 2 ** (Math.floor(Math.log2(Math.max(size, 2 ** -10))) - 23);

/** The chunk as bytes (not gzipped yet), or null for one with arrays this format doesn't know. */
export function packFar(chunk: Chunk & Partial<{ from: FarOrigin }>): Uint8Array | null {
  const n = chunk.vertexCount, { positions, uvs, layers, tints, accents, indices, thin } = chunk;
  if (!n || Object.entries(chunk).some(([k, v]) => ArrayBuffer.isView(v) && !ARRAYS.has(k)) || 'record' in chunk) return null;
  const units = [0, 1, 2].map(a => { let m = 0; for (let i = a; i < n * 3; i += 3) m = Math.max(m, Math.abs(positions[i])); return a === 2 ? Math.max(floatStep(m), FAR_HEIGHT_UNIT) : floatStep(m); });
  const at = [0, 1, 2].map(a => { const c = new Int32Array(n); for (let i = 0; i < n; i++) c[i] = Math.round(positions[i * 3 + a] / units[a]); return c; });
  const uv = [0, 1].map(a => { const c = new Int32Array(n); for (let i = 0; i < n; i++) c[i] = Math.round(uvs[i * 2 + a] / FAR_UV_UNIT); return c; });
  const w = Object.fromEntries(COLUMNS.map(k => [k, new Writer()])) as Columns<Writer>;
  // Corners: one of the last different ones, else the step from the last new one.
  const rx = new Int32Array(RECENT), ry = new Int32Array(RECENT); let held = 0, lx = 0, ly = 0;
  for (let i = 0; i < n; i++) {
    const x = at[0][i], y = at[1][i];
    let k = 0; while (k < held && (rx[k] !== x || ry[k] !== y)) k++;
    if (k === held) { w.xy.byte(0); w.dx.zvar(x - lx); w.dy.zvar(y - ly); lx = x; ly = y; if (held < RECENT) held++; k = held - 1; } else w.xy.byte(k + 1);
    for (; k > 0; k--) { rx[k] = rx[k - 1]; ry[k] = ry[k - 1]; }
    rx[0] = x; ry[0] = y;
  }
  const column = (c: Int32Array, code: Writer, step: Writer): void => {
    let last = 0;
    for (let i = 0; i < n; i++) {
      let b = 1; while (b <= BACK && !(i >= b && c[i - b] === c[i])) b++;
      if (b <= BACK) { code.byte(b); continue; }
      code.byte(0); step.zvar(c[i] - last); last = c[i];
    }
  };
  column(at[2], w.z, w.dz); column(uv[0], w.u, w.du); column(uv[1], w.v, w.dv);
  const alike = (i: number, j: number): boolean => {
    if (layers[i] !== layers[j] || (thin && (thin[i * 2] !== thin[j * 2] || thin[i * 2 + 1] !== thin[j * 2 + 1]))) return false;
    for (let c = 0; c < 4; c++) if (tints[i * 4 + c] !== tints[j * 4 + c] || accents[i * 4 + c] !== accents[j * 4 + c]) return false;
    return true;
  };
  // How it looks: as the vertex before, or as written out, where the two colours are often the last ones.
  let lt = -1, la = -1;
  for (let i = 0; i < n; i++) {
    if (i && alike(i, i - 1)) { w.look.byte(0); continue; }
    const t = tints[i * 4] << 16 | tints[i * 4 + 1] << 8 | tints[i * 4 + 2], a = accents[i * 4] << 16 | accents[i * 4 + 1] << 8 | accents[i * 4 + 2];
    w.look.byte(1 | (t === lt ? 0 : 2) | (a === la ? 0 : 4));
    w.layer.byte(layers[i]); w.shade.byte(tints[i * 4 + 3]); w.alpha.byte(accents[i * 4 + 3]);
    if (thin) { w.thin.byte(thin[i * 2]); w.thin.byte(thin[i * 2 + 1]); }
    if (t !== lt) { w.tint.byte(t >> 16); w.tint.byte(t >> 8 & 255); w.tint.byte(t & 255); lt = t; }
    if (a !== la) { w.accent.byte(a >> 16); w.accent.byte(a >> 8 & 255); w.accent.byte(a & 255); la = a; }
  }
  let prev = 0; for (const i of indices) { w.index.zvar(i - prev); prev = i; }
  const parts = COLUMNS.map(k => w[k].done());
  const head: Head = { n, indices: indices.length, units, thin: !!thin, lengths: parts.map(p => p.length), rest: Object.fromEntries(Object.entries(chunk).filter(([k]) => !ARRAYS.has(k))) };
  const json = new TextEncoder().encode(JSON.stringify(head)), out = new Uint8Array(8 + json.length + parts.reduce((s, p) => s + p.length, 0)), view = new DataView(out.buffer);
  view.setUint32(0, MAGIC, true); view.setUint32(4, json.length, true); out.set(json, 8);
  let to = 8 + json.length; for (const p of parts) { out.set(p, to); to += p.length; }
  return out;
}

/** A file of this kind, and not one of finishedChunk.ts. */
export const isFar = (bytes: Uint8Array): boolean => bytes.length >= 8 && new DataView(bytes.buffer, bytes.byteOffset, 4).getUint32(0, true) === MAGIC;

/** One column, read front to back. Whole 32-bit numbers only, which every engine keeps as such. */
class Column {
  private at = 0;
  constructor(private readonly b: Uint8Array) {}
  byte(): number { if (this.at >= this.b.length) throw new Error('far shell: a column ends early'); return this.b[this.at++]; }
  step(): number {
    let v = 0, shift = 0, b = 0;
    do { b = this.byte(); v |= (b & 127) << shift; shift += 7; } while (b > 127 && shift < 35);
    return v >>> 1 ^ -(v & 1); // 0 1 2 3 -> 0 -1 1 -2
  }
  done(): void { if (this.at !== this.b.length) throw new Error('far shell: a column is too long'); }
}

/** The chunk back; throws on anything that is not one. */
export function readFar(bytes: Uint8Array): Chunk & Partial<{ from: FarOrigin }> {
  if (!isFar(bytes)) throw new Error('not a far shell');
  const length = new DataView(bytes.buffer, bytes.byteOffset, 8).getUint32(4, true), { n, indices: count, units, thin, lengths, rest } = JSON.parse(new TextDecoder().decode(bytes.subarray(8, 8 + length))) as Head;
  let from = 8 + length;
  const r = Object.fromEntries(COLUMNS.map((k, i) => [k, new Column(bytes.subarray(from, from += lengths[i]))])) as Columns<Column>;
  if (from !== bytes.length) throw new Error('far shell: wrong length');
  const positions = new Float32Array(n * 3), uvs = new Float32Array(n * 2), layers = new Uint8Array(n), tints = new Uint8Array(n * 4), accents = new Uint8Array(n * 4), thins = thin ? new Uint8Array(n * 2) : undefined, indices = new Uint32Array(count);
  const rx = new Int32Array(RECENT), ry = new Int32Array(RECENT); let held = 0, lx = 0, ly = 0;
  for (let i = 0; i < n; i++) {
    const c = r.xy.byte(); let k = c - 1, x = 0, y = 0;
    if (c === 0) { lx = x = lx + r.dx.step() | 0; ly = y = ly + r.dy.step() | 0; if (held < RECENT) held++; k = held - 1; }
    else { if (c > held) throw new Error('far shell: no such corner'); x = rx[k]; y = ry[k]; }
    for (; k > 0; k--) { rx[k] = rx[k - 1]; ry[k] = ry[k - 1]; }
    rx[0] = x; ry[0] = y;
    positions[i * 3] = x * units[0]; positions[i * 3 + 1] = y * units[1];
  }
  const column = (out: Float32Array, size: number, place: number, unit: number, code: Column, step: Column): void => {
    let last = 0;
    for (let i = 0; i < n; i++) {
      const b = code.byte();
      if (b) { if (b > i || b > BACK) throw new Error('far shell: no such vertex'); out[i * size + place] = out[(i - b) * size + place]; }
      else { last = last + step.step() | 0; out[i * size + place] = last * unit; }
    }
  };
  column(positions, 3, 2, units[2], r.z, r.dz); column(uvs, 2, 0, FAR_UV_UNIT, r.u, r.du); column(uvs, 2, 1, FAR_UV_UNIT, r.v, r.dv);
  let layer = 0, shade = 0, alpha = 0, size = 0, owner = 0, t0 = 0, t1 = 0, t2 = 0, a0 = 0, a1 = 0, a2 = 0;
  for (let i = 0; i < n; i++) {
    const look = r.look.byte();
    if (look) {
      layer = r.layer.byte(); shade = r.shade.byte(); alpha = r.alpha.byte();
      if (thin) { size = r.thin.byte(); owner = r.thin.byte(); }
      if (look & 2) { t0 = r.tint.byte(); t1 = r.tint.byte(); t2 = r.tint.byte(); }
      if (look & 4) { a0 = r.accent.byte(); a1 = r.accent.byte(); a2 = r.accent.byte(); }
    }
    layers[i] = layer;
    tints[i * 4] = t0; tints[i * 4 + 1] = t1; tints[i * 4 + 2] = t2; tints[i * 4 + 3] = shade;
    accents[i * 4] = a0; accents[i * 4 + 1] = a1; accents[i * 4 + 2] = a2; accents[i * 4 + 3] = alpha;
    if (thins) { thins[i * 2] = size; thins[i * 2 + 1] = owner; }
  }
  let prev = 0;
  for (let i = 0; i < count; i++) { prev = prev + r.index.step() | 0; if (prev < 0 || prev >= n) throw new Error('far shell: no such vertex'); indices[i] = prev; }
  for (const k of COLUMNS) r[k].done();
  return { ...rest, positions, uvs, layers, tints, accents, indices, ...(thins ? { thin: thins } : {}) } as unknown as Chunk;
}

/** The chunk with only the houses marked in `here`; null when one of those is not in it, so was changed since or never built. */
export function onlyThese(chunk: Chunk, from: FarOrigin, here: readonly number[]): Chunk | null {
  const known = new Set(from.houses), bare = new Set(from.bare), wanted = new Set(here);
  for (const mark of wanted) if (!known.has(mark) && !bare.has(mark)) return null;
  if (from.houses.every(mark => wanted.has(mark))) return chunk;
  const n = chunk.vertexCount, place = new Int32Array(n).fill(-1), ranges: Chunk['ranges'] = [], marks = new Map([...new Set(chunk.ranges.map(r => r.id))].map((id, i) => [id, from.houses[i]]));
  let kept = 0;
  for (const r of chunk.ranges) {
    if (!wanted.has(marks.get(r.id)!)) continue;
    ranges.push({ ...r, start: kept });
    for (let i = r.start; i < r.start + r.count; i++) place[i] = kept++;
  }
  const pick = <T extends Float32Array | Uint8Array>(a: T, size: number): T => {
    const out = new (a.constructor as new (n: number) => T)(kept * size);
    for (let i = 0; i < n; i++) if (place[i] >= 0) for (let c = 0; c < size; c++) out[place[i] * size + c] = a[i * size + c];
    return out;
  };
  const indices = new Uint32Array(chunk.indices.length); let m = 0;
  for (let t = 0; t < chunk.indices.length; t += 3) {
    const a = place[chunk.indices[t]], b = place[chunk.indices[t + 1]], c = place[chunk.indices[t + 2]];
    if (a >= 0 && b >= 0 && c >= 0) { indices[m++] = a; indices[m++] = b; indices[m++] = c; }
  }
  return { ...chunk, vertexCount: kept, ranges, positions: pick(chunk.positions, 3), uvs: pick(chunk.uvs, 2), layers: pick(chunk.layers, 1), tints: pick(chunk.tints, 4), accents: pick(chunk.accents, 4), ...(chunk.thin ? { thin: pick(chunk.thin, 2) } : {}), indices: indices.slice(0, m) };
}
