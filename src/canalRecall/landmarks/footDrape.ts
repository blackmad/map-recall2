// The darker brick foot (look/brickFoot.ts) on the models of the landmark layer: which models take it, and how high
// each brick vertex stands above the street in front of it.
//
// A model stands on the lowest ground under it, so its own floor plane can be half a metre under the paving at the
// other end of the wall. The foot has to follow the street, so once the relief is there the low walls' vertices are
// measured against it. Only walls that reach the foot matter: a few hundred vertices of a model's thousands.

import { SLOT_LAYERS, WINDOW_GRID_LAYER_FLAG } from '../look/cityLook.js';
import { positionsOf } from '../rendererShared/fastBounds.js';
import { FOOT_M, footKind, footValue, measureFoot, softEdgesOn, type FootMeasure, type FootPart } from '../look/brickFoot.js';

/** Vertices of brick triangles reaching below this are measured against the ground; the rest cannot show a foot. */
const LOW_M = FOOT_M + 1;

/** Kept on `geometry.userData.foot`: the vertices to measure, and what a few of them stood at when all were last measured. */
export interface FootData { low: Uint32Array; seen?: string }

/** What a triangle is to the foot by its `layer` ordinal: 1 brick, 2 another wall, 0 neither. */
const KIND_OF = Uint8Array.from({ length: 256 }, (_, ordinal) => {
  const kind = footKind(ordinal >= 128 ? 'glass' : SLOT_LAYERS[ordinal % WINDOW_GRID_LAYER_FLAG]?.cell ?? null);
  return kind === 'brick' ? 1 : kind === 'base' ? 2 : 0;
});

/** Vertices asked first on a new pass: relief can arrive, or sharpen, without the model moving. */
const PROBES = 12;

/**
 * Measure a dressed model (glTF: y up; the layer stands its lowest point on the ground) and, when its brick runs down
 * to the street, give each mesh with brick the `foot` attribute. After the sibling merge, before the first upload.
 */
export function prepareFoot(THREE: any, root: any): FootMeasure | null {
  if (!softEdgesOn() || !root.userData.recipeLook) return null;
  root.updateWorldMatrix(true, true);
  const inverse = new THREE.Matrix4().copy(root.matrixWorld).invert(), rel = new THREE.Matrix4();
  const parts: FootPart[] = [], brick: { mesh: any; y: Float32Array; index: Uint32Array }[] = [];
  let floor = Infinity;
  root.traverse((o: any) => {
    const position = o.isMesh && o.geometry?.getAttribute('position');
    if (!position || o.isInstancedMesh || Array.isArray(o.material) || o.geometry.userData?.liftOnly) return;
    const layer = o.material?.userData?.cityLook ? o.geometry.getAttribute('layer') : null;
    const n = position.count, x = new Float32Array(n), y = new Float32Array(n), z = new Float32Array(n);
    rel.copy(inverse).multiply(o.matrixWorld);
    // Vector3.applyMatrix4, written out: this runs over every vertex of every arriving model.
    const from = positionsOf(position), e = rel.elements;
    for (let i = 0, k = 0; i < n; i++, k += 3) {
      const px = from[k], py = from[k + 1], pz = from[k + 2], w = 1 / (e[3] * px + e[7] * py + e[11] * pz + e[15]);
      const vy = (e[1] * px + e[5] * py + e[9] * pz + e[13]) * w;
      x[i] = (e[0] * px + e[4] * py + e[8] * pz + e[12]) * w; y[i] = vy; z[i] = (e[2] * px + e[6] * py + e[10] * pz + e[14]) * w;
      if (vy < floor) floor = vy;
    }
    // Merged siblings mix slots in one mesh: sort its triangles by what they are made of.
    const ix = o.geometry.getIndex()?.array, m = ix ? ix.length : n, brickIndex = new Uint32Array(m), baseIndex = new Uint32Array(m);
    let bricks = 0, bases = 0;
    for (let t = 0; t + 2 < m; t += 3) {
      const a = ix ? ix[t] : t, kind = layer ? KIND_OF[layer.array[a]] : 2;
      if (!kind) continue;
      const b = ix ? ix[t + 1] : t + 1, c = ix ? ix[t + 2] : t + 2;
      if (kind === 1) { brickIndex[bricks] = a; brickIndex[bricks + 1] = b; brickIndex[bricks + 2] = c; bricks += 3; }
      else { baseIndex[bases] = a; baseIndex[bases + 1] = b; baseIndex[bases + 2] = c; bases += 3; }
    }
    if (bricks) { const index = brickIndex.subarray(0, bricks); parts.push({ kind: 'brick', x, y, z, index }); brick.push({ mesh: o, y, index }); }
    if (bases) parts.push({ kind: 'base', x, y, z, index: baseIndex.subarray(0, bases) });
  });
  if (!parts.length) return null;
  for (const p of new Set(parts.map(part => part.y as Float32Array))) for (let i = 0; i < p.length; i++) p[i] -= floor;
  const measured = measureFoot(parts);
  root.userData.brickFoot = measured.foot;
  if (!measured.foot) return measured;
  for (const { mesh, y, index } of brick) {
    // Marked per vertex first (1 = brick, 2 = of a triangle that reaches the foot), then written once each, in order.
    const values = new Uint16Array(y.length), mark = new Uint8Array(y.length);
    let lows = 0;
    for (let t = 0; t < index.length; t += 3) {
      const a = index[t], b = index[t + 1], c = index[t + 2];
      if (y[a] < LOW_M || y[b] < LOW_M || y[c] < LOW_M) mark[a] = mark[b] = mark[c] = 2;
      else { mark[a] ||= 1; mark[b] ||= 1; mark[c] ||= 1; }
    }
    for (let i = 0; i < mark.length; i++) if (mark[i]) { values[i] = footValue(y[i]); if (mark[i] === 2) lows++; }
    if (!lows) continue;
    const low = new Uint32Array(lows);
    for (let i = 0, k = 0; k < lows; i++) if (mark[i] === 2) low[k++] = i;
    // One geometry drawn at two places in a model stands at two heights: the second mesh takes its own copy.
    if (mesh.geometry.getAttribute('foot')) mesh.geometry = mesh.geometry.clone();
    mesh.geometry.setAttribute('foot', new THREE.BufferAttribute(values, 1, false));
    mesh.geometry.userData.foot = { low } satisfies FootData;
  }
  return measured;
}

/** The vertices to measure after a street chunk's pands got their own (separated vertex → source vertex). */
export function remapFoot(geometry: any, source: ArrayLike<number>): void {
  const data = geometry.userData?.foot as FootData | undefined;
  if (!data) return;
  const was = new Set(data.low), low: number[] = [];
  for (let v = 0; v < source.length; v++) if (was.has(source[v])) low.push(v);
  geometry.userData.foot = { low: Uint32Array.from(low) } satisfies FootData;
}

/**
 * Measure a mesh's low brick against the street: `ground(x, y)` in metres at a Mercator point, undefined while that
 * relief is not resident. Cheap when nothing changed since the last call. Returns false when some of it was not (those vertices keep the model's own floor).
 */
export function drapeFoot(THREE: any, geometry: any, toMercator: any, units: number, ground: (x: number, y: number) => number | null | undefined): boolean {
  const data = geometry.userData?.foot as FootData | undefined, foot = geometry.getAttribute('foot'), position = geometry.getAttribute('position');
  if (!data || !foot?.array?.length || !position) return true;
  const v = new THREE.Vector3(), seen = new Map<string, number | null | undefined>();
  const probe: string[] = [], step = Math.max(1, Math.floor(data.low.length / PROBES));
  for (let k = 0; k < data.low.length; k += step) { v.fromBufferAttribute(position, data.low[k]).applyMatrix4(toMercator); probe.push(((ground(v.x, v.y) ?? NaN) - v.z / units).toFixed(3)); }
  const now = probe.join();
  if (now === data.seen) return true;
  let whole = true, changed = false;
  for (const i of data.low) {
    v.fromBufferAttribute(position, i).applyMatrix4(toMercator);
    // A wall's corners share their point on the ground: one lookup each 10 cm.
    const key = `${Math.round(v.x / units * 10)}|${Math.round(v.y / units * 10)}`;
    if (!seen.has(key)) seen.set(key, ground(v.x, v.y));
    const z = seen.get(key);
    if (z === undefined) whole = false;
    else { const value = footValue(v.z / units - (z ?? 0)); if (foot.array[i] !== value) { foot.array[i] = value; changed = true; } }
  }
  if (changed) foot.needsUpdate = true;
  data.seen = whole ? now : undefined;
  return whole;
}
