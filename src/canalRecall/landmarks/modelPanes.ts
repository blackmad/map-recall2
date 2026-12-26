/**
 * Panes on hand-made models (`?softGlass=0` off, look/clearWindows.ts). A model's glass has no window table, so the glass view
 * drew every window of a house as the same flat dark sheet: no blind, no curtain, no difference between two panes. Here each
 * opening gets its own place in the shader: a connected piece of flat upright glass is one pane, and its vertices carry where
 * on the pane they stand, how wide it is and a hash of its own. The bars stand before the glass, so one opening is one piece.
 */
import { SLOT_LAYERS, WINDOW_GRID_LAYER_FLAG } from '../look/cityLook.js';
import { positionsOf } from '../rendererShared/fastBounds.js';
import { PANE_MAX_M, SOFT_GLASS } from '../look/clearWindows.js';

const MIN_M = 0.15;

/** Places by whole millimetre and facing → a running number, exactly: a string key per corner was most of this file's cost. */
class PlaceIds {
  private readonly slots: Int32Array; private readonly keys: Int32Array; private readonly mask: number; private readonly ids: Int32Array; private count = 0;
  constructor(corners: number) {
    let size = 16; while (size < corners * 2) size *= 2;
    this.slots = new Int32Array(size); this.keys = new Int32Array(corners * 4); this.ids = new Int32Array(corners); this.mask = size - 1;
  }
  /** The place's slot; `get` answers -1 until it is `set`. */
  at(x: number, y: number, z: number, dir: number): number {
    const k = this.keys;
    let h = Math.imul(x, 73856093) ^ Math.imul(y, 19349663) ^ Math.imul(z, 83492791) ^ Math.imul(dir, 1640531527);
    h = (h ^ h >>> 15) & this.mask;
    for (let s = this.slots[h]; s; h = h + 1 & this.mask, s = this.slots[h]) { const i = (s - 1) * 4; if (k[i] === x && k[i + 1] === y && k[i + 2] === z && k[i + 3] === dir) return s - 1; }
    const i = this.count++;
    k[i * 4] = x; k[i * 4 + 1] = y; k[i * 4 + 2] = z; k[i * 4 + 3] = dir; this.slots[h] = i + 1; this.ids[i] = -1;
    return i;
  }
  get(slot: number): number { return this.ids[slot]; }
  set(slot: number, id: number): void { this.ids[slot] = id; }
}

/** `pane` values (x, y in -1..1 across and up the pane, width / PANE_MAX_M, hash), signed bytes; zero width where there is no pane. */
export function paneValues(position: ArrayLike<number>, index: ArrayLike<number>): Int8Array {
  const n = position.length / 3, out = new Int8Array(n * 4), root = new PlaceIds(index.length), parent: number[] = [];
  const find = (a: number): number => { while (parent[a] !== a) a = parent[a] = parent[parent[a]]; return a; };
  // Pieces join only where they share a place and a facing: glass that turns a corner is two panes.
  type Face = { t: number; id: number; nx: number; nz: number };
  const faces: Face[] = [];
  for (let t = 0; t + 2 < index.length; t += 3) {
    const p = index[t] * 3, q = index[t + 1] * 3, r = index[t + 2] * 3;
    const ax = position[q] - position[p], ay = position[q + 1] - position[p + 1], az = position[q + 2] - position[p + 2];
    const bx = position[r] - position[p], by = position[r + 1] - position[p + 1], bz = position[r + 2] - position[p + 2];
    const nx = ay * bz - az * by, ny = az * bx - ax * bz, nz = ax * by - ay * bx, l = Math.hypot(nx, ny, nz);
    if (l < 1e-8 || Math.abs(ny) / l > 0.2) continue;
    const h = Math.hypot(nx, nz), dir = (Math.round(nx / h * 20) + 20) * 41 + Math.round(nz / h * 20) + 20;
    let id = -1;
    for (let c = 0; c < 3; c++) {
      const i = index[t + c] * 3, place = root.at(Math.round(position[i] * 1000), Math.round(position[i + 1] * 1000), Math.round(position[i + 2] * 1000), dir), was = root.get(place);
      if (was < 0) { if (id < 0) { id = parent.length; parent.push(id); } root.set(place, id); }
      else if (id < 0) id = find(was);
      else parent[find(was)] = find(id);
    }
    faces.push({ t, id, nx: nx / h, nz: nz / h });
  }
  type Pane = { n: [number, number]; s0: number; s1: number; y0: number; y1: number; t: number[] };
  const panes = new Map<number, Pane>();
  for (const f of faces) {
    const id = find(f.id);
    let q = panes.get(id);
    if (!q) panes.set(id, q = { n: [f.nx, f.nz], s0: Infinity, s1: -Infinity, y0: Infinity, y1: -Infinity, t: [] });
    for (let c = 0; c < 3; c++) {
      const i = index[f.t + c], s = position[i * 3] * q.n[1] - position[i * 3 + 2] * q.n[0], y = position[i * 3 + 1];
      q.s0 = Math.min(q.s0, s); q.s1 = Math.max(q.s1, s); q.y0 = Math.min(q.y0, y); q.y1 = Math.max(q.y1, y);
    }
    q.t.push(f.t);
  }
  for (const q of panes.values()) {
    const w = q.s1 - q.s0, h = q.y1 - q.y0;
    if (w < MIN_M || h < MIN_M || w > PANE_MAX_M) continue;
    const seed = Math.sin((q.s0 + q.s1) * 6.353 + (q.y0 + q.y1) * 39.117 + q.n[0] * 17.1) * 43758.5453, hash = seed - Math.floor(seed);
    for (const t of q.t) for (let c = 0; c < 3; c++) {
      const i = index[t + c];
      const s = position[i * 3] * q.n[1] - position[i * 3 + 2] * q.n[0];
      out[i * 4] = Math.round(127 * (2 * (s - q.s0) / w - 1)); out[i * 4 + 1] = Math.round(127 * (2 * (position[i * 3 + 1] - q.y0) / h - 1));
      out[i * 4 + 2] = Math.max(1, Math.round(127 * w / PANE_MAX_M)); out[i * 4 + 3] = Math.round(127 * hash);
    }
  }
  return out;
}

/** Give a dressed model's glass its `pane` attribute (glTF: y up, metres); with the darker glass nothing changes. */
export function preparePanes(THREE: any, root: any): number {
  if (!SOFT_GLASS || !root.userData.recipeLook) return 0;
  root.updateWorldMatrix(true, true);
  const inverse = new THREE.Matrix4().copy(root.matrixWorld).invert(), rel = new THREE.Matrix4();
  let meshes = 0;
  root.traverse((o: any) => {
    const position = o.isMesh && o.geometry?.getAttribute('position'), layer = o.isMesh && o.material?.userData?.cityLook ? o.geometry.getAttribute('layer') : null;
    if (!position || !layer || o.isInstancedMesh || o.geometry.getAttribute('pane')) return;
    const ix = o.geometry.getIndex()?.array, m = ix ? ix.length : position.count, glass: number[] = [];
    for (let t = 0; t + 2 < m; t += 3) {
      const a = ix ? ix[t] : t, ordinal = layer.getX(a), cell = ordinal >= 128 ? null : SLOT_LAYERS[ordinal % WINDOW_GRID_LAYER_FLAG]?.cell;
      if (cell === 'glass' || cell === 'glassTint') glass.push(a, ix ? ix[t + 1] : t + 1, ix ? ix[t + 2] : t + 2);
    }
    if (!glass.length) return;
    rel.copy(inverse).multiply(o.matrixWorld);
    const xyz = new Float32Array(position.count * 3);
    const from = positionsOf(position), e = rel.elements;
    for (const i of glass) {
      const x = from[i * 3], y = from[i * 3 + 1], z = from[i * 3 + 2], w = 1 / (e[3] * x + e[7] * y + e[11] * z + e[15]);
      xyz[i * 3] = (e[0] * x + e[4] * y + e[8] * z + e[12]) * w; xyz[i * 3 + 1] = (e[1] * x + e[5] * y + e[9] * z + e[13]) * w; xyz[i * 3 + 2] = (e[2] * x + e[6] * y + e[10] * z + e[14]) * w;
    }
    o.geometry.setAttribute('pane', new THREE.BufferAttribute(paneValues(xyz, glass), 4, true));
    meshes++;
  });
  return meshes;
}
