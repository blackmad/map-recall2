/**
 * The far stand-in of a retail slot (buildingRecipe/retailSlot.ts): at LOD2 a slot's void (jambs, soffit, floor and back
 * lined matt dark, `canalhouseSurface: 'void'`) closes to ONE dark quad in the facade's mouth, the hole it lines. A
 * simplified void would leave a see-through gap or a crumpled box at the distances LOD2 is drawn; the live retail-bay
 * layer fills the bay only near the camera. LOD0 keeps the void (the chunks have no LOD1).
 *
 * Pure and data-only (the LOD2 baker, scripts/landmarks/build-landmark-lods.ts bakeChunkLod2, calls it on the world-space
 * faces it collected). A chunk without void faces comes back unchanged.
 */

export interface LodFaces {
  positions: number[];
  indices: number[];
  /** Per face. */
  facePands: number[];
}

export interface VoidMouth {
  pand: number;
  /** Quad corners, counter-clockwise seen from the street (outward normal). */
  corners: [number, number, number][];
  normal: [number, number, number];
}

/** Two faces of one void touch: their boxes overlap within this (the linings meet edge to edge). */
const TOUCH_M = 0.03;

/**
 * The mouths of the void faces `isVoid(face)`: per pand, the faces grouped into touching clusters (one per bay; bays
 * stand at least a pier apart), each closed by the rectangle at its open end. The back panel (the cluster's largest
 * vertical facing) gives the facade normal; the mouth is the far end of the cluster from it.
 */
export function voidMouths(faces: LodFaces, isVoid: (face: number) => boolean): VoidMouth[] {
  const P = faces.positions, I = faces.indices, n = I.length / 3;
  const ids: number[] = [];
  for (let f = 0; f < n; f++) if (isVoid(f)) ids.push(f);
  if (!ids.length) return [];
  const box = ids.map(f => {
    const b = [Infinity, Infinity, Infinity, -Infinity, -Infinity, -Infinity];
    for (let k = 0; k < 3; k++) for (let c = 0; c < 3; c++) { const v = P[I[f * 3 + k] * 3 + c]; b[c] = Math.min(b[c], v); b[c + 3] = Math.max(b[c + 3], v); }
    return b;
  });
  const parent = ids.map((_, i) => i);
  const find = (i: number): number => parent[i] === i ? i : (parent[i] = find(parent[i]));
  for (let i = 0; i < ids.length; i++) for (let j = i + 1; j < ids.length; j++) {
    if (faces.facePands[ids[i]] !== faces.facePands[ids[j]]) continue;
    const a = box[i], b = box[j];
    if (a[0] - TOUCH_M <= b[3] && b[0] - TOUCH_M <= a[3] && a[1] - TOUCH_M <= b[4] && b[1] - TOUCH_M <= a[4] && a[2] - TOUCH_M <= b[5] && b[2] - TOUCH_M <= a[5]) parent[find(i)] = find(j);
  }
  const groups = new Map<number, number[]>();
  ids.forEach((f, i) => { const r = find(i); let g = groups.get(r); if (!g) groups.set(r, g = []); g.push(f); });
  const out: VoidMouth[] = [];
  for (const group of groups.values()) {
    // The back panel's plane: of the vertical facings (normals binned to 5 degrees, either sign), the one whose area
    // stands most in one plane. The jambs' facing splits in two planes a void's width apart, the back's does not (its
    // lining box's two faces lie a lining apart; the jambs' and soffit's ends are thin).
    const bins = new Map<number, {area: number; nx: number; nz: number; planes: [number, number][]}>();
    let vertical = 0;
    for (const f of group) {
      const a = I[f * 3] * 3, b = I[f * 3 + 1] * 3, c = I[f * 3 + 2] * 3;
      const ux = P[b] - P[a], uy = P[b + 1] - P[a + 1], uz = P[b + 2] - P[a + 2], wx = P[c] - P[a], wy = P[c + 1] - P[a + 1], wz = P[c + 2] - P[a + 2];
      let nx = uy * wz - uz * wy, nz = ux * wy - uy * wx;
      const ny = uz * wx - ux * wz, l = Math.hypot(nx, nz);
      if (l < 1e-9 || Math.abs(ny) > l * 0.2) continue;
      nx /= l; nz /= l;
      if (nx < -1e-9 || (Math.abs(nx) <= 1e-9 && nz < 0)) { nx = -nx; nz = -nz; }
      const key = Math.round(Math.atan2(nz, nx) * 180 / Math.PI / 5), area = l / 2;
      const e = bins.get(key) ?? {area: 0, nx: 0, nz: 0, planes: []};
      e.area += area; e.nx += nx * area; e.nz += nz * area; vertical += area;
      e.planes.push([(nx * (P[a] + P[b] + P[c]) + nz * (P[a + 2] + P[b + 2] + P[c + 2])) / 3, area]);
      bins.set(key, e);
    }
    let back: {nx: number; nz: number; s: number; share: number} | null = null;
    for (const e of bins.values()) {
      if (e.area < vertical * 0.1) continue;
      let best = 0, at = 0;
      for (const [s0] of e.planes) { const near = e.planes.reduce((t, [s1, w]) => t + (Math.abs(s1 - s0) <= 0.1 ? w : 0), 0); if (near > best) { best = near; at = s0; } }
      const share = best / e.area;
      if (!back || share > back.share + 1e-6) back = {nx: e.nx, nz: e.nz, s: at, share};
    }
    if (!back) continue;
    const nl = Math.hypot(back.nx, back.nz), nx = back.nx / nl, nz = back.nz / nl, sBack = back.s;
    let sMin = Infinity, sMax = -Infinity, tMin = Infinity, tMax = -Infinity, yMin = Infinity, yMax = -Infinity;
    for (const f of group) for (let k = 0; k < 3; k++) {
      const v = I[f * 3 + k] * 3, s = nx * P[v] + nz * P[v + 2], t = -nz * P[v] + nx * P[v + 2];
      sMin = Math.min(sMin, s); sMax = Math.max(sMax, s); tMin = Math.min(tMin, t); tMax = Math.max(tMax, t); yMin = Math.min(yMin, P[v + 1]); yMax = Math.max(yMax, P[v + 1]);
    }
    // The mouth is the end of the void away from its back; the street lies beyond it.
    const outward = sMax - sBack >= sBack - sMin ? 1 : -1, s = outward > 0 ? sMax : sMin;
    const at = (t: number, y: number): [number, number, number] => [nx * s - nz * t, y, nz * s + nx * t];
    const normal: [number, number, number] = [nx * outward, 0, nz * outward];
    // Counter-clockwise seen from outside: with the normal n and up y, the right-hand tangent is y x n.
    const right = [normal[2], 0, -normal[0]], tDir = (-nz * right[0] + nx * right[2]) > 0 ? 1 : -1;
    const t0 = tDir > 0 ? tMin : tMax, t1 = tDir > 0 ? tMax : tMin;
    out.push({pand: faces.facePands[group[0]], corners: [at(t0, yMin), at(t1, yMin), at(t1, yMax), at(t0, yMax)], normal});
  }
  return out;
}

/** Faces as the LOD2 baker collects them (build-landmark-lods.ts collectFaces): per-vertex colour and uv, per-face material. */
export interface LodFacesFull<M> extends LodFaces { colours: number[]; uvs: number[]; faceMaterials: M[] }

/**
 * `faces` with every void face removed and each mouth appended as two faces (four new vertices) taking the material,
 * colour and pand of its void. Returns the input itself when there is no void.
 */
export function closeRetailVoids<M>(faces: LodFacesFull<M>, isVoid: (face: number) => boolean): {faces: LodFacesFull<M>; mouths: number; removed: number} {
  const mouths = voidMouths(faces, isVoid);
  if (!mouths.length) return {faces, mouths: 0, removed: 0};
  const n = faces.indices.length / 3, out: LodFacesFull<M> = {positions: faces.positions.slice(), colours: faces.colours.slice(), uvs: faces.uvs.slice(), indices: [], faceMaterials: [], facePands: []};
  const firstOf = new Map<number, number>();
  let removed = 0;
  for (let f = 0; f < n; f++) {
    if (isVoid(f)) { removed++; if (!firstOf.has(faces.facePands[f])) firstOf.set(faces.facePands[f], f); continue; }
    out.indices.push(faces.indices[f * 3], faces.indices[f * 3 + 1], faces.indices[f * 3 + 2]);
    out.faceMaterials.push(faces.faceMaterials[f]); out.facePands.push(faces.facePands[f]);
  }
  for (const m of mouths) {
    const src = firstOf.get(m.pand)!, v0 = faces.indices[src * 3], base = out.positions.length / 3;
    for (const c of m.corners) { out.positions.push(...c); out.colours.push(faces.colours[v0 * 3], faces.colours[v0 * 3 + 1], faces.colours[v0 * 3 + 2]); out.uvs.push(0, 0); }
    out.indices.push(base, base + 1, base + 2, base, base + 2, base + 3);
    out.faceMaterials.push(faces.faceMaterials[src], faces.faceMaterials[src]); out.facePands.push(m.pand, m.pand);
  }
  return {faces: out, mouths: mouths.length, removed};
}
