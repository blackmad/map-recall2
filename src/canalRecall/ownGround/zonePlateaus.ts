// Zone plateaus (lane feedback-late-20261211; GROUND_TRIALS `zonePlateaus`, on by default, `?zonePlateaus=0` off): a
// road-level survey polygon that lies in a pedestrian zone is drawn at the zone's level, flush, without kerbs against it.
//
// David 2026-12-11 at the Ten Katemarkt: "whats up with the ground here" (a631e11d), "black lines" (5ac45027). BGT maps
// the Ten Katestraat × Bellamystraat crossing as a 68 m² rijbaan between two voetgangersgebied polygons, and the market
// strips along Ten Katestraat as parkeervlakken. roads-v1 draws every rijbaan and parkeervlak at carriageway level and
// a granite kerb on each edge it shares with a pavement-level polygon, so each piece read as a pit with kerbs on every
// side in the middle of the market street. The 2022 panorama (TMX7316010203-002553_pano_0000_000822, data.amsterdam.nl,
// CC BY 4.0) shows one flush surface: an asphalt centre strip between klinkers, bollards, no kerb anywhere.
//
// Measured there: the 68 m² rijbaan (asphalt) and the 71 m² parkeervlak beside it touch no road-level polygon at all,
// only voetgangersgebied and voetpad: pits no car can reach.
//
// The rule (RoadIndex.zonePlateaus, roadSurfaces.ts): a carriage or parking polygon of at most ZONE_PLATEAU_MAX_M2, with
// no tram track within ZONE_PLATEAU_TRAM_M, is a plateau when its pavement-level boundary is at least ZONE_PLATEAU_SHARE
// voetgangersgebied (or an earlier plateau), ZONE_PLATEAU_MIN_M of it at least ("in the zone"), or when it touches no
// road-level polygon anywhere along a boundary known for ZONE_PLATEAU_KNOWN of its length ("enclosed"). A plateau is
// drawn at the pavement top in its own surface (asphalt or klinker, as at carriageway level), no kerb line between it
// and the zone or a footway, and a kerb face synthesized on its edges against a road-level neighbour (the step up the
// survey has no kerb for). Passes repeat until no polygon joins (a parking strip beside a plateau joins it), at most
// ZONE_PLATEAU_PASSES. The pass counts a plateau as zone for its neighbours, so a strip beside an enclosed pit joins.

/** Largest polygon a plateau may be (m²): junction pieces and parking strips, never a through road. */
export const ZONE_PLATEAU_MAX_M2 = 400;
/** Share of the polygon's pavement-level boundary that must be pedestrian zone (or plateau). */
export const ZONE_PLATEAU_SHARE = 0.6;
/** At least this much of its boundary must be pedestrian zone (m). */
export const ZONE_PLATEAU_MIN_M = 3;
/** Share of the perimeter whose neighbour must be known for the enclosed rule (a cell edge without neighbours is not). */
export const ZONE_PLATEAU_KNOWN = 0.9;
/** Neighbour probe distance off an edge (m). */
export const ZONE_PLATEAU_PROBE_M = 0.3;
/** A tram track this close to a polygon (m) keeps it at road level: the Leidsestraat at the Prinsengracht (ride
 *  2026-12-11, round 2) lifted 40 m² junction pieces beside the track into a kerbed step with canal posts on it. */
export const ZONE_PLATEAU_TRAM_M = 8;
/** Passes (a strip beside a new plateau may join on the next). */
export const ZONE_PLATEAU_PASSES = 3;


export type Pt = readonly [number, number];

/** Shoelace area of a ring (m²). */
export function ringArea(ring: readonly Pt[]): number {
  let a = 0;
  for (let i = 0; i < ring.length; i++) { const p = ring[i], q = ring[(i + 1) % ring.length]; a += p[0] * q[1] - q[0] * p[1]; }
  return Math.abs(a) / 2;
}

/** Does any of the polylines pass through the ring (a vertex inside, or a segment crossing an edge), or come within
 *  `near` metres of it? */
export function linesThroughRing(ring: readonly Pt[], lines: readonly (readonly Pt[])[], near = 0): boolean {
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (const p of ring) { x0 = Math.min(x0, p[0]); y0 = Math.min(y0, p[1]); x1 = Math.max(x1, p[0]); y1 = Math.max(y1, p[1]); }
  x0 -= near; y0 -= near; x1 += near; y1 += near;
  const segDist = (px: number, py: number, a: Pt, b: Pt) => {
    const dx = b[0] - a[0], dy = b[1] - a[1], L = dx * dx + dy * dy || 1, t = Math.max(0, Math.min(1, ((px - a[0]) * dx + (py - a[1]) * dy) / L));
    return Math.hypot(px - a[0] - t * dx, py - a[1] - t * dy);
  };
  const inside = (x: number, y: number) => {
    let c = false;
    for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
      const [xi, yi] = ring[i], [xj, yj] = ring[j];
      if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) c = !c;
    }
    return c;
  };
  const cross = (a: Pt, b: Pt, c: Pt, d: Pt) => {
    const o = (p: Pt, q: Pt, r: Pt) => Math.sign((q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]));
    return o(a, b, c) !== o(a, b, d) && o(c, d, a) !== o(c, d, b);
  };
  for (const line of lines) for (let i = 0; i < line.length; i++) {
    const p = line[i];
    if (p[0] >= x0 && p[0] <= x1 && p[1] >= y0 && p[1] <= y1 && inside(p[0], p[1])) return true;
    if (i === 0) continue;
    const q = line[i - 1];
    if (Math.max(p[0], q[0]) < x0 || Math.min(p[0], q[0]) > x1 || Math.max(p[1], q[1]) < y0 || Math.min(p[1], q[1]) > y1) continue;
    for (let k = 0; k < ring.length; k++) if (cross(q, p, ring[k], ring[(k + 1) % ring.length])) return true;
    if (near > 0) {
      for (const r of ring) if (segDist(r[0], r[1], q, p) < near) return true;
      for (let k = 0; k < ring.length; k++) if (segDist(p[0], p[1], ring[k], ring[(k + 1) % ring.length]) < near) return true;
    }
  }
  return false;
}

/** What lies beyond one edge of a candidate: the zone (pedestrian or a plateau), another pavement-level class, or road level. */
export type EdgeSide = 'zone' | 'high' | 'low' | null;

/**
 * The plateau decision for one polygon from its outer ring and what lies beyond each edge (`side(mid, normal)`, the
 * caller probing both ways and returning the first neighbour found): metres of zone, other pavement and road level.
 */
export function plateauVerdict(ring: readonly Pt[], side: (mx: number, my: number, nx: number, ny: number) => EdgeSide): { plateau: boolean; enclosed: boolean; zoneM: number; highM: number; lowM: number } {
  let zoneM = 0, highM = 0, lowM = 0, perimeter = 0;
  for (let i = 0; i < ring.length; i++) {
    const a = ring[i], b = ring[(i + 1) % ring.length], len = Math.hypot(b[0] - a[0], b[1] - a[1]);
    perimeter += len;
    if (len < 0.05) continue;
    const s = side((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, -(b[1] - a[1]) / len, (b[0] - a[0]) / len);
    if (s === 'zone') zoneM += len; else if (s === 'high') highM += len; else if (s === 'low') lowM += len;
  }
  const known = zoneM + highM + lowM;
  // In the zone: the pedestrian zone holds most of its pavement-level boundary.
  const inZone = zoneM >= ZONE_PLATEAU_MIN_M && zoneM >= ZONE_PLATEAU_SHARE * (zoneM + highM);
  // Enclosed: no road-level neighbour at all, its boundary known: no car reaches it, so it is no carriageway's level.
  const enclosed = lowM === 0 && known >= ZONE_PLATEAU_KNOWN * perimeter && known >= ZONE_PLATEAU_MIN_M;
  return { plateau: inZone || enclosed, enclosed: enclosed && !inZone, zoneM, highM, lowM };
}
