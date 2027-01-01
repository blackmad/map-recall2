// The foot of a hand-built model runs on into the ground. Such a model ends in a flat plane at its floor, and the pavement
// round it is never flat: at 79 of the 84 models stage-model-bases.ts lifts, a part of the walls ended up to 30 cm over the
// pavement, and the sun shone through under them (the Bijenkorf, 52.373641,4.893909). Every vertex at floor level goes down,
// except of a face that looks up: a floor inside stays a floor.
import type { BufferAttribute, InterleavedBufferAttribute, Matrix4, Mesh, Object3D } from 'three';
import { ensureGeometryBounds, borrowPositions } from '../rendererShared/fastBounds.js';

export const FOOT = {
  /** How far the foot goes down, and up to which height over the model's zero a vertex belongs to it, m. */
  deepM: 0.6, floorM: 0.03,
  /** A model with parts further down than this has its own foundation, or is a bridge or a boat: left as it is. Kits end their
   *  walls 0.46 m down (FLOOR, nieuwendammerdijk-oost-builder.ts): too short for a sloping street, so those go down as well. */
  ownFootM: 0.49,
  /** A normal pointing up more than this is a floor's. */
  upMin: 0.5,
} as const;

/** The two kinds of three.js buffer this needs; passed in because the page's three.js is a bundle of its own. */
export interface FootThree { BufferAttribute: new (array: Float32Array, itemSize: number) => BufferAttribute; Vector3: new () => { x: number; y: number; z: number; set(x: number, y: number, z: number): unknown; applyMatrix4(m: Matrix4): unknown; transformDirection(m: Matrix4): unknown } }

/** Lowers the foot of a freshly loaded model (its root at the model's own zero, y up), sliced into per-mesh steps for `_inTurns`. */
export function sinkFootSteps(three: FootThree, root: Object3D): (() => void)[] {
  const meshes: Mesh[] = [];
  root.updateMatrixWorld(true);
  const bound = (g: Mesh['geometry']): void => { if (!ensureGeometryBounds(three, g)) { g.computeBoundingBox(); g.computeBoundingSphere(); } };
  const toRoot = root.matrixWorld.clone().invert();
  let lowest = Infinity;
  root.traverse(o => {
    const mesh = o as Mesh;
    if (!mesh.isMesh || !mesh.geometry?.attributes.position) return;
    if (!mesh.geometry.boundingBox) bound(mesh.geometry);
    const b = mesh.geometry.boundingBox!.clone().applyMatrix4(toRoot.clone().multiply(mesh.matrixWorld));
    lowest = Math.min(lowest, b.min.y);
    meshes.push(mesh);
  });
  if (lowest < -FOOT.ownFootM || lowest > FOOT.floorM || !meshes.length) return [];
  const at = new three.Vector3(), n = new three.Vector3(), done = new Set<unknown>();
  let moved = 0;
  const steps: (() => void)[] = meshes.map(mesh => () => {
    const geometry = mesh.geometry, p = geometry?.attributes.position as BufferAttribute | InterleavedBufferAttribute | undefined, normal = geometry?.attributes.normal;
    if (!geometry || !p || done.has(geometry) || (mesh as { isInstancedMesh?: boolean }).isInstancedMesh || (mesh as { isSkinnedMesh?: boolean }).isSkinnedMesh) return;
    done.add(geometry);
    const m = toRoot.clone().multiply(mesh.matrixWorld), back = m.clone().invert(), e = m.elements;
    const xyz = borrowPositions(p as unknown as Parameters<typeof borrowPositions>[0]);
    let out: Float32Array | null = null;
    for (let i = 0; i < p.count; i++) {
      const x = xyz[i * 3], y = xyz[i * 3 + 1], z = xyz[i * 3 + 2];
      if (e[1] * x + e[5] * y + e[9] * z + e[13] > FOOT.floorM) continue;
      if (normal) { n.set(normal.getX(i), normal.getY(i), normal.getZ(i)); n.transformDirection(m); if (n.y > FOOT.upMin) continue; }
      out ??= new Float32Array(xyz);
      at.set(x, y, z); at.applyMatrix4(m); at.y -= FOOT.deepM; at.applyMatrix4(back);
      out[i * 3] = at.x; out[i * 3 + 1] = at.y; out[i * 3 + 2] = at.z; moved++;
    }
    if (!out) return;
    geometry.setAttribute('position', new three.BufferAttribute(out, 3));
    geometry.boundingBox = null; geometry.boundingSphere = null; bound(geometry);
  });
  steps.push(() => { if (moved) root.userData.footLowest = lowest; });
  return steps;
}

/** Lowers the foot of a freshly loaded model (its root at the model's own zero, y up). Returns the vertices moved. */
export function sinkFoot(three: FootThree, root: Object3D): number {
  let moved = 0;
  root.updateMatrixWorld(true);
  const bound = (g: Mesh['geometry']): void => { if (!ensureGeometryBounds(three, g)) { g.computeBoundingBox(); g.computeBoundingSphere(); } };
  const toRoot = root.matrixWorld.clone().invert(), at = new three.Vector3(), n = new three.Vector3(), done = new Set<unknown>();
  let lowest = Infinity;
  root.traverse(o => { const mesh = o as Mesh; if (!mesh.isMesh || !mesh.geometry?.attributes.position) return; if (!mesh.geometry.boundingBox) bound(mesh.geometry); const b = mesh.geometry.boundingBox!.clone().applyMatrix4(toRoot.clone().multiply(mesh.matrixWorld)); lowest = Math.min(lowest, b.min.y); });
  if (lowest < -FOOT.ownFootM || lowest > FOOT.floorM) return 0;
  root.traverse(o => {
    const mesh = o as Mesh, geometry = mesh.isMesh ? mesh.geometry : null, p = geometry?.attributes.position as BufferAttribute | InterleavedBufferAttribute | undefined, normal = geometry?.attributes.normal;
    // A geometry two meshes share stands at two heights; an instanced or skinned one is no wall.
    if (!geometry || !p || done.has(geometry) || (mesh as { isInstancedMesh?: boolean }).isInstancedMesh || (mesh as { isSkinnedMesh?: boolean }).isSkinnedMesh) return;
    done.add(geometry);
    const m = toRoot.clone().multiply(mesh.matrixWorld), back = m.clone().invert(), e = m.elements;
    const xyz = borrowPositions(p as unknown as Parameters<typeof borrowPositions>[0]);
    let out: Float32Array | null = null;
    for (let i = 0; i < p.count; i++) {
      const x = xyz[i * 3], y = xyz[i * 3 + 1], z = xyz[i * 3 + 2];
      if (e[1] * x + e[5] * y + e[9] * z + e[13] > FOOT.floorM) continue;
      if (normal) { n.set(normal.getX(i), normal.getY(i), normal.getZ(i)); n.transformDirection(m); if (n.y > FOOT.upMin) continue; }
      out ??= new Float32Array(xyz);
      at.set(x, y, z); at.applyMatrix4(m); at.y -= FOOT.deepM; at.applyMatrix4(back);
      out[i * 3] = at.x; out[i * 3 + 1] = at.y; out[i * 3 + 2] = at.z; moved++;
    }
    if (!out) return;
    geometry.setAttribute('position', new three.BufferAttribute(out, 3));
    geometry.boundingBox = null; geometry.boundingSphere = null; bound(geometry);
  });
  // The model still stands by its floor, not by the end of its foot: whoever sets it down reads this (standingMinY).
  if (moved) root.userData.footLowest = lowest;
  return moved;
}

/** The height a model stands on: its lowest point as it was before its foot went down. `minY` is the lowest point now. */
export const standingMinY = (root: Object3D, minY: number): number => typeof root.userData.footLowest === 'number' ? Math.max(minY, root.userData.footLowest) : minY;
