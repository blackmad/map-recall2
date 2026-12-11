// Fallback terraces (lane street-leftovers-20261211, feedback f0863d66): the OSM `outdoor_seating=yes` POIs with no
// permit terrace within 25 m get two or three wall-bench sets against their front (src/canalRecall/terraces/fallback.ts).
//
//   npx tsx scripts/terraces/build-fallback.ts             # write data/terraces/terraces-v1/fallback.json (staging) + report
//   npx tsx scripts/terraces/build-fallback.ts --publish   # integrator: also copy it to public/data/extracts/amsterdam/terraces-v1/
//
// POIs: .cache/retail-ground/overpass.json (nodes and way centres, 2026-11-14) and overpass-broad-20261129.json, deduped
// by OSM id. Permit terraces: the published terraces-v1/index.json (their polygons' vertices and units). Pavement: BGT
// roads-v1 foot / pedestrian / square polygons (scripts/terraces/build.ts SurveyProbe.classesAt).
import { cpSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { SurveyProbe, STAGING, PUBLISHED } from './build.ts';
import { TERRACES_SOURCE, TERRACES_VERSION, fromLocal, toLocal, type TerraceRecord, type TerracesExtract, type UnitRow, type Vec2 } from '../../src/canalRecall/terraces/extract.ts';
import { TERRACE_COLOURS, TERRACE_MODEL_IDS } from '../../src/canalRecall/terraces/kit.ts';
import { FALLBACK_FILE, FALLBACK_PERMIT_NEAR_M, placeFallbackTerrace } from '../../src/canalRecall/terraces/fallback.ts';
import { decodeUnits } from '../../src/canalRecall/engine/terraceLayer.ts';

type El = { type: string; id: number; lat?: number; lon?: number; center?: { lat: number; lon: number }; tags?: Record<string, string> };
const SOURCES = ['.cache/retail-ground/overpass.json', '.cache/retail-ground/overpass-broad-20261129.json'];
const pois = new Map<string, { id: string; name: string; amenity: string; lng: number; lat: number }>();
for (const f of SOURCES) {
  if (!existsSync(f)) { console.error(`missing ${f}`); continue; }
  for (const e of (JSON.parse(readFileSync(f, 'utf8')).elements as El[])) {
    if (e.tags?.outdoor_seating !== 'yes') continue;
    const lat = e.lat ?? e.center?.lat, lng = e.lon ?? e.center?.lon;
    if (lat === undefined || lng === undefined) continue;
    pois.set(`${e.type}/${e.id}`, { id: `${e.type}/${e.id}`, name: e.tags.name ?? '', amenity: e.tags.amenity ?? e.tags.shop ?? '', lng, lat });
  }
}
const permits = JSON.parse(readFileSync(`${PUBLISHED}/index.json`, 'utf8')) as TerracesExtract;
// Permit points: every terrace's anchor and units, bucketed on 25 m.
const B = FALLBACK_PERMIT_NEAR_M, permitPts = new Map<string, Vec2[]>();
const file = (p: Vec2) => { const k = `${Math.floor(p[0] / B)}_${Math.floor(p[1] / B)}`; (permitPts.get(k) ?? permitPts.set(k, []).get(k)!).push(p); };
for (const t of permits.terraces) file(toLocal(t.lng, t.lat));
for (const u of decodeUnits(permits)) file(toLocal(u.lng, u.lat));
const nearPermit = (p: Vec2) => {
  const bx = Math.floor(p[0] / B), by = Math.floor(p[1] / B);
  for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const q of permitPts.get(`${bx + i}_${by + j}`) ?? []) if (Math.hypot(q[0] - p[0], q[1] - p[1]) <= B) return true;
  return false;
};

const probe = new SurveyProbe();
const PAVED = new Set(['foot', 'pedestrian', 'square']);
const paved = (p: Vec2) => { probe.ensure(p); return probe.classesAt(p).some(c => PAVED.has(c)); };
const open = (p: Vec2) => { probe.ensure(p); return probe.classesAt(p).length > 0 || probe.probe(p) === 'water'; };
const model = TERRACE_MODEL_IDS.indexOf('set-wall');
const counts = { pois: pois.size, withPermit: 0, fallback: 0, units: 0, 'no-front': 0, 'no-room': 0 };
const terraces: TerraceRecord[] = [];
const frontM: number[] = [];
for (const poi of [...pois.values()].sort((a, b) => (a.id < b.id ? -1 : 1))) {
  const at = toLocal(poi.lng, poi.lat);
  if (nearPermit(at)) { counts.withPermit++; continue; }
  probe.ensure(at);
  const r = placeFallbackTerrace(at, paved, open);
  if (!r.ok) { counts[r.reason]++; continue; }
  const anchor = r.front, [lng, lat] = fromLocal(anchor[0], anchor[1]);
  const dm = (v: number) => Math.round(v * 10);
  const units: UnitRow[] = r.units.map(u => [model, dm(u.x - anchor[0]), dm(u.y - anchor[1]), Math.round(u.yawDeg)]);
  terraces.push({ id: `osm:${poi.id}`, name: poi.name, category: 'OSM outdoor_seating', spec: poi.amenity, style: 'bistro', lng: +lng.toFixed(7), lat: +lat.toFixed(7), areaM2: 0, hours: null, begin: null, end: null, poly: [], units });
  counts.fallback++; counts.units += units.length; frontM.push(r.frontM);
}
frontM.sort((a, b) => a - b);
const extract: TerracesExtract = { version: TERRACES_VERSION, source: TERRACES_SOURCE, fetched: new Date().toISOString().slice(0, 10), placement: 'fallback 1 (OSM outdoor_seating=yes without a permit terrace within 25 m; set-wall against the front, 1.8 m walkway, BGT roads-v1)', models: [...TERRACE_MODEL_IDS], colours: [...TERRACE_COLOURS], counts, terraces };
mkdirSync(STAGING, { recursive: true });
writeFileSync(`${STAGING}/${FALLBACK_FILE}`, JSON.stringify(extract));
const report = { ...counts, noPermitPois: counts.pois - counts.withPermit, frontMetres: { median: frontM[frontM.length >> 1] ?? null, p90: frontM[Math.floor(frontM.length * 0.9)] ?? null } };
writeFileSync(`${STAGING}/fallback-report.json`, JSON.stringify(report, null, 2) + '\n');
console.log(JSON.stringify(report));
if (process.argv.includes('--publish')) { cpSync(`${STAGING}/${FALLBACK_FILE}`, `${PUBLISHED}/${FALLBACK_FILE}`); console.log(`published ${PUBLISHED}/${FALLBACK_FILE}`); }
