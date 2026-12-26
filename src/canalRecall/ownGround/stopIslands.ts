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
// Round 3: most such islands are pedestrian refuges at crossings, not stops (cb5129dd itself: the Nicolaas Beetsstraat
// stop is 140 m west). Only an island an OSM platform lies on (tram-platforms-v1, scripts/own-ground/stage-tram-platforms.ts:
// a platform area overlapping it, a platform line or node within STOP_PLATFORM_M of it) is a stop and gets the white line;
// a refuge is raised the same way without it.
//
// `?stopIslands=1` (groundFixes.ts GROUND_TRIALS); off, nothing is drawn.
import earcut from 'earcut';
import { edgeWall, emptyMesh, ribbon, type MeshArrays } from './drape.js';
import type { HeightFn, Vec2 } from './surface.js';
import { drapeAdaptive, KERB_FACE_BOTTOM, type RoadIndex } from './roadSurfaces.js';
import { LIFT } from './streets.js';
import { linesThroughRing } from './zonePlateaus.js';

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
/**
 * The longest paving edge and the kerb's sampling, metres. An island is short and near flat; earcut splits a slender island into long slivers,
 * and drapeTriangles' n² split at 2 m made 1.7k triangles an island (round 3 cost: +142k triangles a central cell).
 */
export const STOP_DRAPE_M = 8;
export const STOP_KERB_STEP_M = 1;
/**
 * A platform's triangles are halved, down to STOP_MIN_EDGE_M, while they miss the street by more than this. Undivided
 * they were planes of up to 8 m, and over the bend at the foot of a bridge's ramp (surface.ts rampEnds) they stood
 * 40 to 50 cm over the asphalt instead of 25 (beside BRU0162 at the Erasmusgracht, 52.375359, 4.847547).
 */
export const STOP_DRAPE_TOL_M = 0.015, STOP_MIN_EDGE_M = 0.75;
/** Width of the white edge line along the track side, metres. */
export const STOP_EDGE_LINE_M = 0.3;
/** Across an edge the neighbour class is read this far out. */
const PROBE_M = 0.4;
/** Where the outside is looked at again, metres past the probe, and the share of the edge that may run along houses. */
const STOP_HOUSE_M = [0.6, 1.4];
export const STOP_HOUSE_SHARE = 0.25;
const LOW = new Set(['carriage', 'parking', 'cycle']);
/** A platform line or node this close to an island's ring (or inside it) marks it a stop, metres. */
export const STOP_PLATFORM_M = 1.5;

/** The platforms extract (scripts/own-ground/stage-tram-platforms.ts), under the extract root; fetched only with the trial on. */
export const TRAM_PLATFORMS_FILE = 'tram-platforms-v1.json.gz';
export interface TramPlatformsExtract { version: 1; source: string; features: { id: string; k: 'n' | 'l' | 'a'; tram: boolean; g: [number, number][] }[] }

/** An OSM platform in local metres (tram-platforms-v1): `k` node, line or area; `tram`: tagged for trams. */
export interface Platform { k: 'n' | 'l' | 'a'; tram: boolean; pts: readonly Vec2[] }

export interface StopIslandStats { islands: number; /** Islands an OSM platform marks (white track-side line). */ stops: number; /** The rest: refuges, raised without the line. */ refuges: number; areaM2: number; kerbM: number }
export interface StopIslandMeshes { paving: MeshArrays; kerb: MeshArrays; paint: MeshArrays; stats: StopIslandStats }

const segDist = (p: Vec2, a: Vec2, b: Vec2): number => {
  const dx = b[0] - a[0], dy = b[1] - a[1], L = dx * dx + dy * dy || 1, t = Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / L));
  return Math.hypot(p[0] - a[0] - t * dx, p[1] - a[1] - t * dy);
};
/** Positive for a counter-clockwise ring. It was the other way round until 2026-12-25: the probe outside an edge fell inside, found nothing, and every narrow pavement near a tram was a stop. */
const ringArea = (r: readonly Vec2[]): number => { let s = 0; for (let i = 0, j = r.length - 1; i < r.length; j = i++) s += (r[j][0] + r[i][0]) * (r[i][1] - r[j][1]); return s / 2; };
const nearLine = (p: Vec2, lines: readonly (readonly Vec2[])[], d: number): boolean => lines.some(l => { for (let i = 0; i + 1 < l.length; i++) if (segDist(p, l[i], l[i + 1]) <= d) return true; return false; });
/** Is a point within `d` of the lines' segments: segments bucketed on a grid of `d`-wide cells (exact, like nearLine). */
function lineGrid(lines: readonly (readonly Vec2[])[], d: number): (p: Vec2) => boolean {
  const grid = new Map<string, [Vec2, Vec2][]>(), key = (i: number, j: number) => `${i}:${j}`;
  for (const l of lines) for (let k = 0; k + 1 < l.length; k++) {
    const a = l[k], b = l[k + 1];
    for (let i = Math.floor((Math.min(a[0], b[0]) - d) / d); i <= Math.floor((Math.max(a[0], b[0]) + d) / d); i++)
      for (let j = Math.floor((Math.min(a[1], b[1]) - d) / d); j <= Math.floor((Math.max(a[1], b[1]) + d) / d); j++) (grid.get(key(i, j)) ?? grid.set(key(i, j), []).get(key(i, j))!).push([a, b]);
  }
  return p => (grid.get(key(Math.floor(p[0] / d), Math.floor(p[1] / d))) ?? []).some(([a, b]) => segDist(p, a, b) <= d);
}

/** The stop islands among the index's own polygons: their ids. `trams`: embedded tram track lines. */
export function findStopIslands(index: RoadIndex, trams: readonly (readonly Vec2[])[]): number[] {
  const out: number[] = [];
  if (!trams.length) return out;
  const nearTram = lineGrid(trams, STOP_TRAM_M);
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
    if (!ring.some(nearTram)) continue;
    // A tram platform or refuge sits beside the rails, never on top of them: reject any polygon an embedded tram
    // track passes straight through (e.g. BGT voetpad crossing slabs over tram carriageways, Marnixstraat 2cf12154).
    if (linesThroughRing(ring, trams, 0)) continue;
    // Road on most of its edge: probe outward at each edge's midpoint.
    // Nothing surveyed just outside is a gap in the survey or the tram's own bed, unless there is nothing further out
    // either and no track near: then it is a house, and this is the pavement in front of it.
    let low = 0, bare = 0;
    const ccw = ringArea(ring) > 0;
    for (let i = 0; i < ring.length; i++) {
      const a = ring[i], b = ring[(i + 1) % ring.length], len = Math.hypot(b[0] - a[0], b[1] - a[1]);
      if (len < 0.05) continue;
      // Outward normal: right of travel for a counter-clockwise ring.
      const s = ccw ? 1 : -1, nx = s * (b[1] - a[1]) / len, ny = -s * (b[0] - a[0]) / len;
      const q: Vec2 = [(a[0] + b[0]) / 2 + nx * PROBE_M, (a[1] + b[1]) / 2 + ny * PROBE_M];
      const hit = index.findAll(q[0], q[1]).find(j => j !== k && index.records[j].h === 0);
      if (hit === undefined || LOW.has(index.drawClass(hit))) low += len;
      if (hit === undefined && !nearTram(q) && STOP_HOUSE_M.every(d => index.findAll(q[0] + nx * d, q[1] + ny * d).every(j => j === k))) bare += len;
    }
    if (low < STOP_LOW_SHARE * perim || bare > STOP_HOUSE_SHARE * perim) continue;
    out.push(k);
  }
  return out;
}

const inRing = (p: Vec2, r: readonly Vec2[]): boolean => {
  let c = false;
  for (let i = 0, j = r.length - 1; i < r.length; j = i++) if ((r[i][1] > p[1]) !== (r[j][1] > p[1]) && p[0] < ((r[j][0] - r[i][0]) * (p[1] - r[i][1])) / (r[j][1] - r[i][1]) + r[i][0]) c = !c;
  return c;
};

/** Is the island ring a stop: an OSM platform area overlapping it, or a platform line or node on it or within STOP_PLATFORM_M? */
export function isStop(ring: readonly Vec2[], platforms: readonly Platform[]): boolean {
  const closed = [...ring, ring[0]], m = STOP_PLATFORM_M;
  const x0 = Math.min(...ring.map(q => q[0])) - m, y0 = Math.min(...ring.map(q => q[1])) - m, x1 = Math.max(...ring.map(q => q[0])) + m, y1 = Math.max(...ring.map(q => q[1])) + m;
  for (const pl of platforms) {
    if (pl.pts.every(q => q[0] < x0) || pl.pts.every(q => q[0] > x1) || pl.pts.every(q => q[1] < y0) || pl.pts.every(q => q[1] > y1)) continue;
    if (pl.k === 'a' && pl.pts.length >= 3 && (pl.pts.some(q => inRing(q, ring)) || ring.some(q => inRing(q, pl.pts)))) return true;
    if (pl.pts.some(q => inRing(q, ring) || nearLine(q, [closed], STOP_PLATFORM_M))) return true;
    if (pl.k !== 'n') for (let i = 0; i + 1 < pl.pts.length; i++) if (ring.some(q => segDist(q, pl.pts[i], pl.pts[i + 1]) <= STOP_PLATFORM_M)) return true;
  }
  return false;
}

/**
 * The slabs of `islands` (index ids): paving top, kerb faces, and for a stop (an OSM platform on it, `platforms`) the
 * white track-side line. `height`: the land surface.
 */
export function stopIslandMeshes(index: RoadIndex, islands: readonly number[], trams: readonly (readonly Vec2[])[], height: HeightFn, platforms: readonly Platform[] = []): StopIslandMeshes {
  const paving = emptyMesh(), kerb = emptyMesh(), paint = emptyMesh(), stats: StopIslandStats = { islands: 0, stops: 0, refuges: 0, areaM2: 0, kerbM: 0 };
  const top = LIFT.carriageway + STOP_TOP_M, nearTram = lineGrid(trams, STOP_TRAM_M);
  for (const k of islands) {
    const ring = index.ringsOf(k)[0];
    const flat: number[] = []; for (const p of ring) flat.push(p[0], p[1]);
    const tris = earcut(flat);
    if (!tris.length) continue;
    drapeAdaptive(paving, flat, tris, height, top, STOP_DRAPE_M, STOP_DRAPE_TOL_M, STOP_MIN_EDGE_M);
    const closed = [...ring, ring[0]];
    const ccw = ringArea(ring) > 0;
    // edgeWall's offset is along the left normal; for a counter-clockwise ring the outside is on the right (facing −1).
    edgeWall(kerb, closed, 0, height, top, KERB_FACE_BOTTOM, ccw ? -1 : 1, { step: STOP_KERB_STEP_M });
    // A stop: the white line along the edges facing the track, just inside the ring. A refuge: none.
    const stop = isStop(ring, platforms);
    if (stop) stats.stops++; else stats.refuges++;
    if (stop) for (let i = 0; i < ring.length; i++) {
      const a = ring[i], b = ring[(i + 1) % ring.length], len = Math.hypot(b[0] - a[0], b[1] - a[1]);
      if (len < 1) continue;
      const mid: Vec2 = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
      if (!nearTram(mid)) continue;
      // Inside is on the left of travel for a counter-clockwise ring.
      const off = (ccw ? 1 : -1) * (STOP_EDGE_LINE_M / 2 + 0.05);
      ribbon(paint, [a, b], off, STOP_EDGE_LINE_M, height, top + 0.004, { step: STOP_KERB_STEP_M });
    }
    stats.islands++; stats.areaM2 += Math.abs(ringArea(ring));
    for (let i = 0; i < ring.length; i++) { const a = ring[i], b = ring[(i + 1) % ring.length]; stats.kerbM += Math.hypot(b[0] - a[0], b[1] - a[1]); }
  }
  return { paving, kerb, paint, stats };
}
