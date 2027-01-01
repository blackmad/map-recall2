/**
 * Panes on hand-made models (`?softGlass=0` off, look/clearWindows.ts). A model's glass has no window table, so the glass view
 * drew every window of a house as the same flat dark sheet: no blind, no curtain, no difference between two panes. Here each
 * opening gets its own place in the shader: a connected piece of flat upright glass is one pane, and its vertices carry where
 * on the pane they stand, how wide it is and a hash of its own. The bars stand before the glass, so one opening is one piece.
 */
import { SLOT_LAYERS, WINDOW_GRID_LAYER_FLAG } from '../look/cityLook.js';
import { PANE_MAX_M, SOFT_GLASS } from '../look/clearWindows.js';
import { firstComponents, PointIds, verticesThrough } from './vertexRead.js';

const MIN_M = 0.15;
/** Glass taller than a storey is a stairwell or a hall: nobody hangs a curtain there, so it is plain glass (ride note 9faef792). */
export const PANE_MAX_HEIGHT_M = 4.5;

/** `pane` values (x, y in -1..1 across and up the pane, width / PANE_MAX_M, hash), signed bytes; zero width where there is no pane. */
export function paneValues(position: ArrayLike<number>, index: ArrayLike<number>): Int8Array {
  const n = position.length / 3, out = new Int8Array(n * 4);
  const maxFaces = Math.floor(index.length / 3);
  if (!n || !maxFaces) return out;
  const root = new Map<number, number>(), parent = new Int32Array(maxFaces);
  let parentLen = 0;
  const find = (a: number): number => { while (parent[a] !== a) a = parent[a] = parent[parent[a]]; return a; };
  // A vertex's place to the millimetre, as a number; worked out the first time a triangle asks.
  const places = new PointIds(Math.min(n, index.length)), placeOf = new Int32Array(n).fill(-1), mm = (value: number): number => Math.round(value * 1000);
  const place = (v: number): number => (placeOf[v] < 0 ? placeOf[v] = places.of(mm(position[v * 3]), mm(position[v * 3 + 1]), mm(position[v * 3 + 2])) : placeOf[v]);
  // Zero-allocation flat typed arrays for upright faces (eliminates ~20k short-lived heap objects/Sets on large glazed landmarks like Byzantium).
  const faceT = new Int32Array(maxFaces), faceId = new Int32Array(maxFaces);
  const faceNx = new Float64Array(maxFaces), faceNz = new Float64Array(maxFaces);
  let faceCount = 0;
  for (let t = 0; t + 2 < index.length; t += 3) {
    const i0 = index[t], i1 = index[t + 1], i2 = index[t + 2];
    const p = i0 * 3, q = i1 * 3, r = i2 * 3;
    const ax = position[q] - position[p], ay = position[q + 1] - position[p + 1], az = position[q + 2] - position[p + 2];
    const bx = position[r] - position[p], by = position[r + 1] - position[p + 1], bz = position[r + 2] - position[p + 2];
    const nx = ay * bz - az * by, ny = az * bx - ax * bz, nz = ax * by - ay * bx, l = Math.hypot(nx, ny, nz);
    if (l < 1e-8 || Math.abs(ny) / l > 0.2) continue;
    const h = Math.hypot(nx, nz), dir = (Math.round(nx / h * 20) + 20) * 41 + Math.round(nz / h * 20) + 20;
    let id = -1;
    for (let c = 0; c < 3; c++) {
      const iv = c === 0 ? i0 : c === 1 ? i1 : i2;
      const key = place(iv) * 1681 + dir, was = root.get(key);
      if (was === undefined) { if (id < 0) { id = parentLen; parent[parentLen++] = id; } root.set(key, id); }
      else if (id < 0) id = find(was);
      else parent[find(was)] = find(id);
    }
    faceT[faceCount] = t;
    faceId[faceCount] = id;
    faceNx[faceCount] = nx / h;
    faceNz[faceCount] = nz / h;
    faceCount++;
  }
  if (!faceCount) return out;
  const rootToPane = new Int32Array(parentLen).fill(-1);
  const paneNx = new Float64Array(parentLen), paneNz = new Float64Array(parentLen);
  const paneS0 = new Float64Array(parentLen), paneS1 = new Float64Array(parentLen);
  const paneY0 = new Float64Array(parentLen), paneY1 = new Float64Array(parentLen);
  const headFace = new Int32Array(parentLen).fill(-1), tailFace = new Int32Array(parentLen).fill(-1);
  const nextFace = new Int32Array(faceCount).fill(-1);
  let paneCount = 0;
  for (let f = 0; f < faceCount; f++) {
    const rid = find(faceId[f]);
    let pid = rootToPane[rid];
    if (pid < 0) {
      pid = paneCount++;
      rootToPane[rid] = pid;
      paneNx[pid] = faceNx[f]; paneNz[pid] = faceNz[f];
      paneS0[pid] = Infinity; paneS1[pid] = -Infinity;
      paneY0[pid] = Infinity; paneY1[pid] = -Infinity;
      headFace[pid] = tailFace[pid] = f;
    } else {
      nextFace[tailFace[pid]] = f;
      tailFace[pid] = f;
    }
    const t = faceT[f], nx0 = paneNx[pid], nz0 = paneNz[pid];
    for (let c = 0; c < 3; c++) {
      const i = index[t + c], s = position[i * 3] * nz0 - position[i * 3 + 2] * nx0, y = position[i * 3 + 1];
      if (s < paneS0[pid]) paneS0[pid] = s;
      if (s > paneS1[pid]) paneS1[pid] = s;
      if (y < paneY0[pid]) paneY0[pid] = y;
      if (y > paneY1[pid]) paneY1[pid] = y;
    }
  }
  const seenStamp = new Int32Array(n);
  let stamp = 0;
  for (let pid = 0; pid < paneCount; pid++) {
    const s0 = paneS0[pid], s1 = paneS1[pid], y0 = paneY0[pid], y1 = paneY1[pid];
    const w = s1 - s0, h = y1 - y0;
    if (w < MIN_M || h < MIN_M || w > PANE_MAX_M || h > PANE_MAX_HEIGHT_M) continue;
    const nx0 = paneNx[pid], nz0 = paneNz[pid];
    const seed = Math.sin((s0 + s1) * 6.353 + (y0 + y1) * 39.117 + nx0 * 17.1) * 43758.5453, hash = seed - Math.floor(seed);
    const wByte = Math.max(1, Math.round(127 * w / PANE_MAX_M)), hByte = Math.round(127 * hash);
    ++stamp;
    for (let f = headFace[pid]; f >= 0; f = nextFace[f]) {
      const t = faceT[f];
      for (let c = 0; c < 3; c++) {
        const i = index[t + c];
        if (seenStamp[i] === stamp) continue;
        seenStamp[i] = stamp;
        const s = position[i * 3] * nz0 - position[i * 3 + 2] * nx0;
        out[i * 4] = Math.round(127 * (2 * (s - s0) / w - 1));
        out[i * 4 + 1] = Math.round(127 * (2 * (position[i * 3 + 1] - y0) / h - 1));
        out[i * 4 + 2] = wByte;
        out[i * 4 + 3] = hByte;
      }
    }
  }
  return out;
}

function isIdentityMatrix4(e: ArrayLike<number>): boolean {
  return e[0] === 1 && e[1] === 0 && e[2] === 0 && e[3] === 0
    && e[4] === 0 && e[5] === 1 && e[6] === 0 && e[7] === 0
    && e[8] === 0 && e[9] === 0 && e[10] === 1 && e[11] === 0
    && e[12] === 0 && e[13] === 0 && e[14] === 0 && e[15] === 1;
}

/** Used by one mesh after another. */
let paneScratch = new Float32Array(0);

function prepareMeshPanes(THREE: any, o: any, inverse: any, rel: any): boolean {
  const position = o.isMesh && o.geometry?.getAttribute('position'), layer = o.isMesh && o.material?.userData?.cityLook ? o.geometry.getAttribute('layer') : null;
  if (!position || !layer || o.isInstancedMesh || o.geometry.getAttribute('pane')) return false;
  const ix = o.geometry.getIndex()?.array, m = ix ? ix.length : position.count, glass: number[] = [], slots = firstComponents(layer);
  for (let t = 0; t + 2 < m; t += 3) {
    const a = ix ? ix[t] : t, ordinal = slots[a], cell = ordinal >= 128 ? null : SLOT_LAYERS[ordinal % WINDOW_GRID_LAYER_FLAG]?.cell;
    if (cell === 'glass' || cell === 'glassTint') glass.push(a, ix ? ix[t + 1] : t + 1, ix ? ix[t + 2] : t + 2);
  }
  if (!glass.length) return false;
  rel.copy(inverse).multiply(o.matrixWorld);
  let xyz: ArrayLike<number>;
  if (isIdentityMatrix4(rel.elements) && !position.isInterleavedBufferAttribute && !position.normalized && position.itemSize === 3 && position.array instanceof Float32Array) {
    xyz = position.array;
  } else {
    // As 32-bit numbers, which is what the panes were always measured from. Only the glass is asked for.
    if (paneScratch.length < position.count * 3) paneScratch = new Float32Array(Math.ceil(position.count * 3.75));
    const buf = paneScratch.subarray(0, position.count * 3), at = verticesThrough(position, rel.elements);
    for (const i of glass) { buf[i * 3] = at[i * 3]; buf[i * 3 + 1] = at[i * 3 + 1]; buf[i * 3 + 2] = at[i * 3 + 2]; }
    xyz = buf;
  }
  o.geometry.setAttribute('pane', new THREE.BufferAttribute(paneValues(xyz, glass), 4, true));
  return true;
}

/** Sliced per-mesh steps for `_inTurns`, so large multi-mesh landmarks yield between meshes. */
export function preparePanesSteps(THREE: any, root: any): (() => void)[] {
  if (!SOFT_GLASS || !root?.userData?.recipeLook) return [];
  root.updateWorldMatrix(true, true);
  const inverse = new THREE.Matrix4().copy(root.matrixWorld).invert(), rel = new THREE.Matrix4();
  const steps: (() => void)[] = [];
  root.traverse((o: any) => {
    if (o.isMesh && o.material?.userData?.cityLook && o.geometry?.getAttribute('position') && o.geometry?.getAttribute('layer') && !o.isInstancedMesh && !o.geometry.getAttribute('pane')) {
      steps.push(() => { prepareMeshPanes(THREE, o, inverse, rel); });
    }
  });
  return steps;
}

/** Give a dressed model's glass its `pane` attribute (glTF: y up, metres); with the darker glass nothing changes. */
export function preparePanes(THREE: any, root: any): number {
  if (!SOFT_GLASS || !root.userData.recipeLook) return 0;
  root.updateWorldMatrix(true, true);
  const inverse = new THREE.Matrix4().copy(root.matrixWorld).invert(), rel = new THREE.Matrix4();
  let meshes = 0;
  root.traverse((o: any) => {
    if (prepareMeshPanes(THREE, o, inverse, rel)) meshes++;
  });
  return meshes;
}
