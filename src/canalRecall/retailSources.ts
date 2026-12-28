// Round 7 (lane retail-look-20261114): second sources for shop hosting. OSM stays the base; another open source
// (Amsterdam's horeca permits, All the Places chain spiders, Overture places, the sign read off a panorama) either
// confirms an OSM shop's host pand, moves it (same business, other pand), adds a business OSM lacks, or flags an OSM
// one it does not list. Matching is by name within MATCH_M; the pand is decided by the caller from each record's point.
// Pure: Node scripts (scripts/retail-ground/second-sources.ts) and tests.
import { parseAddress, SHOP_USE, streetKey, unitsAt, type UnitIndex } from './bagUnits.js';

/** Same business when within this distance (m) and the names agree. */
export const MATCH_M = 60;
/** Words that say what a business is rather than which one. */
const GENERIC = new Set(['cafe', 'eetcafe', 'grandcafe', 'restaurant', 'bar', 'de', 'het', 't', 'the', 'en', 'and', 'bv', 'vof', 'amsterdam', 'coffeeshop', 'proeflokaal', 'bistro', 'brasserie', 'pizzeria', 'snackbar', 'cafetaria', 'lunchroom', 'hotel', 'b', 'v']);

export function nameTokens(s: string | undefined): string[] {
  return (s ?? '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[\u2019'`´]/g, '').replace(/&/g, ' en ')
    .split(/[^a-z0-9]+/).filter(t => t && !GENERIC.has(t));
}

/** Two business names agree: the same distinctive words, or one's words all in the other (>= 4 letters in all). */
export function sameName(a: string | undefined, b: string | undefined): boolean {
  const x = nameTokens(a), y = nameTokens(b);
  if (!x.length || !y.length) return false;
  const raw = (v: string | undefined) => (v ?? '').toLowerCase().normalize('NFD').replace(/[^a-z0-9]/g, '');
  if (raw(a) === raw(b)) return true;
  const jx = x.join(''), jy = y.join('');
  if (jx === jy) return true;
  const [s, l] = x.length <= y.length ? [x, y] : [y, x];
  if (s.join('').length >= 4 && s.every(t => l.includes(t))) return true;
  // Glued or split spellings ("Bar Blij" / "BarBlij", "De Kroon" / "Dekroon").
  const [gs, gl] = jx.length <= jy.length ? [jx, jy] : [jy, jx];
  return gs.length >= 5 && gl.includes(gs);
}

export type SourceRec = { id: string; name: string; at: [number, number]; pand: string | null };
export type OsmRec = { id: string; name: string; at: [number, number]; pand: string | null };
export type Verdict = { source: SourceRec; osm: OsmRec | null; kind: 'confirm' | 'move' | 'add' | 'no-pand' };

/** Each source record against the OSM records: the nearest same-name OSM record within MATCH_M confirms (same pand)
 *  or moves (other pand); none is an add. `dist` gives metres between two [lng, lat]. Also the OSM records no source
 *  record matched (`unmatched`), which a full-coverage source (the permits) reads as stale or unpermitted. */
export function compareSources(src: readonly SourceRec[], osm: readonly OsmRec[], dist: (a: [number, number], b: [number, number]) => number, near: (at: [number, number]) => readonly OsmRec[] = () => osm): { verdicts: Verdict[]; unmatched: OsmRec[] } {
  const used = new Set<OsmRec>();
  const verdicts = src.map((s): Verdict => {
    const m = near(s.at).filter(o => sameName(s.name, o.name)).map(o => ({ o, d: dist(s.at, o.at) })).filter(v => v.d <= MATCH_M).sort((a, b) => a.d - b.d)[0]?.o ?? null;
    if (m) used.add(m);
    if (!s.pand) return { source: s, osm: m, kind: 'no-pand' };
    if (!m) return { source: s, osm: null, kind: 'add' };
    return { source: s, osm: m, kind: m.pand === s.pand ? 'confirm' : 'move' };
  });
  return { verdicts, unmatched: osm.filter(o => !used.has(o)) };
}

// Lane retail-real round 5: a business Overture lists only as permanently closed. On 82 sampled template pands read
// against 2025 panoramas, 5 of the 7 such were gone (vacant, another business, no shop) against 20 % for unflagged
// ones (artifacts/retail-real/r5, audit-assignment.ts). An OSM check_date on or after CLOSED_CONFIRM keeps it, and so
// does a brand: chain branches are the All the Places spiders' to confirm (the one sampled chain, an Etos, was open).
export const CLOSED_CONFIRM = '2026-01-01';
export type PlaceStatus = { name: string; status: string | null; d: number };
/** Every same-name place within MATCH_M is permanently closed (and there is at least one), and OSM has not re-checked it since. */
export function closedByOverture(name: string | undefined, places: readonly PlaceStatus[], checkDate?: string, brand?: string): boolean {
  if (!name || brand || (checkDate && checkDate >= CLOSED_CONFIRM)) return false;
  const same = places.filter(p => p.d <= MATCH_M && sameName(name, p.name));
  return same.length > 0 && same.every(p => p.status === 'permanently_closed');
}

// Lane shop-sources-20261212: All the Places points are geocoded (HEMA Haarlemmerplein 10's lies 79 m west of its shop,
// in another pand), so the ATP gate settles a record on its own address's BAG unit in use (bagUnits.ts, the table
// build-templates.ts hosts OSM addresses on), not on the PDOK VBO points in a ±30 m box around the point with the point's
// pand required to match: that refused 36 of 42 new adds (feedback triage 2026-12-12, note 1fcd668d).
export const ATP_SPIDERS = ['albert_heijn_nl', 'jumbo_nl', 'dirk_nl', 'plus_nl', 'spar_nl', 'vomar_nl', 'ekoplaza_nl', 'etos_nl', 'gall_and_gall_nl', 'primera_nl', 'bruna_nl', 'blokker_nl', 'xenos_nl', 'douglas_nl', 'praxis_nl', 'action', 'hema', 'zeeman', 'hunkemoller', 'rituals', 'new_york_pizza_nl_de', 'dominos_pizza_nl', 'kfc_nl'] as const;
/** The Amsterdam box ATP features are kept in ([w, s, e, n]). */
export const ATP_BBOX: readonly [number, number, number, number] = [4.75, 52.28, 5.05, 52.43];

export const WINKEL_USE = /winkel/;
export type UnitHost = { pand: string; at: [number, number]; m2: number; unit: string };
/**
 * The shop or horeca unit in use an address names, and its pand: the point's own pand when it holds one of the
 * address's shop units, else the unit whose letter matches (a bare number: the letterless one), else the biggest.
 * Null when the address names no shop unit in use (a housing or office unit is not where a chain store trades).
 * `use` narrows the units: a shop chain (shop=*) trades in a winkel unit (WINKEL_USE), not the RAI's 5,529 m2
 * bijeenkomst unit at Europaplein 24, Zeeman's returns depot address in ATP.
 */
export function addressUnitHost(street: string | undefined, housenumber: string | undefined, pointPand: string | null, idx: UnitIndex, use: RegExp = SHOP_USE): UnitHost | null {
  const shop = unitsAt(street, housenumber, idx).filter(u => use.test(u.use));
  if (!shop.length) return null;
  const q = parseAddress(housenumber)!, own = pointPand ? shop.find(u => u.pands.includes(pointPand)) : undefined;
  const u = own ?? shop.find(v => v.letter === q.letter) ?? shop[0];
  return { pand: own ? pointPand! : u.pands[0], at: u.at, m2: u.m2, unit: `${u.street} ${u.nr}${u.letter}${u.add ? `-${u.add}` : ''}` };
}

/** Two addresses name the same place: one street, and a house number in common. */
export function sameAddress(s1: string | undefined, n1: string | undefined, s2: string | undefined, n2: string | undefined): boolean {
  if (!s1 || !s2 || streetKey(s1) !== streetKey(s2)) return false;
  const a = parseAddress(n1), b = parseAddress(n2);
  return !!a && !!b && a.nrs.some(n => b.nrs.includes(n));
}

export type AddressedRec = OsmRec & { street?: string; housenumber?: string };
/**
 * The OSM record a source record repeats, beyond compareSources' "same name within MATCH_M of the point": the same
 * name (brand) and the same address anywhere; else the same name within MATCH_M of the point the source gave or of its
 * address's unit; else the same name on the same pand.
 */
export function osmDuplicate<T extends AddressedRec>(rec: { name: string; at: [number, number]; pointAt?: [number, number]; pand: string | null; street?: string; housenumber?: string }, osm: readonly T[], dist: (a: [number, number], b: [number, number]) => number): T | null {
  const same = osm.filter(o => sameName(rec.name, o.name));
  const byAddr = same.find(o => sameAddress(rec.street, rec.housenumber, o.street, o.housenumber));
  if (byAddr) return byAddr;
  const d = (o: T) => Math.min(dist(rec.at, o.at), rec.pointAt ? dist(rec.pointAt, o.at) : Infinity);
  const near = same.map(o => ({ o, d: d(o) })).filter(v => v.d <= MATCH_M).sort((a, b) => a.d - b.d)[0]?.o;
  if (near) return near;
  return (rec.pand && same.find(o => o.pand === rec.pand)) || null;
}
