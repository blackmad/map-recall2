/**
 * Writes each surface's look into a built ground cell (lane street-realism, 2026-12-22): the bricks of the carriageways
 * and bays keep their layer, the pavements move from the one `paving` layer to running-bond brick (`klinkerRun`) or
 * concrete tiles (`pavingTile`), or to `asphalt` or `gravel` where a footpath has no pieces at all; a cycle path
 * leaves the red `cycle` layer when it is grey asphalt, tiles or brick. Runs in the worker after the cell is built, so the ground's own passes and audits see
 * the layers they always saw. A triangle belongs to the surface its centre lies in; a vertex two surfaces share is
 * doubled, so a look never blends over an edge. Pure.
 */
import type { PackedMesh } from '../ownGround/groundCell.js';
import { lookBytes, type SurfaceLook } from './looks.js';

type P2 = readonly [number, number];
export interface LookSurface { h: number; /** The survey's class; without one no cycle path is told apart. */ c?: string; rings: readonly (readonly P2[])[] }
type Layers = Partial<Record<string, PackedMesh>>;

const BIN_M = 20;
const BESIDE: readonly P2[] = [[0, 0], ...[0.4, 0.9].flatMap(r => [0, 1, 2, 3, 4, 5, 6, 7].map((k): P2 => [r * Math.cos(k * Math.PI / 4), r * Math.sin(k * Math.PI / 4)]))];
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
export function lookLayer(from: string, look: SurfaceLook, cls: string | null = null): string | null {
  // The road cells may already draw a grey cycle path as asphalt; grey in the register is asphalt or tiles, and the look knows which.
  if (from === 'asphalt' && cls === 'cycle' && look.bond === 'tile') return 'pavingTile';
  if (look.bond === 'asphalt') return from === 'asphalt' ? null : 'asphalt';
  // Setts and slabs are what they are, whatever the survey calls the surface.
  if (look.bond === 'sett') return 'pavingSett';
  if (look.bond === 'slab') return 'pavingSlab';
  if (look.bond === 'pentagon') return 'pavingPentagon';
  if (look.bond === 'gravel') return from === 'paving' ? 'gravel' : null;
  // A cycle path is red until the register or the photo says otherwise.
  if (from === 'cycle') return look.bond === 'herringbone' ? 'klinker' : look.bond === 'tile' ? 'pavingTile' : null;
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

/** The tones the shadow at a kerb's foot runs out into, per layer, over the kerb's own (roadSurfaces.ts kerbShadowEnds), and that kerb tone (0..255). */
export interface KerbEnds { ends: Partial<Record<string, readonly number[]>>; kerb: readonly number[] }
/** The kerb shadows end in the look of the surface they lie on, not in the plain tone of the layer it was built in. */
function kerbLooks(m: PackedMesh, k: KerbEnds, find: (layer: string, x: number, y: number, z: number, hint: number) => number, looks: ReadonlyMap<number, SurfaceLook>, clsOf: (surface: number) => string | null): PackedMesh {
  const C = m.colors, P = m.positions, ends = Object.entries(k.ends).filter(([l]) => l !== 'paving').map(([l, t]) => [l, Float32Array.from(t!)] as const), hints = new Map<string, number>();
  if (!C) return m;
  let out: Float32Array | null = null;
  for (let i = 0; i < C.length; i += 3) {
    const layer = ends.find(([, t]) => t[0] === C[i] && t[1] === C[i + 1] && t[2] === C[i + 2])?.[0];
    if (!layer) continue;
    const s = find(layer, P[i], P[i + 1], P[i + 2], hints.get(layer) ?? -1), look = s < 0 ? undefined : looks.get(s), to = look && lookLayer(layer, look, clsOf(s));
    hints.set(layer, s);
    if (!look || !to) continue;
    const tone = look.bond === 'asphalt' || look.bond === 'gravel' ? k.ends[look.bond] : look.rgb.map((v, c) => Math.min(1, v / Math.max(1, k.kerb[c])));
    if (tone) (out ??= C.slice()).set(tone, i);
  }
  return out ? { ...m, colors: out } : m;
}

/** The layers whose triangles are streets, paths or the land under them. */
const GROUNDED = ['land', 'asphalt', 'klinker', 'brick', 'cycle', 'paving'], DECKS = ['deckTop', 'deckBody'];
/** Two streets at one spot are this far apart in height when one crosses over the other. */
const STOREY_M = 1.5;
/** The squares streets are looked up by, metres. */
const CROSS_M = 2;
/**
 * Whether a point of a street lies over another one (1), under one (-1), or alone there (0). Read off the triangles, and
 * only near a deck's: the survey's outlines know who crosses whom, not which of the two a triangle belongs to. Without it the
 * Haarlemmer Houttuinen's bridge took the pale bricks of the parking bays below it (52.3825, 4.8892). `at`: only there it matters. Null: no deck here.
 */
export function crossingLevel(layers: Layers, at: (x: number, y: number) => boolean = () => true): ((x: number, y: number, z: number) => -1 | 0 | 1) | null {
  // A grid over the decks alone: 0 no deck, 1 a deck, 2 a deck where no look lies.
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  const decks = DECKS.flatMap(d => layers[d] ?? []);
  for (const { positions: P } of decks) for (let i = 0; i < P.length; i += 3) { if (P[i] < x0) x0 = P[i]; if (P[i] > x1) x1 = P[i]; if (P[i + 1] < y0) y0 = P[i + 1]; if (P[i + 1] > y1) y1 = P[i + 1]; }
  if (!(x0 <= x1)) return null;
  const nx = Math.floor((x1 - x0) / CROSS_M) + 1, ny = Math.floor((y1 - y0) / CROSS_M) + 1, grid = new Uint8Array(nx * ny), lists: (number[] | undefined)[] = [], meshes = GROUNDED.flatMap(l => layers[l] ?? []);
  const lay = (m: PackedMesh, n: number) => {
    const P = m.positions, I = m.indices;
    for (let t = 0; t < I.length; t += 3) {
      const a = I[t] * 3, b = I[t + 1] * 3, c = I[t + 2] * 3;
      const i0 = Math.max(0, Math.floor((Math.min(P[a], P[b], P[c]) - x0) / CROSS_M)), i1 = Math.min(nx - 1, Math.floor((Math.max(P[a], P[b], P[c]) - x0) / CROSS_M));
      if (i0 > i1) continue;
      const j0 = Math.max(0, Math.floor((Math.min(P[a + 1], P[b + 1], P[c + 1]) - y0) / CROSS_M)), j1 = Math.min(ny - 1, Math.floor((Math.max(P[a + 1], P[b + 1], P[c + 1]) - y0) / CROSS_M));
      for (let j = j0; j <= j1; j++) for (let k = j * nx + i0; k <= j * nx + i1; k++) {
        if (n < 0) { if (!grid[k]) grid[k] = at(x0 + (k % nx) * CROSS_M, y0 + j * CROSS_M) ? 1 : 2; } else if (grid[k] === 1) (lists[k] ??= []).push(n, t);
      }
    }
  };
  for (const d of decks) lay(d, -1);
  meshes.forEach(lay);
  return (x, y, z) => {
    const i = Math.floor((x - x0) / CROSS_M), j = Math.floor((y - y0) / CROSS_M), list = i < 0 || j < 0 || i >= nx || j >= ny ? undefined : lists[j * nx + i];
    if (!list) return 0;
    let under = false;
    for (let q = 0; q < list.length; q += 2) {
      const { positions: P, indices: I } = meshes[list[q]], t = list[q + 1], a = I[t] * 3, b = I[t + 1] * 3, c = I[t + 2] * 3;
      // Most lie at its own height: no need to know whether it is in them.
      if (Math.min(P[a + 2], P[b + 2], P[c + 2]) >= z - STOREY_M && Math.max(P[a + 2], P[b + 2], P[c + 2]) <= z + STOREY_M) continue;
      const det = (P[b + 1] - P[c + 1]) * (P[a] - P[c]) + (P[c] - P[b]) * (P[a + 1] - P[c + 1]);
      if (Math.abs(det) < 1e-9) continue;
      const u = ((P[b + 1] - P[c + 1]) * (x - P[c]) + (P[c] - P[b]) * (y - P[c + 1])) / det, v = ((P[c + 1] - P[a + 1]) * (x - P[c]) + (P[a] - P[c]) * (y - P[c + 1])) / det;
      if (u < 0 || v < 0 || u + v > 1) continue;
      const h = u * P[a + 2] + v * P[b + 2] + (1 - u - v) * P[c + 2];
      if (h < z - STOREY_M) return 1;
      if (h > z + STOREY_M) under = true;
    }
    return under ? -1 : 0;
  };
}

/** The layers with the looks written; the same object when there is nothing to write. */
export function applyLooks<L extends Layers>(layers: L, surfaces: readonly LookSurface[], looks: ReadonlyMap<number, SurfaceLook>, kerbs: KerbEnds | null = null): L {
  if (!looks.size) return layers;
  const bytes = new Map([...looks].map(([i, l]) => { const [r, g, b, a] = lookBytes(l); return [i, r * 0x1000000 + (g << 16) + (b << 8) + a]; }));
  const out: Layers = { ...layers }, from = ['asphalt', 'klinker', 'brick', 'cycle', 'paving'];
  // Built up again from nothing: asphalt gives to the clinker layer before the clinker's own triangles come.
  for (const layer of from) delete out[layer];
  // The red also crosses other surfaces (a lane on the road, the band over a junction): only a cycle path's own surface
  // changes it. Its edges are drawn up to a kerb's width outside the survey's line.
  // A street on a bridge has the look of a bridge or none, the one below it that of the ground (crossingLevel).
  const boxes = new Set<number>();
  for (const i of looks.keys()) {
    const ring = surfaces[i]?.rings[0]; if (!ring?.length) continue;
    let a = Infinity, b = Infinity, c = -Infinity, d = -Infinity;
    for (const [x, y] of ring) { if (x < a) a = x; if (x > c) c = x; if (y < b) b = y; if (y > d) d = y; }
    for (let u = Math.floor((a - CROSS_M) / BIN_M); u <= Math.floor(c / BIN_M); u++) for (let v = Math.floor((b - CROSS_M) / BIN_M); v <= Math.floor(d / BIN_M); v++) boxes.add((u + 32768) * 65536 + v + 32768);
  }
  const level = crossingLevel(layers, (x, y) => boxes.has((Math.floor(x / BIN_M) + 32768) * 65536 + Math.floor(y / BIN_M) + 32768)), byLevel = new Map<string, ReturnType<typeof surfaceFinder>>();
  const finder = (layer: string, at: -1 | 0 | 1) => {
    const cycle = layer === 'cycle', key = `${cycle} ${at}`;
    let f = byLevel.get(key);
    if (!f) {
      const own = surfaceFinder(surfaces, new Map([...looks].filter(([i]) => (!cycle || surfaces[i]?.c === 'cycle') && (!at || (at > 0) === surfaces[i]?.h > 0))));
      byLevel.set(key, f = cycle ? (x, y, hint) => { for (const [u, v] of BESIDE) { const i = own(x + u, y + v, hint); if (i >= 0) return i; } return -1; } : own);
    }
    return f;
  };
  const find = (layer: string, x: number, y: number, z: number, hint: number): number => {
    const i = finder(layer, 0)(x, y, hint), up = surfaces[i]?.h > 0, at = i < 0 || !level ? 0 : level(x, y, z);
    // What it found is of its own level, or there is only one.
    return !at || (at > 0) === up ? i : finder(layer, at)(x, y, -1);
  };
  for (const layer of from) {
    let hint = -1;
    const m = layers[layer];
    if (!m) continue;
    const to = new Map<string, { take: number[]; look: number[] }>(), P = m.positions, I = m.indices;
    for (let t = 0; t < I.length / 3; t++) {
      const a = I[t * 3] * 3, b = I[t * 3 + 1] * 3, c = I[t * 3 + 2] * 3;
      hint = find(layer, (P[a] + P[b] + P[c]) / 3, (P[a + 1] + P[b + 1] + P[c + 1]) / 3, (P[a + 2] + P[b + 2] + P[c + 2]) / 3, hint);
      const look = hint < 0 ? undefined : looks.get(hint), target = (look && lookLayer(layer, look, surfaces[hint].c)) || '';
      let d = to.get(target); if (!d) to.set(target, d = { take: [], look: [] });
      d.take.push(t); d.look.push(target ? bytes.get(hint)! : 0);
    }
    if (to.size === 1 && to.has('')) { out[layer] = join(out[layer], m); continue; }
    for (const [target, d] of to) {
      const own = target === '' ? layer : target, looked = own !== 'paving' && own !== 'asphalt' && own !== 'gravel' && own !== 'cycle';
      out[own] = join(out[own], gather(m, d.take, looked ? d.look : null));
      if (!looked) delete out[own]!.look;
    }
  }
  if (kerbs && layers.kerb) out.kerb = kerbLooks(layers.kerb, kerbs, find, looks, i => surfaces[i]?.c ?? null);
  return out as L;
}
