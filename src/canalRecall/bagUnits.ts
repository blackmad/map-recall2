// Lane r25-d-shop-hosting-20261129: BAG units (verblijfsobjecten in use) as the authority for where a shop is.
//
// Round 7's address host (retailAddress.ts) matched an OSM address against PDOK OGC VBO points near the node and took
// the pand whose ring held the point. Three of Jan Pieter Heijestraat's four (c) join failures came from that:
//   - the OGC collection lists every status: Arzu's "112" matched a withdrawn (ingetrokken) shop unit whose point lies
//     in the block's rear pand 0363100012160253, 27 m from the shop, so the butcher went to a pand no rider sees;
//   - a bare number matched every letter: Warung Celebes "131" took 131B's bigger unit next door (0363100012166730)
//     though its own pand 0363100012166256 is 131A;
//   - a range "154-160" matched only the first number's flats (Wiel tot Wiel went to the flats' pand 0363100012236639).
// The units here carry their BAG status and their pand relations (one VBO may lie in several panden: the 829 m2
// supermarket at JPH 142-H lists seven), so an address resolves to the panden that really hold it.
//
// data/retail-ground/bag-units.json (scripts/retail-ground/bag-units.ts): every in-use non-housing unit in Amsterdam
// (PDOK BAG WFS, one pand each) and, on the census streets, every in-use unit with all its panden (PDOK BAG OGC API).
// Pure: Node build, tests.

export type BagUnit = { street: string; nr: number; letter: string; add: string; use: string; m2: number; at: [number, number]; pands: string[] };
/** The staged table: units as [street index, nr, letter, toevoeging, use index, m2, lng, lat, pand ids joined by ','].
 *  Pand ids are the 16-digit BAG identificatie (no NL.IMBAG.Pand. prefix). */
export type BagUnitsExtract = { version: 1; source: string; streets: string[]; uses: string[]; units: Array<[number, number, string, string, number, number, number, number, string]> };

export const unitsOf = (x: BagUnitsExtract): BagUnit[] => x.units.map(([s, nr, letter, add, u, m2, lng, lat, p]) => ({ street: x.streets[s], nr, letter, add, use: x.uses[u], m2, at: [lng, lat], pands: p.split(',') }));

const norm = (s: string) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]/g, '');
/** A street name as both sources write it (Eerste / 1e, straat / str). */
export const streetKey = (s: string): string => norm(s.replace(/^eerste\b/i, '1e').replace(/^tweede\b/i, '2e').replace(/^derde\b/i, '3e'));

export type AddressQuery = { nrs: number[]; letter: string; add: string };
/** The longest run a range may cover (a business over more house numbers is not a shop front). */
export const RANGE_MAX = 12;
/**
 * A housenumber as a set of numbers: "88" → [88]; "54B-H" → 54, letter B, toevoeging H; "154-160" → 154, 156, 158, 160
 * (same parity: one side of the street); "150-152", "150 + 150/3", "150/152", "29-33" ranges; "172-H" a toevoeging.
 */
export function parseAddress(s: string | undefined): AddressQuery | null {
  // "15-H;17-H": OSM's list of a business's addresses, one query over all their numbers.
  if (s && s.includes(';')) {
    const parts = s.split(';').map(p => parseAddress(p)).filter((p): p is AddressQuery => !!p);
    if (!parts.length) return null;
    const nrs = [...new Set(parts.flatMap(p => p.nrs))].sort((a, b) => a - b);
    return nrs.length > RANGE_MAX ? parts[0] : { nrs, letter: parts.length === 1 ? parts[0].letter : '', add: parts.every(p => p.add === parts[0].add) ? parts[0].add : '' };
  }
  const m = /^\s*(\d+)\s*([a-zA-Z](?![a-zA-Z]))?\s*(.*)$/.exec(s ?? '');
  if (!m) return null;
  const nr = Number(m[1]), letter = (m[2] ?? '').toUpperCase(), rest = m[3].trim();
  // A second number after - / + or "t/m" is a range end when it is higher and close; else it is a toevoeging.
  const r = /^(?:-|\/|\+|t\/m|en|&|,)\s*(\d+)\s*[a-zA-Z]?\b/i.exec(rest);
  if (r) {
    const end = Number(r[1]);
    if (end > nr && end - nr <= RANGE_MAX) { const step = (end - nr) % 2 === 0 ? 2 : 1, nrs: number[] = []; for (let n = nr; n <= end; n += step) nrs.push(n); return { nrs, letter, add: '' }; }
    if (end === nr) return { nrs: [nr], letter, add: '' };
  }
  const t = /^[-\s/]*([a-zA-Z0-9]{1,4})\b/.exec(rest);
  return { nrs: [nr], letter, add: t && !/^\d+$/.test(t[1]) ? t[1].toUpperCase() : '' };
}

export type UnitIndex = Map<string, Map<number, BagUnit[]>>;
export function indexUnits(units: readonly BagUnit[]): UnitIndex {
  const idx: UnitIndex = new Map();
  for (const u of units) {
    const k = streetKey(u.street);
    let byNr = idx.get(k); if (!byNr) idx.set(k, byNr = new Map());
    const l = byNr.get(u.nr); if (l) l.push(u); else byNr.set(u.nr, [u]);
  }
  return idx;
}
export const SHOP_USE = /winkel|bijeenkomst/;
/** The shopfront plan's census streets (high-street-census.ts BRIEF): the OGC unit crawl and the quiet-pand fill cover these. */
export const CENSUS_STREETS = ['Kinkerstraat', 'Haarlemmerdijk', 'Haarlemmerstraat', 'Utrechtsestraat', 'Ferdinand Bolstraat', 'Van Woustraat', 'Javastraat', 'De Clercqstraat',
  'Jan Pieter Heijestraat', 'Damstraat', 'Nieuwendijk', 'Kalverstraat', 'Leidsestraat', 'Overtoom', 'Albert Cuypstraat'] as const;
/**
 * The in-use units an address names. A stated letter must match; a bare number matches every letter of it (the
 * caller decides between them by the pand it already has). A stated toevoeging picks its unit when one carries it.
 * Shop and horeca units first, then by size.
 */
export function unitsAt(street: string | undefined, housenumber: string | undefined, idx: UnitIndex): BagUnit[] {
  const q = parseAddress(housenumber);
  if (!street || !q) return [];
  const byNr = idx.get(streetKey(street)); if (!byNr) return [];
  let hits = q.nrs.flatMap(n => byNr.get(n) ?? []).filter(u => !q.letter || u.letter === q.letter);
  // "98 H": no unit has the letter H, but 98-H is a unit: the letter was the toevoeging (H = huis, the ground floor).
  if (q.letter && !hits.length && !q.add) { q.add = q.letter; q.letter = ''; hits = q.nrs.flatMap(n => byNr.get(n) ?? []); }
  if (q.add) { const exact = hits.filter(u => u.add === q.add); if (exact.length) hits = exact; }
  return hits.sort((a, b) => Number(SHOP_USE.test(b.use)) - Number(SHOP_USE.test(a.use)) || b.m2 - a.m2);
}

export type AddressVerdict =
  /** The address names no unit in use: the address says nothing, the geometry stands. */
  | { kind: 'none' }
  /** The pand the geometry (or an earlier host) picked holds one of the address's units: keep it. */
  | { kind: 'keep'; pands: string[] }
  /** The address's units lie elsewhere: host on `pand`, at its unit's point. */
  | { kind: 'move'; pand: string; at: [number, number]; pands: string[] };
/**
 * Where a business with this address goes, given the pand it would otherwise get. `pands` lists every pand of the
 * address's shop units (several for a range or a multi-pand unit: a span candidate, shopSpan.ts). Housing units count
 * only to keep a host (a range's flats over the shop), never to move one.
 */
export function addressVerdict(street: string | undefined, housenumber: string | undefined, host: string | null, idx: UnitIndex): AddressVerdict {
  const hits = unitsAt(street, housenumber, idx);
  if (!hits.length) return { kind: 'none' };
  const shop = hits.filter(u => SHOP_USE.test(u.use)), all = [...new Set(hits.flatMap(u => u.pands))];
  const pands = [...new Set((shop.length ? shop : hits).flatMap(u => u.pands))];
  if (host && all.includes(host)) return { kind: 'keep', pands: shop.length ? [...new Set([host, ...pands])] : [host] };
  if (!shop.length) return { kind: 'none' };
  // The unit whose letter matches exactly (a bare number: the letterless unit), then the biggest.
  const q = parseAddress(housenumber)!, best = shop.find(u => u.letter === q.letter) ?? shop[0];
  return { kind: 'move', pand: best.pands[0], at: best.at, pands };
}
