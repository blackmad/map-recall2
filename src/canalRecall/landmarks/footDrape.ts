// The darker brick foot (look/brickFoot.ts) on the models of the landmark layer: which models take it, and how high
// each brick vertex stands above the street in front of it.
//
// A model stands on the lowest ground under it, so its own floor plane can be half a metre under the paving at the
// other end of the wall. The foot has to follow the street, so once the relief is there the low walls' vertices are
// measured against it. Only walls that reach the foot matter: a few hundred vertices of a model's thousands.

import { SLOT_LAYERS, WINDOW_GRID_LAYER_FLAG } from '../look/cityLook.js';
import { FOOT_M, footKind, footValue, measureFoot, softEdgesOn, type FootMeasure, type FootPart } from '../look/brickFoot.js';
import { borrowPositions } from '../rendererShared/fastBounds.js';
import { firstComponents, verticesThrough } from './vertexRead.js';

/** Vertices of brick triangles reaching below this are measured against the ground; the rest cannot show a foot. */
const LOW_M = FOOT_M + 1;

/** Kept on `geometry.userData.foot`: the vertices to measure, and what a few of them stood at when all were last measured. */
export interface FootData { low: Uint32Array; seen?: string; /** xyz of `low`, once the geometry let its positions go. */ points?: Float64Array }

/** What each `layer` value is to the foot (cityLook SLOT_LAYERS); no layer at all counts as a base. */
let layerKinds: FootPart['kind'][] | undefined;
const kindOfLayer = (ordinal: number): FootPart['kind'] => footKind(ordinal >= 128 ? 'glass' : SLOT_LAYERS[ordinal % WINDOW_GRID_LAYER_FLAG]?.cell ?? null);

/** Vertices asked first on a new pass: relief can arrive, or sharpen, without the model moving. */
const PROBES = 12;

function isIdentityMat4(e: ArrayLike<number>): boolean {
  return e[0] === 1 && e[1] === 0 && e[2] === 0 && e[3] === 0
    && e[4] === 0 && e[5] === 1 && e[6] === 0 && e[7] === 0
    && e[8] === 0 && e[9] === 0 && e[10] === 1 && e[11] === 0
    && e[12] === 0 && e[13] === 0 && e[14] === 0 && e[15] === 1;
}

function collectFootMesh(o: any, inverse: any, rel: any, parts: FootPart[], brick: { mesh: any; y: Float32Array; index: Uint32Array }[]): number {
  const position = o.isMesh && o.geometry?.getAttribute('position');
  if (!position || o.isInstancedMesh || Array.isArray(o.material) || o.geometry.userData?.liftOnly) return Infinity;
  const layer = o.material?.userData?.cityLook ? o.geometry.getAttribute('layer') : null;
  const n = position.count, x = new Float32Array(n), y = new Float32Array(n), z = new Float32Array(n);
  rel.copy(inverse).multiply(o.matrixWorld);
  const at = isIdentityMat4(rel.elements) ? borrowPositions(position) : verticesThrough(position, rel.elements);
  let floor = Infinity;
  for (let i = 0, k = 0; i < n; i++, k += 3) { x[i] = at[k]; y[i] = at[k + 1]; z[i] = at[k + 2]; if (at[k + 1] < floor) floor = at[k + 1]; }
  // Merged siblings mix slots in one mesh: sort its triangles by what they are made of.
  const ix = o.geometry.getIndex()?.array, m = ix ? ix.length : n;
  const slots = layer && firstComponents(layer), kinds = layerKinds ??= Array.from({ length: 256 }, (_, i) => kindOfLayer(i));
  // Counted first, so each list is made once at its size: grown lists left 90 MB to clean up in 25 s of riding.
  const count = { brick: 0, base: 0, other: 0 };
  for (let t = 0; t + 2 < m; t += 3) count[slots ? kinds[slots[ix ? ix[t] : t]] : 'base'] += 3;
  const by = { brick: new Uint32Array(count.brick), base: new Uint32Array(count.base) }, at3 = { brick: 0, base: 0 };
  for (let t = 0; t + 2 < m; t += 3) {
    const a = ix ? ix[t] : t, kind = slots ? kinds[slots[a]] : 'base';
    if (kind === 'other') continue;
    const list = by[kind], k = at3[kind];
    list[k] = a; list[k + 1] = ix ? ix[t + 1] : t + 1; list[k + 2] = ix ? ix[t + 2] : t + 2; at3[kind] = k + 3;
  }
  for (const kind of ['brick', 'base'] as const) if (by[kind].length) parts.push({ kind, x, y, z, index: by[kind] });
  if (by.brick.length) brick.push({ mesh: o, y, index: by.brick });
  return floor;
}

function writeFootAttribute(THREE: any, item: { mesh: any; y: Float32Array; index: Uint32Array }): void {
  const { mesh, y, index } = item;
  const values = new Uint16Array(y.length), low = new Set<number>();
  for (let t = 0; t < index.length; t += 3) {
    const reach = Math.min(y[index[t]], y[index[t + 1]], y[index[t + 2]]) < LOW_M;
    for (let k = t; k < t + 3; k++) { values[index[k]] = footValue(y[index[k]]); if (reach) low.add(index[k]); }
  }
  if (!low.size) return;
  // One geometry drawn at two places in a model stands at two heights: the second mesh takes its own copy.
  if (mesh.geometry.getAttribute('foot')) mesh.geometry = mesh.geometry.clone();
  mesh.geometry.setAttribute('foot', new THREE.BufferAttribute(values, 1, false));
  mesh.geometry.userData.foot = { low: Uint32Array.from(low).sort() } satisfies FootData;
}

/** Sliced sub-steps for `_inTurns`: collect per mesh, measureFoot, then write per brick mesh. */
export function prepareFootSteps(THREE: any, root: any): Array<() => void | Array<() => void>> {
  if (!softEdgesOn() || !root?.userData?.recipeLook) return [];
  root.updateWorldMatrix(true, true);
  const inverse = new THREE.Matrix4().copy(root.matrixWorld).invert(), rel = new THREE.Matrix4();
  const parts: FootPart[] = [], brick: { mesh: any; y: Float32Array; index: Uint32Array }[] = [];
  let floor = Infinity;
  const meshes: any[] = [];
  root.traverse((o: any) => {
    if (o.isMesh && o.geometry?.getAttribute('position') && !o.isInstancedMesh && !Array.isArray(o.material) && !o.geometry.userData?.liftOnly) meshes.push(o);
  });
  if (!meshes.length) return [];
  return [
    ...meshes.map(o => () => { const f = collectFootMesh(o, inverse, rel, parts, brick); if (f < floor) floor = f; }),
    () => {
      if (!parts.length) return;
      for (const p of new Set(parts.map(part => part.y as Float32Array))) for (let i = 0; i < p.length; i++) p[i] -= floor;
      const measured = measureFoot(parts);
      root.userData.brickFoot = measured.foot;
      if (!measured.foot) return;
      return brick.map(item => () => writeFootAttribute(THREE, item));
    },
  ];
}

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
    const f = collectFootMesh(o, inverse, rel, parts, brick);
    if (f < floor) floor = f;
  });
  if (!parts.length) return null;
  for (const p of new Set(parts.map(part => part.y as Float32Array))) for (let i = 0; i < p.length; i++) p[i] -= floor;
  const measured = measureFoot(parts);
  root.userData.brickFoot = measured.foot;
  if (!measured.foot) return measured;
  for (const item of brick) writeFootAttribute(THREE, item);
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

/** The low corners' own positions, for when the geometry lets its positions go (releaseVertexData.ts). */
export function keepFootPoints(geometry: any): void {
  const data = geometry.userData?.foot as FootData | undefined, position = geometry.getAttribute('position');
  if (!data || data.points || !position?.array?.length) return;
  data.points = new Float64Array(data.low.length * 3);
  data.low.forEach((i, k) => { data.points![k * 3] = position.getX(i); data.points![k * 3 + 1] = position.getY(i); data.points![k * 3 + 2] = position.getZ(i); });
}

/**
 * Measure a mesh's low brick against the street: `ground(x, y)` in metres at a Mercator point, undefined while that
 * relief is not resident. Cheap when nothing changed since the last call. Returns false when some of it was not (those vertices keep the model's own floor).
 */
export function drapeFoot(THREE: any, geometry: any, toMercator: any, units: number, ground: (x: number, y: number) => number | null | undefined): boolean {
  const data = geometry.userData?.foot as FootData | undefined, foot = geometry.getAttribute('foot'), position = geometry.getAttribute('position');
  if (!data || !foot?.array?.length || !position) return true;
  const v = new THREE.Vector3(), seen = new Map<string, number | null | undefined>();
  const at = (k: number) => (data.points && !position.array?.length ? v.fromArray(data.points, k * 3) : v.fromBufferAttribute(position, data.low[k])).applyMatrix4(toMercator);
  const probe: string[] = [], step = Math.max(1, Math.floor(data.low.length / PROBES));
  for (let k = 0; k < data.low.length; k += step) { at(k); probe.push(((ground(v.x, v.y) ?? NaN) - v.z / units).toFixed(3)); }
  const now = probe.join();
  if (now === data.seen) return true;
  let whole = true, changed = false;
  for (let k = 0; k < data.low.length; k++) {
    const i = data.low[k];
    at(k);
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
