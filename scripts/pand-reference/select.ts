/**
 * Step 1: for a BAG pand pick its street-facing front wall and the best two panoramas.
 *  - wall: longest exposed edge (not inside a neighbour) whose outward normal faces the nearest road/quay centreline.
 *  - panorama: camera 5-35 m from the wall centre within 55 deg of square, recency first (rankPanosWithYears: the newest
 *    mission year with a capture within 40 deg wins; inside it 8-25 m before the rest, then the squarest); the alternate
 *    must come from a different mission_year.
 */
import { JOG_MAX_M } from '../../src/canalRecall/bentFrontFacets.ts';
import { findPands, loadRoads, neighbourhood, nearestOnSeg, pointInRing, lngLatToRd, normId, type Footprint, type Rd } from './core.ts';
import { captureYear, listPanosNear, recencyComparator, yearsNewestFirst } from '../panoramas/pick.ts';

export type Wall = { a: Rd; b: Rd; len: number; nx: number; ny: number; mid: Rd; roadDistM: number; facing: number };
export type PanoPick = { panoId: string; timestamp: string; missionYear: number; missionType: string; surface: string; distM: number; obliquityDeg: number; relaxed: boolean; record: any };
export type Selection = {
  pandId: string; footprint: Footprint; wall: Wall | null; wallNote: string; primary: PanoPick | null; alt: PanoPick | null; candidates: number; otherWalls?: Wall[];
  /** The newest mission year in the window, and the newest with a usable capture (rankPanosWithYears). */
  newestYear?: number | null; newestUsableYear?: number | null;
};

export const options: { preferBearingDeg?: number } = {};
const ccw = (ring: Rd[]) => { let a = 0; for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) a += ring[j].x * ring[i].y - ring[i].x * ring[j].y; return a > 0 ? ring : [...ring].reverse(); };

/** `minLenM` (default 3) drops shorter walls; a landmark front can be narrower (Kleine Trippenhuis, 2.4 m). */
export function exposedWalls(fp: Footprint, others: Footprint[], minLenM = 3): Wall[] {
  const ring = ccw(fp.ring);
  // Merge consecutive near-collinear edges (a front drawn with tiny jogs) into one wall.
  type E = { a: Rd; b: Rd };
  const edges: E[] = [];
  for (let i = 0; i + 1 < ring.length; i++) if (Math.hypot(ring[i + 1].x - ring[i].x, ring[i + 1].y - ring[i].y) > 0.05) edges.push({ a: ring[i], b: ring[i + 1] });
  const merged: E[] = [];
  const continues = (last: E, e: E, offMax: number) => {
    const d1 = Math.atan2(last.b.y - last.a.y, last.b.x - last.a.x), d2 = Math.atan2(e.b.y - e.a.y, e.b.x - e.a.x);
    const off = Math.abs((e.b.x - last.a.x) * Math.sin(d1) - (e.b.y - last.a.y) * Math.cos(d1));
    return Math.abs(Math.atan2(Math.sin(d2 - d1), Math.cos(d2 - d1))) < 6 * Math.PI / 180 && off < offMax;
  };
  for (let i = 0; i < edges.length; i++) {
    const e = edges[i], last = merged[merged.length - 1];
    if (last && continues(last, e, 0.4)) { last.b = e.b; continue; }
    // A stepped front (feedback f8f282, Prinsengracht 136-138): a jog under JOG_MAX_M between two pieces of the same
    // front is part of it, so the front reads as one wall (it was dropped as 2.7 m pieces under the 3 m rule, and the
    // crop took a side wall).
    const next = edges[i + 1];
    if (last && next && Math.hypot(e.b.x - e.a.x, e.b.y - e.a.y) < JOG_MAX_M && continues(last, next, JOG_MAX_M)) { last.b = next.b; i++; continue; }
    merged.push({ ...e });
  }
  const obstacles = others.filter(o => o.id !== fp.id);
  return merged.flatMap(e => {
    const dx = e.b.x - e.a.x, dy = e.b.y - e.a.y, len = Math.hypot(dx, dy);
    if (len < minLenM) return [];
    const nx = dy / len, ny = -dx / len;
    const free = [0.2, 0.5, 0.8].filter(t => {
      const p = { x: e.a.x + dx * t + nx * 0.6, y: e.a.y + dy * t + ny * 0.6 };
      return !obstacles.some(o => pointInRing(p, o.ring));
    }).length;
    if (free < 2) return []; // party wall
    return [{ a: e.a, b: e.b, len, nx, ny, mid: { x: (e.a.x + e.b.x) / 2, y: (e.a.y + e.b.y) / 2 }, roadDistM: Infinity, facing: 0 }];
  });
}

export async function pickWall(fp: Footprint, others: Footprint[]): Promise<{ wall: Wall | null; note: string; others?: Wall[] }> {
  const walls = exposedWalls(fp, others);
  if (!walls.length) return { wall: null, note: 'no exposed wall' };
  const roads = await loadRoads();
  for (const w of walls) {
    let best = { d: Infinity, q: w.mid };
    const near = roads.filter(s => Math.min(Math.hypot(s.a.x - w.mid.x, s.a.y - w.mid.y), Math.hypot(s.b.x - w.mid.x, s.b.y - w.mid.y)) < 150);
    for (const t of [0.25, 0.5, 0.75]) {
      const p = { x: w.a.x + (w.b.x - w.a.x) * t, y: w.a.y + (w.b.y - w.a.y) * t };
      for (const s of near) { const r = nearestOnSeg(p, s); if (r.d < best.d) best = { d: r.d, q: r.q }; }
    }
    w.roadDistM = best.d;
    const vx = best.q.x - w.mid.x, vy = best.q.y - w.mid.y, vl = Math.hypot(vx, vy) || 1;
    w.facing = (vx * w.nx + vy * w.ny) / vl;
  }
  const facing = walls.filter(w => w.facing > 0.5 && w.roadDistM < 45);
  // --prefer-bearing on a square (lane H7, Nieuwmarkt 6-22): when no road-facing wall is within 50 deg of the bearing, the
  // front faces open space the road rule cannot see; take the longest exposed wall within 50 deg of the bearing instead.
  const off = (w: Wall) => Math.abs(((((Math.atan2(w.nx, w.ny) * 180 / Math.PI + 360) % 360) - options.preferBearingDeg! + 540) % 360) - 180);
  if (options.preferBearingDeg !== undefined && !facing.some(w => off(w) < 50)) {
    const byBearing = walls.filter(w => off(w) < 50).sort((p, q) => q.len - p.len);
    if (byBearing.length) return { wall: byBearing[0], note: `preferred bearing ${options.preferBearingDeg}: longest exposed wall within 50 deg (no road-facing wall there)`, others: walls };
  }
  if (facing.length) {
    // Front and rear walls both "face a road"; the front is the one on the nearer road. Bucket road distance in 6 m steps, then longest wins.
    // --prefer-bearing=B (+-50 deg) restricts to walls facing roughly B (e.g. the canal side of a row, or a corner house's address front).
    let cands = facing;
    if (options.preferBearingDeg !== undefined) {
      const near = facing.filter(w => { const b = (Math.atan2(w.nx, w.ny) * 180 / Math.PI + 360) % 360, dd = Math.abs(((b - options.preferBearingDeg! + 540) % 360) - 180); return dd < 50; });
      if (near.length) cands = near;
    }
    cands.sort((p, q) => Math.floor(p.roadDistM / 6) - Math.floor(q.roadDistM / 6) || q.len - p.len);
    const pool = [cands[0]];
    return { wall: pool.sort((p, q) => p.roadDistM - q.roadDistM)[0], note: 'longest wall on the nearest road' + (options.preferBearingDeg !== undefined ? ` (preferred bearing ${options.preferBearingDeg})` : ''), others: walls };
  }
  const fallback = walls.sort((p, q) => q.len * Math.max(0.1, q.facing) - p.len * Math.max(0.1, p.facing))[0];
  return { wall: fallback, note: `fallback: no wall faces a road within 45 m (best facing ${fallback.facing.toFixed(2)})`, others: walls };
}

/** Panoramas within `radius` m; `tags` filters the API's tags (`surface-water`: the boat missions, aimed along the canals). Cached (scripts/panoramas/pick.ts). */
export async function listPanos(c: Rd, radius = 35, tags?: string): Promise<any[]> { return listPanosNear(c, radius, { tags }); }

/**
 * Distance window (camera to wall centre) and obliquity cap. Facades: 5-35 m (8-25 strict), 55 deg; a bridge face seen
 * from the water (bridge-reference/select.ts) stands further off. `usableObliquityDeg` is the recency gate: a capture
 * within it counts as usable for its year, so the newest such year wins; captures between it and maxObliquityDeg are
 * kept after every usable one (recency first among themselves). Absent = maxObliquityDeg.
 */
export type RankWindow = { minD: number; maxD: number; strict: [number, number]; maxObliquityDeg: number; usableObliquityDeg?: number };
export const FACADE_WINDOW: RankWindow = { minD: 5, maxD: 35, strict: [8, 25], maxObliquityDeg: 55, usableObliquityDeg: 40 };
export type RankedPanos = { ranked: PanoPick[]; newestYear: number | null; newestUsableYear: number | null };
/**
 * rankPanos with its years: the window's captures RECENCY FIRST (panoramas/recency.ts, lane r25-e): usable ones
 * (obliquity <= usableObliquityDeg) before the rest; inside each, the newest mission year first; inside a year
 * strict-range before relaxed, then the straightest view. newestYear: the newest year in the window at all;
 * newestUsableYear: the newest with a usable capture (a sheet prints "photo 2019, newest 2025" against it).
 */
export function rankPanosWithYears(wall: Wall, panos: any[], winOrMinDist: RankWindow | number = FACADE_WINDOW): RankedPanos {
  const win: RankWindow = typeof winOrMinDist === 'number' ? { ...FACADE_WINDOW, minD: winOrMinDist } : winOrMinDist;
  const gate = Math.min(win.usableObliquityDeg ?? win.maxObliquityDeg, win.maxObliquityDeg);
  const all = panos.flatMap(p => {
    const rd = lngLatToRd([p.geometry.coordinates[0], p.geometry.coordinates[1]]);
    const vx = rd.x - wall.mid.x, vy = rd.y - wall.mid.y, d = Math.hypot(vx, vy), standoff = vx * wall.nx + vy * wall.ny;
    if (standoff <= 2 || d > win.maxD || d < win.minD) return [];
    const obl = Math.acos(Math.min(1, standoff / d)) * 180 / Math.PI;
    return [{ panoId: p.pano_id, timestamp: p.timestamp, missionYear: captureYear(p), missionType: p.mission_type, surface: p.surface_type, distM: d, obliquityDeg: obl, relaxed: d < win.strict[0] || d > win.strict[1], record: p } as PanoPick];
  });
  const kept = all.filter(c => c.obliquityDeg <= win.maxObliquityDeg);
  const tier = (c: PanoPick) => c.obliquityDeg <= gate ? 0 : 1;
  const usable = kept.filter(c => tier(c) === 0);
  const cmp = recencyComparator(kept, { year: c => c.missionYear, quality: (a, b) => Number(a.relaxed) - Number(b.relaxed) || a.obliquityDeg - b.obliquityDeg });
  const ranked = [...kept].sort((a, b) => tier(a) - tier(b) || cmp(a, b));
  return { ranked, newestYear: yearsNewestFirst(all.map(c => c.missionYear))[0] ?? null, newestUsableYear: yearsNewestFirst(usable.map(c => c.missionYear))[0] ?? null };
}
/** The third argument may also be a bare `minDistM` (a narrow street's panoramas stand 3.5-5 m off the wall), which keeps the facade window otherwise. */
export function rankPanos(wall: Wall, panos: any[], winOrMinDist: RankWindow | number = FACADE_WINDOW): PanoPick[] {
  return rankPanosWithYears(wall, panos, winOrMinDist).ranked;
}

export async function selectPands(ids: string[]): Promise<Selection[]> {
  const found = await findPands(ids);
  const out: Selection[] = [];
  for (const raw of ids) {
    const id = normId(raw), fp = found.get(id);
    if (!fp) { out.push({ pandId: id, footprint: { id, ring: [], height: 0 }, wall: null, wallNote: 'pand not in building tiles', primary: null, alt: null, candidates: 0 }); continue; }
    const centre = { x: fp.ring.reduce((s, p) => s + p.x, 0) / fp.ring.length, y: fp.ring.reduce((s, p) => s + p.y, 0) / fp.ring.length };
    const { wall, note, others } = await pickWall(fp, await neighbourhood(centre));
    if (!wall) { out.push({ pandId: id, footprint: fp, wall, wallNote: note, primary: null, alt: null, candidates: 0 }); continue; }
    const { ranked, newestYear, newestUsableYear } = rankPanosWithYears(wall, await listPanos(wall.mid));
    const primary = ranked[0] ?? null;
    const alt = primary ? ranked.find(c => c.missionYear !== primary.missionYear && c.obliquityDeg < 50) ?? null : null;
    out.push({ pandId: id, footprint: fp, wall, wallNote: note, primary, alt, candidates: ranked.length, otherWalls: (others ?? []).filter(w => w !== wall), newestYear, newestUsableYear });
  }
  return out;
}
