/**
 * Runs the face resolver (src/canalRecall/landmarks/faceResolver.ts) on a glTF document in place. Works on a model fresh from its builder and on a
 * shipped GLB: untouched triangles keep their vertices bit for bit, new corners land on the file's own rounding grid, and `pandRanges`
 * (street chunks) are carried along.
 */
import type {Accessor, Document, Primitive} from '@gltf-transform/core';
import {OPENING_MATERIAL} from '../../src/canalRecall/landmarks/geometryAudit';
import type {ResolverOptions, V3} from '../../src/canalRecall/landmarks/faceGeometry';
import {spreadSheets} from '../../src/canalRecall/landmarks/sheetSpread';
import {resolveFaces, type Corner} from '../../src/canalRecall/landmarks/faceResolver';

export interface ResolveReport {/** Fronts of small parts moved out. */ moved: number; trianglesBefore: number; trianglesAfter: number; cut: number; removedArea: number; seeThroughPairs: number; failed: number}

export function resolveDocument(doc: Document, options: Partial<ResolverOptions> & {/** Move the fronts of small parts out before cutting (default true). */ sheets?: boolean; /** Also cut behind fronts that rounding brought back a millimetre or two after their move. */ recut?: boolean; /** Fronts at these places stay where they are, and the wall is cut behind them. */ hold?: {at: V3; reach: number}[]} = {}): ResolveReport {
  const root = doc.getRoot(), mats = root.listMaterials();
  const materials = mats.map(m => {
    const slot = (m.getExtras() as {materialSlot?: string} | null)?.materialSlot;
    return {name: m.getName(), seeThrough: m.getAlphaMode() !== 'OPAQUE', opening: slot ? ['glass', 'frame', 'door'].includes(slot) : OPENING_MATERIAL.test(m.getName())};
  });
  materials.push({name: '', seeThrough: false, opening: false});
  const positions: number[] = [], indices: number[] = [], triMaterial: number[] = [], triGroup: number[] = [];
  const prims: {prim: Primitive; world: number[]; base: number; verts: number; first: number; count: number; index: number[]}[] = [], seen = new Set<Primitive>();
  for (const node of root.listNodes()) {
    const mesh = node.getMesh(); if (!mesh) continue;
    const m = node.getWorldMatrix();
    for (const prim of mesh.listPrimitives()) {
      const pos = prim.getAttribute('POSITION');
      if (prim.getMode() !== 4 || !pos) continue;
      if (seen.has(prim)) throw new Error('a mesh drawn by two nodes cannot be resolved in place');
      seen.add(prim);
      const base = positions.length / 3, v = [0, 0, 0];
      for (let i = 0; i < pos.getCount(); i++) {
        pos.getElement(i, v);
        for (let r = 0; r < 3; r++) positions.push(m[r] * v[0] + m[4 + r] * v[1] + m[8 + r] * v[2] + m[12 + r]);
      }
      const ia = prim.getIndices(), index = Array.from({length: ia ? ia.getCount() : pos.getCount()}, (_, i) => (ia ? ia.getScalar(i) : i));
      const at = prim.getMaterial() ? mats.indexOf(prim.getMaterial()!) : materials.length - 1;
      prims.push({prim, world: [...m], base, verts: pos.getCount(), first: triMaterial.length, count: index.length / 3, index});
      for (let i = 0; i < index.length; i += 3) { indices.push(base + index[i], base + index[i + 1], base + index[i + 2]); triMaterial.push(at); triGroup.push(prims.length - 1); }
    }
  }
  // A stored file has been rounded, often twice, to steps of up to about 6 mm: ties, flatness, the lip and the 3 cm have to allow for that.
  const stored = prims.some(p => p.prim.getAttribute('POSITION')!.getComponentType() !== 5126), r = stored ? 0.004 : 0.002;
  const opts = {...options, gap: (options.gap ?? 0.03) + r, tie: r, flat: r, lip: options.lip ?? Math.max(0.003, r)};
  const box = {min: [Infinity, Infinity, Infinity] as V3, max: [-Infinity, -Infinity, -Infinity] as V3};
  positions.forEach((x, i) => { box.min[i % 3] = Math.min(box.min[i % 3], x); box.max[i % 3] = Math.max(box.max[i % 3], x); });
  const moves = options.sheets === false ? {shift: new Map<number, V3>(), distances: []} : spreadSheets({positions, indices, triMaterial, materials, triGroup}, {...opts, ...(stored ? {inside: box} : {})});
  const shifted = moves.shift;
  for (const {prim, world, base, verts} of prims) {
    const pos = prim.getAttribute('POSITION')!, local = inverse3(world);
    if (![...shifted.keys()].some(v => v >= base && v < base + verts)) continue;
    const own = extend(doc, pos, []), e: number[] = [];
    for (const [v, by] of shifted) {
      if (v < base || v >= base + verts) continue;
      own.getElement(v - base, e);
      const next = e.map((x, c) => x + local[c] * by[0] + local[3 + c] * by[1] + local[6 + c] * by[2]);
      own.setElement(v - base, own.getComponentType() === 5126 || own.getNormalized() ? next : next.map(Math.round));
      own.getElement(v - base, e);
      for (let c = 0; c < 3; c++) positions[v * 3 + c] = world[c] * e[0] + world[4 + c] * e[1] + world[8 + c] * e[2] + world[12 + c];
    }
    prim.setAttribute('POSITION', own);
  }
  // Rounding brings some of the moved fronts back a millimetre or two. They still stand 3 cm clear, so they are not cut as well, which would cost thousands of triangles.
  const res = resolveFaces({positions, indices, triMaterial, materials, triGroup}, {...opts, gap: options.recut ? opts.gap : opts.gap - r * 0.8});
  // The new triangles of a face take the place of its first triangle; the others go.
  const byTri = new Map<number, [Corner, Corner, Corner][]>();
  for (const c of res.cuts) { for (const t of c.tris) byTri.set(t, []); byTri.set(Math.min(...c.tris), c.pieces); }
  let after = 0;
  for (const {prim, world, first, count, index} of prims) {
    let touched = false;
    for (let t = 0; t < count && !touched; t++) touched = byTri.has(first + t);
    if (!touched) { after += count; continue; }
    const semantics = prim.listSemantics(), attrs = semantics.map(s => prim.getAttribute(s)!), n0 = attrs[0].getCount();
    const added: number[][][] = attrs.map(() => []), next: number[] = [], shift = new Int32Array(count + 1), made = new Map<string, number>();
    const local = inverse3(world);
    const corner = ({tri: all, w, lift, normal}: Corner): number => {
      const tri = all - first, v = [index[tri * 3], index[tri * 3 + 1], index[tri * 3 + 2]], whole = w.indexOf(1);
      if (whole >= 0 && !normal) return v[whole];
      const value = attrs.map((a, k) => {
        const e = v.map(i => a.getElement(i, []) as number[]);
        const out = e[0].map((_, c) => w[0] * e[0][c] + w[1] * e[1][c] + w[2] * e[2][c]);
        if (lift && semantics[k] === 'POSITION') return out.map((x, c) => x + local[c] * lift[0] + local[3 + c] * lift[1] + local[6 + c] * lift[2]);
        if (normal && semantics[k] === 'NORMAL') { const q = [0, 1, 2].map(c => world[c * 4] * normal[0] + world[c * 4 + 1] * normal[1] + world[c * 4 + 2] * normal[2]), l = Math.hypot(...q) || 1; return q.map(x => x / l); }
        if (semantics[k] === 'NORMAL') { const l = Math.hypot(...out) || 1; return out.map(x => x / l); }
        return out;
      });
      const key = value.map((e, k) => e.map(x => Math.round(x / stepOf(attrs[k]))).join(',')).join(';');
      let id = made.get(key);
      if (id === undefined) { id = n0 + made.size; made.set(key, id); value.forEach((e, k) => added[k].push(e)); }
      return id;
    };
    for (let t = 0; t < count; t++) {
      shift[t] = next.length / 3;
      const pieces = byTri.get(first + t);
      if (!pieces) { next.push(index[t * 3], index[t * 3 + 1], index[t * 3 + 2]); continue; }
      for (const p of pieces) { const [a, b, c] = p.map(corner); if (a !== b && b !== c && a !== c) next.push(a, b, c); }
    }
    shift[count] = next.length / 3;
    after += next.length / 3;
    const extras = prim.getExtras() as {pandRanges?: number[][]} | null;
    if (extras?.pandRanges) prim.setExtras({...extras, pandRanges: extras.pandRanges.map(([pand, f, n, ...rest]) => [pand, shift[Math.min(f, count)], shift[Math.min(f + n, count)] - shift[Math.min(f, count)], ...rest]).filter(r => r[2] > 0)});
    if (!next.length) { prim.dispose(); continue; }
    // Accessors can be shared between primitives: this one gets its own.
    attrs.forEach((a, k) => { if (added[k].length) prim.setAttribute(semantics[k], extend(doc, a, added[k])); });
    const verts = n0 + made.size, old = prim.getIndices();
    prim.setIndices(doc.createAccessor().setType('SCALAR').setArray(verts > 65535 ? new Uint32Array(next) : new Uint16Array(next)).setBuffer(old?.getBuffer() ?? attrs[0].getBuffer()));
  }
  return {moved: moves.distances.length, trianglesBefore: triMaterial.length, trianglesAfter: after, cut: res.cuts.length, removedArea: res.removedArea, seeThroughPairs: res.seeThroughPairs, failed: res.failed};
}

const FULL: Record<number, number> = {5120: 127, 5121: 255, 5122: 32767, 5123: 65535};
/** One step of the accessor's stored numbers, in the units getElement returns. */
function stepOf(a: Accessor): number { const t = a.getComponentType(); return t === 5126 ? 1e-6 : a.getNormalized() ? 1 / FULL[t] : 1; }
function extend(doc: Document, a: Accessor, rows: number[][]): Accessor {
  const old = a.getArray()!, size = a.getElementSize(), n0 = a.getCount(), arr = new (old.constructor as new (n: number) => typeof old)(old.length + rows.length * size);
  arr.set(old as never);
  const out = doc.createAccessor(a.getName()).setType(a.getType()).setNormalized(a.getNormalized()).setArray(arr).setBuffer(a.getBuffer());
  rows.forEach((r, i) => out.setElement(n0 + i, a.getComponentType() === 5126 || a.getNormalized() ? r : r.map(Math.round)));
  return out;
}

/** Inverse of a column-major 4x4's linear part, as three columns. */
function inverse3(m: number[]): number[] {
  const [a, b, c, d, e, f, g, h, i] = [m[0], m[1], m[2], m[4], m[5], m[6], m[8], m[9], m[10]], det = a * (e * i - f * h) - d * (b * i - c * h) + g * (b * f - c * e);
  return [e * i - f * h, c * h - b * i, b * f - c * e, f * g - d * i, a * i - c * g, c * d - a * f, d * h - e * g, b * g - a * h, a * e - b * d].map(x => x / det);
}
