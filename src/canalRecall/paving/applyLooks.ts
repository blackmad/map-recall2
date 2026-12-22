/**
 * Writes each surface's look into a built ground cell (lane street-realism, 2026-12-22): the bricks of the carriageways
 * and bays keep their layer, the pavements move from the one `paving` layer to running-bond brick (`klinkerRun`) or
 * concrete tiles (`pavingTile`), or to `asphalt` or `gravel` where a footpath has no pieces at all. Runs in the worker after the cell is built, so the ground's own passes and audits see
 * the layers they always saw. A triangle belongs to the surface its centre lies in; a vertex two surfaces share is
 * doubled, so a look never blends over an edge. Pure.
 */
import type { PackedMesh } from '../ownGround/groundCell.js';
import { lookBytes, type SurfaceLook } from './looks.js';

type P2 = readonly [number, number];
export interface LookSurface { h: number; rings: readonly (readonly P2[])[] }
type Layers = Partial<Record<string, PackedMesh>>;

const BIN_M = 20;
/** Which surface with a look a point lies in: ground level first, then the decks. */
export function surfaceFinder(surfaces: readonly LookSurface[], looks: ReadonlyMap<number, SurfaceLook>): (x: number, y: number, hint: number) => number {
  const bins = new Map<string, number[]>(), boxes = new Map<number, readonly number[]>();
  for (let i = 0; i < surfaces.length; i++) {
    const s = surfaces[i], ring = s?.rings[0];
    if (!ring?.length || !looks.has(i)) continue;
    let a = Infinity, b = Infinity, c = -Infinity, d = -Infinity;
    for (const [x, y] of ring) { if (x < a) a = x; if (x > c) c = x; if (y < b) b = y; if (y > d) d = y; }
    boxes.set(i, [a, b, c, d]);
    for (let u = Math.floor(a / BIN_M); u <= Math.floor(c / BIN_M); u++) for (let v = Math.floor(b / BIN_M); v <= Math.floor(d / BIN_M); v++) { const k = `${u},${v}`, l = bins.get(k); if (l) l.push(i); else bins.set(k, [i]); }
  }
  for (const l of bins.values()) l.sort((p, q) => surfaces[p].h - surfaces[q].h);
  const holds = (i: number, x: number, y: number): boolean => {
    const b = boxes.get(i)!;
    if (x < b[0] || x > b[2] || y < b[1] || y > b[3]) return false;
    let odd = false;
    for (const ring of surfaces[i].rings) for (let k = 0, j = ring.length - 1; k < ring.length; j = k++) { const p = ring[k], q = ring[j]; if (p[1] > y !== q[1] > y && x < (q[0] - p[0]) * (y - p[1]) / (q[1] - p[1]) + p[0]) odd = !odd; }
    return odd;
  };
  return (x, y, hint) => {
    if (hint >= 0 && surfaces[hint].h === 0 && holds(hint, x, y)) return hint;
    for (const i of bins.get(`${Math.floor(x / BIN_M)},${Math.floor(y / BIN_M)}`) ?? []) if (holds(i, x, y)) return i;
    return -1;
  };
}

/** Where a look's triangles are drawn, given the layer they were built in; null leaves them as they are. */
export function lookLayer(from: string, look: SurfaceLook): string | null {
  if (look.bond === 'asphalt') return from === 'asphalt' ? null : 'asphalt';
  if (look.bond === 'gravel') return from === 'paving' ? 'gravel' : null;
  // The register says brick where the older survey still says asphalt: the brick is drawn.
  if (from === 'asphalt') return look.bond === 'herringbone' ? 'klinker' : null;
  if (from === 'klinker' || from === 'brick') return look.bond === 'herringbone' ? from : null;
  return from !== 'paving' || look.bond === 'herringbone' ? null : look.bond === 'tile' ? 'pavingTile' : 'klinkerRun';
}

/** The triangles of `m` in `take`, with their own vertices; `look` holds one packed look per triangle taken. */
function gather(m: PackedMesh, take: readonly number[], look: readonly number[] | null): PackedMesh {
  const seen = new Map<number, number>(), from: number[] = [], looks: number[] = [], indices = new Uint32Array(take.length * 3), vertices = m.positions.length / 3;
  for (let t = 0; t < take.length; t++) for (let c = 0; c < 3; c++) {
    const v = m.indices[take[t] * 3 + c], l = look ? look[t] : 0, key = l * vertices + v;
    let at = seen.get(key);
    if (at === undefined) { seen.set(key, at = from.length); from.push(v); looks.push(l); }
    indices[t * 3 + c] = at;
  }
  const pick = (a: Float32Array, n: number) => { const o = new Float32Array(from.length * n); for (let i = 0; i < from.length; i++) for (let k = 0; k < n; k++) o[i * n + k] = a[from[i] * n + k]; return o; };
  const out: PackedMesh = { positions: pick(m.positions, 3), normals: pick(m.normals, 3), uvs: pick(m.uvs, 2), indices, ...(m.colors ? { colors: pick(m.colors, 3) } : {}) };
  if (look) { const b = out.look = new Uint8Array(from.length * 4); for (let i = 0; i < from.length; i++) { const l = looks[i]; b[i * 4] = l / 0x1000000 | 0; b[i * 4 + 1] = (l >>> 16) & 255; b[i * 4 + 2] = (l >>> 8) & 255; b[i * 4 + 3] = l & 255; } }
  return out;
}

function join(a: PackedMesh | undefined, b: PackedMesh): PackedMesh {
  if (!a) return b;
  const cat = (p: Float32Array, q: Float32Array) => { const o = new Float32Array(p.length + q.length); o.set(p); o.set(q, p.length); return o; };
  const n = a.positions.length / 3, indices = new Uint32Array(a.indices.length + b.indices.length);
  indices.set(a.indices); for (let i = 0; i < b.indices.length; i++) indices[a.indices.length + i] = b.indices[i] + n;
  const look = new Uint8Array((n + b.positions.length / 3) * 4);
  if (a.look) look.set(a.look); if (b.look) look.set(b.look, n * 4);
  return { positions: cat(a.positions, b.positions), normals: cat(a.normals, b.normals), uvs: cat(a.uvs, b.uvs), indices, look };
}

/** The layers with the looks written; the same object when there is nothing to write. */
export function applyLooks<L extends Layers>(layers: L, surfaces: readonly LookSurface[], looks: ReadonlyMap<number, SurfaceLook>): L {
  if (!looks.size) return layers;
  const find = surfaceFinder(surfaces, looks), bytes = new Map([...looks].map(([i, l]) => { const [r, g, b, a] = lookBytes(l); return [i, r * 0x1000000 + (g << 16) + (b << 8) + a]; }));
  const out: Layers = { ...layers }, from = ['asphalt', 'klinker', 'brick', 'paving'];
  // Built up again from nothing: asphalt gives to the clinker layer before the clinker's own triangles come.
  for (const layer of from) delete out[layer];
  let hint = -1;
  for (const layer of from) {
    const m = layers[layer];
    if (!m) continue;
    const to = new Map<string, { take: number[]; look: number[] }>(), P = m.positions, I = m.indices;
    for (let t = 0; t < I.length / 3; t++) {
      const a = I[t * 3] * 3, b = I[t * 3 + 1] * 3, c = I[t * 3 + 2] * 3;
      hint = find((P[a] + P[b] + P[c]) / 3, (P[a + 1] + P[b + 1] + P[c + 1]) / 3, hint);
      const look = hint < 0 ? undefined : looks.get(hint), target = (look && lookLayer(layer, look)) || '';
      let d = to.get(target); if (!d) to.set(target, d = { take: [], look: [] });
      d.take.push(t); d.look.push(target ? bytes.get(hint)! : 0);
    }
    if (to.size === 1 && to.has('')) { out[layer] = join(out[layer], m); continue; }
    for (const [target, d] of to) {
      const own = target === '' ? layer : target, looked = own !== 'paving' && own !== 'asphalt' && own !== 'gravel';
      out[own] = join(out[own], gather(m, d.take, looked ? d.look : null));
      if (!looked) delete out[own]!.look;
    }
  }
  return out as L;
}
