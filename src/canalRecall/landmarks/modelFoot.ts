// The foot of a hand-built model runs on into the ground. Such a model ends in a flat plane at its floor, and the pavement
// round it is never flat: at 79 of the 84 models stage-model-bases.ts lifts, a part of the walls ended up to 30 cm over the
// pavement, and the sun shone through under them (the Bijenkorf, 52.373641,4.893909). Every vertex at floor level goes down,
// except of a face that looks up: a floor inside stays a floor.
import type { BufferAttribute, InterleavedBufferAttribute, Matrix4, Mesh, Object3D } from 'three';

export const FOOT = {
  /** How far the foot goes down, and up to which height over the model's zero a vertex belongs to it, m. */
  deepM: 0.6, floorM: 0.03,
  /** A model with parts further down than this has its own foundation, or is a bridge or a boat: left as it is. */
  ownFootM: 0.3,
  /** A normal pointing up more than this is a floor's. */
  upMin: 0.5,
} as const;

/** The two kinds of three.js buffer this needs; passed in because the page's three.js is a bundle of its own. */
export interface FootThree { BufferAttribute: new (array: Float32Array, itemSize: number) => BufferAttribute; Vector3: new () => { x: number; y: number; z: number; set(x: number, y: number, z: number): unknown; applyMatrix4(m: Matrix4): unknown; transformDirection(m: Matrix4): unknown } }

/** Lowers the foot of a freshly loaded model (its root at the model's own zero, y up). `deepM`: this model's own depth (ownGround/modelBases.ts). Returns the vertices moved. */
export function sinkFoot(three: FootThree, root: Object3D, deepM: number = FOOT.deepM): number {
  let moved = 0;
  root.updateMatrixWorld(true);
  const toRoot = root.matrixWorld.clone().invert(), at = new three.Vector3(), n = new three.Vector3(), done = new Set<unknown>();
  let lowest = Infinity;
  root.traverse(o => { const mesh = o as Mesh; if (!mesh.isMesh || !mesh.geometry?.attributes.position) return; mesh.geometry.boundingBox ?? mesh.geometry.computeBoundingBox(); const b = mesh.geometry.boundingBox!.clone().applyMatrix4(toRoot.clone().multiply(mesh.matrixWorld)); lowest = Math.min(lowest, b.min.y); });
  if (lowest > FOOT.floorM) return 0;
  // A foundation of its own stays as built, unless the model was set to its street and must reach a lower yard: then its bottom does.
  const founded = lowest < -FOOT.ownFootM;
  if (founded && deepM <= FOOT.deepM) return 0;
  root.traverse(o => {
    const mesh = o as Mesh, geometry = mesh.isMesh ? mesh.geometry : null, p = geometry?.attributes.position as BufferAttribute | InterleavedBufferAttribute | undefined, normal = geometry?.attributes.normal;
    // A geometry two meshes share stands at two heights; an instanced or skinned one is no wall.
    if (!geometry || !p || done.has(geometry) || (mesh as { isInstancedMesh?: boolean }).isInstancedMesh || (mesh as { isSkinnedMesh?: boolean }).isSkinnedMesh) return;
    done.add(geometry);
    const m = toRoot.clone().multiply(mesh.matrixWorld), back = m.clone().invert(), e = m.elements;
    let out: Float32Array | null = null;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
      const up = e[1] * x + e[5] * y + e[9] * z + e[13], down = founded ? up + deepM : deepM;
      if (up > FOOT.floorM || down <= 0 || (founded && up < -FOOT.floorM && up > lowest + FOOT.floorM)) continue;
      if (normal) { n.set(normal.getX(i), normal.getY(i), normal.getZ(i)); n.transformDirection(m); if (n.y > FOOT.upMin) continue; }
      if (!out) { out = new Float32Array(p.count * 3); for (let k = 0; k < p.count; k++) { out[k * 3] = p.getX(k); out[k * 3 + 1] = p.getY(k); out[k * 3 + 2] = p.getZ(k); } }
      at.set(x, y, z); at.applyMatrix4(m); at.y -= down; at.applyMatrix4(back);
      out[i * 3] = at.x; out[i * 3 + 1] = at.y; out[i * 3 + 2] = at.z; moved++;
    }
    if (!out) return;
    geometry.setAttribute('position', new three.BufferAttribute(out, 3));
    geometry.boundingBox = null; geometry.boundingSphere = null; geometry.computeBoundingBox(); geometry.computeBoundingSphere();
  });
  // The model still stands by its floor, not by the end of its foot: whoever sets it down reads this (standingMinY).
  if (moved) root.userData.footLowest = lowest;
  return moved;
}

/** The height a model stands on: its lowest point as it was before its foot went down. `minY` is the lowest point now. */
export const standingMinY = (root: Object3D, minY: number): number => typeof root.userData.footLowest === 'number' ? Math.max(minY, root.userData.footLowest) : minY;
