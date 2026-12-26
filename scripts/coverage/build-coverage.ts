/**
 * Build the buurt coverage map: per Amsterdam buurt, the share of BAG pands each
 * drawing tier owns, a repetition score, the dominant build decade, and whether a
 * street survey / block-face type library reaches it (src/canalRecall/coverage/coverage.ts).
 *
 * Sources (open data / repo only):
 *   - buurt, wijk, ggw-gebied and stadsdeel registers: api.data.amsterdam.nl/v1/gebieden (CC0),
 *     cached raw under artifacts/coverage/raw/ (downloaded on first run, `--refresh` re-downloads);
 *   - BAG pands, heights and build years: the game's base tiles public/data/extracts/amsterdam/bag-tiles/14;
 *   - tiers, read the way the game loads them:
 *       bespoke / large recipe / per-house recipe / hand-built ordinary: scripts/lib/placedFootprints `allSpecs()`
 *         (= PLACED_MODELS + MANUAL_LANDMARKS + chunk specs), classed by ordinary-buildings-data/catalogue.json
 *         `source`/`category`; pands from public/canal-drive/models/covers.json (the footprint join) plus each
 *         spec's own suppress ids resolved through the BAG index;
 *       block-face chunks: ordinary-buildings-data/chunks.json (via allSpecs, ids `chunk-*`);
 *       building types: public/canal-drive/building-types/instances.json;
 *       landmark kits: src/canalRecall/landmarkKits.ts KITS part ids resolved through the BAG index;
 *   - flags: scripts/street-surveys/streets/*.json, scripts/block-face/types/<district>/*.json evidence pands,
 *     scripts/block-face/faces/<face>/pands/.
 *
 *   - own look (src/canalRecall/coverage/ownLook.ts): chunk pands by house type / measured face, building-type pands by
 *     design family, rides past one example; thumbnails from artifacts/coverage/out/look.json, made beforehand by
 *     scripts/coverage/build-look-thumbs.ts (browser; run it first when the kit changed).
 *
 *   - described (src/canalRecall/coverage/described.ts): generic-tier pands with a published HouseSpec whose runtime view `v`
 *     (public/data/extracts/amsterdam/house-specs/14/<x>/<y>.json.gz) states storeys, bays, crown, wall colour or ground;
 *     `--staged <dir>[,<dir>]` adds staged specs (bare HouseSpec or house:stage records, *.json) as a separate "staged, not
 *     live" count for a publish preview. Properties.described is omitted when there are no specs at all.
 *
 * Writes staging artifacts/coverage/out/buurten.json(.gz) and contents.json(.gz); `--publish` also writes them and the
 * look/ thumbnails to public/data/extracts/amsterdam/coverage-v1/.
 *
 * buurten.json stays whole-city (explorer looks, the designs page and many scripts read it). The coverage page reads
 * the a10/ view: a10/buurten.json(.gz) and a10/footprints-overview(-dark).png hold only the buurten inside the A10 ring
 * (src/canalRecall/coverage/ring.ts, ring polygon coverage-v1/a10-ring.json) with totals over those buurten; it shares
 * contents.json, look/ and pands/ with the whole-city file.
 *
 *   node --import tsx scripts/coverage/build-coverage.ts [--publish] [--refresh] [--staged <dir>[,<dir>]]
 */
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { allSpecs } from '../lib/placedFootprints';
import { buildContents } from './contents';
import { buildModelPictures } from './modelPictures';
import { buildOwnLook, lookItems, readOwnLookSources } from './ownLook';
import { addFeatures, emptyIndex, resolveSuppressed } from '../../src/canalRecall/bagPandIndex';
import { fullPandId } from '../../src/canalRecall/bagTiles';
import { KITS, kitIds } from '../../src/canalRecall/landmarkKits';
import { lookBin, lookPublishPlan, noLook } from '../../src/canalRecall/coverage/ownLook';
import { DESCRIBED_FIELDS, describeBuurt, sumDescribed, type BuurtDescribed, type ViewLike } from '../../src/canalRecall/coverage/described';
import {
  RENDER_MODE_BY_ID, emptyRenderModeCounts, resolveRenderMode, shortPandId,
  type PandTileModes, type RenderModeId,
} from '../../src/canalRecall/coverage/footprints';
import { buildFootprintOverviews } from './footprintOverview';
import { insideArea } from '../../src/canalRecall/coverage/ring';
import { specView } from '../../src/canalRecall/houseSpec/view';
import { validateSpec } from '../../src/canalRecall/houseSpec/spec';
import {
  TIERS, TIER_IDS, aggregate, emptyContent, hasContent, CONTENT_KINDS, bboxOf, buurtLocator, claim, isMinor, polygonsOf, rankForGenerators, simplifyRing,
  type Buurt, type BuurtMeta, type PandRecord, type Ring, type TierId,
} from '../../src/canalRecall/coverage/coverage';

const ROOT = path.resolve(import.meta.dirname, '../..');
const RAW = path.join(ROOT, 'artifacts/coverage/raw');
const STAGING = path.join(ROOT, 'artifacts/coverage/out');
const PUBLISH = path.join(ROOT, 'public/data/extracts/amsterdam/coverage-v1');
const TILES = path.join(ROOT, 'public/data/extracts/amsterdam/bag-tiles/14');
const API = 'https://api.data.amsterdam.nl/v1/gebieden';
const arg = (f: string) => process.argv.includes(`--${f}`);
const readJson = (p: string) => JSON.parse(fs.readFileSync(p, 'utf8'));
const ringMean = (ring: Ring): [number, number] => {
  const n = ring.length > 1 && ring[0][0] === ring[ring.length - 1][0] && ring[0][1] === ring[ring.length - 1][1] ? ring.length - 1 : ring.length;
  let x = 0, y = 0; for (let i = 0; i < n; i++) { x += ring[i][0]; y += ring[i][1]; }
  return [x / n, y / n];
};

// --- gebieden -----------------------------------------------------------------
const RAW_FILES: Record<string, string> = {
  'buurten.geojson': `${API}/buurten/?_format=geojson&_pageSize=2000&eindGeldigheid[isnull]=true`,
  'wijken.json': `${API}/wijken/?_format=json&_pageSize=2000&eindGeldigheid[isnull]=true&_fields=identificatie,naam,code,ligtInStadsdeelId`,
  'ggwgebieden.json': `${API}/ggwgebieden/?_format=json&_pageSize=200&eindGeldigheid[isnull]=true&_fields=identificatie,naam,code,ligtInStadsdeelId`,
  'stadsdelen.json': `${API}/stadsdelen/?_format=json&_pageSize=200&eindGeldigheid[isnull]=true&_fields=identificatie,naam,code`,
};
fs.mkdirSync(RAW, { recursive: true });
const hasAllRaw = Object.keys(RAW_FILES).every(f => fs.existsSync(path.join(RAW, f)));
const publishedBuurtenPath = path.join(PUBLISH, 'buurten.json');
let usePublishedBuurten = !hasAllRaw && !arg('refresh') && fs.existsSync(publishedBuurtenPath);
if (!usePublishedBuurten) {
  for (const [file, url] of Object.entries(RAW_FILES)) {
    const out = path.join(RAW, file);
    if (fs.existsSync(out) && !arg('refresh')) continue;
    try {
      const response = await fetch(url);
      if (!response.ok) throw Error(`${url}: ${response.status}`);
      fs.writeFileSync(out, await response.text());
      console.log(`downloaded ${file}`);
    } catch (err) {
      if (fs.existsSync(publishedBuurtenPath)) {
        console.warn(`WARNING: could not fetch ${file} (${(err as Error).message}); falling back to published buurten.json geometry/meta`);
        usePublishedBuurten = true;
        break;
      }
      throw err;
    }
  }
}
let buurten: Buurt[];
let meta: BuurtMeta[];
let buurtenSourceNote: string;
if (usePublishedBuurten) {
  type PublishedFeature = { geometry: { type: string; coordinates: unknown }; properties: BuurtMeta };
  const prev = readJson(publishedBuurtenPath) as { features: PublishedFeature[]; sources?: { buurten?: string } };
  const feats = prev.features.filter(f => f.geometry);
  buurten = feats.map(f => { const polygons = polygonsOf(f.geometry); return { code: f.properties.code, name: f.properties.name, polygons, bbox: bboxOf(polygons) }; });
  meta = feats.map(f => ({ code: f.properties.code, name: f.properties.name, wijk: f.properties.wijk, wijkCode: f.properties.wijkCode, gebied: f.properties.gebied, stadsdeel: f.properties.stadsdeel, cbsCode: f.properties.cbsCode }));
  buurtenSourceNote = prev.sources?.buurten ?? `${API}/buurten (CC0), reused from published buurten.json`;
} else {
  type Named = { identificatie: string; naam: string; code: string; ligtInStadsdeelId?: string };
  const embedded = (file: string, key: string): Named[] => readJson(path.join(RAW, file))._embedded[key];
  const wijken = new Map(embedded('wijken.json', 'wijken').map(w => [w.identificatie, w]));
  const gebieden = new Map(embedded('ggwgebieden.json', 'ggwgebieden').map(g => [g.identificatie, g]));
  const stadsdelen = new Map(embedded('stadsdelen.json', 'stadsdelen').map(s => [s.identificatie, s]));
  type BuurtFeature = { geometry: { type: string; coordinates: unknown }; properties: { identificatie: string; naam: string; code: string; cbsCode?: string; ligtInWijkId?: string; ligtInGgwgebiedId?: string } };
  const buurtFeatures = (readJson(path.join(RAW, 'buurten.geojson')).features as BuurtFeature[]).filter(f => f.geometry);
  buurten = buurtFeatures.map(f => { const polygons = polygonsOf(f.geometry); return { code: f.properties.code, name: f.properties.naam, polygons, bbox: bboxOf(polygons) }; });
  meta = buurtFeatures.map(f => {
    const p = f.properties, w = p.ligtInWijkId ? wijken.get(p.ligtInWijkId) : undefined;
    const g = p.ligtInGgwgebiedId ? gebieden.get(p.ligtInGgwgebiedId) : undefined;
    const sd = w?.ligtInStadsdeelId ? stadsdelen.get(w.ligtInStadsdeelId) : undefined;
    return { code: p.code, name: p.naam, wijk: w?.naam, wijkCode: w?.code, gebied: g?.naam, stadsdeel: sd?.naam, cbsCode: p.cbsCode };
  });
  buurtenSourceNote = `${API}/buurten (CC0), cached ${new Date(fs.statSync(path.join(RAW, 'buurten.geojson')).mtime).toISOString().slice(0, 10)}`;
}
// The coverage page shows the buurten inside the A10 ring (a10/ view below); every other reader keeps the whole city.
const ringArea = (readJson(path.join(PUBLISH, 'a10-ring.json')) as { geometry: { coordinates: Ring[] } }).geometry.coordinates;
const ringCodes = new Set(buurten.filter(b => insideArea(b.polygons, ringArea)).map(b => b.code));
console.log(`A10 ring: ${ringCodes.size} of ${buurten.length} buurten inside`);
console.log(`buurten: ${buurten.length}`);

// --- BAG pands ------------------------------------------------------------------
const index = emptyIndex();
const pands = new Map<string, PandRecord>();
/** z14 tile key (`x/y`) -> BAG pand ids present in that tile (for per-tile footprint mode lookups). */
const tilePands = new Map<string, Set<string>>();
/** OSM-only outlines (tier 2 building:part where a landmark's parts replace its pand; tier 4 sheds/kiosks BAG lacks): centroid + tier. */
const osmOnly = new Map<string, { centroid: [number, number]; tier: number }>();
for (const x of fs.readdirSync(TILES).filter(n => /^\d+$/.test(n))) {
  for (const file of fs.readdirSync(path.join(TILES, x)).filter(n => n.endsWith('.geojson.gz'))) {
    const y = file.slice(0, -'.geojson.gz'.length);
    const tileKey = `${x}/${y}`;
    let tileSet = tilePands.get(tileKey);
    const features = JSON.parse(zlib.gunzipSync(fs.readFileSync(path.join(TILES, x, file))).toString('utf8')).features;
    addFeatures(index, features);
    for (const f of features) {
      const id = String(f.properties?.id ?? '');
      if (!id.startsWith('NL.IMBAG.Pand.')) {
        const ring = polygonsOf(f.geometry ?? { type: '', coordinates: [] })[0]?.[0];
        if (ring?.length && !osmOnly.has(id)) osmOnly.set(id, { centroid: ringMean(ring), tier: Number(f.properties?.tier) });
        continue;
      }
      if (!tileSet) { tileSet = new Set(); tilePands.set(tileKey, tileSet); }
      tileSet.add(id);
      if (pands.has(id)) continue;
      const indexed = index.pands.get(id);
      if (!indexed) continue;
      pands.set(id, { id, centroid: indexed.centroid, ring: indexed.rings[0], height: Number(f.properties.height) || undefined, year: Number(f.properties.year) || undefined });
    }
  }
}
console.log(`BAG pands in base tiles: ${pands.size}`);

// --- tiers ----------------------------------------------------------------------
const tierOf = new Map<string, TierId>();
const unattributed: string[] = [];
const catalogue = new Map<string, { source?: string; category?: string }>(
  (readJson(path.join(ROOT, 'public/canal-drive/ordinary-buildings-data/catalogue.json')).models as { id: string; source?: string; category?: string }[]).map(m => [m.id, m]));
type Spec = ReturnType<typeof allSpecs>[number];
function specTier(spec: Spec): TierId {
  if (spec.id.startsWith('chunk-')) return 'chunk';
  const entry = catalogue.get(spec.id);
  if (spec.assetKind === 'ordinary-building' && entry) {
    if (entry.source === 'building-recipes-large') return 'largeRecipe';
    if (entry.category === 'street-survey' || entry.source === 'building-recipes') return 'houseRecipe';
    return 'ordinaryGlb';
  }
  return 'bespoke';
}
const covers = readJson(path.join(ROOT, 'public/canal-drive/models/covers.json')) as { models: Record<string, { p: string[]; o?: string[] }>; buildingTypes: string[] };
const specs = allSpecs();
const specIds = new Set(specs.map(s => s.id));
const perTierModels: Record<string, number> = {};
const missingPand = new Set<string>();
const claimedOsm = new Set<string>();
/**
 * One counting unit for a model or kit that covers no pand: the base tiles dropped the BAG pand for its OSM parts.
 * Placed at the mean of those parts' centroids; no ring/height/year, so it never joins a repetition cluster.
 */
function synthesiseUnit(id: string, osmIds: readonly string[], tier: TierId): boolean {
  const parts = osmIds.map(o => osmOnly.get(o)).filter(Boolean) as { centroid: [number, number] }[];
  osmIds.forEach(o => claimedOsm.add(o));
  if (!parts.length) return false;
  const centroid: [number, number] = [parts.reduce((a, p) => a + p.centroid[0], 0) / parts.length, parts.reduce((a, p) => a + p.centroid[1], 0) / parts.length];
  if (!pands.has(id)) pands.set(id, { id, centroid, ring: [] });
  claim(tierOf, id, tier);
  synthetic++;
  return true;
}
let synthetic = 0;
/** Per placed model and landmark kit, the units (pands or synthetic model units) it draws: the buurt panel's lists. */
const modelUnits = new Map<string, { tier: TierId; name: string; units: string[] }>();
const kitUnits = new Map<string, string[]>();
/** Winning human-readable source label per pand (model id/name, chunk id, building-type design, or landmark kit). */
const sourceOf = new Map<string, string>();
const take = (pand: string, tier: TierId, source?: string) => {
  if (pands.has(pand)) {
    if (claim(tierOf, pand, tier) && source) sourceOf.set(pand, source);
  } else missingPand.add(pand);
};
for (const spec of specs) {
  const tier = specTier(spec);
  perTierModels[tier] = (perTierModels[tier] ?? 0) + 1;
  const entry = covers.models[spec.id];
  const covered = entry?.p.map(fullPandId) ?? [];
  const resolved = resolveSuppressed(index, spec.suppressOsmIds.map(String));
  const label = spec.name && spec.name !== spec.id ? `${spec.name} (${spec.id})` : spec.id;
  for (const pand of new Set([...covered, ...resolved.pands])) take(pand, tier, label);
  modelUnits.set(spec.id, { tier, name: spec.name, units: [...new Set([...covered, ...resolved.pands])] });
  if (covered.length || resolved.pands.length) continue;
  // No pand: at landmarks the base tiles draw OSM building:parts instead of the BAG pand, so the model stands on OSM-only outlines.
  if (synthesiseUnit(`model:${spec.id}`, [...(entry?.o ?? []), ...resolved.osmOnly], tier)) modelUnits.get(spec.id)!.units.push(`model:${spec.id}`);
  else unattributed.push(`${tier}:${spec.id}`);
}
const staleCovers = Object.keys(covers.models).filter(id => !specIds.has(id));
const instances = readJson(path.join(ROOT, 'public/canal-drive/building-types/instances.json')) as { pand: string; unit: string }[];
for (const i of instances) take(fullPandId(i.pand), 'buildingType', i.unit);
perTierModels.buildingType = instances.length;
let kitParts = 0;
for (const kit of KITS) {
  const ids = kitIds(kit);
  kitParts += ids.length;
  const resolved = resolveSuppressed(index, ids);
  for (const pand of resolved.pands) take(pand, 'landmarkKit', kit.name);
  // A kit on a landmark a model already draws adds no unit; the model wins (bespoke precedes landmarkKit).
  kitUnits.set(kit.name, [...resolved.pands]);
  if (!resolved.pands.length) { if (synthesiseUnit(`kit:${kit.name}`, resolved.osmOnly.filter(o => !claimedOsm.has(o)), 'landmarkKit')) kitUnits.get(kit.name)!.push(`kit:${kit.name}`); }
  else resolved.osmOnly.forEach(o => claimedOsm.add(o));
}
perTierModels.landmarkKit = KITS.length;

// Unclaimed tier-2 OSM parts are buildings whose pand the base tiles replaced by OSM building:parts and no model or kit
// draws: generic extrusions. Parts whose centroids lie within GROUP_M of each other become one generic unit.
const GROUP_M = 15;
const loose = [...osmOnly].filter(([id, v]) => v.tier === 2 && !claimedOsm.has(id));
const parent = loose.map((_, i) => i);
const find = (i: number): number => { while (parent[i] !== i) i = parent[i] = parent[parent[i]]; return i; };
{
  const kx = 111_320 * Math.cos(52.37 * Math.PI / 180), ky = 111_320, cell = new Map<string, number[]>();
  loose.forEach(([, v], i) => {
    const cx = Math.floor(v.centroid[0] * kx / GROUP_M), cy = Math.floor(v.centroid[1] * ky / GROUP_M);
    for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) for (const j of cell.get(`${cx + dx}:${cy + dy}`) ?? []) {
      const a = loose[j][1].centroid;
      if (Math.hypot((a[0] - v.centroid[0]) * kx, (a[1] - v.centroid[1]) * ky) <= GROUP_M) parent[find(i)] = find(j);
    }
    const k = `${cx}:${cy}`; const l = cell.get(k); if (l) l.push(i); else cell.set(k, [i]);
  });
}
const groups = new Map<number, [number, number][]>();
loose.forEach(([, v], i) => { const r = find(i); const g = groups.get(r); if (g) g.push(v.centroid); else groups.set(r, [v.centroid]); });
for (const [root, cs] of groups) {
  const id = `osm:${loose[root][0]}`;
  pands.set(id, { id, centroid: [cs.reduce((a, c) => a + c[0], 0) / cs.length, cs.reduce((a, c) => a + c[1], 0) / cs.length], ring: [] });
}

// --- survey / type / face flags -------------------------------------------------
const addTo = (map: Map<string, string[]>, key: string, value: string) => { const l = map.get(key); if (!l) map.set(key, [value]); else if (!l.includes(value)) l.push(value); };
const survey = new Map<string, string[]>();
const surveyDir = path.join(ROOT, 'scripts/street-surveys/streets');
for (const file of fs.readdirSync(surveyDir).filter(f => f.endsWith('.json'))) {
  const s = readJson(path.join(surveyDir, file)) as { street: string; pands: { pandId: string }[] };
  for (const p of s.pands ?? []) addTo(survey, fullPandId(String(p.pandId)), s.street);
}
const types = new Map<string, string[]>();
const typesDir = path.join(ROOT, 'scripts/block-face/types');
const typeCounts: Record<string, number> = {};
for (const district of fs.readdirSync(typesDir).filter(d => fs.statSync(path.join(typesDir, d)).isDirectory())) {
  for (const file of fs.readdirSync(path.join(typesDir, district)).filter(f => f.endsWith('.json'))) {
    typeCounts[district] = (typeCounts[district] ?? 0) + 1;
    const t = readJson(path.join(typesDir, district, file)) as { evidence?: { pands?: string[] }[] };
    // Evidence cites the last six digits of a 0363100012…… pand id.
    for (const e of t.evidence ?? []) for (const short of e.pands ?? []) addTo(types, fullPandId(/^\d{6}$/.test(short) ? `0363100012${short}` : short), district);
  }
}
const faces = new Set<string>();
const facesDir = path.join(ROOT, 'scripts/block-face/faces');
for (const face of fs.readdirSync(facesDir)) {
  const dir = path.join(facesDir, face, 'pands');
  if (fs.existsSync(dir)) for (const p of fs.readdirSync(dir)) if (/^\d{16}$/.test(p)) faces.add(fullPandId(p));
}

// --- assign pands to buurten ---------------------------------------------------------
const locate = buurtLocator(buurten);
const byBuurt = new Map<string, PandRecord[]>();
const outside: PandRecord[] = [];
for (const p of pands.values()) {
  const code = locate(p.centroid);
  if (!code) { outside.push(p); continue; }
  const l = byBuurt.get(code); if (l) l.push(p); else byBuurt.set(code, [p]);
}
const rows = aggregate(meta, byBuurt, tierOf, { survey, types, faces });
const unitBuurt = new Map<string, string>();
for (const [code, list] of byBuurt) for (const p of list) unitBuurt.set(p.id, code);
// --- described (HouseSpec) ------------------------------------------------------------
const SPECS = path.join(ROOT, 'public/data/extracts/amsterdam/house-specs/14');
const liveViews = new Map<string, ViewLike>();
if (fs.existsSync(SPECS)) {
  for (const x of fs.readdirSync(SPECS).filter(n => /^\d+$/.test(n))) {
    for (const f of fs.readdirSync(path.join(SPECS, x)).filter(n => n.endsWith('.json.gz'))) {
      const tile = JSON.parse(zlib.gunzipSync(fs.readFileSync(path.join(SPECS, x, f))).toString('utf8')) as { buildings: Record<string, { v?: ViewLike }> };
      for (const [id, b] of Object.entries(tile.buildings)) if (b.v) liveViews.set(id, b.v);
    }
  }
}
const stagedArg = process.argv.indexOf('--staged');
const stagedDirs = stagedArg >= 0 ? (process.argv[stagedArg + 1] ?? '').split(',').filter(Boolean) : [];
const stagedViews = new Map<string, ViewLike>();
const stagedBad: string[] = [];
for (const dir of stagedDirs) {
  for (const f of fs.readdirSync(dir).filter(n => /^\d{16}\.json$/.test(n))) {
    try {
      const raw = readJson(path.join(dir, f));
      const view = specView(validateSpec(raw.spec ?? raw)) as ViewLike;
      stagedViews.set(`NL.IMBAG.Pand.${f.slice(0, 16)}`, view);
    } catch (e) { stagedBad.push(`${f}: ${(e as Error).message.split('\n')[0]}`); }
  }
}
const hasSpecs = liveViews.size > 0 || stagedViews.size > 0;
const described = new Map<string, BuurtDescribed>();
if (hasSpecs) for (const [code, list] of byBuurt) described.set(code, describeBuurt({ pands: list.map(p => p.id), tierOf, live: liveViews, ...(stagedDirs.length ? { staged: stagedViews } : {}) }));

// --- monument register + unified per-pand render mode ---------------------------------
const EXTRACT_ROOT = path.join(ROOT, 'public/data/extracts/amsterdam');
const monumentFactsPath = path.join(EXTRACT_ROOT, 'monument-facts.json');
const monumentGablesPath = path.join(EXTRACT_ROOT, 'monument-gables.json');
const monumentFacts = fs.existsSync(monumentFactsPath)
  ? new Set(Object.keys((readJson(monumentFactsPath) as { buildings?: Record<string, unknown> }).buildings ?? {}))
  : new Set<string>();
const monumentGables = fs.existsSync(monumentGablesPath)
  ? (readJson(monumentGablesPath) as { buildings?: Record<string, string> }).buildings ?? {}
  : {};
const isPhotoView = (v: ViewLike | undefined): boolean => !!v?.s && Object.values(v.s).some(s => s && !s.startsWith('register') && !s.startsWith('bag'));
const modeOf = (id: string): RenderModeId => resolveRenderMode(tierOf.get(id), {
  hasHouseSpec: liveViews.has(id),
  hasMonumentRegister: monumentFacts.has(id) || id in monumentGables,
});
const sourceLabelOf = (id: string, mode: RenderModeId): string | undefined => {
  if (mode === 'generic') return undefined;
  const src = sourceOf.get(id);
  if (src) return src;
  if (mode === 'described') {
    const v = liveViews.get(id);
    if (v) return isPhotoView(v) ? 'HouseSpec (photo)' : 'HouseSpec (register)';
    const g = monumentGables[id];
    if (monumentFacts.has(id) && g) return `Monument register (${g} gable)`;
    if (monumentFacts.has(id)) return 'Monument register';
    if (g) return `Monument gable (${g})`;
  }
  return undefined;
};

const renderModesAll = emptyRenderModeCounts();
const renderModesMajor = emptyRenderModeCounts();
let majorPands = 0;
const cityPands: PandRecord[] = [];
for (const list of byBuurt.values()) {
  for (const p of list) {
    cityPands.push(p);
    const m = modeOf(p.id);
    renderModesAll[m]++;
    if (!isMinor(p)) {
      majorPands++;
      renderModesMajor[m]++;
    }
  }
}

const overview = buildFootprintOverviews(buurten.flatMap(b => b.polygons), cityPands, modeOf);
const pandTilesOut = new Map<string, Buffer>();
let pandTileNonGeneric = 0;
for (const [tileKey, ids] of tilePands) {
  const t: Record<string, number> = {};
  const s: Record<string, string> = {};
  let hasSource = false;
  for (const id of ids) {
    const mode = modeOf(id);
    if (mode === 'generic') continue;
    const short = shortPandId(id);
    t[short] = RENDER_MODE_BY_ID[mode].code;
    pandTileNonGeneric++;
    const label = sourceLabelOf(id, mode);
    if (label) { s[short] = label; hasSource = true; }
  }
  const payload: PandTileModes = hasSource ? { v: 1, t, s } : { v: 1, t };
  pandTilesOut.set(tileKey, zlib.gzipSync(JSON.stringify(payload), { level: 9 }));
}

// A picture of every placed model that stands in a neighbourhood (the page lists no other), from the model file.
const pictures = await buildModelPictures(specs.flatMap(spec => {
  const here = new Map<string, number>();
  for (const u of modelUnits.get(spec.id)?.units ?? []) { const b = unitBuurt.get(u); if (b) here.set(b, (here.get(b) ?? 0) + 1); }
  const buurt = [...here].sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1))[0]?.[0];
  return buurt ? [{ id: spec.id, modelUrl: spec.modelUrl, buurt }] : [];
}), path.join(STAGING, 'models'), path.join(PUBLISH, 'models'), '../data/extracts/amsterdam/coverage-v1/models/');
const contents = buildContents({ ROOT, pands, unitBuurt, modelUnits, kitUnits, instances, survey, pictures });
const lookSources = readOwnLookSources(ROOT);
const looks = buildOwnLook({ sources: lookSources, rows, tierOf, unitBuurt, pands, instances, content: contents.byBuurt });
const look = lookItems(STAGING, '../data/extracts/amsterdam/coverage-v1/look/', new Set(lookSources.chunks.map(c => c.id)));
const publishedContentsPath = path.join(PUBLISH, 'contents.json');
if (!fs.existsSync(path.join(STAGING, 'look.json')) && fs.existsSync(publishedContentsPath)) {
  const prevContents = readJson(publishedContentsPath) as { items?: { look?: typeof look.items } };
  if (prevContents.items?.look) contents.items.look = prevContents.items.look;
  else contents.items.look = look.items;
} else {
  contents.items.look = look.items;
}

// --- output ----------------------------------------------------------------------
const geometryOf = new Map(buurten.map(b => [b.code, b.polygons]));
const TOL = 0.00004; // ~3–4 m
const features = rows.map(r => {
  const polys = geometryOf.get(r.code)!.map(poly => poly.map(ring => simplifyRing(ring as Ring, TOL)));
  return { type: 'Feature', properties: { ...r, content: contents.byBuurt.get(r.code) ?? emptyContent(), look: looks.get(r.code) ?? noLook(), ...(hasSpecs ? { described: described.get(r.code) ?? describeBuurt({ pands: [], tierOf, live: liveViews, ...(stagedDirs.length ? { staged: stagedViews } : {}) }) } : {}) }, geometry: polys.length === 1 ? { type: 'Polygon', coordinates: polys[0] } : { type: 'MultiPolygon', coordinates: polys } };
});
const totals = Object.fromEntries(TIER_IDS.map(t => [t, 0])) as Record<TierId, number>;
for (const r of rows) for (const t of TIER_IDS) totals[t] += r.tiers[t];
const outsideTiers: Partial<Record<TierId, number>> = {};
for (const p of outside) { const t = tierOf.get(p.id) ?? 'generic'; outsideTiers[t] = (outsideTiers[t] ?? 0) + 1; }
const file = {
  type: 'FeatureCollection',
  version: 1,
  generatedAt: new Date().toISOString(),
  sources: {
    buurten: buurtenSourceNote,
    pands: 'public/data/extracts/amsterdam/bag-tiles/14 (BAG pand id, 3DBAG height, BAG year)',
    tiers: 'allSpecs() + models/covers.json, ordinary-buildings-data/catalogue.json + chunks.json, building-types/instances.json, landmarkKits.ts KITS',
    flags: 'scripts/street-surveys/streets, scripts/block-face/types/<district>, scripts/block-face/faces/*/pands',
    look: 'chunks.json + scripts/block-face/faces/<face>/intent.json houses[].type, building-types/instances.json; thumbnails artifacts/coverage/out/look.json (scripts/coverage/build-look-thumbs.ts)',
  },
  area: 'whole city',
  lookMethod: 'own look = pands the game draws from kit made for that district: block-face chunks (house types or measured one-off houses) plus building-type design instances, counted under the tier precedence; status drawn (> 0 pands), authored (type libraries, faces or designs reach the buurt but draw nothing), none',
  ...(hasSpecs ? { describedMethod: 'described = a generic-tier pand (no model, chunk, type or kit) whose published HouseSpec view states at least one field the generic route draws: storeys (>= 2), bays, crown (gable or cornice), wall colour, ground storey (height, shop or stoop); staged = the same for staged specs not yet published (separate count, never added to live)' } : {}),
  method: 'pand → buurt by footprint centroid; a pand two tiers claim counts under the earlier tier; repetition = share of non-minor pands (≥3.5 m, ≥20 m²) in the top 3 width(1 m)×height(3 m)×year(5 y) clusters; priority = repetition × (1 − modelled share)',
  tiers: TIERS,
  gameDefaults: 'default game since 2026-10-16: block-face street chunks, building-type instances and the BGT road surface are on; per-house recipe GLBs are retired (?streetChunks=0 brings them back)',
  totals: {
    pands: rows.reduce((a, r) => a + r.pands, 0),
    majorPands,
    tiers: totals,
    renderModes: renderModesAll,
    renderModesMajor,
    outsideBuurten: { pands: outside.length, tiers: outsideTiers },
  },
  footprintsOverview: overview.meta,
  models: perTierModels,
  typeLibraries: typeCounts,
  features,
};
const json = JSON.stringify(file);

// --- the coverage page's A10-ring view ------------------------------------------------
const ringRows = rows.filter(r => ringCodes.has(r.code));
const ringTotals = Object.fromEntries(TIER_IDS.map(t => [t, 0])) as Record<TierId, number>;
for (const r of ringRows) for (const t of TIER_IDS) ringTotals[t] += r.tiers[t];
const ringModesAll = emptyRenderModeCounts(), ringModesMajor = emptyRenderModeCounts();
let ringMajor = 0;
const ringPands: PandRecord[] = [];
for (const [code, list] of byBuurt) {
  if (!ringCodes.has(code)) continue;
  for (const p of list) {
    ringPands.push(p);
    const m = modeOf(p.id);
    ringModesAll[m]++;
    if (!isMinor(p)) { ringMajor++; ringModesMajor[m]++; }
  }
}
const ringOverview = buildFootprintOverviews(buurten.filter(b => ringCodes.has(b.code)).flatMap(b => b.polygons), ringPands, modeOf);
const ringFile = {
  ...file,
  area: 'inside the A10 ring: a buurt whose largest part has its area centroid inside coverage-v1/a10-ring.json (median radius per 1° bearing of the OSM Ringweg ways); pands outside these buurten are not counted',
  totals: { pands: ringRows.reduce((a, r) => a + r.pands, 0), majorPands: ringMajor, tiers: ringTotals, renderModes: ringModesAll, renderModesMajor: ringModesMajor, outsideBuurten: file.totals.outsideBuurten },
  footprintsOverview: ringOverview.meta,
  features: features.filter(f => ringCodes.has(f.properties.code)),
};
const ringJson = JSON.stringify(ringFile);
const contentsJson = JSON.stringify({ version: 1, generatedAt: file.generatedAt, note: contents.note, items: contents.items });
const write = (dir: string) => {
  fs.mkdirSync(dir, { recursive: true });
  if (dir !== STAGING) {
    // Thumbnails are versioned with the extract: replace the folder so dropped examples do not linger, but only with a
    // complete set (#359: a republish without look.json once deleted every published thumbnail).
    const lookDir = path.join(dir, 'look');
    const plan = lookPublishPlan({ manifestPresent: fs.existsSync(path.join(STAGING, 'look.json')), published: fs.existsSync(lookDir) ? fs.readdirSync(lookDir).filter(f => f.endsWith('.jpg')) : [], next: look.files, allowShrink: process.argv.includes('--allow-shrink') });
    if (plan.replace) {
      fs.rmSync(lookDir, { recursive: true, force: true });
      fs.mkdirSync(lookDir, { recursive: true });
      for (const f of new Set(look.files)) fs.copyFileSync(path.join(STAGING, 'look', f), path.join(lookDir, f));
    } else console.warn(`WARNING: ${plan.reason}`);
  }
  if (dir !== STAGING) {
    fs.rmSync(path.join(dir, 'models'), { recursive: true, force: true });
    fs.cpSync(path.join(STAGING, 'models'), path.join(dir, 'models'), { recursive: true });
  }
  fs.writeFileSync(path.join(dir, 'buurten.json'), json);
  fs.writeFileSync(path.join(dir, 'buurten.json.gz'), zlib.gzipSync(json, { level: 9 }));
  fs.writeFileSync(path.join(dir, 'contents.json'), contentsJson);
  fs.writeFileSync(path.join(dir, 'contents.json.gz'), zlib.gzipSync(contentsJson, { level: 9 }));
  fs.writeFileSync(path.join(dir, 'footprints-overview.png'), overview.light);
  fs.writeFileSync(path.join(dir, 'footprints-overview-dark.png'), overview.dark);
  const a10 = path.join(dir, 'a10');
  fs.mkdirSync(a10, { recursive: true });
  fs.writeFileSync(path.join(a10, 'buurten.json'), ringJson);
  fs.writeFileSync(path.join(a10, 'buurten.json.gz'), zlib.gzipSync(ringJson, { level: 9 }));
  fs.writeFileSync(path.join(a10, 'footprints-overview.png'), ringOverview.light);
  fs.writeFileSync(path.join(a10, 'footprints-overview-dark.png'), ringOverview.dark);
  const pandsRoot = path.join(dir, 'pands', '14');
  fs.rmSync(pandsRoot, { recursive: true, force: true });
  for (const [tileKey, gz] of pandTilesOut) {
    const [x, y] = tileKey.split('/');
    const outDir = path.join(pandsRoot, x);
    fs.mkdirSync(outDir, { recursive: true });
    fs.writeFileSync(path.join(outDir, `${y}.json.gz`), gz);
  }
};
write(STAGING);
if (arg('publish')) write(PUBLISH);

// --- report -------------------------------------------------------------------------
const pct = (n: number, d: number) => `${(100 * n / Math.max(1, d)).toFixed(2)}%`;
console.log(`pands in a buurt: ${file.totals.pands}; outside every buurt: ${outside.length}; A10-ring view: ${ringFile.features.length} buurten, ${ringFile.totals.pands} pands (${ringMajor} non-minor)`);
console.log('city-wide pands per tier (default-on marked *):');
for (const t of TIERS) console.log(`  ${t.defaultOn ? '*' : ' '} ${t.id.padEnd(13)} ${String(totals[t.id]).padStart(7)}  ${pct(totals[t.id], file.totals.pands)}  (${perTierModels[t.id] ?? '-'} models)`);
console.log(`models: ${specs.length} specs, ${unattributed.length} with no resolvable pand${unattributed.length ? `: ${unattributed.slice(0, 12).join(', ')}${unattributed.length > 12 ? ', …' : ''}` : ''}`);
console.log(`covers.json entries with no current spec: ${staleCovers.length}${staleCovers.length ? ` (${staleCovers.slice(0, 8).join(', ')})` : ''}`);
const parts2 = [...osmOnly].filter(([, v]) => v.tier === 2), unclaimed2 = loose;
console.log(`model/kit units on OSM-only outlines (no pand in the base tiles): ${synthetic}; tier-2 OSM parts ${parts2.length}, unclaimed by any model or kit ${unclaimed2.length}, counted as ${groups.size} generic units (parts within ${GROUP_M} m grouped)`);
console.log(`claimed pands missing from the base tiles: ${missingPand.size}; kit part ids: ${kitParts}`);
console.log(`flags: survey pands ${survey.size}, type-evidence pands ${types.size}, face pands ${faces.size}`);
console.log(`buurten with pands: ${rows.filter(r => r.pands).length}; json ${(json.length / 1024).toFixed(0)} KB raw, ${(zlib.gzipSync(json).length / 1024).toFixed(0)} KB gz; contents ${(contentsJson.length / 1024).toFixed(0)} KB raw`);
const withContent = features.filter(f => hasContent(f.properties.content));
console.log(`buurten with any kit content: ${withContent.length} (${CONTENT_KINDS.map(k => `${k} ${features.filter(f => f.properties.content[k].length).length}`).join(', ')})`);
console.log(`contents catalogue: ${CONTENT_KINDS.map(k => `${k} ${Object.keys(contents.items[k]).length}`).join(', ')}; links dropped as unverifiable: ${contents.dropped.length}${contents.dropped.length ? ` (${contents.dropped.slice(0, 6).join(', ')})` : ''}`);
const lookRows = features.map(f => f.properties.look);
const lookBytes = [...new Set(look.files)].reduce((a, f) => a + fs.statSync(path.join(STAGING, 'look', f)).size, 0);
console.log(`own look: ${lookRows.filter(l => l.status === 'drawn').length} buurten drawn (${lookRows.reduce((a, l) => a + l.pands, 0)} pands), ${lookRows.filter(l => l.status === 'authored').length} authored only; bins ${[0, 1, 2, 3, 4, 5, 6].map(b => lookRows.filter(l => lookBin(l) === b).length).join('/')}`);
console.log(`own-look thumbnails: ${new Set(look.files).size} files, ${(lookBytes / 1024).toFixed(0)} KB; missing ${look.missing.length}${look.missing.length ? ` (${look.missing.slice(0, 6).join(', ')}${look.missing.length > 6 ? ', …' : ''})` : ''}`);
if (hasSpecs) {
  const d = sumDescribed(features.map(f => (f.properties as { described?: BuurtDescribed }).described));
  const fieldsOf = (t: typeof d.live) => DESCRIBED_FIELDS.map(f => `${f} ${t.fields[f]}`).join(', ');
  console.log(`described (live specs ${liveViews.size}): ${d.live.pands} generic pands in ${d.buurtenLive} buurten (${pct(d.live.pands, file.totals.pands)}), ${d.live.photo} read from the front (rest register text only); fields ${fieldsOf(d.live)}`);
  if (stagedDirs.length) console.log(`staged, not live (${stagedViews.size} specs from ${stagedDirs.join(', ')}; ${stagedBad.length} unreadable${stagedBad.length ? `: ${stagedBad.slice(0, 3).join('; ')}` : ''}): ${d.staged.pands} more pands in ${d.buurtenStaged} buurten (${pct(d.staged.pands, file.totals.pands)}), ${d.staged.photo} read from the front; fields ${fieldsOf(d.staged)}`);
  const top = features.map(f => ({ n: f.properties.name, c: f.properties.code, d: (f.properties as { described?: BuurtDescribed }).described!, p: f.properties.pands })).sort((a, b) => (b.d.live.pands + (b.d.staged?.pands ?? 0)) - (a.d.live.pands + (a.d.staged?.pands ?? 0))).slice(0, 8);
  for (const t of top) console.log(`  ${t.c} ${t.n}: ${t.d.live.pands} live${t.d.staged ? ` + ${t.d.staged.pands} staged` : ''} of ${t.p}`);
}
console.log('\ntop 25 generator to-do (≥80 pands): code name | pands | rep | modelled | priority | uncovered repetitive | decade | survey/types');
for (const [i, r] of rankForGenerators(rows).slice(0, 25).entries()) {
  console.log(`${String(i + 1).padStart(2)}. ${r.code} ${r.name} (${r.wijk}) | ${r.pands} | ${r.repetition} | ${r.share} | ${r.priority} | ${r.repetitiveGeneric} | ${r.decade}s ${Math.round(r.decadeShare * 100)}% | ${r.survey.streets.join('+') || '-'} / ${r.types.districts.join('+') || '-'}`);
}
console.log(`\nwrote ${STAGING}/buurten.json(.gz)${arg('publish') ? ` and ${PUBLISH}/buurten.json(.gz)` : ' (staging only; --publish to install)'}`);
