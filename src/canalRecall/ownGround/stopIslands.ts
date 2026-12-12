// Tram-stop islands raised as platforms (lane street-leftovers-20261211 round 2; feedback cb5129dd / 31e521ff,
// Kinkerstraat at Ten Katestraat: "what's with the bike lane sweeping into the road?").
//
// BGT maps a tram stop's platform as a voetpad (or a verkeerseiland) between the tram track and the fietspad, and the
// survey draws it as every pavement: at SIDEWALK_TOP (0.14 m) with a granite kerb line. Seen from the bike, or from the
// chase camera above, that reads as a grey outline on the road, so the fietspad curving round it reads as a red lane
// swerving into the carriageway. Real platforms stand about 0.25–0.30 m over the road with a pale granite kerb face and
// their own tiles, and a white tactile line along the track.
//
// A stop island is a pavement-level polygon (foot or island class, on the ground) that is small and slender (STOP_AREA,
// STOP_MAX_WIDTH_M, the mean width 2·area/perimeter), lies against an embedded tram track (STOP_TRAM_M: a track line
// within that distance of the ring), and has road classes (carriage, parking, cycle) on at least STOP_LOW_SHARE of its
// edge length: an island, not a pavement along the houses. It is drawn over the survey's polygon as a slab: the top
// at STOP_TOP_M over the carriageway plane in the platform's own paving, a kerb face round it from the top down to under
// the carriageway plane, and a white line STOP_EDGE_LINE_M wide along the edges facing the track. Pure.
//
// `?stopIslands=1` (groundFixes.ts GROUND_TRIALS); off, nothing is drawn.
import earcut from 'earcut';
import { drapeTriangles, edgeWall, emptyMesh, ribbon, type MeshArrays } from './drape.js';
import type { HeightFn, Vec2 } from './surface.js';
import { KERB_FACE_BOTTOM, type RoadIndex } from './roadSurfaces.js';
import { LIFT } from './streets.js';

/** Platform top over the carriageway plane, metres (an Amsterdam tram platform: 0.25–0.30 m). */
export const STOP_TOP_M = 0.26;
/** Island area range, m². */
export const STOP_AREA: readonly [number, number] = [8, 400];
/** Largest mean width (2·area/perimeter) of an island, metres. */
export const STOP_MAX_WIDTH_M = 4.5;
/** A tram track within this distance of the ring. */
export const STOP_TRAM_M = 3.5;
/** Share of the ring's length against road classes (carriage, parking, cycle, or nothing surveyed). */
export const STOP_LOW_SHARE = 0.7;
/** Width of the white edge line along the track side, metres. */
export const STOP_EDGE_LINE_M = 0.3;
/** Across an edge the neighbour class is read this far out. */
const PROBE_M = 0.4;
const LOW = new Set(['carriage', 'parking', 'cycle']);

export interface StopIslandStats { islands: number; areaM2: number; kerbM: number }
export interface StopIslandMeshes { paving: MeshArrays; kerb: MeshArrays; paint: MeshArrays; stats: StopIslandStats }

const segDist = (p: Vec2, a: Vec2, b: Vec2): number => {
  const dx = b[0] - a[0], dy = b[1] - a[1], L = dx * dx + dy * dy || 1, t = Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / L));
  return Math.hypot(p[0] - a[0] - t * dx, p[1] - a[1] - t * dy);
};
const ringArea = (r: readonly Vec2[]): number => { let s = 0; for (let i = 0, j = r.length - 1; i < r.length; j = i++) s += (r[j][0] + r[i][0]) * (r[j][1] - r[i][1]); return s / 2; };
const nearLine = (p: Vec2, lines: readonly (readonly Vec2[])[], d: number): boolean => lines.some(l => { for (let i = 0; i + 1 < l.length; i++) if (segDist(p, l[i], l[i + 1]) <= d) return true; return false; });

/** The stop islands among the index's own polygons: their ids. `trams`: embedded tram track lines. */
export function findStopIslands(index: RoadIndex, trams: readonly (readonly Vec2[])[]): number[] {
  const out: number[] = [];
  if (!trams.length) return out;
  for (let k = 0; k < index.own; k++) {
    const rec = index.records[k], c = index.drawClass(k);
    if (rec.h !== 0 || (c !== 'foot' && c !== 'island')) continue;
    const rings = index.ringsOf(k), ring = rings[0];
    if (!ring || ring.length < 3 || rings.length > 1) continue;
    const area = Math.abs(ringArea(ring));
    if (area < STOP_AREA[0] || area > STOP_AREA[1]) continue;
    let perim = 0;
    for (let i = 0; i < ring.length; i++) { const a = ring[i], b = ring[(i + 1) % ring.length]; perim += Math.hypot(b[0] - a[0], b[1] - a[1]); }
    if ((2 * area) / perim > STOP_MAX_WIDTH_M) continue;
    if (!ring.some(p => nearLine(p, trams, STOP_TRAM_M))) continue;
    // Road on most of its edge: probe outward at each edge's midpoint.
    let low = 0;
    const ccw = ringArea(ring) > 0;
    for (let i = 0; i < ring.length; i++) {
      const a = ring[i], b = ring[(i + 1) % ring.length], len = Math.hypot(b[0] - a[0], b[1] - a[1]);
      if (len < 0.05) continue;
      // Outward normal: right of travel for a counter-clockwise ring.
      const s = ccw ? 1 : -1, nx = s * (b[1] - a[1]) / len, ny = -s * (b[0] - a[0]) / len;
      const q: Vec2 = [(a[0] + b[0]) / 2 + nx * PROBE_M, (a[1] + b[1]) / 2 + ny * PROBE_M];
      const hit = index.findAll(q[0], q[1]).find(j => j !== k && index.records[j].h === 0);
      if (hit === undefined || LOW.has(index.drawClass(hit))) low += len;
    }
    if (low < STOP_LOW_SHARE * perim) continue;
    out.push(k);
  }
  return out;
}

/** The slabs of `islands` (index ids): paving top, kerb faces, the white track-side line. `height`: the land surface. */
export function stopIslandMeshes(index: RoadIndex, islands: readonly number[], trams: readonly (readonly Vec2[])[], height: HeightFn): StopIslandMeshes {
  const paving = emptyMesh(), kerb = emptyMesh(), paint = emptyMesh(), stats: StopIslandStats = { islands: 0, areaM2: 0, kerbM: 0 };
  const top = LIFT.carriageway + STOP_TOP_M;
  for (const k of islands) {
    const ring = index.ringsOf(k)[0];
    const flat: number[] = []; for (const p of ring) flat.push(p[0], p[1]);
    const tris = earcut(flat);
    if (!tris.length) continue;
    drapeTriangles(paving, flat, tris, height, top, 2);
    const closed = [...ring, ring[0]];
    const ccw = ringArea(ring) > 0;
    // edgeWall's offset is along the left normal; for a counter-clockwise ring the outside is on the right (facing −1).
    edgeWall(kerb, closed, 0, height, top, KERB_FACE_BOTTOM, ccw ? -1 : 1, { step: 1 });
    // The white line along the edges facing the track, just inside the ring.
    for (let i = 0; i < ring.length; i++) {
      const a = ring[i], b = ring[(i + 1) % ring.length], len = Math.hypot(b[0] - a[0], b[1] - a[1]);
      if (len < 1) continue;
      const mid: Vec2 = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
      if (!nearLine(mid, trams, STOP_TRAM_M)) continue;
      // Inside is on the left of travel for a counter-clockwise ring.
      const off = (ccw ? 1 : -1) * (STOP_EDGE_LINE_M / 2 + 0.05);
      ribbon(paint, [a, b], off, STOP_EDGE_LINE_M, height, top + 0.004, { step: 1 });
    }
    stats.islands++; stats.areaM2 += Math.abs(ringArea(ring));
    for (let i = 0; i < ring.length; i++) { const a = ring[i], b = ring[(i + 1) % ring.length]; stats.kerbM += Math.hypot(b[0] - a[0], b[1] - a[1]); }
  }
  return { paving, kerb, paint, stats };
}
