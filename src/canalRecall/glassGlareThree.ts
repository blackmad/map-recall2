/**
 * Browser adapter of glassGlare.ts: a loaded street chunk's baked hard streaks (shopRoom `c4ced4_paint_room`,
 * `dfe5e8_paint_room`, blockFace/shopRooms.ts) are hidden. The mesh is hidden, never edited, so the per-pand ground
 * lift (ownGround/chunkBases.ts, which reads every mesh's index and vertices) measures what it did.
 * Runtime streaks (bespoke rooms, `bespokeRoom` materials) are not drawn with the flag on and are left alone.
 */
import {isHardGlareMaterial, softGlareOn} from './glassGlare.ts';

/** Hides the baked glare meshes under `scene`; returns how many triangles it hid. */
export function softenBakedGlare(_THREE: unknown, scene: any): number {
  if (!softGlareOn()) return 0;
  let n = 0;
  scene.traverse((o: any) => {
    if (!o.isMesh || Array.isArray(o.material) || o.material?.userData?.bespokeRoom) return;
    if (!isHardGlareMaterial(o.material?.name) || o.material?.userData?.canalhouseSurface !== 'shopRoom') return;
    const geo = o.geometry;
    n += (geo.index ? geo.index.count : geo.attributes.position.count) / 3;
    o.visible = false;
  });
  return n;
}
