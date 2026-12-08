/**
 * The coverage page's area limit: the buurten inside the A10 ring.
 *
 * The ring polygon (`public/data/extracts/amsterdam/coverage-v1/a10-ring.json`) is the median radius per 1° bearing of
 * the OSM Ringweg-Noord/-Oost/-Zuid/-West motorway ways round the Dam; its feature says how it was made. A buurt is
 * inside when the area centroid of its largest polygon is: a buurt the ring cuts goes with most of its land, and the
 * centroid of a single part never lands in a neighbouring island of a multipolygon.
 */
import { inPolygon, type LngLat, type Polygons, type Ring } from './coverage';

/** Signed shoelace area of a ring in degrees² (sign is the winding; only its ratio to the centroid sums is used). */
function signedArea(ring: Ring): number {
  let a = 0;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) a += ring[j][0] * ring[i][1] - ring[i][0] * ring[j][1];
  return a / 2;
}

/** Area centroid of an outer ring; the vertex mean for a degenerate (zero-area) ring. */
export function ringCentroid(ring: Ring): LngLat {
  let cx = 0, cy = 0;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const f = ring[j][0] * ring[i][1] - ring[i][0] * ring[j][1];
    cx += (ring[j][0] + ring[i][0]) * f;
    cy += (ring[j][1] + ring[i][1]) * f;
  }
  const a = signedArea(ring);
  if (Math.abs(a) < 1e-14) {
    const n = ring.length || 1;
    return [ring.reduce((s, p) => s + p[0], 0) / n, ring.reduce((s, p) => s + p[1], 0) / n];
  }
  return [cx / (6 * a), cy / (6 * a)];
}

/** The area centroid of the largest polygon's outer ring (by absolute area), or null with no polygon. */
export function mainCentroid(polygons: Polygons): LngLat | null {
  let best: Ring | null = null, bestArea = -1;
  for (const p of polygons) {
    const outer = p[0];
    if (!outer?.length) continue;
    const a = Math.abs(signedArea(outer));
    if (a > bestArea) { bestArea = a; best = outer; }
  }
  return best ? ringCentroid(best) : null;
}

/** True when the buurt's main centroid lies inside the area polygon (outer ring plus any holes). */
export function insideArea(polygons: Polygons, area: readonly Ring[]): boolean {
  const c = mainCentroid(polygons);
  return c !== null && inPolygon(c, area);
}
