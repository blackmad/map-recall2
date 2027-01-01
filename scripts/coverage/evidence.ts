/**
 * How many buildings are drawn from evidence about the real building (src/canalRecall/coverage/evidence.ts has the rule),
 * per area, as a count that may only rise.
 *
 *   npm run check:building-coverage                 # about 5 s: compare with evidence.known.json
 *   npm run check:building-coverage -- --update     # record gains; never lowers a number
 *   npm run check:building-coverage -- --rides      # about 40 s: also weigh by what riders see (ride-visibility.ts), and
 *                                                   # write every seen building to artifacts/coverage/ride-buildings.json
 *
 * Reads what the game loads: allSpecs() with models/covers.json, building-types/instances.json, landmark kits, and the
 * house-specs extract. A per-house recipe model counts while no block face replaces it.
 *
 * The same run keeps public/canal-drive/data/building-count.json, the totals on the What's New page: `--update` writes it
 * and the check fails while it is out of date.
 */
import { fork } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { allSpecs } from '../lib/placedFootprints';
import { loadFootprints, sampleRoutes, scorer } from '../building-recipes/ride-visibility';
import { addFeatures, emptyIndex, resolveSuppressed } from '../../src/canalRecall/bagPandIndex';
import { fullPandId } from '../../src/canalRecall/bagTiles';
import { bboxOf, buurtLocator, polygonsOf, ringAreaM2, type Buurt, type Ring } from '../../src/canalRecall/coverage/coverage';
import type { ViewLike } from '../../src/canalRecall/coverage/described';
import { areaCount, buildingCount, countsAsBuilding, onlyRises, type ModelKind, specEvidence, tally, type Evidence } from '../../src/canalRecall/coverage/evidence';
import { insideArea } from '../../src/canalRecall/coverage/ring';
import { DEFAULT_HELD_CHUNKS } from '../../src/canalRecall/landmarks/ordinaryChunks';
import { KITS, kitIds } from '../../src/canalRecall/landmarkKits';

const ROOT = path.resolve(import.meta.dirname, '../..');
const EXTRACT = path.join(ROOT, 'public/data/extracts/amsterdam'), GAME = path.join(ROOT, 'public/canal-drive');
const KNOWN = path.join(import.meta.dirname, 'evidence.known.json');
const PAGE = path.join(GAME, 'data/building-count.json');
const ROUTES = 600, SEED = 7, SHARDS = 4;
const readJson = (p: string) => JSON.parse(fs.readFileSync(p, 'utf8'));
const readGz = (p: string) => JSON.parse(zlib.gunzipSync(fs.readFileSync(p)).toString('utf8'));
/** Every .json.gz / .geojson.gz of a z14 tile directory. */
function* tiles(dir: string) {
  for (const x of fs.readdirSync(dir).filter(n => /^\d+$/.test(n)).sort())
    for (const f of fs.readdirSync(path.join(dir, x)).filter(n => n.endsWith('.gz')).sort()) yield readGz(path.join(dir, x, f));
}

/** The models the game draws by default: held block faces and houses a block face replaced are not. */
function gameDrawn() {
  const chunks = (readJson(path.join(GAME, 'ordinary-buildings-data/chunks.json')).chunks as { id: string; replaces?: string[] }[]);
  const left = new Set([...DEFAULT_HELD_CHUNKS, ...chunks.flatMap(c => c.replaces ?? [])]);
  return allSpecs().filter(s => !left.has(s.id));
}

export interface Building { id: string; evidence: Evidence; source: string; area: string; /** In a buurt inside the A10 ring, as the coverage page has it. */ ring: boolean; at: [number, number]; year?: number; heightM: number; areaM2: number }

/** Models that stand for a building the register tiles do not hold (Paleis op de Dam, Rijksmuseum: only an OSM outline there). */
interface OutlineOnly { source: string; ring: boolean }

export function buildings(): Building[] { return survey().list; }

function survey(): { list: Building[]; outlineOnly: OutlineOnly[] } {
  const outlineOnly: OutlineOnly[] = [];
  const index = emptyIndex(), props = new Map<string, { height?: number; year?: number }>();
  for (const tile of tiles(path.join(EXTRACT, 'bag-tiles/14'))) {
    addFeatures(index, tile.features);
    for (const f of tile.features) if (String(f.properties?.id).startsWith('NL.IMBAG.Pand.')) props.set(f.properties.id, f.properties);
  }
  type Feature = { geometry: { type: string; coordinates: unknown } | null; properties: { code: string; name: string; gebied?: string; stadsdeel?: string } };
  const features = (readJson(path.join(EXTRACT, 'coverage-v1/buurten.json')).features as Feature[]).filter(f => f.geometry);
  const locate = buurtLocator(features.map((f): Buurt => { const polygons = polygonsOf(f.geometry!); return { code: f.properties.code, name: f.properties.name, polygons, bbox: bboxOf(polygons) }; }));
  const areaOf = new Map(features.map(f => [f.properties.code, f.properties.gebied ?? f.properties.stadsdeel ?? f.properties.name]));
  const a10 = (readJson(path.join(EXTRACT, 'coverage-v1/a10-ring.json')) as { geometry: { coordinates: Ring[] } }).geometry.coordinates;
  const ringBuurten = new Set(features.filter(f => insideArea(polygonsOf(f.geometry!), a10)).map(f => f.properties.code));
  const drawn = new Map<string, { evidence: Evidence; source: string }>();
  const claim = (pand: string, evidence: Evidence, source: string) => { if (!drawn.has(pand)) drawn.set(pand, { evidence, source }); };
  const covers = readJson(path.join(GAME, 'models/covers.json')).models as Record<string, { p: string[]; o?: string[] }>;
  for (const spec of gameDrawn()) {
    const pands = [...(covers[spec.id]?.p ?? []).map(fullPandId), ...resolveSuppressed(index, spec.suppressOsmIds.map(String)).pands];
    for (const p of pands) claim(p, 'model', spec.id);
    if (!pands.length && covers[spec.id]?.o?.length) outlineOnly.push({ source: spec.id, ring: ringBuurten.has(locate(spec.surveyed?.anchor ?? spec.footprint.centre) ?? '') });
  }
  for (const i of readJson(path.join(GAME, 'building-types/instances.json')) as { pand: string; unit: string }[]) claim(fullPandId(i.pand), 'design', i.unit);
  for (const kit of KITS) for (const p of resolveSuppressed(index, kitIds(kit)).pands) claim(p, 'kit', kit.name);
  for (const tile of tiles(path.join(EXTRACT, 'house-specs/14')))
    for (const [id, b] of Object.entries(tile.buildings as Record<string, { v?: ViewLike }>)) { const e = specEvidence(b.v); if (e) claim(id, e, 'house spec'); }

  const out: Building[] = [];
  for (const [id, p] of index.pands) {
    const heightM = Number(props.get(id)?.height) || 0, areaM2 = p.rings.reduce((t, r) => t + ringAreaM2(r), 0);
    const code = countsAsBuilding(heightM, areaM2) ? locate(p.centroid) : null;
    if (!code) continue;
    out.push({ id, ...(drawn.get(id) ?? { evidence: 'generic' as const, source: '' }), area: areaOf.get(code)!, ring: ringBuurten.has(code), at: p.centroid, year: props.get(id)?.year, heightM, areaM2: Math.round(areaM2) });
  }
  return { list: out, outlineOnly };
}

/** What kind of model an id is, as the What's New page groups them; null for what is no building on land (a houseboat). */
function modelKind(): (id: string) => ModelKind | null {
  const signature = readJson(path.join(GAME, 'models/signature-landmarks.json')).models as Record<string, { category?: string; landmarkId?: string }>;
  const single = new Set(gameDrawn().filter(s => s.buildingCategory !== 'street-survey').map(s => s.id));
  return id => {
    if (/^houseboat-/.test(id) || signature[id]?.category === 'houseboat') return null;
    if (!single.has(id)) return 'rows';
    return signature[id]?.landmarkId && (signature[id].category ?? 'landmark') === 'landmark' ? 'landmarks' : 'ordinary';
  };
}

/** Ride score and route count of every `of`-th building from `slot`. */
function rideShard(slot: number, of: number): [string, number, number][] {
  const footprints = loadFootprints(), score = scorer(sampleRoutes(ROUTES, SEED).samples, footprints);
  return [...footprints.pands.keys()].filter((_, i) => i % of === slot).flatMap(id => { const s = score(id); return s?.score ? [[id, s.score, s.routes] as [string, number, number]] : []; });
}

function rides(): Promise<Map<string, { score: number; routes: number }>> {
  const shard = (slot: number) => new Promise<[string, number, number][]>((done, fail) => {
    const child = fork(import.meta.filename, [`--shard=${slot}`]);
    let got: [string, number, number][] | null = null;
    child.on('message', m => { got = m as [string, number, number][]; });
    child.on('error', fail);
    child.on('exit', code => got ? done(got) : fail(new Error(`ride shard ${slot} exited with ${code}`)));
  });
  return Promise.all(Array.from({ length: SHARDS }, (_, i) => shard(i))).then(all => new Map(all.flat().map(([id, score, routes]) => [id, { score, routes }])));
}

const pct = (n: number, d: number) => `${(d ? 100 * n / d : 0).toFixed(1)}%`;

async function main() {
  const withRides = process.argv.includes('--rides'), update = process.argv.includes('--update');
  const { list, outlineOnly } = survey(), seen = withRides ? await rides() : null;
  const { total, areas } = tally(list.map(b => ({ area: b.area, evidence: b.evidence, ride: seen?.get(b.id)?.score ?? 0 })));
  console.log(`${total.covered} of ${total.buildings} buildings drawn from evidence (${pct(total.covered, total.buildings)})${seen ? `; ${pct(total.rideCovered, total.ride)} of what riders see on ${ROUTES} planned routes` : ''}`);
  if (seen) {
    for (const [name, t] of Object.entries(areas).sort((a, b) => b[1].ride - a[1].ride))
      console.log(`  ${name.padEnd(40)} ${pct(t.covered, t.buildings).padStart(6)} of ${String(t.buildings).padStart(5)} | ${pct(t.rideCovered, t.ride).padStart(6)} of what riders see here | ${pct(t.ride, total.ride).padStart(6)} of all rides`);
    const out = path.join(ROOT, 'artifacts/coverage/ride-buildings.json');
    fs.mkdirSync(path.dirname(out), { recursive: true });
    const rows = list.flatMap(b => { const r = seen.get(b.id); return r ? [{ ...b, ride: r.score / total.ride, routes: r.routes }] : []; }).sort((a, b) => b.ride - a.ride);
    fs.writeFileSync(out, `[\n${rows.map(r => JSON.stringify(r)).join(',\n')}\n]\n`);
    console.log(`${rows.length} buildings seen from a route: ${path.relative(ROOT, out)}`);
  }
  // Houses a district's row template draws, approved street by street: better than a guess, but not that very house.
  const templated = new Set((readJson(path.join(ROOT, 'public/data/front-records/row-front.json')).records as { pandId: string }[]).map(r => fullPandId(r.pandId)));
  const kindOf = modelKind(), count = buildingCount(list, outlineOnly, kindOf), inRing = list.filter(b => b.ring);
  const ring = areaCount(inRing, buildingCount(inRing, outlineOnly.filter(o => o.ring), kindOf), templated);
  console.log(`inside the A10 ring: ${ring.covered} of ${ring.city} (${pct(ring.covered, ring.city)}), and ${ring.templates} on a row template`);
  const page = `${JSON.stringify({ ...count, templates: areaCount(list, count, templated).templates, ring }, null, 1)}\n`;
  const pageStale = !fs.existsSync(PAGE) || fs.readFileSync(PAGE, 'utf8') !== page;
  if (update) fs.writeFileSync(PAGE, page);
  else if (pageStale) { console.error(`FAIL ${path.relative(ROOT, PAGE)} (the totals on whats-new.html) is out of date, run with --update`); process.exitCode = 1; }
  const now = Object.fromEntries(Object.entries(areas).map(([k, t]) => [k, t.covered]).sort(([a], [b]) => String(a).localeCompare(String(b))));
  const { fails, next } = onlyRises(fs.existsSync(KNOWN) ? readJson(KNOWN) : null, now);
  if (update || !fs.existsSync(KNOWN)) fs.writeFileSync(KNOWN, `${JSON.stringify(next, null, 1)}\n`);
  const left = update ? fails.filter(f => !f.includes('--update')) : fails;
  for (const f of left) console.error(`FAIL ${f}`);
  if (left.length) process.exitCode = 1;
}

if (process.argv[1] === import.meta.filename) {
  const slot = process.argv.find(a => a.startsWith('--shard='));
  if (slot) process.send!(rideShard(Number(slot.slice('--shard='.length)), SHARDS), () => process.exit(0));
  else await main();
}
