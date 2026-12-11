/**
 * What wall colour the game draws along one street, house by house (lane wall-runs-20261211, plan Track A).
 *
 *   npx tsx scripts/look/street-colour-report.ts --street=Brederodestraat --at=52.3615,4.8655 [--radius=350]
 *       [--rows=staging] [--no-addresses] [--json=<file>]
 *
 * For each block face of the street whose middle lies within `radius` m of `at`, lists the pands in street order with
 * house numbers (BAG verblijfsobjecten from PDOK, cached under .cache/retail-ground/vbo/; `--no-addresses` skips them),
 * the BAG year, the run they belong to (the facts tile's party-wall row, the Ordekaart design-unit segment), and the wall
 * the default generic path draws: `meshBuildingFor(...).wallHex` on the feature as the year enricher, the
 * streamer's citywide prior (decorateBuildingFeature) and decorateFacade leave it, its
 * family (look/wallFamilies.ts) and the source (measured pand, family dice, or another chain). With `?wallRuns=1` set
 * (WALL_RUNS=1) the same columns are printed for the run path beside today's. Summary per side and for the street:
 * family changes per 100 m of frontage and the share of drawn families that is not red or brown brick.
 *
 * `--rows=staging` reads the run seeds from staging/building-facts-rows/ (build-wall-rows.ts without --publish) instead
 * of the published building-facts tiles. Node only, no browser; the game's other stamps (house specs, row series, block
 * faces, shopfronts) are not applied, so a pand they describe draws differently in the game (the report says which
 * chain it measured).
 */
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { analyseStreets, type EnsembleBuilding, type EnsembleWay, type Pt } from '../../src/canalRecall/streetEnsembles.ts';
import { FRONT_HIGHWAYS } from '../../src/canalRecall/streetFronts.ts';
import { BUILDING_TYPES, plausibleYear, shortBuildingId } from '../../src/canalRecall/buildingFacts.ts';
import { meshBuildingFor } from '../../src/canalRecall/threeBuildingFeatures.ts';
import { decorateFacade } from '../../src/canalRecall/genericFacades.ts';
import { decorateBuildingFeature } from '../../src/canalRecall/buildingTilesBrowser.ts';
import { bayLookFor } from '../../src/canalRecall/bayLook.ts';
import { buurtProfileAt } from '../../src/canalRecall/buurtProfiles/data.ts';
import { resetWallRunsFlag, wallFamilyFor, wallFamilyOf, rgbOf, type WallFamily } from '../../src/canalRecall/look/wallFamilies.ts';
import { decodeWallRunHexes, decodeWallRows } from '../../src/canalRecall/look/wallRows.ts';
import { vbosNear } from '../retail-ground/bag-vbo.ts';
import { inRing } from './cityIndex.ts';

const arg = (n: string) => process.argv.find(a => a.startsWith(`--${n}=`))?.slice(n.length + 3);
const street = arg('street') ?? 'Brederodestraat';
const [atLat, atLng] = (arg('at') ?? '52.3615,4.8655').split(',').map(Number);
const radiusM = Number(arg('radius') ?? 350);
const addresses = !process.argv.includes('--no-addresses');
const ROOT = 'public/data/extracts/amsterdam';
const FACTS = arg('rows') === 'staging' ? `${ROOT}/staging/building-facts-rows` : `${ROOT}/building-facts`;

const ORIGIN = { lng: atLng, lat: atLat };
const KX = 111_320 * Math.cos(ORIGIN.lat * Math.PI / 180), KY = 110_540;
const proj = (lng: number, lat: number): Pt => [(lng - ORIGIN.lng) * KX, (lat - ORIGIN.lat) * KY];
const tileOf = (lng: number, lat: number) => { const n = 2 ** 14, r = lat * Math.PI / 180; return [Math.floor(((lng + 180) / 360) * n), Math.floor(((1 - Math.log(Math.tan(r) + 1 / Math.cos(r)) / Math.PI) / 2) * n)] as const; };
const readGz = (file: string) => (fs.existsSync(file) ? JSON.parse(zlib.gunzipSync(fs.readFileSync(file)).toString()) : null);

type Feature = { type: 'Feature'; properties: Record<string, unknown>; geometry: { type: string; coordinates: any } };
type Loaded = EnsembleBuilding & { feature: Feature; lngLat: [number, number][]; run: string | null; runHex: string | null; segment: string | null };

// Ordekaart design-unit segments (ring layer): pand -> segment seed, for segments of two or more members.
const segments = new Map<string, string>();
for (const s of (JSON.parse(fs.readFileSync(`${ROOT}/design-units-v1/segments.json`, 'utf8')) as { segments: { seed: string; members: string[] }[] }).segments)
  if (s.members.length >= 2) for (const m of s.members) segments.set(m, s.seed);

const margin = radiusM + 300;
const [tx0, ty1] = tileOf(ORIGIN.lng - margin / KX, ORIGIN.lat - margin / KY), [tx1, ty0] = tileOf(ORIGIN.lng + margin / KX, ORIGIN.lat + margin / KY);
const buildings: Loaded[] = [], seen = new Set<string>();
for (let tx = tx0; tx <= tx1; tx++) for (let ty = ty0; ty <= ty1; ty++) {
  const tile = readGz(`${ROOT}/building-tiles/14/${tx}/${ty}.geojson.gz`);
  if (!tile) continue;
  const facts = readGz(`${FACTS}/14/${tx}/${ty}.json.gz`) ?? {};
  const rows = facts.buildings ? decodeWallRows(facts.buildings, facts.rows) : new Map<string, string>();
  const runHex = decodeWallRunHexes(facts.runWalls);
  for (const f of tile.features as Feature[]) {
    const id = String(f.properties.id);
    if (seen.has(id)) continue;
    const g = f.geometry, ring: [number, number][] = g.type === 'Polygon' ? g.coordinates[0] : g.coordinates[0][0];
    const p = ring.map(c => proj(c[0], c[1]));
    if (p.every(q => Math.hypot(q[0], q[1]) > margin)) continue;
    seen.add(id);
    const row = facts.buildings?.[shortBuildingId(id)];
    const year = row && plausibleYear(row[0]) ? row[0] as number : null;
    const properties: Record<string, unknown> = { ...f.properties };
    if (year !== null) { properties.constructionYear = year; if (row[1] >= 0 && BUILDING_TYPES[row[1]]) properties.buildingType = BUILDING_TYPES[row[1]]; }
    const run = rows.get(shortBuildingId(id)) ?? null;
    if (run) properties.wallRun = run;
    if (run && runHex.get(run)) properties.wallRunHex = runHex.get(run);
    buildings.push({ id, ring: p, heightM: Number(f.properties.height), year, shop: false, feature: decorateFacade(decorateBuildingFeature({ ...f, properties } as never, new Map()) as never) as Feature, lngLat: ring, run, runHex: run ? runHex.get(run) ?? null : null, segment: segments.get(id.replace('NL.IMBAG.Pand.', '')) ?? null });
  }
}
const routing: Array<{ id: string; name: string; highway: string; path: [number, number][] }> = JSON.parse(fs.readFileSync(`${ROOT}/streets-routing.json`, 'utf8'));
const ways: EnsembleWay[] = routing.filter(s => !s.highway || FRONT_HIGHWAYS.has(s.highway)).map(s => ({ id: s.id, name: s.name, highway: s.highway, points: s.path.map(([lat, lng]) => proj(lng, lat)) }))
  .filter(w => w.points.some(p => Math.hypot(p[0], p[1]) < margin));
const a = analyseStreets(buildings, ways);

/** The wall the default generic path draws for one feature, with its family and source. */
function drawn(b: Loaded): { hex: string; family: WallFamily | null; source: string } {
  const mesh = meshBuildingFor(b.feature as never, 'photo');
  const hex = mesh?.wallHex ?? '#000000';
  const ring = b.lngLat, at: [number, number] = [ring.reduce((s, q) => s + q[0], 0) / ring.length, ring.reduce((s, q) => s + q[1], 0) / ring.length];
  const first = ring[0], profile = buurtProfileAt(first[0], first[1]);
  const archetype = bayLookFor(b.id, b.year, b.heightM, 'photo', 'quiet', undefined, undefined, profile, b.year !== null && b.year >= 1945 ? { footprintM2: 0, buildingType: null, at } : undefined, undefined, at, b.id).archetype;
  const run = typeof b.feature.properties.wallRun === 'string' ? b.feature.properties.wallRun : null;
  const fam = wallFamilyFor(b.id, b.id, b.year, archetype, at, run, typeof b.feature.properties.wallRunHex === 'string' ? b.feature.properties.wallRunHex : null);
  if (fam && fam.hex === hex) return { hex, family: fam.family, source: fam.source };
  return { hex, family: wallFamilyOf(rgbOf(hex)), source: fam ? 'other (mesh overrides family)' : `other chain (${archetype})` };
}

// House numbers: BAG verblijfsobjecten on this street whose point falls inside the pand.
async function numbersOf(b: Loaded): Promise<string> {
  if (!addresses) return '';
  const c = b.lngLat.reduce((s, q) => [s[0] + q[0] / b.lngLat.length, s[1] + q[1] / b.lngLat.length], [0, 0]);
  const key = `wallruns-${(Math.round(c[1] / 0.0004) * 0.0004).toFixed(4)}_${(Math.round(c[0] / 0.0006) * 0.0006).toFixed(4)}`;
  const vbos = await vbosNear(key, Math.round(c[0] / 0.0006) * 0.0006, Math.round(c[1] / 0.0004) * 0.0004).catch(() => null);
  const nrs = [...new Set((vbos ?? []).filter(v => v.street === street && inRing(v.at, b.lngLat)).map(v => `${v.nr}${v.letter ?? ''}`))];
  return nrs.sort((x, y) => parseInt(x) - parseInt(y) || x.localeCompare(y)).join(',');
}

const BRICK_RB = new Set<WallFamily>(['red-brick', 'brown-brick']);
type Side = { side: string; lengthM: number; rows: Array<Record<string, unknown>>; changes: number; families: (WallFamily | null)[] };
async function report(runs: boolean) {
  resetWallRunsFlag(runs);
  const faces = a.faces.filter(f => f.streetName === street).filter(f => {
    const mid = f.members[Math.floor(f.members.length / 2)], c = buildings[mid.building].ring[0];
    return Math.hypot(c[0], c[1]) <= radiusM;
  });
  const sides: Side[] = [];
  for (const f of faces) {
    const members = [...f.members].sort((x, y) => x.startM - y.startM);
    const out: Side = { side: `${f.side > 0 ? 'L' : 'R'} ${f.id}`, lengthM: Math.round(f.lengthM), rows: [], changes: 0, families: [] };
    let prev: WallFamily | null | undefined;
    for (const m of members) {
      const b = buildings[m.building], d = drawn(b);
      out.rows.push({ nr: await numbersOf(b), pand: b.id.replace('NL.IMBAG.Pand.', ''), year: b.year, heightM: b.heightM, widthM: Math.round((m.endM - m.startM) * 10) / 10, row: b.run, segment: b.segment, family: d.family, hex: d.hex, source: d.source });
      if (prev !== undefined && d.family !== prev) out.changes++;
      prev = d.family; out.families.push(d.family);
    }
    sides.push(out);
  }
  return sides;
}

const summarise = (sides: Side[]) => {
  const len = sides.reduce((s, x) => s + x.lengthM, 0), changes = sides.reduce((s, x) => s + x.changes, 0);
  const fams = sides.flatMap(s => s.families).filter((f): f is WallFamily => f !== null);
  return { faces: sides.length, pands: sides.reduce((s, x) => s + x.rows.length, 0), lengthM: len, familyChanges: changes, changesPer100m: Math.round(1000 * changes / Math.max(1, len)) / 10,
    drawnFamilies: fams.length, notRedOrBrownPct: Math.round(1000 * fams.filter(f => !BRICK_RB.has(f)).length / Math.max(1, fams.length)) / 10,
    byFamily: Object.fromEntries([...fams.reduce((m, f) => m.set(f, (m.get(f) ?? 0) + 1), new Map<string, number>())].sort((x, y) => y[1] - x[1])) };
};

const today = await report(false), withRuns = await report(true);
for (const [i, s] of today.entries()) {
  console.log(`\n${street} side ${s.side}, ${s.lengthM} m, ${s.rows.length} pands, family changes ${s.changes} today / ${withRuns[i].changes} wallRuns`);
  console.log('nr'.padEnd(12) + 'pand'.padEnd(18) + 'year  h     row      segment            today: family     hex      source        | wallRuns: family     hex');
  s.rows.forEach((r, k) => {
    const w = withRuns[i].rows[k];
    console.log(`${String(r.nr).padEnd(12)}${String(r.pand).padEnd(18)}${String(r.year ?? '-').padEnd(6)}${String(Math.round(Number(r.heightM) * 10) / 10).padEnd(6)}${String(r.row ?? '-').padEnd(9)}${String(r.segment ?? '-').padEnd(19)}${String(r.family).padEnd(18)}${r.hex} ${String(r.source).padEnd(14)}| ${String(w.family).padEnd(18)}${w.hex} ${w.source}`);
  });
}
const summary = { street, at: [atLat, atLng], radiusM, facts: FACTS, today: summarise(today), wallRuns: summarise(withRuns) };
console.log('\n' + JSON.stringify(summary, null, 1));
const json = arg('json');
if (json) { fs.mkdirSync(path.dirname(json), { recursive: true }); fs.writeFileSync(json, JSON.stringify({ summary, today, wallRuns: withRuns }, null, 1)); }
