// The HouseSpec extract (house line H1 step 4, docs/house-line.md §1): one resolved spec per pand with at least one
// source, tiled like the building tiles, staged first.
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, cpSync, writeFileSync } from 'node:fs';
import { gunzipSync, gzipSync } from 'node:zlib';
import path from 'node:path';
import { SWATCHES } from '../../src/canalRecall/buildingRecipe/intent.ts';
import { validateBlockFace } from '../../src/canalRecall/blockFace/intent.ts';
import { registerFactsFromExtract } from '../../src/canalRecall/facade/registerRecipe.ts';
import { fromBlockFace, fromRecipeIntent, fromRegisterFacts, fromStoopRead } from '../../src/canalRecall/houseSpec/adapters.ts';
import type { StoopRead } from '../../src/canalRecall/stoopEvidence.ts';
import { fieldSources, resolveSpecs, strongestSource } from '../../src/canalRecall/houseSpec/resolve.ts';
import { frontBays, specFields, validateSpec, type HouseSpec } from '../../src/canalRecall/houseSpec/spec.ts';
import { recipeOptIn, toRecipe, withRoute } from '../../src/canalRecall/houseSpec/toRecipe.ts';
import { specView } from '../../src/canalRecall/houseSpec/view.ts';
import type { HouseSpecTile, HouseSpecTileRecord, HouseSpecView } from '../../src/canalRecall/houseSpec/decorate.ts';
import { isRidePriority } from '../../src/canalRecall/ridePriority.ts';
import { decodeDescriptor } from '../../src/canalRecall/bagTiles.ts';
import { frontEavesM } from '../../src/canalRecall/houseSpec/storeyPlan.ts';
import { readFields, withTemplate } from '../../src/canalRecall/houseSpec/routeAFields.ts';
import { footprintWidthM, streetTemplateFor } from '../../src/canalRecall/houseSpec/streetTemplate.ts';

export const HELP = `build-house-specs: resolve every pand's HouseSpec from its sources and write the tiled extract.

  npx tsx scripts/house-specs/build-house-specs.ts            stage + coverage report (lanes may run this)
  npx tsx scripts/house-specs/build-house-specs.ts --publish  copy the staged tiles to the published extract
                                                              (integrator only, after reviewing the coverage diff)
  --generated=<buurt,...>                                     include house:describe output for these buurten only (default
                                                              none: no buurt's generated specs are published until its
                                                              writers pass agreement against a photo-read hand set, H5h #351)
  --extra-specs <dir>                                         also read <dir>/<pandId>.json hand specs; a file of the same
                                                              name replaces the one in scripts/house-specs/specs
                                                              (house:publish stages a batch this way before it copies it)
  --emit-intents <dir> --for <pandIds>                        write <dir>/<pandId>.json = toRecipe(resolved spec) for each
                                                              listed pand that resolved to the recipe route
  --help                                                      this text

Sources, weakest first (facade/evidence.ts SOURCE_STRENGTH, author = reviewed):
  monument-facts.json                         monument-text         (fromRegisterFacts)
  scripts/block-face/faces/*/intent.json      streetlevel-measured  (fromBlockFace, one spec per house)
  scripts/building-recipes/houses/*/intent.json  the intent's sources (fromRecipeIntent, kind canal-house only)
  scripts/kit-stoep/reads/*.json              vision-judge          (fromStoopRead: panorama stoop reads, drawn under ?stoops=1)
  scripts/house-specs/specs/<pandId>.json     hand-written specs, validated (validateSpec), usually source author
  scripts/house-specs/generated/<buurt>/<pandId>.json  house:describe output (H5): the merged spec of the writers (register, bag,
                                              pixel, Jev); a hand source on the same pand outranks every writer field by the ladder
Writes public/data/extracts/amsterdam/staging/house-specs/14/<x>/<y>.json.gz ({version, buildings: {<feature id>:
{d, x, s, l, r, v}}}) and staging/house-specs.coverage.json. --publish replaces house-specs/14 with the staged tiles.
The world compiler hashes house-specs/14/<tile>.json.gz per tile (scripts/world/pipeline.ts tileInputs).`;

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '../..');
const EXTRACT = path.join(ROOT, 'public/data/extracts/amsterdam');
const STAGING = path.join(EXTRACT, 'staging/house-specs');
const PUBLISHED = path.join(EXTRACT, 'house-specs');
const REPORT = path.join(EXTRACT, 'staging/house-specs.coverage.json');
const HAND = path.join(ROOT, 'scripts/house-specs/specs');
const json = (p: string) => JSON.parse(readFileSync(p, 'utf8'));
const rel = (p: string) => path.relative(ROOT, p);
const FEATURE = (digits: string) => `NL.IMBAG.Pand.${digits}`;

const args = process.argv.slice(2);
const argValue = (name: string): string | undefined => { const i = args.findIndex(a => a === name || a.startsWith(`${name}=`)); return i < 0 ? undefined : args[i].includes('=') ? args[i].slice(name.length + 1) : args[i + 1]; };
if (args.includes('--help')) { console.log(HELP); process.exit(0); }

if (args.includes('--publish')) {
  if (!existsSync(path.join(STAGING, '14'))) { console.error(`nothing staged at ${rel(STAGING)}; run without --publish first`); process.exit(1); }
  rmSync(path.join(PUBLISHED, '14'), { recursive: true, force: true });
  mkdirSync(PUBLISHED, { recursive: true });
  cpSync(path.join(STAGING, '14'), path.join(PUBLISHED, '14'), { recursive: true });
  console.log(`published ${rel(STAGING)}/14 -> ${rel(PUBLISHED)}/14 (world:compile --changed now rebuilds the cells of every tile whose spec file changed)`);
  process.exit(0);
}

// --- 1. every source, as partial specs per pand ------------------------------------------------------------------
const parts = new Map<string, HouseSpec[]>();
const installedPands = new Set<string>(); // pands drawn by a block face or an installed recipe house: they keep the recipe route
const add = (s: HouseSpec | null) => { if (s) { const list = parts.get(s.pandId) ?? []; list.push(s); parts.set(s.pandId, list); } };
const counts = { stoopReads: 0, register: 0, faces: 0, faceHouses: 0, facesInvalid: [] as string[], recipeIntents: 0, recipeOther: 0, hand: 0, generated: 0, generatedInvalid: [] as string[], eavesNotFront: 0, fields: 0, fieldsTemplate: 0 };

const facts = registerFactsFromExtract(json(path.join(EXTRACT, 'monument-facts.json')));
for (const [id, f] of facts) { add(fromRegisterFacts(f, f.nr, id)); counts.register++; }

// Panorama stoop reads (lane canal-stoops): basement stoop/none and the read's stoop fields, source vision-judge. The view
// keeps them apart (houseSpec/view.ts stoopRead); the game draws them only under `?stoops=1` (canalStoops.ts).
const STOOP_READS = path.join(ROOT, 'scripts/kit-stoep/reads');
if (existsSync(STOOP_READS)) for (const f of readdirSync(STOOP_READS).filter(f => f.endsWith('.json')).sort()) {
  for (const r of (json(path.join(STOOP_READS, f)).reads ?? []) as StoopRead[]) { const s = fromStoopRead(r); if (s) { add(validateSpec(s)); counts.stoopReads++; } }
}

// house:describe output (H5): the merged spec of one pand's writers. The register part is already added above and the merge is
// idempotent (same source, same confidence, same date: the earlier part is kept), so the generated copy only adds what the register lacks.
const GENERATED = path.join(ROOT, 'scripts/house-specs/generated');
// Opt-in per buurt (judgement ruling on H5 #346): generated specs stay out of the build until that buurt's writers pass
// agreement against a photo-read hand set.
const GENERATED_BUURTEN = new Set((process.argv.slice(2).find(a => a.startsWith('--generated='))?.slice('--generated='.length) ?? '').split(',').filter(Boolean));
if (existsSync(GENERATED)) for (const buurt of readdirSync(GENERATED).sort().filter(b => GENERATED_BUURTEN.has(b))) for (const f of readdirSync(path.join(GENERATED, buurt)).filter(f => f.endsWith('.json')).sort()) {
  const env = json(path.join(GENERATED, buurt, f));
  if (!env.spec) continue;
  try { add(validateSpec(env.spec)); counts.generated++; } catch (e) { counts.generatedInvalid.push(`${buurt}/${f}: ${(e as Error).message.split('\n')[1] ?? (e as Error).message}`); }
}

const FACES = path.join(ROOT, 'scripts/block-face/faces');
for (const dir of readdirSync(FACES).sort()) {
  const file = path.join(FACES, dir, 'intent.json');
  if (!existsSync(file)) continue;
  let face;
  try { face = validateBlockFace(json(file)); } catch (e) { counts.facesInvalid.push(`${dir}: ${(e as Error).message.split('\n')[1] ?? (e as Error).message}`); continue; }
  counts.faces++;
  for (const h of face.houses) { const s = fromBlockFace(face, h.pandId, rel(path.join(FACES, dir, 'strip.json'))); add(s); if (s) installedPands.add(s.pandId); counts.faceHouses++; }
}

const HOUSES = path.join(ROOT, 'scripts/building-recipes/houses');
for (const dir of readdirSync(HOUSES).sort()) {
  const file = path.join(HOUSES, dir, 'intent.json');
  if (!existsSync(file)) continue;
  const intent = json(file);
  const spec = fromRecipeIntent(intent, rel(file));
  if (spec) { add(spec); installedPands.add(spec.pandId); counts.recipeIntents++; } else counts.recipeOther++;
}

const handFiles = new Map<string, string>();
for (const dir of [HAND, argValue('--extra-specs') ? path.resolve(argValue('--extra-specs')!) : null]) if (dir && existsSync(dir)) for (const f of readdirSync(dir).filter(f => f.endsWith('.json'))) handFiles.set(f, path.join(dir, f));
for (const f of [...handFiles.keys()].sort()) { add(validateSpec(json(handFiles.get(f)!))); counts.hand++; }

// --- 2. resolve, route, runtime view -----------------------------------------------------------------------------
const hex = (v: unknown) => (typeof v === 'string' ? (/^#[0-9a-f]{6}$/i.test(v) ? v.toLowerCase() : SWATCHES[v]?.toLowerCase()) : undefined);
// The runtime view (the extract's `v`): houseSpec/view.ts specView (H9 storeys/wallFamily/flat gable, K-stoep stoop,
// H11 design fields), shared with house:preview --spec.
const viewOf = (spec: HouseSpec): HouseSpecView => specView(spec);
const resolved = new Map<string, HouseSpec>();
// The recipe route is opt-in (toRecipe.ts withRoute): a pand drawn by an installed house or a block face, or a spec that says
// route recipe, keeps it; every other complete spec (the describer's, the register's) is generic and gets no per-house GLB.
for (const [pand, list] of [...parts].sort(([a], [b]) => (a < b ? -1 : 1))) resolved.set(pand, withRoute(resolveSpecs(list), recipeOptIn(list, installedPands.has(pand))));

const emitDir = argValue('--emit-intents');
if (emitDir) {
  mkdirSync(path.resolve(emitDir), { recursive: true });
  for (const pand of (argValue('--for') ?? '').split(',').filter(Boolean)) {
    const spec = resolved.get(pand), intent = spec?.route === 'recipe' ? toRecipe(spec) : null;
    if (intent) writeFileSync(path.join(path.resolve(emitDir), `${pand}.json`), JSON.stringify(intent, null, 1) + '\n');
  }
}

// --- 3. tile each pand by its footprint ---------------------------------------------------------------------------
const index = json(path.join(EXTRACT, 'building-tiles/index-z14.json'));
const tileKeys: string[] = (index.tileList as string[]).map(t => t.replace(/^14\//, ''));
const buurten = json(path.join(EXTRACT, 'coverage-v1/buurten.json')).features as Array<{ properties: Record<string, any>; geometry: any }>;
type Ring = number[][];
const polys = (g: any): Ring[][] => (g.type === 'Polygon' ? [g.coordinates] : g.coordinates);
const inside = ([x, y]: number[], ring: Ring) => { let c = false; for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) if ((ring[i][1] > y) !== (ring[j][1] > y) && x < ((ring[j][0] - ring[i][0]) * (y - ring[i][1])) / (ring[j][1] - ring[i][1]) + ring[i][0]) c = !c; return c; };
const centroid = (g: any) => { const r = polys(g)[0][0]; return [r.reduce((s, p) => s + p[0], 0) / r.length, r.reduce((s, p) => s + p[1], 0) / r.length]; };
const where = new Map<string, { tile: string; buurt?: Record<string, any> }>();
/** Lane WG: the building tile's `height` (3DBAG's roof 70th percentile above ground), the front-eaves check (frontEavesM). */
const tileHeight = new Map<string, number>();
/** Lane WG step 2: the footprint centroid, for the street template (routeAFields.ts withTemplate). */
const centroidOf = new Map<string, number[]>();
const ringOf = new Map<string, number[][]>();
for (const tile of tileKeys) {
  const file = path.join(EXTRACT, `building-tiles/14/${tile}.geojson.gz`);
  if (!existsSync(file)) continue;
  for (const f of JSON.parse(gunzipSync(readFileSync(file)).toString('utf8')).features ?? []) {
    const id = String(f.properties?.id ?? '');
    const digits = /(\d{16})$/.exec(id)?.[1];
    if (!digits || !resolved.has(digits) || where.has(digits)) continue;
    const c = centroid(f.geometry);
    if (typeof f.properties?.height === 'number') tileHeight.set(digits, f.properties.height);
    centroidOf.set(digits, c);
    ringOf.set(digits, polys(f.geometry)[0][0]);
    where.set(digits, { tile, buurt: buurten.find(b => polys(b.geometry).some(p => inside(c, p[0])))?.properties });
  }
}

// --- 3b. 3DBAG crown rise for the register gable gate -------------------------------------------------------------
const BAG_FACTS = path.join(ROOT, 'public/data/extracts/amsterdam/bag-facts/14');
const bagRise = new Map<string, number>();
/** Lane WG: 3DBAG's eaves (bag-facts), for the storey plan of pands with a stated count (houseSpec/storeyPlan.ts). */
const bagEaves = new Map<string, number>();
const bagRidge = new Map<string, number>();
const bagYear = new Map<string, number>();
if (existsSync(BAG_FACTS)) for (const x of readdirSync(BAG_FACTS)) for (const y of readdirSync(path.join(BAG_FACTS, x))) {
  const t = JSON.parse(gunzipSync(readFileSync(path.join(BAG_FACTS, x, y))).toString('utf8'));
  for (const [k, row] of Object.entries<number[]>(t.pands ?? {})) { const d = decodeDescriptor(row as any); if (d.eavesM !== null) bagEaves.set(k.slice(-16), d.eavesM); if (d.ridgeM !== null) bagRidge.set(k.slice(-16), d.ridgeM); if (d.year !== null) bagYear.set(k.slice(-16), d.year); if (d.eavesM !== null && d.ridgeM !== null) bagRise.set(k.slice(-16), Math.round((d.ridgeM - d.eavesM) * 10) / 10); }
}
function crownRise(pand: string): number | null { return bagRise.get(pand) ?? null; }

// Lane WG step 2: the street template rung (streetTemplate.ts, the completer's re-ranked module at 913099241: same street,
// else street class and scale, else scale, within 300 m; none when nothing qualifies). Its query needs the house's street
// (the nearest named road to the footprint centroid, within STREET_REACH_M) and scale (the building tile's height and the
// footprint's narrow side, scripts/house-line/route-c/scale.ts pandScale's instrument). `--no-street-template` turns it off.
const STREET_TEMPLATE = !process.argv.includes('--no-street-template');
const STREET_REACH_M = 40;
const KX = 111_320 * Math.cos(52.37 * Math.PI / 180), KY = 110_540, CELL = 0.001;
type NamedSeg = { name: string; a: number[]; b: number[] };
const streetGrid = new Map<string, NamedSeg[]>();
if (STREET_TEMPLATE) for (const st of JSON.parse(readFileSync(path.join(EXTRACT, 'streets-routing.json'), 'utf8')) as Array<{ name?: string; highway?: string; path?: number[][]; paths?: number[][][] }>) {
  if (!st.name || /motorway|cycleway|footway|path|steps|service|pedestrian/.test(st.highway ?? '')) continue;
  for (const line of st.paths ?? (st.path ? [st.path] : [])) for (let i = 0; i + 1 < line.length; i++) {
    const a = [line[i][1], line[i][0]], b = [line[i + 1][1], line[i + 1][0]];
    const key = `${Math.floor((a[0] + b[0]) / 2 / CELL)},${Math.floor((a[1] + b[1]) / 2 / CELL)}`;
    (streetGrid.get(key) ?? streetGrid.set(key, []).get(key)!).push({ name: st.name, a, b });
  }
}
function nearestStreet([lng, lat]: number[]): string | null {
  let best: string | null = null, bestD = STREET_REACH_M;
  const gx = Math.floor(lng / CELL), gy = Math.floor(lat / CELL);
  for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) for (const s of streetGrid.get(`${gx + dx},${gy + dy}`) ?? []) {
    const ax = (s.a[0] - lng) * KX, ay = (s.a[1] - lat) * KY, bx = (s.b[0] - lng) * KX, by = (s.b[1] - lat) * KY;
    const vx = bx - ax, vy = by - ay, t = Math.max(0, Math.min(1, -(ax * vx + ay * vy) / (vx * vx + vy * vy || 1)));
    const d = Math.hypot(ax + vx * t, ay + vy * t);
    if (d < bestD) { bestD = d; best = s.name; }
  }
  return best;
}
const templateLog: Record<string, unknown>[] = [];

// --- 4. write the staged tiles ------------------------------------------------------------------------------------
rmSync(path.join(STAGING, '14'), { recursive: true, force: true });
const byTile = new Map<string, HouseSpecTile>();
for (const [pand, spec] of resolved) {
  const at = where.get(pand);
  if (!at) continue;
  const record: HouseSpecTileRecord = { d: spec.design as Record<string, unknown>, s: fieldSources(spec), r: spec.route ?? 'generic', v: viewOf(spec) };
  // The register gable gate (houseSpec/decorate.ts, H5h round 4) needs 3DBAG's crown above the eaves, which the live building
  // tiles do not carry: the view carries ridge - eaves (bag-facts) for every pand with a gable or a historic gable.
  if (record.v.gable || spec.facts?.historicGable) { const rise = crownRise(pand); if (rise !== null) record.v.crownRiseM = rise; }
  // Lane WG: the storey plan reads the stated count against 3DBAG's eaves (houseSpec/storeyPlan.ts).
  // bag-facts eaves is the pand's lowest roof point (often a rear annex): frontEavesM keeps it only where it can be the front's.
  if (record.v.storeys && bagEaves.has(pand)) {
    const eavesM = frontEavesM({ eavesM: bagEaves.get(pand)!, ridgeM: bagRidge.get(pand) ?? null, heightM: tileHeight.get(pand) ?? null });
    if (eavesM !== null) record.v.eavesM = eavesM; else counts.eavesNotFront++;
  }
  // Lane WG step 2 (routeAFields.ts): the passing classes, then the street template's dressings (built here so the
  // template table never ships to the browser; only the filled fields ride in the view). The template fills described
  // fronts only (a reading or a stated count).
  {
    const c = centroidOf.get(pand), year = record.v.year ?? bagYear.get(pand) ?? null;
    const read = readFields(spec), pick = STREET_TEMPLATE && c && (read || record.v.storeys) ? streetTemplateFor({ pandId: pand, lng: c[0], lat: c[1], year, street: nearestStreet(c), heightM: tileHeight.has(pand) ? +tileHeight.get(pand)!.toFixed(1) : null, widthM: ringOf.has(pand) ? footprintWidthM(ringOf.get(pand)!) : null }) : null;
    if (pick) templateLog.push({ pand, street: nearestStreet(c!), template: pick.pandId, templateStreet: pick.street, tier: pick.tier, distM: pick.distM, pool: pick.pool });
    const fields = withTemplate(read, pick);
    if (fields) { record.v.fields = fields; counts.fields++; if (pick && Object.values(fields.src).some(s => s?.startsWith('template:'))) counts.fieldsTemplate++; }
  }
  if (spec.facts && Object.keys(spec.facts).length) record.x = spec.facts as Record<string, unknown>;
  if (spec.schemaLimits?.length) record.l = spec.schemaLimits;
  const tile = byTile.get(at.tile) ?? { version: 1 as const, buildings: {} };
  tile.buildings[FEATURE(pand)] = record;
  byTile.set(at.tile, tile);
}
let bytes = 0;
for (const [tile, data] of [...byTile].sort(([a], [b]) => (a < b ? -1 : 1))) {
  const file = path.join(STAGING, `14/${tile}.json.gz`);
  mkdirSync(path.dirname(file), { recursive: true });
  const gz = gzipSync(JSON.stringify(data), { level: 9 });
  bytes += gz.length;
  writeFileSync(file, gz);
}

// --- 5. coverage --------------------------------------------------------------------------------------------------
const covers = existsSync(path.join(ROOT, 'public/canal-drive/models/covers.json')) ? json(path.join(ROOT, 'public/canal-drive/models/covers.json')) : { models: {} };
const modelled = new Set<string>([...Object.values<any>(covers.models ?? {}).flatMap(m => m.p ?? []), ...(covers.buildingTypes ?? [])].map(String));
const SOURCES_SEEN = ['monument-text', 'streetlevel-measured', 'reviewed', 'author', 'vision-judge'] as const;
const report = {
  generated: new Date().toISOString().slice(0, 10),
  inputs: counts,
  pands: resolved.size, tiled: [...resolved.keys()].filter(p => where.has(p)).length, notInTiles: [...resolved.keys()].filter(p => !where.has(p)).length,
  tiles: byTile.size, bytesGz: bytes,
  route: { recipe: 0, generic: 0 },
  bySource: Object.fromEntries(SOURCES_SEEN.map(s => [s, 0])) as Record<string, number>,
  strongest: {} as Record<string, number>,
  multiSource: 0,
  runtime: { gable: 0, year: 0, wallMaterial: 0, wallHex: 0, bays: 0, storeys: 0, stoop: 0, groundM: 0, look: 0, shop: 0 } as Record<string, number>,
  // H11: generic-path pands (no installed model) that carry each design field (drawn once SPEC_DESIGN_HELD releases it).
  genericDesign: { groundM: 0, look: 0, shop: 0 } as Record<string, number>,
  /** Pands the generic path draws (no installed GLB/chunk hides them) whose spec carries bays or a wall colour: the
   *  houses whose look changes when the spec extract is published. */
  genericVisibleWithMesherReads: 0,
  modelledByInstall: 0,
  /** Of genericVisibleWithMesherReads, how many carry each read (lane H9: the wall-colour rule's city-wide reach). */
  genericVisibleBy: { wallHex: 0, bays: 0, storeys: 0 },
  /** The generic-path pands whose wall the wall-colour rule draws (for the random review sheet). */
  genericVisibleWallPands: [] as string[],
  ridePriority: { pands: 0, withBays: 0, withGable: 0 },
  byBuurt: {} as Record<string, { pands: number; gebied: string; ride: boolean; bays: number; gable: number }>,
};
for (const [pand, spec] of resolved) {
  const at = where.get(pand);
  report.route[spec.route ?? 'generic']++;
  const seen = new Set(Object.values(fieldSources(spec)));
  for (const s of seen) if (s in report.bySource) report.bySource[s]++;
  if (seen.size > 1) report.multiSource++;
  const strong = strongestSource(spec);
  report.strongest[strong] = (report.strongest[strong] ?? 0) + 1;
  const v = viewOf(spec);
  for (const k of Object.keys(report.runtime)) if ((v as any)[k] !== undefined) report.runtime[k]++;
  const installed = modelled.has(pand);
  if (installed) report.modelledByInstall++;
  else if (at && (v.bays || v.wallHex || v.storeys)) {
    report.genericVisibleWithMesherReads++;
    for (const k of ['wallHex', 'bays', 'storeys'] as const) if (v[k] !== undefined) report.genericVisibleBy[k]++;
    if (v.wallHex) report.genericVisibleWallPands.push(pand);
  }
  if (!installed && at) for (const k of Object.keys(report.genericDesign)) if ((v as any)[k] !== undefined) report.genericDesign[k]++;
  const b = at?.buurt;
  if (b) {
    const row = report.byBuurt[b.code] ??= { pands: 0, gebied: b.gebied, ride: isRidePriority(b), bays: 0, gable: 0 };
    row.pands++; if (v.bays) row.bays++; if (v.gable) row.gable++;
    if (row.ride) { report.ridePriority.pands++; if (v.bays) report.ridePriority.withBays++; if (v.gable) report.ridePriority.withGable++; }
  }
}
report.byBuurt = Object.fromEntries(Object.entries(report.byBuurt).sort((a, b) => b[1].pands - a[1].pands));
mkdirSync(path.dirname(REPORT), { recursive: true });
writeFileSync(REPORT, JSON.stringify(report, null, 1) + '\n');
writeFileSync(path.join(EXTRACT, 'staging/house-specs.templates.json'), JSON.stringify(templateLog, null, 0) + '\n'); // lane WG: per-pand template picks (gitignored staging)

const fields = [...resolved.values()].reduce((n, s) => n + specFields(s).length, 0);
console.log(`house specs: ${report.pands} pands (${fields} fields), ${report.tiled} tiled in ${report.tiles} tiles (${(bytes / 1024).toFixed(0)} kB gz), ${report.notInTiles} not in any building tile`);
console.log(`  inputs: register ${counts.register}, stoop reads ${counts.stoopReads}, block faces ${counts.faces} (${counts.faceHouses} houses, ${counts.facesInvalid.length} invalid), canal-house intents ${counts.recipeIntents} (${counts.recipeOther} other kinds skipped), hand specs ${counts.hand}, generated specs ${counts.generated}${counts.generatedInvalid.length ? ` (${counts.generatedInvalid.length} invalid: ${counts.generatedInvalid[0]})` : ''}`);
console.log(`  pands with a field from: ${Object.entries(report.bySource).map(([k, n]) => `${k} ${n}`).join(', ')}; ${report.multiSource} from more than one source`);
console.log(`  route: recipe ${report.route.recipe}, generic ${report.route.generic}`);
console.log(`  runtime view: ${Object.entries(report.runtime).map(([k, n]) => `${k} ${n}`).join(', ')}`);
console.log(`  installed model hides ${report.modelledByInstall}; generic-path pands whose look the spec changes (bays/wall/storeys): ${report.genericVisibleWithMesherReads} (wall ${report.genericVisibleBy.wallHex}, bays ${report.genericVisibleBy.bays}, storeys ${report.genericVisibleBy.storeys})`);
console.log(`  generic-path pands carrying an H11 design field (held until released): ${Object.entries(report.genericDesign).map(([k, n]) => `${k} ${n}`).join(', ')}`);
console.log(`  ride priority: ${report.ridePriority.pands} pands (${report.ridePriority.withGable} with a gable, ${report.ridePriority.withBays} with bays)`);
console.log(`  top buurten: ${Object.entries(report.byBuurt).slice(0, 8).map(([k, r]) => `${k} ${r.pands}`).join(', ')}`);
if (counts.facesInvalid.length) console.log(`  invalid faces (skipped): ${counts.facesInvalid.slice(0, 5).join(' | ')}${counts.facesInvalid.length > 5 ? ' …' : ''}`);
console.log(`staged ${rel(STAGING)}/14, report ${rel(REPORT)}`);
