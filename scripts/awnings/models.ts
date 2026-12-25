// The awnings drawn by hand-made models, read from their GLBs (src/canalRecall/awningCensus.ts).
import path from 'node:path';
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { MeshoptDecoder } from 'meshoptimizer';
import { findAwnings, findCanopies, type AwningTris, type FoundAwning } from '../../src/canalRecall/awningCensus.js';

export const MODELS_DIR = path.resolve(import.meta.dirname, '../../public/canal-drive/models');
await MeshoptDecoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.decoder': MeshoptDecoder });

/** `boxes`: flat canopies too. */
export async function modelAwnings(file: string, boxes = false): Promise<FoundAwning[]> {
  const doc = await io.read(file), parts: AwningTris[] = [];
  for (const node of doc.getRoot().listNodes()) {
    const m = node.getWorldMatrix();
    for (const prim of node.getMesh()?.listPrimitives() ?? []) {
      const pos = prim.getAttribute('POSITION'), ix = prim.getIndices(); if (!pos || prim.getMode() !== 4) continue;
      const n = ix ? ix.getCount() : pos.getCount(), t = new Float64Array(n * 3), v = [0, 0, 0];
      for (let i = 0; i < n; i++) { pos.getElement(ix ? ix.getScalar(i) : i, v); for (let k = 0; k < 3; k++) t[i * 3 + k] = m[k] * v[0] + m[4 + k] * v[1] + m[8 + k] * v[2] + m[12 + k]; }
      parts.push({ material: prim.getMaterial()?.getName() ?? '', t });
    }
  }
  return boxes ? [...findAwnings(parts), ...findCanopies(parts)] : findAwnings(parts);
}
