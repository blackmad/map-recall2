/**
 * The business listings the shop cards are built from, cut down to what stands near a shopfront and committed, so
 * `npm run shops:directory` runs in any checkout (the raw downloads live in .cache/shops, which no clone has).
 *
 *   scripts/shops/fetch-osm.sh
 *   uv run --with pyarrow python -I scripts/shops/fetch-overture.py <release> .cache/shops/overture.json
 *   npm run shops:listings
 *
 * Optional: older Overpass answers beside them (.cache/shops/overpass*.json). A front's row carries the point of the
 * OSM record it was staged from, so an older answer names a front whose record has since been deleted; it never gives a link.
 */
import fs from 'node:fs';
import { gzipSync } from 'node:zlib';
import { validPoiWebsite } from '../../src/canalRecall/clickPoiInfo.ts';
import { LISTINGS_FILE, type ListingsFile, type OsmListing, type OvertureListing } from '../../src/canalRecall/shopDirectory/listings.ts';

/** Metres from a front beyond which a listing cannot be its business. */
const REACH_M = 60;
/** The tags a card or its match uses. */
const TAGS = ['shop', 'amenity', 'craft', 'office', 'healthcare', 'tourism', 'leisure', 'cuisine', 'description:en', 'opening_hours', 'brand', 'wikipedia', 'wikidata',
  'brand:wikipedia', 'brand:wikidata', 'official_name', 'alt_name', 'old_name', 'short_name', 'name:en', 'outdoor_seating', 'takeaway', 'diet:vegan', 'diet:vegetarian', 'second_hand', 'organic', 'check_date', 'religion', 'denomination'];
const dir = '.cache/shops';
const read = <T>(f: string) => JSON.parse(fs.readFileSync(f, 'utf8')) as T;

type Extract = { buildings: Record<string, [number, number, number]>; units?: Record<string, number[][]>; stale?: Record<string, [string, number, number]> };
const ext = read<Extract>('public/data/extracts/amsterdam/shop-templates.json');
const KX = 111_320 * Math.cos(52.37 * Math.PI / 180), KY = 110_540;
const cellOf = (lng: number, lat: number) => [Math.floor(lng * KX / REACH_M), Math.floor(lat * KY / REACH_M)] as const;
const fronts = new Map<string, Array<[number, number]>>();
const addFront = (lng: number, lat: number) => { const k = cellOf(lng, lat).join('/'); (fronts.get(k) ?? fronts.set(k, []).get(k)!).push([lng, lat]); };
for (const r of Object.values(ext.buildings)) addFront(r[1], r[2]);
for (const list of Object.values(ext.units ?? {})) for (const u of list) addFront((u[1] + u[3]) / 2, (u[2] + u[4]) / 2);
for (const s of Object.values(ext.stale ?? {})) addFront(s[1], s[2]);
function nearFront(lng: number, lat: number): boolean {
  const [cx, cy] = cellOf(lng, lat);
  for (let x = cx - 1; x <= cx + 1; x++) for (let y = cy - 1; y <= cy + 1; y++)
    for (const [a, b] of fronts.get(`${x}/${y}`) ?? []) if (Math.hypot((a - lng) * KX, (b - lat) * KY) <= REACH_M) return true;
  return false;
}

type Element = { type: string; id: number; lat?: number; lon?: number; center?: { lat: number; lon: number }; tags?: Record<string, string> };
type Answer = { osm3s: { timestamp_osm_base: string }; elements: Element[] };
const osmRow = (e: Element): OsmListing | null => {
  const at = e.center ?? (e.lat !== undefined && e.lon !== undefined ? { lat: e.lat, lon: e.lon } : null), t = e.tags;
  if (!at || !t?.name || !nearFront(at.lon, at.lat)) return null;
  const tags: Record<string, string> = {};
  for (const k of TAGS) if (t[k]) tags[k] = t[k].slice(0, 400);
  return [`${e.type[0]}${e.id}`, t.name, +at.lon.toFixed(6), +at.lat.toFixed(6), [t['addr:street'], t['addr:housenumber']].filter(Boolean).join(' '),
    validPoiWebsite(t.website || t['contact:website'] || t.url), tags];
};
const fresh = read<Answer>(`${dir}/osm.json`);
const osm = fresh.elements.map(osmRow).filter((r): r is OsmListing => !!r).sort((a, b) => a[0].localeCompare(b[0]));
const have = new Set(fresh.elements.map(e => `${e.type[0]}${e.id}`)), gone = new Map<string, OsmListing>();
const SHOPLIKE = ['shop', 'amenity', 'craft', 'office', 'healthcare', 'tourism', 'leisure'];
for (const f of fs.readdirSync(dir).filter(f => /^overpass.*\.json$/.test(f)).sort())
  for (const e of read<Answer>(`${dir}/${f}`).elements) {
    const id = `${e.type[0]}${e.id}`;
    if (have.has(id) || gone.has(id) || !SHOPLIKE.some(k => e.tags?.[k])) continue;
    const r = osmRow(e); if (r) gone.set(id, r);
  }

type Raw = { name: string; cat: string | null; conf: number; status: string | null; web: string | null; addr: string | null; src: string[]; lng: number; lat: number };
const ov = read<{ release: string; places: Raw[] }>(`${dir}/overture.json`);
const NOT_A_SHOP = /pakketautomaat|parcel locker|go locker|charging station|do not use/i;
// Only the website is taken from Overture, so a record without one is no use; one that only a company register (BrightQuery)
// lists at its default confidence is an office or a holding more often than the shop.
const overture = ov.places.filter(p => p.name && validPoiWebsite(p.web) && !(p.src.join() === 'BrightQuery' && p.conf <= 0.5) && p.status !== 'permanently_closed' && !NOT_A_SHOP.test(p.name) && nearFront(p.lng, p.lat))
  .map((p): OvertureListing => [p.name, p.lng, p.lat, p.addr ?? '', validPoiWebsite(p.web), p.cat ?? '', Math.round(p.conf * 100), p.src.join('+')])
  .sort((a, b) => a[0].localeCompare(b[0]) || a[1] - b[1] || a[2] - b[2]);

const file: ListingsFile = {
  version: 1,
  osm: { licence: '© OpenStreetMap contributors, ODbL 1.0', at: fresh.osm3s.timestamp_osm_base, rows: osm, gone: [...gone.values()].sort((a, b) => a[0].localeCompare(b[0])) },
  overture: { licence: 'Overture Maps Foundation places, CDLA-Permissive-2.0 (https://cdla.dev/permissive-2-0/); records from Foursquare: Apache-2.0', release: ov.release, rows: overture },
};
fs.writeFileSync(LISTINGS_FILE, gzipSync(JSON.stringify(file), { level: 9 }));
console.log(`listings: ${osm.length} OSM, ${gone.size} no longer in OSM, ${overture.length} Overture; ${(fs.statSync(LISTINGS_FILE).size / 1e6).toFixed(1)} MB`);
