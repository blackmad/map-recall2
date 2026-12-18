/**
 * Browser adapter of glassGlare.ts: a loaded street chunk's baked hard streaks (shopRoom `c4ced4_paint_room`,
 * `dfe5e8_paint_room`, blockFace/shopRooms.ts) become the soft glint. The baked mesh is hidden, never edited, so the
 * per-pand ground lift (ownGround/chunkBases.ts, which reads every mesh's index and vertices) measures what it did; the
 * glint is a new mesh on the scene root (in its frame, so a quantised node's scale is applied), `liftOnly`, with
 * the same pand ranges (two triangles per streak, in order).
 * Runtime streaks (bespoke rooms, `bespokeRoom` materials) are drawn soft already and are left alone.
 */
import {softGlareOn, softHexOf, softenStreakQuad} from './glassGlare.ts';
import type {V3} from './shopProps/kit.ts';

export function softenBakedGlare(THREE: any, scene: any): number {
  if (!softGlareOn()) return 0;
  const found: {mesh: any; hex: string}[] = [];
  scene.traverse((o: any) => {
    if (!o.isMesh || Array.isArray(o.material) || o.material?.userData?.bespokeRoom) return;
    const hex = softHexOf(o.material?.name);
    if (hex && o.material?.userData?.canalhouseSurface === 'shopRoom') found.push({mesh: o, hex});
  });
  let n = 0;
  for (const {mesh, hex} of found) {
    const geo = mesh.geometry, P = geo.attributes.position, idx = geo.index?.array as ArrayLike<number> | undefined;
    // In the scene root's frame (as the bespoke rooms are): a quantised chunk (KHR_mesh_quantization) stores its
    // positions in a scaled node, so a streak's height in the mesh's own frame says nothing.
    scene.updateMatrixWorld(true);
    const e = mesh.matrixWorld.clone().premultiply(scene.matrixWorld.clone().invert()).elements as number[];
    const tris = (idx ? idx.length : P.count) / 3, at = (t: number, k: number): V3 => {
      const v = idx ? idx[t * 3 + k] : t * 3 + k, x = P.getX(v), y = P.getY(v), z = P.getZ(v);
      return [e[0] * x + e[4] * y + e[8] * z + e[12], e[1] * x + e[5] * y + e[9] * z + e[13], e[2] * x + e[6] * y + e[10] * z + e[14]];
    };
    const pos: number[] = [], nrm: number[] = [];
    let ok = tris % 2 === 0;
    for (let t = 0; ok && t < tris; t += 2) {
      const corners: V3[] = [];
      for (const q of [at(t, 0), at(t, 1), at(t, 2), at(t + 1, 0), at(t + 1, 1), at(t + 1, 2)]) if (!corners.some(c => Math.hypot(c[0] - q[0], c[1] - q[1], c[2] - q[2]) < 1e-5)) corners.push(q);
      const s = softenStreakQuad(corners);
      if (!s) { ok = false; break; }
      // Keep the baked winding: the first triangle's normal says which way the streak faces.
      const [a, b, c] = [at(t, 0), at(t, 1), at(t, 2)];
      const cr = (p: V3, q: V3, r: V3) => { const u = [q[0] - p[0], q[1] - p[1], q[2] - p[2]], w = [r[0] - p[0], r[1] - p[1], r[2] - p[2]]; return [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]]; };
      const want = cr(a, b, c), got = cr(s[0], s[1], s[2]), flip = want[0] * got[0] + want[1] * got[1] + want[2] * got[2] < 0;
      const l = Math.hypot(want[0], want[1], want[2]) || 1, nn = [want[0] / l, want[1] / l, want[2] / l];
      const order = flip ? [s[0], s[2], s[1], s[0], s[3], s[2]] : [s[0], s[1], s[2], s[0], s[2], s[3]];
      for (const p of order) { pos.push(...p); nrm.push(...nn); }
    }
    if (!ok || !pos.length) continue;
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pos), 3));
    g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(nrm), 3));
    g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array((pos.length / 3) * 2), 2));
    g.setIndex(Array.from({length: pos.length / 3}, (_, i) => i));
    g.userData = {...(geo.userData ?? {}), liftOnly: true};
    const material = mesh.material.clone();
    material.name = `${hex.slice(1)}_paint_room`;
    material.color?.set?.(hex);
    material.userData = {...mesh.material.userData, tint: hex, softGlare: true};
    const soft = new THREE.Mesh(g, material);
    soft.name = `soft-glare ${hex}`;
    scene.add(soft);
    mesh.visible = false;
    n += pos.length / 9;
  }
  return n;
}
