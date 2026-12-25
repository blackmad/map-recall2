// The city's outdoor bike racks as rows of places for the ride (David, 2026-12-22: "bike racks"), from OpenStreetMap.
//
//   npx tsx scripts/parked-bikes/build-parked-bikes.ts             fetch (Overpass, in strips, cached) and stage, printing coverage
//   npx tsx scripts/parked-bikes/build-parked-bikes.ts --publish   also copy the staged extract into the game's extract
//   OVERPASS=<url>                                    another Overpass mirror
//
// Source: OpenStreetMap contributors, ODbL (amenity=bicycle_parking). Cache: artifacts/parked-bikes/raw.json (not committed).
// A parking mapped as an outline or a line gives its own rows; one mapped as a point runs along the nearest street, moved
// out of the carriageway where it stands in it, and is left out where no street is near. Every place is tested on
// its own: those in a building, on the line cars or bikes ride, and over open water go, and what is left of a row stays.
// An outline wholly over water is a rack on a deck of its own (Koningsplein, on the Singel) and gets the deck.
import { copyFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { lngLatToRd } from '../../src/canalRecall/facade/rdNew.ts';
import { CITY_BOX } from '../../src/canalRecall/streetFurniture/extract.ts';
import { CARRIAGEWAY_HIGHWAYS, StreetIndex, type StreetLine } from '../../src/canalRecall/streetFurniture/streetIndex.ts';
import { PARKED_BIKES_EXTRACT, outdoors, rowsOf, type BikeRow, type ParkedBikesExtract } from '../../src/canalRecall/streetIcons/parkedBikes.ts';
import { loadFootprints } from '../building-recipes/ride-visibility.ts';
import { waterTests } from '../street-furniture/drop-over-water.ts';

const DIR = 'artifacts/parked-bikes', RAW = `${DIR}/raw.json`, STAGE = `${DIR}/${PARKED_BIKES_EXTRACT}`, OUT = `public/data/extracts/amsterdam/${PARKED_BIKES_EXTRACT}`;
const LAT0 = 52.37, LNG0 = 4.9, KX = 111320 * Math.cos(LAT0 * Math.PI / 180), KY = 111250;
/** A point nearer than this to a carriageway's centreline would put its bikes in the traffic; it moves out to it. */
const KERB_M = 4.4;
/** Bikes stand this clear of the middle of a carriageway, and of a cycle path. */
const CAR_M = 2.8, CYCLE_M = 1.9;
type Pt = { lat: number; lon: number };
type El = { type: string; id: number; lat?: number; lon?: number; geometry?: Pt[]; tags?: Record<string, string> };
type XY = [number, number];

async function fetchRaw(): Promise<El[]> {
  if (existsSync(RAW)) return (JSON.parse(readFileSync(RAW, 'utf8')) as { elements: El[] }).elements;
  const [w, s, e, n] = CITY_BOX, found = new Map<string, El>(), strips = 8;
  for (let i = 0; i < strips; i++) {
    const q = `[out:json][timeout:60];nw["amenity"="bicycle_parking"](${s},${w + (e - w) * i / strips},${n},${w + (e - w) * (i + 1) / strips});out geom;`;
    const res = await fetch(process.env.OVERPASS ?? 'https://overpass-api.de/api/interpreter', { method: 'POST', body: new URLSearchParams({ data: q }), headers: { 'User-Agent': 'canal-recall-extract' } });
    if (!res.ok) throw new Error(`overpass ${res.status} on strip ${i}`);
    for (const el of (await res.json() as { elements: El[] }).elements) found.set(`${el.type}/${el.id}`, el);
  }
  mkdirSync(DIR, { recursive: true }); writeFileSync(RAW, JSON.stringify({ elements: [...found.values()] }));
  return [...found.values()];
}
const xy = (p: Pt): XY => [(p.lon - LNG0) * KX, (p.lat - LAT0) * KY], ll = (p: XY): XY => [LNG0 + p[0] / KX, LAT0 + p[1] / KY];
const inRing = (x: number, y: number, r: readonly (readonly [number, number])[]) => { let h = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) if ((r[i][1] > y) !== (r[j][1] > y) && x < (r[j][0] - r[i][0]) * (y - r[i][1]) / (r[j][1] - r[i][1]) + r[i][0]) h = !h; return h; };

const all = await fetchRaw(), lines = JSON.parse(readFileSync('public/data/extracts/amsterdam/streets-routing.json', 'utf8')) as StreetLine[];
const cars = new StreetIndex(lines, CARRIAGEWAY_HIGHWAYS), streets = new StreetIndex(lines), prints = loadFootprints();
const count = { mapped: all.length, indoors: 0, 'no street near': 0, 'nothing left of it': 0, kept: 0 }, dropped = { 'in a building': 0, 'in the way': 0, 'over water': 0 };
const water = waterTests(), tracks = new StreetIndex(lines, new Set(['cycleway'])), LAST = 1e9;
const housed = (at: XY): boolean => { const [lng, lat] = ll(at), p = lngLatToRd([lng, lat]); return prints.near([p.x, p.y, p.x, p.y]).some(id => prints.pands.get(id)!.polys.some(poly => inRing(p.x, p.y, poly[0]))); };
const rows: BikeRow[] = [];
for (const el of all) {
  const tags = el.tags ?? {};
  if (!outdoors(tags)) { count.indoors++; continue; }
  const pts = el.geometry ? el.geometry.map(xy) : [xy(el as Pt)], closed = pts.length > 3 && pts[0][0] === pts[pts.length - 1][0] && pts[0][1] === pts[pts.length - 1][1];
  const found = rowsOf({ tags, shape: closed ? pts.slice(0, -1) : pts, closed }, at => {
    const [lng, lat] = ll(at), car = cars.nearest(lng, lat, 30), any = car ?? streets.nearest(lng, lat, 30);
    if (!any) return null;
    const out = car ? Math.max(0, KERB_M - car.distanceM) : 0, a = any.towardDeg * Math.PI / 180;
    return { bearing: any.axisDeg, at: [at[0] - Math.sin(a) * out, at[1] - Math.cos(a) * out] };
  });
  if (!found.length) { count['no street near']++; continue; }
  const kept: BikeRow[] = [];
  for (const r of found) {
    const a = r.bearing * Math.PI / 180, spot = (k: number): XY => { const d = (k - (r.places - 1) / 2) * r.pitch; return [r.at[0] + Math.sin(a) * d, r.at[1] + Math.cos(a) * d]; };
    const kinds = Array.from({ length: r.places }, (_, k) => {
      const at = spot(k), [lng, lat] = ll(at);
      if (housed(at)) return 'in a building';
      if ((cars.nearest(lng, lat, 10)?.distanceM ?? LAST) < CAR_M || (tracks.nearest(lng, lat, 10)?.distanceM ?? LAST) < CYCLE_M) return 'in the way';
      return water.wet(lng, lat) && !water.onPier(lng, lat) && water.bridgeDistance(lng, lat) > 3 ? 'over water' : 'free';
    });
    const deck = closed && kinds.every(k => k === 'over water');
    for (let from = 0, k = 0; k <= r.places; k++) {
      if (k < r.places && !deck && kinds[k] !== 'free') dropped[kinds[k] as keyof typeof dropped]++;
      if (k < r.places && (deck || kinds[k] === 'free')) continue;
      if (k - from >= 2) {
        const p = spot(from), q = spot(k - 1), [lng, lat] = ll([(p[0] + q[0]) / 2, (p[1] + q[1]) / 2]);
        kept.push([+lng.toFixed(6), +lat.toFixed(6), Math.round(r.bearing * 10) / 10, k - from, Math.round(r.pitch * 100) / 100, ...(deck ? [1] as const : [])] as BikeRow);
      }
      from = k + 1;
    }
  }
  if (!kept.length) { count['nothing left of it']++; continue; }
  count.kept++; rows.push(...kept);
}
rows.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
const extract: ParkedBikesExtract = { version: 1, source: 'OpenStreetMap contributors (ODbL), amenity=bicycle_parking via Overpass; points run along the nearest street', built: new Date().toISOString().slice(0, 10), rows };
mkdirSync(DIR, { recursive: true }); writeFileSync(STAGE, JSON.stringify(extract));
console.log(count, 'places dropped', dropped, `${rows.filter(r => r[5]).length} rows on a deck`, `${rows.length} rows, ${rows.reduce((n, r) => n + r[3], 0)} places, staged at ${STAGE}`);
if (process.argv.includes('--publish')) { copyFileSync(STAGE, OUT); console.log(`published ${OUT}`); }
