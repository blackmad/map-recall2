/**
 * A glTF document as one triangle soup in world space. Moved verbatim out of scripts/audit-glb-quality.ts
 * (2026-12-11), which still exports it: the footprint audits remember results by the text of the code that made
 * them (scripts/gate/derived.ts), and this function is part of that code while the rest of that script is not.
 */
import type {TriSoup} from '../../src/canalRecall/landmarks/glbQuality';

export function soupFromDocument(doc: import('@gltf-transform/core').Document): TriSoup {
  const pos: number[] = [];
  const idx: number[] = [];
  const ds: number[] = [];
  // Linings of declared open retail bays (TriSoup.retailBay): only when a material says so.
  const bay: number[] = [];
  let bays = false;
  for (const node of doc.getRoot().listNodes()) {
    const mesh = node.getMesh();
    if (!mesh) continue;
    const m = node.getWorldMatrix();
    for (const prim of mesh.listPrimitives()) {
      if (prim.getMode() !== 4) continue;
      const position = prim.getAttribute('POSITION');
      if (!position) continue;
      const base = pos.length / 3;
      const v: number[] = [0, 0, 0];
      for (let i = 0; i < position.getCount(); i++) {
        position.getElement(i, v);
        pos.push(
          m[0] * v[0] + m[4] * v[1] + m[8] * v[2] + m[12],
          m[1] * v[0] + m[5] * v[1] + m[9] * v[2] + m[13],
          m[2] * v[0] + m[6] * v[1] + m[10] * v[2] + m[14],
        );
      }
      const index = prim.getIndices();
      const n = index ? index.getCount() : position.getCount();
      // Mirrored transforms flip winding.
      const doubleSided = prim.getMaterial()?.getDoubleSided() ? 1 : 0;
      const isBay = (prim.getMaterial()?.getExtras() as {canalhouseSurface?: string} | undefined)?.canalhouseSurface === 'void' ? 1 : 0;
      if (isBay) bays = true;
      const det = m[0] * (m[5] * m[10] - m[6] * m[9]) - m[4] * (m[1] * m[10] - m[2] * m[9]) + m[8] * (m[1] * m[6] - m[2] * m[5]);
      for (let i = 0; i + 2 < n; i += 3) {
        const a = index ? index.getScalar(i) : i, b = index ? index.getScalar(i + 1) : i + 1, c = index ? index.getScalar(i + 2) : i + 2;
        if (det < 0) idx.push(base + a, base + c, base + b); else idx.push(base + a, base + b, base + c);
        ds.push(doubleSided);
        bay.push(isBay);
      }
    }
  }
  return {positions: new Float32Array(pos), indices: new Uint32Array(idx), doubleSided: new Uint8Array(ds), ...(bays ? {retailBay: new Uint8Array(bay)} : {})};
}
