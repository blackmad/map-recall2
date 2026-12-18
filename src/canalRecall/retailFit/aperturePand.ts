// Which pand an extracted shop aperture stands in (lane retail-bays-d, plan 2026-12-17): `matchLiveTenants` matches an
// opening only to its own pand's tenant (exact tenant or nothing), so scripts/retail-fit/extract-glb-apertures.ts writes
// `pand` (the index into the model's `suppressOsmIds`) on every aperture it can place.
import { pandKey } from '../kitRetail/kitRetail.js';
import type { ShopAperture } from './types.js';

/** A pand's BAG rings in the model's native metres (x east, z south): outer ring first, holes after. */
export type PandRings = { pand: string; rings: ReadonlyArray<ReadonlyArray<readonly number[]>> };

/** How far behind the glass (m, against its outward normal) the pand test is taken: a flush shopfront sits on the ring. */
export const PAND_PROBE_M = 0.5;

const insideRing = (x: number, z: number, ring: ReadonlyArray<readonly number[]>): boolean => {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, zi] = ring[i], [xj, zj] = ring[j];
    if ((zi > z) !== (zj > z) && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) inside = !inside;
  }
  return inside;
};

/**
 * Index into `suppressOsmIds` of the pand the opening stands in, or undefined (no pand of its own among the model's:
 * no tenant). Without rings, a one-pand model's openings are that pand's; a several-pand model's are nobody's.
 */
export function apertureIndexOfPand(op: Pick<ShopAperture, 'base' | 'n'>, suppressOsmIds: readonly string[], pands: readonly PandRings[] | null): number | undefined {
  if (!suppressOsmIds.length) return undefined;
  if (!pands) return suppressOsmIds.length === 1 ? 0 : undefined;
  const x = op.base[0] - op.n[0] * PAND_PROBE_M, z = op.base[2] - op.n[1] * PAND_PROBE_M;
  const keys = suppressOsmIds.map(pandKey);
  for (const p of pands) {
    // even-odd over the outer ring and its holes
    if (p.rings.filter(r => insideRing(x, z, r)).length % 2 !== 1) continue;
    const i = keys.indexOf(pandKey(p.pand));
    return i >= 0 ? i : undefined;
  }
  return undefined;
}
