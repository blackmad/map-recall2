// Lane shop-tenant-data-20261211 (triage cause 3, "the tenant is one OSM point"): one record per BAG unit
// (verblijfsobject), fusing every source that names a business at its address:
//
//   osm       the OSM POI (addr:street + addr:housenumber); undated
//   fsq       Foursquare OS Places, with its date_refreshed (and date_closed, from fsq-closed-*.json)
//   overture  Overture Maps places, open or closed; undated
//   licence   the Amsterdam horeca register, with its status and its term (begin .. end)
//
// The fused record names the business by the longest name two sources agree on (looseSameName), takes the category of
// the most specific source, and scores each name's freshness from its dated evidence. A name OSM gives that no fresh
// source supports, while a fresh source names another business at the same unit, is stale: the advance warning David
// asked for in 2d5109da ("how can we detect that in advance?"). The score feeds a review list, never a silent drop.
//
// Pure: scripts/retail-ground/build-unit-tenants.ts and the tests import it.

import { looseSameName } from './retailStaleness.js';
import { fullSignWord } from './shopTrades.js';

export type TenantSource = { src: 'osm' | 'fsq' | 'overture' | 'licence'; name: string; category?: string; /** ISO date the source last saw it. */ seen?: string; /** The source says it closed (FSQ date_closed, Overture status, a licence ended). */ closed?: boolean };

/** How much one source's word on a name is worth now: 1 for evidence from the last year, sliding to 0.15 at five. */
export function evidenceWeight(s: TenantSource, today: string): number {
  if (s.closed) return 0;
  if (!s.seen) return s.src === 'osm' ? 0.4 : s.src === 'overture' ? 0.5 : 0.3;
  const years = (Date.parse(today) - Date.parse(s.seen)) / (365.25 * 864e5);
  return years <= 1 ? 1 : years >= 5 ? 0.15 : 1 - (years - 1) * 0.2125;
}

/** One business at a unit: its sources and its freshness (0..1, the best of its sources' weights plus 0.1 per extra source, capped). */
export type TenantName = { name: string; sources: TenantSource['src'][]; freshness: number; lastSeen?: string; closed: boolean };
export type UnitTenant = {
  /** The business the unit holds now: the freshest agreeing name. */
  name: string; sign: string; category?: string; freshness: number; lastSeen?: string; sources: TenantSource['src'][];
  /** OSM's name, when it names a different business than `name`. */
  osm?: string;
  /** OSM's business has gone: no fresh source supports it, a fresh one names another business here. */
  stale: boolean;
  /** Every business the sources name here, freshest first. */
  names: TenantName[];
};

/** Group a unit's sources by business (looseSameName), longest name per group. */
export function groupNames(sources: readonly TenantSource[], today: string): TenantName[] {
  const groups: TenantSource[][] = [];
  for (const s of sources) {
    const g = groups.find(x => x.some(o => looseSameName(o.name, s.name)));
    if (g) g.push(s); else groups.push([s]);
  }
  return groups.map(g => {
    const w = Math.max(...g.map(s => evidenceWeight(s, today)));
    const kinds = [...new Set(g.map(s => s.src))];
    const seen = g.map(s => s.seen).filter((d): d is string => !!d).sort().pop();
    // The longest name two sources agree on (Lunchroom Wilhelmina over Wilhelmina), else the longest.
    const name = g.map(s => s.name).sort((a, b) => b.length - a.length)[0];
    return { name, sources: kinds, freshness: Math.min(1, w + 0.1 * (kinds.length - 1)), ...(seen ? { lastSeen: seen } : {}), closed: g.every(s => s.closed) };
  }).sort((a, b) => b.freshness - a.freshness || b.sources.length - a.sources.length);
}

/** The minimum freshness for a rival to retire OSM's business, and the most OSM's may have to be retired. */
export const STALE_RIVAL = 0.7, STALE_OSM = 0.45;

export function fuseUnit(sources: readonly TenantSource[], today: string): UnitTenant | null {
  if (!sources.length) return null;
  const names = groupNames(sources, today);
  const top = names[0];
  const osmGroup = names.find(n => n.sources.includes('osm'));
  // Three or more fresh businesses at one address is a building of tenants (offices, a market hall): no verdict.
  const crowded = names.filter(n => n.freshness >= STALE_RIVAL).length >= 3;
  const stale = !crowded && !!osmGroup && osmGroup !== top && osmGroup.freshness <= STALE_OSM && top.freshness >= STALE_RIVAL;
  const category = sources.find(s => s.category && looseSameName(s.name, top.name) && s.src === 'licence')?.category
    ?? sources.find(s => s.category && looseSameName(s.name, top.name))?.category;
  return {
    name: top.name, sign: fullSignWord(top.name), ...(category ? { category } : {}), freshness: +top.freshness.toFixed(2), ...(top.lastSeen ? { lastSeen: top.lastSeen } : {}), sources: top.sources,
    ...(osmGroup && osmGroup !== top ? { osm: osmGroup.name } : {}), stale, names,
  };
}
