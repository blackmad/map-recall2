// Fewer draws for an articulated model (the player's omafiets, player-vehicles-source.js): every mesh merges into one
// mesh per (rigid part, material), baked into that part's frame, so the parts still steer and spin. The bike drew 18
// primitives plus 18 x-ray twins, 36 draws at every frame-counts pose (2026-12-11); merged it draws 10 + 4 (one
// silhouette twin per part, all materials). `?vehicleMerge=0` keeps the GLB's meshes.

type G = { location?: { search?: string }; __canalRecallVehicleMerge?: boolean };

/** Default on; `?vehicleMerge=0` (or the global false) keeps one mesh per GLB primitive. */
export function vehicleMergeOn(): boolean {
  const g = globalThis as G;
  if (typeof g.__canalRecallVehicleMerge === 'boolean') return g.__canalRecallVehicleMerge;
  return !/[?&]vehicleMerge=0\b/.test(g.location?.search ?? '');
}

/** One rigid part after the merge: its node, its meshes (one per material) and one geometry of all of them (the silhouette). */
export interface RigidPart { node: any; meshes: any[]; silhouette: any }

/**
 * Merge `root`'s visible meshes per rigid part. A mesh belongs to the nearest ancestor (or itself) named in `parts`,
 * else to `root`. Each group's meshes are baked into the part node's frame (node.matrixWorld^-1 x mesh.matrixWorld),
 * merged per material, and added to the node in place of the originals. Hidden meshes (and their subtrees) are left
 * alone. Attributes kept: position, normal, and uv when every merged mesh has one.
 */
export function mergeRigidParts(THREE: any, root: any, parts: readonly string[]): RigidPart[] {
  root.updateMatrixWorld(true);
  const nodes = new Map<any, any[]>();
  const partOf = (o: any): any => { for (let p = o; p; p = p.parent) { if (p === root || parts.includes(p.name)) return p; } return root; };
  const hidden = (o: any): boolean => { for (let p = o; p && p !== root; p = p.parent) if (p.visible === false) return true; return false; };
  root.traverse((o: any) => {
    if (!o.isMesh || o.isSkinnedMesh || hidden(o) || !o.geometry?.attributes?.position) return;
    const node = partOf(o);
    (nodes.get(node) ?? nodes.set(node, []).get(node)!).push(o);
  });
  const out: RigidPart[] = [];
  const inv = new THREE.Matrix4(), m = new THREE.Matrix4(), nm = new THREE.Matrix3(), v = new THREE.Vector3();
  for (const [node, meshes] of nodes) {
    inv.copy(node.matrixWorld).invert();
    // Per material (an array material splits by group).
    const byMaterial = new Map<any, { mesh: any; start: number; count: number }[]>();
    for (const mesh of meshes) {
      const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      const total = mesh.geometry.index ? mesh.geometry.index.count : mesh.geometry.attributes.position.count;
      const groups = Array.isArray(mesh.material) && mesh.geometry.groups.length ? mesh.geometry.groups : [{ start: 0, count: total, materialIndex: 0 }];
      for (const g of groups) {
        const mat = mats[g.materialIndex ?? 0];
        if (!mat) continue;
        (byMaterial.get(mat) ?? byMaterial.set(mat, []).get(mat)!).push({ mesh, start: g.start, count: Math.min(g.count, total - g.start) });
      }
    }
    const bake = (pieces: { mesh: any; start: number; count: number }[]) => {
      const uv = pieces.every(p => p.mesh.geometry.attributes.uv);
      const pos: number[] = [], nor: number[] = [], uvs: number[] = [];
      for (const { mesh, start, count } of pieces) {
        m.multiplyMatrices(inv, mesh.matrixWorld); nm.getNormalMatrix(m);
        const g = mesh.geometry, P = g.attributes.position, N = g.attributes.normal, U = g.attributes.uv, I = g.index;
        // A mirrored transform flips the winding: keep the faces facing out.
        const flip = m.determinant() < 0;
        for (let t = 0; t + 2 < count; t += 3) {
          const tri = [0, 1, 2].map(k => { const at = start + t + k; return I ? I.getX(at) : at; });
          if (flip) tri.reverse();
          for (const i of tri) {
            v.fromBufferAttribute(P, i).applyMatrix4(m); pos.push(v.x, v.y, v.z);
            if (N) { v.fromBufferAttribute(N, i).applyMatrix3(nm).normalize(); nor.push(v.x, v.y, v.z); }
            if (uv) uvs.push(U.getX(i), U.getY(i));
          }
        }
      }
      const geometry = new THREE.BufferGeometry();
      geometry.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      if (nor.length === pos.length) geometry.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); else geometry.computeVertexNormals();
      if (uv) geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
      geometry.computeBoundingSphere();
      geometry.computeBoundingBox();
      return geometry;
    };
    // The originals leave; any child they carry (a node under a mesh) moves to their parent, keeping its world pose.
    for (const mesh of meshes) { for (const child of [...mesh.children]) mesh.parent?.attach(child); mesh.parent?.remove(mesh); }
    const merged: any[] = [];
    for (const [material, pieces] of byMaterial) {
      const mesh = new THREE.Mesh(bake(pieces), material);
      mesh.name = `${node.name || 'part'}/${material.name || 'material'}`;
      mesh.castShadow = pieces.some(p => p.mesh.castShadow);
      mesh.receiveShadow = pieces.some(p => p.mesh.receiveShadow);
      node.add(mesh);
      merged.push(mesh);
    }
    const silhouette = bake([...byMaterial.values()].flat());
    out.push({ node, meshes: merged, silhouette });
  }
  root.updateMatrixWorld(true);
  return out;
}
