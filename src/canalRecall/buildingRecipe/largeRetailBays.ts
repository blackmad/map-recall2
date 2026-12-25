/**
 * Open retail bays in large recipe models (lane large-bays-20261222; notes afa819d5, e7d76eca, c10dbaf2: shops drawn as
 * closed dark glass). The large kit draws shop grounds (`plinth-shopfronts`, `glazed`) as fixed glass, so the live retail
 * layer never reached the 56 large models with a shop row. With `retailBays: true` on the intent, a ground window of a
 * glazed row whose mouth lies within reach of a live shop becomes a lined void (compose `retailVoid`), and the install
 * writes the voids as a retail-bays sidecar beside the intent, like the per-house models (install.ts).
 *
 * Where the shops are is data, not intent (the intent schema holds no coordinates): the shop extract's units along the
 * pand's outline (`units`: [template, lng0, lat0, lng1, lat1, word]) and, for a pand without units, its one row point.
 * The install reads them (scripts/building-recipes/large.ts) and passes them here in the model's local frame.
 *
 * Pure: no I/O. Local frame as the large GLB: x east, z south, y up from the 3DBAG ground, origin `anchorRD`.
 */
import type {V3} from '../blockBuilding/mesh.ts';
import type {Panel} from '../blockBuilding/panels.ts';
import type {ComposedRetailVoid} from '../blockBuilding/compose.ts';
import type {RetailBaySidecar} from '../retailBays/types.ts';

export const LARGE_RETAIL = {
  /** A window opens when its mouth (bottom edge) comes within this of a shop unit's stretch of outline (m). */
  unitReachM: 1.5,
  /** ... or, for a pand with no units, within this of its shop's point (an address point near the entrance, m). */
  pointReachM: 5,
  /** Void depth when the footprint allows (m), and the shallowest worth cutting. */
  depthM: 3,
  minDepthM: 1,
  /** A window narrower than this stays glass (a live unit needs 1.2 m; the runtime clips 0.3 m off each end). */
  minWidthM: 1.2,
  /** A unit stretched further than this along the outline is not trusted (Bos en Lommerplein 73-175: one pharmacy
   *  unit ran 113 m along an office ground; the street photo shows office windows). The row's point stands in when
   *  no unit is left. */
  maxUnitM: 40,
} as const;

/** A pand's entries in the shop extract, as published: its row and its units. */
export interface ExtractShops { row: unknown; units: unknown }

/** Where the shops of one pand are, in the model's local frame (x, z). */
export interface LocalShops { units: [[number, number], [number, number]][]; points: [number, number][] }

/** lng/lat -> local (x east, z south) about `anchorRD`, through `toRd`. */
export function toLocal(toRd: (ll: [number, number]) => {x: number; y: number}, anchorRD: [number, number]) {
  return (ll: [number, number]): [number, number] => { const r = toRd(ll); return [r.x - anchorRD[0], -(r.y - anchorRD[1])]; };
}

/** The extract's units and row of one pand, in the local frame. */
export function localShops(row: unknown, units: unknown, local: (ll: [number, number]) => [number, number]): LocalShops {
  const u = (Array.isArray(units) ? units.filter((x): x is unknown[] => Array.isArray(x) && x.length >= 5).map(x => [local([+x[1]!, +x[2]!]), local([+x[3]!, +x[4]!])] as [[number, number], [number, number]]) : [])
    .filter(([a, b]) => Math.hypot(b[0] - a[0], b[1] - a[1]) <= LARGE_RETAIL.maxUnitM);
  const p = Array.isArray(row) && row.length >= 3 && Number.isFinite(+row[1]) && Number.isFinite(+row[2]) ? [local([+row[1], +row[2]])] : [];
  return {units: u, points: u.length ? [] : p};
}

const segDist = (p: [number, number], a: [number, number], b: [number, number]) => {
  const dx = b[0] - a[0], dz = b[1] - a[1], l2 = dx * dx + dz * dz || 1, t = Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dz) / l2));
  return Math.hypot(p[0] - a[0] - t * dx, p[1] - a[1] - t * dz);
};
/** Shortest distance between two plan segments (they do not cross on an outline but may touch). */
const segSeg = (a0: [number, number], a1: [number, number], b0: [number, number], b1: [number, number]) =>
  Math.min(segDist(a0, b0, b1), segDist(a1, b0, b1), segDist(b0, a0, a1), segDist(b1, a0, a1));

function inRing(p: [number, number], ring: readonly V3[]): boolean {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const a = ring[i], b = ring[j];
    if ((a[2] > p[1]) !== (b[2] > p[1]) && p[0] < (b[0] - a[0]) * (p[1] - a[2]) / (b[2] - a[2]) + a[0]) inside = !inside;
  }
  return inside;
}

/**
 * compose `retailVoid` for one building: a window opens when its mouth reaches a shop (`LARGE_RETAIL`), as deep as the
 * footprint (`ground`: the 3DBAG ground surfaces, outer ring first) allows behind both ends and the middle, in 0.5 m
 * steps; a window too narrow, or with no depth of at least `minDepthM`, stays glass.
 */
export function largeRetailPicker(shops: LocalShops, ground: readonly {rings: readonly (readonly V3[])[]}[]) {
  const inside = (p: [number, number]) => ground.some(g => inRing(p, g.rings[0]) && !g.rings.slice(1).some(h => inRing(p, h)));
  return (p: Panel, mouth: [V3, V3]): {depthM: number} | null => {
    const a: [number, number] = [mouth[0][0], mouth[0][2]], b: [number, number] = [mouth[1][0], mouth[1][2]];
    if (Math.hypot(b[0] - a[0], b[1] - a[1]) < LARGE_RETAIL.minWidthM) return null;
    const near = shops.units.some(([u0, u1]) => segSeg(a, b, u0, u1) <= LARGE_RETAIL.unitReachM)
      || shops.points.some(q => segDist(q, a, b) <= LARGE_RETAIL.pointReachM);
    if (!near) return null;
    const n: [number, number] = [p.n[0], p.n[2]], nl = Math.hypot(n[0], n[1]) || 1, m: [number, number] = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
    // Probe 5 cm in from the ends: a mouth on a party corner has its end on the outline itself.
    const ux = (b[0] - a[0]), uz = (b[1] - a[1]), ul = Math.hypot(ux, uz), e = 0.05 / ul;
    const ends: [number, number][] = [[a[0] + ux * e, a[1] + uz * e], [b[0] - ux * e, b[1] - uz * e], m];
    for (let d = LARGE_RETAIL.depthM; d >= LARGE_RETAIL.minDepthM - 1e-9; d -= 0.5)
      if (ends.every(q => inside([q[0] - n[0] / nl * d, q[1] - n[1] / nl * d]))) return {depthM: d};
    return null;
  };
}

/**
 * The voids as a retail-bays sidecar (`retail-bays-sidecar-v1`) for model `ordinary-<pand>`: mouth ends in lng/lat,
 * viewer's left to right (the right-hand normal of a -> b points to the street), heights over the model's ground,
 * left to right along each wall, walls in panel order.
 */
export function largeRetailSidecar(pandId: string, voids: readonly ComposedRetailVoid[], toLngLat: (x: number, z: number) => [number, number]): RetailBaySidecar {
  const r2 = (v: number) => Math.round(v * 100) / 100;
  const bays = voids.map(v => {
    let a = v.a, b = v.b;
    // East-north: (x, -z). Right-hand normal of a -> b is (dn, -de); it must point along the outward normal.
    const de = b[0] - a[0], dn = -(b[2] - a[2]), oe = v.n[0], on = -v.n[2];
    if (dn * oe - de * on < 0) [a, b] = [b, a];
    const y0 = r2(Math.min(v.a[1], v.b[1]));
    return {pandId, a: toLngLat(a[0], a[2]), b: toLngLat(b[0], b[2]), y0, y1: r2(y0 + v.heightM), depthM: r2(v.depthM)};
  });
  return {schema: 'retail-bays-sidecar-v1', model: `ordinary-${pandId}`, bays};
}
