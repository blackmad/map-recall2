/**
 * The retail-bays sidecar of a block-face chunk (live retail in custom buildings, plan 2026-12-17): the open retail bays
 * the compile cut (buildingRecipe/retailSlot.ts, a front's `retailSlot`), carried from the chunk frame to [lng, lat]
 * through the chunk's install instance, as `scripts/block-face/faces/<face>/retail-bays.json` (RetailBaySidecar,
 * schema retail-bays-sidecar-v1), which scripts/retail-bays/build.ts gathers.
 *
 * Projection: the instance places the mesh's +X on bearing 90 + northOffsetDegrees and +Z 90 degrees clockwise of it
 * (three.js: +X east, +Z south; `mirror` negates X), the convention of landmarks/osmUnderModels.ts soupFootprint. The
 * metres per degree are the runtime bay frame's (retailBays/frame.ts), so a bay reads back where it was cut.
 */
import type {FrameRetailVoid} from '../buildingRecipe/retailSlot.ts';
import {swatch} from '../buildingRecipe/intent.ts';
import {mapSignSlots, type LngLat, type RetailBaySidecar} from '../retailBays/types.ts';

export interface ChunkInstance { anchor: [number, number]; northOffsetDegrees: number; mirror?: boolean }

const M_PER_DEG_LAT = 110_540;
const mPerDegLng = (lat: number) => 111_320 * Math.cos(lat * Math.PI / 180);
const r7 = (v: number) => Math.round(v * 1e7) / 1e7;
const r2 = (v: number) => Math.round(v * 100) / 100;

/** A chunk-frame direction (x, z) in metres east and north under the instance. */
export function frameToEastNorth(inst: ChunkInstance, x: number, z: number): [number, number] {
  const n = inst.northOffsetDegrees * Math.PI / 180, c = Math.cos(n), s = Math.sin(n), mx = inst.mirror ? -x : x;
  const east = c * mx - s * z, south = s * mx + c * z;
  return [east, -south];
}

/** A chunk-frame point (x, z) as [lng, lat]. */
export function frameToLngLat(inst: ChunkInstance, x: number, z: number): LngLat {
  const [e, nn] = frameToEastNorth(inst, x, z);
  return [r7(inst.anchor[0] + e / mPerDegLng(inst.anchor[1])), r7(inst.anchor[1] + nn / M_PER_DEG_LAT)];
}

/** The sidecar of one chunk: a bay per void, its ends viewer's left to right (the edge's right-hand normal faces the street). */
export function chunkRetailBaySidecar(model: string, voids: readonly FrameRetailVoid[], inst: ChunkInstance): RetailBaySidecar {
  const bays = voids.map(v => {
    let a = frameToLngLat(inst, v.a[0], v.a[2]), b = frameToLngLat(inst, v.b[0], v.b[2]);
    const [oe, on] = frameToEastNorth(inst, v.outward[0], v.outward[1]);
    const de = (b[0] - a[0]) * mPerDegLng(a[1]), dn = (b[1] - a[1]) * M_PER_DEG_LAT;
    // Right-hand normal of a -> b is (dn, -de): it must point to the street.
    if (dn * oe - de * on < 0) [a, b] = [b, a];
    const y0 = r2(Math.min(v.a[1], v.b[1]));
    const paint = v.paint ? swatch(v.paint) : undefined;
    return {pandId: v.pandId, a, b, y0, y1: r2(y0 + v.heightM), depthM: r2(v.depthM),
      ...(paint && /^#[0-9a-f]{6}$/i.test(paint) ? {paint: paint.toLowerCase()} : {}), ...(v.storeys === 2 ? {storeys: 2 as const} : {}),
      ...(v.canopySoffitM !== undefined ? {canopySoffitM: r2(v.canopySoffitM)} : {}), ...(v.signs ? {signs: mapSignSlots(v.signs, r2)} : {})};
  });
  // Left to right along the street: by the projection on the face's own viewer-right direction (the first bay's).
  if (bays.length > 1) {
    const f = bays[0], ux = (f.b[0] - f.a[0]) * mPerDegLng(f.a[1]), uy = (f.b[1] - f.a[1]) * M_PER_DEG_LAT;
    const along = (p: LngLat) => (p[0] - f.a[0]) * mPerDegLng(f.a[1]) * ux + (p[1] - f.a[1]) * M_PER_DEG_LAT * uy;
    bays.sort((p, q) => along(p.a) - along(q.a));
  }
  return {schema: 'retail-bays-sidecar-v1', model, bays};
}
