/**
 * Photo reads of kit-retail side street faces (lane r25-l, 2026-11-30).
 *
 * kitRetail.ts `sideShopEvidence` draws a shopfront on a kit house's side street face for three reasons; the third,
 * 'bag-shop-corner' (a BAG shop unit in a corner pand whose front is a shop, so the shop is assumed to wrap the corner),
 * is an inference. A reader looked at the newest usable facing panorama of each such side (scripts/kit-retail/
 * side-face-photos.ts) and recorded what the ground storey shows there in data/kit-retail/side-face-reads.json:
 *
 *   shop        shop glazing / window / entrance continues round the corner on that face: drawn as before
 *   wall        plain wall, house windows or a house door, no shop: the side face is removed (conf >= WALL_MIN_CONF)
 *   partial     shop glass only near the corner, `shopM` metres from it: the side is clipped to that run
 *   unreadable  occluded, oblique or no capture: drawn as before (the integrator's rule: a corner stays drawn unless a
 *               photo shows otherwise)
 *
 * Key: `<pandId>:<bearing>`, the bearing (whole degrees, 0 = north, clockwise) of the side's outward normal as the
 * inventory prints it (kit-retail.ts `bearingDeg`). A read applies to every side segment of that pand whose bearing is
 * within BEARING_TOL_DEG, i.e. to one whole side of the pand, however many footprint edges it is made of.
 *
 * Pure and data-only. Absent the reads file (or with no read for a side) every side passes through unchanged, so the
 * inventory and the staged compile are byte-identical.
 */
import {segDistance, type P2, type Seg, type SideFace} from './kitRetail.ts';

export type SideReadVerdict = 'shop' | 'wall' | 'partial' | 'unreadable';
export interface SideFaceRead {
  v: SideReadVerdict;
  /** 0..1, the reader's confidence. */
  conf: number;
  /** For 'partial': metres of shop glass measured from the corner with the front street. */
  shopM?: number;
  /** Panorama id (data.amsterdam.nl) and its capture date (YYYY-MM-DD); null when no capture was usable. */
  pano: string | null;
  date: string | null;
  reader: string;
  note: string;
  /** Address, for humans. */
  address?: string;
}
export interface SideFaceReads {
  about: string;
  reads: Record<string, SideFaceRead>;
}

/** A read of 'wall' at or above this confidence removes the side face. */
export const WALL_MIN_CONF = 0.6;
/** Bearing tolerance (degrees) between a read's key and a side segment. */
export const BEARING_TOL_DEG = 4;
/** A clipped run shorter than this is dropped (cornerShop.ts needs minSpanM + two piers = 2.6 m). */
export const MIN_CLIPPED_M = 2.6;

const pandNo = (pandId: string) => pandId.replace('NL.IMBAG.Pand.', '');
export const sideFaceKey = (pandId: string, bearingDeg: number): string => `${pandNo(pandId)}:${((Math.round(bearingDeg) % 360) + 360) % 360}`;
/** The outward normal's bearing, whole degrees (kit-retail.ts inventory `bearingDeg`). */
export const bearingOf = (n: P2): number => Math.round((Math.atan2(n[0], n[1]) * 180 / Math.PI + 360) % 360) % 360;
const angleGap = (a: number, b: number) => Math.abs(((a - b) % 360 + 540) % 360 - 180);

/** The read covering a pand side, or undefined. */
export function readFor(reads: SideFaceReads | null | undefined, pandId: string, bearingDeg: number): SideFaceRead | undefined {
  if (!reads) return undefined;
  const exact = reads.reads[sideFaceKey(pandId, bearingDeg)];
  if (exact) return exact;
  const p = pandNo(pandId);
  for (const [k, r] of Object.entries(reads.reads)) {
    const [id, b] = k.split(':');
    if (id === p && angleGap(Number(b), bearingDeg) <= BEARING_TOL_DEG) return r;
  }
  return undefined;
}

/** The part of `side` within `shopM` of `corner` along the side, or null when that is under MIN_CLIPPED_M. */
export function clipSideToCorner<S extends SideFace>(side: S, corner: P2, shopM: number): S | null {
  const dx = side.b[0] - side.a[0], dy = side.b[1] - side.a[1], len = Math.hypot(dx, dy) || 1, t: P2 = [dx / len, dy / len];
  const u = (p: P2) => (p[0] - corner[0]) * t[0] + (p[1] - corner[1]) * t[1];
  // Measure away from the corner: the axis points from the corner towards the side's middle.
  const sgn = u(side.a) + u(side.b) >= 0 ? 1 : -1;
  const ua = sgn * u(side.a), ub = sgn * u(side.b), lo = Math.max(Math.min(ua, ub), 0), hi = Math.min(Math.max(ua, ub), shopM);
  if (hi - lo < MIN_CLIPPED_M) return null;
  if (lo <= Math.min(ua, ub) + 1e-9 && hi >= Math.max(ua, ub) - 1e-9) return side;
  const at = (v: number): P2 => [corner[0] + t[0] * sgn * v, corner[1] + t[1] * sgn * v];
  // Keep a -> b orientation (the outward normal stays valid).
  const [pa, pb] = ua <= ub ? [at(lo), at(hi)] : [at(hi), at(lo)];
  return {...side, a: pa, b: pb, lengthM: +(hi - lo).toFixed(2)};
}

export interface SideReadOutcome<S> { kept: S[]; vetoed: (S & {read: SideFaceRead})[]; clipped: (S & {read: SideFaceRead; fromM: number})[] }

/**
 * Apply the reads to one pand's side faces. `front` is the pand's front wall segment; a 'partial' read clips each of
 * that side's segments to the run within `shopM` of the side's corner with the front (the side endpoint nearest the
 * front segment). Without reads (or a read for a side) the sides come back as the same objects.
 */
export function applySideReads<S extends SideFace>(pandId: string, sides: readonly S[], front: Seg, reads: SideFaceReads | null | undefined): SideReadOutcome<S> {
  const out: SideReadOutcome<S> = {kept: [], vetoed: [], clipped: []};
  if (!reads) return {...out, kept: [...sides]};
  for (const s of sides) {
    const bearing = bearingOf(s.n), r = readFor(reads, pandId, bearing);
    if (!r || r.v === 'shop' || r.v === 'unreadable') { out.kept.push(s); continue; }
    if (r.v === 'wall') { if (r.conf >= WALL_MIN_CONF) out.vetoed.push({...s, read: r}); else out.kept.push(s); continue; }
    // partial
    if (!(r.shopM! > 0)) { out.kept.push(s); continue; }
    const same = sides.filter(x => angleGap(bearingOf(x.n), bearing) <= BEARING_TOL_DEG);
    const corner = same.flatMap(x => [x.a, x.b]).reduce((best, p) => segDistance(p, front.a, front.b) < segDistance(best, front.a, front.b) ? p : best);
    const c = clipSideToCorner(s, corner, r.shopM!);
    if (!c) out.vetoed.push({...s, read: r});
    else if (c === s) out.kept.push(s);
    else { out.kept.push(c); out.clipped.push({...c, read: r, fromM: s.lengthM}); }
  }
  return out;
}

/** Loose shape check of a parsed reads file (throws on a malformed entry). */
export function parseSideFaceReads(json: unknown): SideFaceReads {
  const j = json as SideFaceReads;
  if (!j || typeof j !== 'object' || !j.reads || typeof j.reads !== 'object') throw new Error('side-face reads: no `reads` object');
  for (const [k, r] of Object.entries(j.reads)) {
    if (!/^\d+:\d{1,3}$/.test(k)) throw new Error(`side-face reads: bad key ${k}`);
    if (!['shop', 'wall', 'partial', 'unreadable'].includes(r.v)) throw new Error(`side-face reads: ${k} bad verdict ${r.v}`);
    if (!(r.conf >= 0 && r.conf <= 1)) throw new Error(`side-face reads: ${k} bad conf`);
    if (r.v === 'partial' && !(r.shopM! > 0)) throw new Error(`side-face reads: ${k} partial without shopM`);
  }
  return j;
}
