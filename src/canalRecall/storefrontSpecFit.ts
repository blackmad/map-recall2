// Panorama storefront specs that keep to their own shop (lane chain-fronts-specs-20261212; David's notes 093d1931 "there
// should be a business called Salvo around here", eccff7f9, and 5b5469d3 "windows and storefront conflicting").
// `?specFit=0` (SPEC_FIT=0 in Node) off, byte-identical to before.
//
// A storefront spec (storefrontSpecs.ts, read off a panorama crop) is compiled once into a front on its reference wall
// (storefronts.ts compileStorefront) and its pand becomes a `frontCarrier`, which stops every other shop on the pand:
// threeBuildingFeatures.ts draws no template, chain or signature on a carrier. Two faults followed:
//   - a spec whose span covers a neighbouring business hides it. De Aardige Pers's span [0.8, 10.6] covers the whole
//     11 m wall; OSM and the template extract put Salvo Italian Bakehouse on its first 4.4 m (unit SALVO ITALIAN);
//   - a spec taller than its host's ground storey runs over the host's first-floor windows (El Torado: 4.6 m against
//     the generic grid's 3.68 m ground storey).
// With the flag:
//   - the spec gives up the stretches of the other businesses on its pand (specBeside): when one of the pand's units
//     carries the spec's name every other unit is the neighbour's, else a unit that the span covers by less than half;
//   - those units draw their own template front over their own stretch (the decorator stamps `shopBesideSpec`, the
//     units and a row on one of them, and the features let a carrier draw that template);
//   - the spec is cut to the host's ground storey, measured by the game's own mesher (storefrontSpecFit.generated.ts,
//     `node --import tsx scripts/storefronts/spec-fit.ts --write`), its letters and signs scaled with it.
// Pure: Node build, tests, the browser and the mesh workers.
import type { StorefrontSpec } from './storefronts.js';

export const SPEC_FIT_DEFAULT = true;
export function specFitEnabled(search?: string | null, env?: string | null): boolean {
  const q = search ? /[?&]specFit=([01])\b/.exec(search)?.[1] : undefined;
  const v = q ?? (env === '0' || env === '1' ? env : undefined);
  return v === undefined ? SPEC_FIT_DEFAULT : v === '1';
}
let cached: boolean | undefined;
/** The flag for this page, worker (engine/workerPool.ts forwards it) or process; a test sets `__canalRecallSpecFit`. */
export function specFitOn(): boolean {
  const g = globalThis as { __canalRecallSpecFit?: boolean; location?: { search?: string }; process?: { env?: Record<string, string | undefined> } };
  if (typeof g.__canalRecallSpecFit === 'boolean') return g.__canalRecallSpecFit;
  return (cached ??= specFitEnabled(g.location?.search ?? null, g.process?.env?.SPEC_FIT ?? null));
}

/** A unit further than this from the spec's wall line (m) is on another wall. */
export const SPEC_UNIT_OFF_M = 3;
/** A unit the span covers by less than this share of its own length is a neighbour's, when no unit carries the spec's name. */
export const SPEC_COVER_SHARE = 0.5;
/** A spec cut shorter than this (m) keeps its whole span and its neighbours stay hidden (the read is not trusted). */
export const SPEC_MIN_M = 1.5;
/** A neighbour's stretch beside an uncut spec (no units, the pand's one shop point outside the span) is at least this long (m). */
export const BESIDE_MIN_M = 2;
/** The front is never cut below this (m): a lower measured ground storey is the grid's, not the shop's. */
export const SPEC_GROUND_MIN_M = 2.6;
/**
 * A spec this much taller than its host's ground storey (m) is a double-height front (Bouillon's 7 m arches, La
 * Piazza's 6.4 m): kept as read; the host's storey grid is what is wrong there (22 of 291 specs, 2026-12-12).
 */
export const SPEC_TALL_OVER_M = 1.5;

/** The template extract's unit: [template index, lng0, lat0, lng1, lat1, word?]. */
export type UnitRow = [number, number, number, number, number, string?];
/** The template extract's row: [template index, lng, lat, word?, ...]. */
export type TemplateRow = readonly [number, number, number, ...unknown[]];
/**
 * The spec's wall [lng0, lat0, lng1, lat1], its drawn span [a, b] as shares of the wall and its reference slug (named
 * after the OSM business the reference was cut for), as decorateFront stamps it on the pand (`frontSpec`).
 */
export type FrontSpecStamp = [number, number, number, number, number, number, string];

const STOP = new Set(['DE', 'HET', 'THE', 'LE', 'LA', 'LES', 'EL', 'AL', 'IL', 'CAFE', 'BAR', 'RESTAURANT', 'EETCAFE', 'AND', 'EN']);
const tokens = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase().split(/[^A-Z0-9]+/).filter(t => t.length >= 3 && !STOP.has(t));
/**
 * A unit's word names the spec's business: a shared significant word (TORADO, AARDIGE) with its name or its reference
 * slug. A spec re-read on a newer panorama carries the new tenant's name (Golden Chopsticks) under the slug of the
 * business OSM still lists there (oriental-city): that unit is the spec's own shop, not a neighbour.
 */
export function nameMatches(name: string | readonly string[], word: string | undefined): boolean {
  if (!word) return false;
  const a = new Set([name].flat().flatMap(tokens));
  return tokens(word).some(t => a.has(t));
}
/** The business a reference slug names: 'oriental-city-78751' -> 'oriental city'. */
export const slugName = (slug: string) => slug.replace(/-\d+$/, '').replace(/-/g, ' ');

type Wall = { x: (lng: number, lat: number) => number; off: (lng: number, lat: number) => number; at: (s: number) => [number, number]; len: number };
function wallOf(s: FrontSpecStamp): Wall {
  const [lng0, lat0, lng1, lat1] = s, kx = 111_320 * Math.cos(lat0 * Math.PI / 180), ky = 110_540;
  const dx = (lng1 - lng0) * kx, dy = (lat1 - lat0) * ky, len = Math.hypot(dx, dy) || 1, ux = dx / len, uy = dy / len;
  return {
    len,
    x: (lng, lat) => (lng - lng0) * kx * ux + (lat - lat0) * ky * uy,
    off: (lng, lat) => Math.abs(-(lng - lng0) * kx * uy + (lat - lat0) * ky * ux),
    at: t => [lng0 + (t * ux) / kx, lat0 + (t * uy) / ky],
  };
}

/** [a, b] less the union of `cuts`: the pieces left, longest first. */
function minus(a: number, b: number, cuts: ReadonlyArray<readonly [number, number]>): [number, number][] {
  let pieces: [number, number][] = [[a, b]];
  for (const [c0, c1] of cuts) pieces = pieces.flatMap(([p0, p1]) => c1 <= p0 || c0 >= p1 ? [[p0, p1] as [number, number]] : [...(c0 > p0 ? [[p0, c0] as [number, number]] : []), ...(c1 < p1 ? [[c1, p1] as [number, number]] : [])]);
  return pieces.sort((p, q) => (q[1] - q[0]) - (p[1] - p[0]));
}
const overlap = (a0: number, a1: number, b0: number, b1: number) => Math.max(0, Math.min(a1, b1) - Math.max(a0, b0));

export type SpecBeside = {
  /** The spec's span on its wall after the neighbours' stretches are cut out, as shares of the wall. */
  span: [number, number];
  /** The neighbours' units (template extract form), each drawn over its own stretch. */
  units: UnitRow[];
  /** The pand's row the decorator stamps: the pand's own when it is a neighbour's, else the first neighbour unit's. */
  row: TemplateRow;
};

/**
 * The other businesses on a spec's pand and the spec's span without them; null when the spec keeps the whole pand
 * (no other business, or the cut leaves less than SPEC_MIN_M).
 */
export function specBeside(specName: string, stamp: FrontSpecStamp, units: readonly UnitRow[] | undefined, row: TemplateRow | undefined): SpecBeside | null {
  const name = [specName, slugName(stamp[6] ?? '')], w = wallOf(stamp), a = stamp[4] * w.len, b = stamp[5] * w.len;
  const on = (units ?? []).flatMap(u => {
    const s0 = w.x(u[1], u[2]), s1 = w.x(u[3], u[4]), lo = Math.max(0, Math.min(s0, s1)), hi = Math.min(w.len, Math.max(s0, s1));
    return hi - lo >= 1 && w.off((u[1] + u[3]) / 2, (u[2] + u[4]) / 2) <= SPEC_UNIT_OFF_M ? [{ u, lo, hi }] : [];
  });
  if (on.length) {
    const own = on.filter(o => nameMatches(name, o.u[5]));
    const beside = (own.length ? on.filter(o => !own.includes(o)) : on.filter(o => overlap(o.lo, o.hi, a, b) < SPEC_COVER_SHARE * (o.hi - o.lo))).filter(o => o.hi - o.lo >= BESIDE_MIN_M);
    if (!beside.length) return null;
    const pieces = minus(a, b, beside.map(o => [o.lo, o.hi] as const));
    const keep = own.length ? pieces.sort((p, q) => own.reduce((s, o) => s + overlap(o.lo, o.hi, q[0], q[1]), 0) - own.reduce((s, o) => s + overlap(o.lo, o.hi, p[0], p[1]), 0))[0] : pieces[0];
    if (!keep || keep[1] - keep[0] < SPEC_MIN_M) return null;
    const rx = row ? w.x(row[1], row[2]) : NaN, mine = row && !nameMatches(name, typeof row[3] === 'string' ? row[3] : undefined) && beside.some(o => rx >= o.lo - 0.5 && rx <= o.hi + 0.5);
    const first = beside[0].u, firstRow: TemplateRow = [first[0], (first[1] + first[3]) / 2, (first[2] + first[4]) / 2, ...(first[5] ? [first[5]] : [])];
    return { span: [keep[0] / w.len, keep[1] / w.len], units: beside.map(o => o.u), row: mine ? row! : firstRow };
  }
  if (!row) return null;
  const p = w.x(row[1], row[2]);
  const piece: [number, number] | null = p < a - 0.5 ? [0, a] : p > b + 0.5 ? [b, w.len] : null;
  // Note 14ff83ed (Mamas & Tapas beside Viswinkel Tol, pand 12163129): when the row's point lies outside the spec's
  // own span, only match the spec's drawn name (not its legacy reference slug, which may still name the neighbour),
  // and allow OSM points set further inside the building footprint (up to 6 m from the street wall).
  const word = typeof row[3] === 'string' && row[3] ? row[3] : undefined;
  if (!piece || piece[1] - piece[0] < BESIDE_MIN_M || nameMatches(specName, word) || w.off(row[1], row[2]) > SPEC_UNIT_OFF_M * 2) return null;
  const [l0, t0] = w.at(piece[0]), [l1, t1] = w.at(piece[1]);
  return { span: [stamp[4], stamp[5]], units: [[row[0], l0, t0, l1, t1, ...(word ? [word] : [])] as UnitRow], row };
}

/** A spec's measured fit (storefrontSpecFit.generated.ts): its span on the wall (m, shift applied) and its host's ground storey (m). */
export type SpecFit = { span?: [number, number]; groundM?: number };

/**
 * The spec as drawn with its fit: the span cut to `fit.span` (signs and awning segments outside it dropped) and, on a
 * storefront (not a whole facade) taller than its host's ground storey, every height scaled to that storey.
 */
export function fitSpec(spec: StorefrontSpec, fit: SpecFit): StorefrontSpec {
  if (spec.facade) return spec;
  const sh = spec.shift ?? 0, h = spec.heightM ?? 3.6;
  const cap = fit.groundM !== undefined && h - fit.groundM < SPEC_TALL_OVER_M ? Math.max(SPEC_GROUND_MIN_M, fit.groundM) : Infinity, k = cap < h ? cap / h : 1;
  const [x0, x1] = fit.span ?? [-Infinity, Infinity];
  const inside = (xa: number, xb: number) => (xa + xb) / 2 + sh >= x0 && (xa + xb) / 2 + sh <= x1;
  const out: StorefrontSpec = { ...spec };
  if (fit.span) {
    out.span = [x0 - sh, x1 - sh];
    if (spec.signs) out.signs = spec.signs.filter(s => inside(s.x[0], s.x[1]));
    if (spec.awningSegments) out.awningSegments = spec.awningSegments.filter(s => Math.min(x1, s.x[1] + sh) - Math.max(x0, s.x[0] + sh) >= 0.3);
  }
  if (k < 1) {
    out.heightM = h * k;
    if (spec.fasciaH !== undefined) out.fasciaH = spec.fasciaH * k;
    if (out.signs) out.signs = out.signs.map(s => ({ ...s, z: [s.z[0] * k, s.z[1] * k] as [number, number] }));
  }
  return out;
}
