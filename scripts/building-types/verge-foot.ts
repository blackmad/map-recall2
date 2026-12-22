/**
 * Close the open foot of a published unit's overhanging gable ends in place (generate.ts vergeFoot): the units were built
 * from older specs and per-area facts, so a full regeneration would move other vertices. Everything already in the file
 * stays; each gable end gains one quad (two triangles) in its own material. Returns the quads added; 0 when the foot is
 * already there or the unit has no overhanging gable.
 */
import type {Document, Primitive} from '@gltf-transform/core';

type P3 = [number, number, number];
const near = (a: number, b: number, tol = 0.012) => Math.abs(a - b) < tol;

export function closeVergeFoot(doc: Document, ridge: 'long' | 'short', eavesOverhangM: number, vergeOverhangM: number, nominal: {L0: number; W0: number}): number {
  if (!(eavesOverhangM > 0) || !(vergeOverhangM > 0)) return 0;
  const along = ridge === 'long' ? 0 : 2, across = 2 - along;
  let added = 0;
  for (const node of doc.getRoot().listNodes()) {
    const mesh = node.getMesh(); if (!mesh) continue;
    const m = node.getWorldMatrix(), world = (p: number[]): P3 => [m[0] * p[0] + m[12], m[5] * p[1] + m[13], m[10] * p[2] + m[14]];
    if ([1, 2, 4, 6, 8, 9].some(i => Math.abs(m[i]) > 1e-6)) throw new Error('unit node is rotated');
    const read = (prim: Primitive) => { const a = prim.getAttribute('POSITION')!, e: number[] = []; return Array.from({length: a.getCount()}, (_, i) => world(a.getElement(i, e))); };
    const end = (ridge === 'long' ? nominal.L0 : nominal.W0) / 2 + vergeOverhangM; // the plane the gable ends stand in (generate.ts roofSolid)
    for (const prim of mesh.listPrimitives()) {
      if (/roof|slate|bitumen/i.test(String((prim.getMaterial()?.getExtras() as {materialSlot?: string})?.materialSlot))) continue;
      const pts = read(prim), idx = prim.getIndices()!.getArray()!;
      const quads: {at: number; hw: number; eaves: number; y0: number; b: number}[] = [];
      for (let t = 0; t < idx.length; t += 3) {
        const tri = [pts[idx[t]], pts[idx[t + 1]], pts[idx[t + 2]]], at = tri[0][along];
        if (!near(Math.abs(at), end) || !tri.every(p => near(p[along], at, 0.003))) continue;
        const top = tri.reduce((a, p) => (p[1] > a[1] ? p : a)), base = tri.filter(p => p !== top);
        if (!near(top[across], 0) || !near(base[0][1], base[1][1]) || !near(base[0][across], -base[1][across])) continue;
        const hw = Math.abs(base[0][across]), eaves = (base[0][1] + base[1][1]) / 2, tan = (top[1] - eaves) / hw;
        quads.push({at, hw, eaves, y0: eaves - eavesOverhangM * tan, b: hw + eavesOverhangM});
      }
      const open = quads.filter(q => !pts.some(p => near(p[along], q.at, 0.003) && near(p[1], q.y0) && near(Math.abs(p[across]), q.b)));
      if (!open.length) continue;
      const count = pts.length, positions: P3[] = [], normals: P3[] = [], uvs: [number, number][] = [], indices: number[] = [];
      for (const q of open) {
        const o = count + positions.length, s = Math.sign(q.at);
        for (const [t, y] of [[-q.b, q.y0], [q.b, q.y0], [q.hw, q.eaves], [-q.hw, q.eaves]]) {
          const p: P3 = [0, y, 0], n: P3 = [0, 0, 0];
          p[along] = q.at; p[across] = t; n[along] = s;
          positions.push(p); normals.push(n); uvs.push([t, y]);
        }
        // counter-clockwise seen from outside: along x the (z, y) order turns the other way round than along z
        indices.push(...((along === 0) === (s > 0) ? [0, 2, 1, 0, 3, 2] : [0, 1, 2, 0, 2, 3]).map(i => o + i));
      }
      const grow = (name: string, values: number[][]) => {
        const a = prim.getAttribute(name)!, old = a.getArray()!, size = a.getElementSize();
        const next = new (old.constructor as new (n: number) => typeof old)(old.length + values.length * size);
        next.set(old as never); a.setArray(next);
        values.forEach((v, i) => a.setElement(count + i, v));
      };
      grow('POSITION', positions.map(p => [(p[0] - m[12]) / m[0], (p[1] - m[13]) / m[5], (p[2] - m[14]) / m[10]]));
      grow('NORMAL', normals); grow('TEXCOORD_0', uvs);
      const all = [...idx, ...indices];
      prim.getIndices()!.setArray(count + positions.length < 65536 ? Uint16Array.from(all) : Uint32Array.from(all));
      added += open.length;
    }
  }
  return added;
}
