// Shop-interior record -> three.js (lane shop-interiors-20261211): the Shopfronts gallery's lit room, built exactly as
// its old build3DInteriorModels built it (same classes, segment counts and material settings). THREE comes in as a
// parameter (the gallery's global), and so do textures: the gallery owns its canvas makers and answers `texFor`.

import type { GroupNode, Mat, SceneNode, TexRef } from './ir.js';

/* The slice of three.js used here, typed loosely so the gallery's global (any build) fits. */
type Obj3 = { position: { set(x: number, y: number, z: number): unknown }; rotation: { set(x: number, y: number, z: number): unknown }; scale: { set(x: number, y: number, z: number): unknown } };
type Group3 = Obj3 & { add(o: unknown): unknown };
type Ctor = new (...a: never[]) => unknown;
export type ThreeLike = {
  Group: Ctor; Mesh: Ctor;
  BoxGeometry: Ctor; CylinderGeometry: Ctor; SphereGeometry: Ctor; ConeGeometry: Ctor; TorusGeometry: Ctor; PlaneGeometry: Ctor;
  MeshStandardMaterial: Ctor; MeshLambertMaterial: Ctor; MeshBasicMaterial: Ctor;
};
export type TexFor = (ref: TexRef) => unknown;

const make = (C: Ctor, ...a: unknown[]): unknown => new (C as unknown as new (...x: unknown[]) => unknown)(...a);

/** Builds the record as a THREE.Group. Materials and textures shared in the record stay shared. */
export function interiorToThree(THREE: ThreeLike, root: GroupNode, texFor: TexFor): unknown {
  const mats = new Map<Mat, unknown>(), texs = new Map<TexRef, unknown>();
  const tex = (r: TexRef): unknown => { if (!texs.has(r)) texs.set(r, texFor(r)); return texs.get(r); };
  const mat = (m: Mat): unknown => {
    let out = mats.get(m);
    if (out) return out;
    const o: Record<string, unknown> = {};
    if (m.kind !== 'basic' || !m.tex || m.hex !== 0xffffff) o.color = m.hex;
    if (m.tex) o.map = tex(m.tex);
    if (m.opacity !== undefined) { o.transparent = true; o.opacity = m.opacity; }
    if (m.kind === 'standard') {
      if (m.emissive !== undefined) o.emissive = m.emissive;
      if (m.ei !== undefined) o.emissiveIntensity = m.ei;
      if (m.rough !== undefined) o.roughness = m.rough;
      if (m.metal !== undefined) o.metalness = m.metal;
    }
    out = make(m.kind === 'standard' ? THREE.MeshStandardMaterial : m.kind === 'lambert' ? THREE.MeshLambertMaterial : THREE.MeshBasicMaterial, o);
    mats.set(m, out);
    return out;
  };
  const geo = (kind: string, p: number[]): unknown => {
    switch (kind) {
      case 'box': return make(THREE.BoxGeometry, ...p);
      case 'cyl': return make(THREE.CylinderGeometry, ...p);
      case 'sph': return make(THREE.SphereGeometry, ...p);
      case 'cone': return make(THREE.ConeGeometry, ...p);
      case 'torus': return make(THREE.TorusGeometry, ...p);
      default: return make(THREE.PlaneGeometry, ...p);
    }
  };
  const build = (n: SceneNode): Obj3 => {
    const o = (n.kind === 'group' ? make(THREE.Group) : make(THREE.Mesh, geo(n.kind, n.params), mat(n.mat))) as Obj3;
    o.position.set(n.position.x, n.position.y, n.position.z);
    o.rotation.set(n.rotation.x, n.rotation.y, n.rotation.z);
    o.scale.set(n.scale.x, n.scale.y, n.scale.z);
    if (n.kind === 'group') for (const c of n.children) (o as Group3).add(build(c));
    return o;
  };
  return build(root);
}
