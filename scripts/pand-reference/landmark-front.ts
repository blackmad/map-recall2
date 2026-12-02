/**
 * Front-wall and camera choice for a landmark's rectified panorama crop (lane landmark-r6-20261202).
 *
 * The per-pand feed's rule (select.ts pickWall: the longest exposed wall facing the nearest road) misfires on landmarks:
 *  1. pand: front-auto took the BAG pand under the catalogue centre; for a church set back behind houses (Ronde Lutherse
 *     Kerk, Zuiderkerk) or a complex of several pands (Amsterdam Museum, De Hallen) that is a house or a side wing.
 *  2. wall: "faces a road within 45 m" ignores the houses standing between the wall and that road, and front-auto passed
 *     no neighbours at all, so party walls and walls in a back court counted as exposed; walls under 3 m were dropped
 *     (the Kleine Trippenhuis front is 2.4 m).
 *  3. camera: panoramas were ranked by distance and angle only, so a camera in the next street, looking at the houses in
 *     front of the church, ranked like one on the square; front.ts then re-picked a raw ring edge by bearing with a
 *     0.5 deg/m length bonus, which can swap the chosen front for a long side edge.
 * This module is pure geometry (RD metres, BAG rings as data) so the choice is testable; the lane tools do the I/O.
 */
import type { Rd } from './core.ts';
import { exposedWalls, rankPanos, type PanoPick, type RankWindow, type Wall } from './select.ts';

export type Ring = Rd[];
export type PandCandidate = { id: string; ring: Ring; year?: number };
export type LandmarkTarget = {
  centre: Rd;
  /** The catalogue's surveyed outline (buildingFootprint) in RD, or its oriented footprint rectangle. */
  ring?: Ring;
  bagYear?: number;
  /** A pand id the catalogue names (surveyed.source "BAG pand 0363…"). */
  namedPand?: string;
};

export function ringArea(r: Ring): number {
  let a = 0;
  for (let i = 0, j = r.length - 1; i < r.length; j = i++) a += r[j].x * r[i].y - r[i].x * r[j].y;
  return Math.abs(a) / 2;
}
export function inRing(p: Rd, r: Ring): boolean {
  let yes = false;
  for (let i = 0, j = r.length - 1; i < r.length; j = i++)
    if ((r[i].y > p.y) !== (r[j].y > p.y) && p.x < (r[j].x - r[i].x) * (p.y - r[i].y) / (r[j].y - r[i].y) + r[i].x) yes = !yes;
  return yes;
}
/** Overlap area of two rings by 0.5 m point sampling over the target's box (exact enough to rank pands). */
export function overlapArea(target: Ring, other: Ring, step = 0.5): number {
  const xs = target.map(p => p.x), ys = target.map(p => p.y);
  let n = 0;
  for (let x = Math.min(...xs) + step / 2; x < Math.max(...xs); x += step)
    for (let y = Math.min(...ys) + step / 2; y < Math.max(...ys); y += step) { const p = { x, y }; if (inRing(p, target) && inRing(p, other)) n++; }
  return n * step * step;
}
/** The catalogue footprint rectangle (centre, heading clockwise from north, length along the heading) as an RD ring. */
export function footprintRect(centre: Rd, headingDeg: number, lengthM: number, widthM: number): Ring {
  const h = headingDeg * Math.PI / 180, ux = Math.sin(h), uy = Math.cos(h), vx = uy, vy = -ux;
  return [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => ({ x: centre.x + ux * a * lengthM / 2 + vx * b * widthM / 2, y: centre.y + uy * a * lengthM / 2 + vy * b * widthM / 2 }));
}

/**
 * The landmark's pand: the one the catalogue names; else the BAG pand covering most of the surveyed outline, a matching
 * construction year (within 2 years of bagYear) doubling its weight; the pand under the centre only breaks ties.
 */
export function pickLandmarkPand(cands: PandCandidate[], t: LandmarkTarget): { pand: PandCandidate | null; note: string } {
  const named = t.namedPand ? cands.find(c => c.id.endsWith(t.namedPand!)) : undefined;
  if (named) return { pand: named, note: `named in the catalogue (${t.namedPand})` };
  if (!t.ring) {
    const under = cands.find(c => inRing(t.centre, c.ring)) ?? null;
    return { pand: under, note: under ? 'under the centre (no outline)' : 'no pand under the centre' };
  }
  const scored = cands.map(c => {
    const ov = overlapArea(t.ring!, c.ring), yearMatch = t.bagYear !== undefined && c.year !== undefined && Math.abs(c.year - t.bagYear) <= 2;
    return { c, ov, score: ov * (yearMatch ? 2 : 1) + (inRing(t.centre, c.ring) ? 0.01 : 0), yearMatch };
  }).filter(s => s.ov > 0).sort((a, b) => b.score - a.score);
  if (!scored.length) return { pand: null, note: 'no pand overlaps the outline' };
  const s = scored[0];
  return { pand: s.c, note: `covers ${s.ov.toFixed(0)} m2 of the outline${s.yearMatch ? `, built ${s.c.year} (catalogue ${t.bagYear})` : ''}` };
}

function segHits(a: Rd, b: Rd, c: Rd, d: Rd): boolean {
  const o = (p: Rd, q: Rd, r: Rd) => (q.x - p.x) * (r.y - p.y) - (q.y - p.y) * (r.x - p.x);
  const d1 = o(c, d, a), d2 = o(c, d, b), d3 = o(a, b, c), d4 = o(a, b, d);
  return ((d1 > 0) !== (d2 > 0)) && ((d3 > 0) !== (d4 > 0));
}
/** True when the segment a-b crosses an edge of any obstacle ring (other buildings between camera and wall). */
export function sightBlocked(a: Rd, b: Rd, obstacles: Ring[]): boolean {
  for (const r of obstacles) for (let i = 0, j = r.length - 1; i < r.length; j = i++) if (segHits(a, b, r[j], r[i])) return true;
  return false;
}
/** Free distance along the wall normal before another building, from points 0.3 m in front of the wall (median of 3). */
export function clearStandoff(w: Wall, obstacles: Ring[], maxM = 60): number {
  const ds = [0.25, 0.5, 0.75].map(t => {
    const p = { x: w.a.x + (w.b.x - w.a.x) * t + w.nx * 0.3, y: w.a.y + (w.b.y - w.a.y) * t + w.ny * 0.3 };
    let lo = 0, hi = maxM;
    if (!sightBlocked(p, { x: p.x + w.nx * hi, y: p.y + w.ny * hi }, obstacles)) return maxM;
    for (let k = 0; k < 20; k++) { const m = (lo + hi) / 2; if (sightBlocked(p, { x: p.x + w.nx * m, y: p.y + w.ny * m }, obstacles)) hi = m; else lo = m; }
    return lo;
  }).sort((a, b) => a - b);
  return ds[1];
}
/** A panorama sees the wall when at least two of the points at 20/50/80 % (0.3 m out) have a clear line to the camera. */
export function seesWall(cam: Rd, w: Wall, obstacles: Ring[]): boolean {
  return [0.2, 0.5, 0.8].filter(t => {
    const p = { x: w.a.x + (w.b.x - w.a.x) * t + w.nx * 0.3, y: w.a.y + (w.b.y - w.a.y) * t + w.ny * 0.3 };
    return !sightBlocked(cam, p, obstacles);
  }).length >= 2;
}

export type PanoRecord = { pano_id: string; timestamp: string; geometry: { coordinates: number[] }; [k: string]: any };
export type FrontCandidate = { wall: Wall; bearing: number; clearM: number; visible: PanoPick[]; days: number; score: number };
export const LANDMARK_WINDOW: RankWindow = { minD: 6, maxD: 45, strict: [10, 40], maxObliquityDeg: 50, usableObliquityDeg: 40 };
/**
 * Distinct capture days stand in for how public the ground in front is (a square or canal quay is driven every mission,
 * a court or alley rarely). Capped at 16, not 4: at 4 every street wall ties and length alone decides, which put the
 * Ronde Lutherse Kerk front on its 12 m hotel wing (10 days) instead of the 8.5 m church face on the Singel (23 days).
 */
export const DAYS_CAP = 16;
export const bearingOf = (w: Wall) => (Math.atan2(w.nx, w.ny) * 180 / Math.PI + 360) % 360;

/**
 * Rank the landmark's exposed walls (neighbours as obstacles, walls down to 2 m) by what a camera can actually see:
 * a wall needs open ground in front (clearM >= 6 m) and panoramas with an unobstructed line to it. Score = length x the
 * number of distinct capture days that see it (capped at DAYS_CAP) x
 * min(1, clear standoff / 10 m): a face on a 6 m alley is only ever seen obliquely (it put the Ronde Lutherse Kerk on
 * its 6.5 m-clear Kattengat face above the Singel face). So a long front on a square beats a long side in an alley
 * and both beat a wall no panorama sees. `toRd` converts a panorama's lng/lat.
 */
export function rankFrontWalls(fp: { id: string; ring: Ring }, neighbours: { id: string; ring: Ring }[], panosNear: (w: Wall) => PanoRecord[], toRd: (lngLat: [number, number]) => Rd, win: RankWindow = LANDMARK_WINDOW): FrontCandidate[] {
  const others = neighbours.filter(n => n.id !== fp.id);
  const obstacles = others.map(n => n.ring);
  const walls = exposedWalls({ id: fp.id, ring: fp.ring, height: 0 }, others.map(n => ({ ...n, height: 0 })), 2);
  return walls.map(wall => {
    const clearM = clearStandoff(wall, obstacles);
    const visible = clearM < 6 ? [] : rankPanos(wall, panosNear(wall), win).filter(p => seesWall(toRd(p.record.geometry.coordinates.slice(0, 2) as [number, number]), wall, obstacles));
    const days = new Set(visible.map(p => String(p.timestamp).slice(0, 10))).size;
    return { wall, bearing: bearingOf(wall), clearM, visible, days, score: wall.len * Math.min(days, DAYS_CAP) * Math.min(1, clearM / win.strict[0]) };
  }).sort((a, b) => b.score - a.score || b.wall.len - a.wall.len);
}

/**
 * Named front overrides, judged on the rectified crops where the ranking picks a real but wrong wall of the right pand.
 * Keyed by catalogue id; `mid` is the chosen wall's midpoint in RD (the wall whose midpoint lies within 3 m wins).
 */
export type FrontOverride = { mid: Rd; bearingDeg: number; reason: string };
export const FRONT_OVERRIDES: Record<string, FrontOverride> = {
  nassaukerk: {
    mid: { x: 120263.1, y: 488451.9 }, bearingDeg: 314.4,
    reason: 'the street front on De Wittenkade (arched windows, entrance canopy); the ranking took the 24.8 m back wall on the court (134.6 deg, 11 days), which shows the flats in front of the church',
  },
  'de-hallen': {
    mid: { x: 119640.9, y: 486770.8 }, bearingDeg: 336.9,
    reason: 'the tram-hall gables and tower on the Hannie Dankbaarpassage; the ranking took the 27.2 m section on the same side (337.6 deg) that faces the fenced yard',
  },
};
/** Move the override wall (if any, and if it exists among the candidates) to the top; returns the ranking unchanged otherwise. */
export function applyFrontOverride(id: string, ranked: FrontCandidate[], overrides: Record<string, FrontOverride> = FRONT_OVERRIDES): { ranked: FrontCandidate[]; override?: FrontOverride } {
  const o = overrides[id];
  if (!o) return { ranked };
  const k = ranked.findIndex(c => Math.hypot(c.wall.mid.x - o.mid.x, c.wall.mid.y - o.mid.y) <= 3 && Math.abs(((c.bearing - o.bearingDeg + 540) % 360) - 180) <= 5);
  if (k < 0) return { ranked };
  return { ranked: [ranked[k], ...ranked.slice(0, k), ...ranked.slice(k + 1)], override: o };
}
