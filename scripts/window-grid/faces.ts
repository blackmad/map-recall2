/** The wall faces the shader window grid paints in an installed GLB: its `windowGrid` primitives, split into flat connected faces. */
import type { Document, Primitive } from '@gltf-transform/core';
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { MeshoptDecoder } from 'meshoptimizer';
import { windowGridDefaults, windowGridLook } from '../../src/canalRecall/look/windowGridGlsl.ts';
import type { GridBox } from '../../src/canalRecall/look/cutWindows.ts';

export async function openGlb(file: string): Promise<Document> {
  await MeshoptDecoder.ready;
  return new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.decoder': MeshoptDecoder }).read(file);
}
export type GridPrim = { prim: Primitive; box: GridBox; /** Nine metres a triangle. */ positions: number[]; uvs: number[]; index: number[] };
export function gridPrims(doc: Document): GridPrim[] {
  const out: GridPrim[] = [];
  for (const node of doc.getRoot().listNodes()) for (const prim of node.getMesh()?.listPrimitives() ?? []) {
    const e = prim.getMaterial()?.getExtras() as Record<string, unknown> | undefined;
    if (e?.windowGrid !== true || prim.getMode() !== 4) continue;
    const pos = prim.getAttribute('POSITION')!, uv = prim.getAttribute('TEXCOORD_0'); if (!uv) continue;
    const m = node.getWorldMatrix(), idx = prim.getIndices(), n = idx ? idx.getCount() : pos.getCount(), v = [0, 0, 0], t = [0, 0];
    const positions: number[] = [], uvs: number[] = [], index: number[] = [];
    for (let i = 0; i < n; i++) {
      const k = idx ? idx.getScalar(i) : i; index.push(k); pos.getElement(k, v); uv.getElement(k, t);
      positions.push(m[0] * v[0] + m[4] * v[1] + m[8] * v[2] + m[12], m[1] * v[0] + m[5] * v[1] + m[9] * v[2] + m[13], m[2] * v[0] + m[6] * v[1] + m[10] * v[2] + m[14]);
      uvs.push(t[0], t[1]);
    }
    out.push({ prim, positions, uvs, index, box: windowGridLook(e)?.box ?? windowGridDefaults().box });
  }
  return out;
}
