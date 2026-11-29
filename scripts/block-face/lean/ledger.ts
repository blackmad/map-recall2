/**
 * Ring ledger (src/canalRecall/blockFace/lean/ringLedger.ts): one row per BAG pand in the seven ride-priority gebieden with
 * the route the game draws it by, its face, and why it is still generic. Mirrors the game's own bypasses the way
 * scripts/retail-ground/high-street-census.ts does and scripts/coverage/build-coverage.ts counts tiers:
 *   models    scripts/lib/placedFootprints allSpecs() (PLACED_MODELS + MANUAL_LANDMARKS), classed by catalogue.json, pands from
 *             models/covers.json plus each spec's own suppress ids; landmark vs bespoke by buildingCategory (countsAsLandmark)
 *   chunks    chunks.json `suppress` (exact runtime suppression); DEFAULT_HELD_CHUNKS are not drawn and neither are the
 *             per-house models they replace; lane vs auto by the face intent's authoring.author and the parents' auto-place runs
 *   kits      building-types/instances.json, landmarkKits.ts KITS, public/data/front-records/row-front.json (house rows, on by default)
 *   specs     house-specs/14 runtime views stating a drawable field (coverage/described.ts)
 *   faces     scripts/block-face/faces/<face>/{discovery,strip,intent,auto-place}.json, scripts/block-face/batch/*.json (last
 *             verdict per face), scripts/block-face/buurten/<buurt>.json (surveyed pands and proposed faces)
 *   retail    the high-street census rows (state `dressed` = a retail template drawn) and the kit-retail inventory (baked shopfronts)
 * Buurten: public/data/extracts/amsterdam/coverage-v1/buurten.json polygons (simplified ~3-4 m, CC0 registers), filtered to
 * RIDE_PRIORITY_GEBIEDEN; pand -> buurt by footprint centroid.
 *
 *   node --max-old-space-size=8192 --import tsx scripts/retail-ground/high-street-census.ts --all --json=artifacts/ring-ledger/census-all.json
 *   node --import tsx scripts/kit-retail/kit-retail.ts --out=artifacts/ring-ledger/kit-retail-inventory.json
 *   node --max-old-space-size=8192 --import tsx scripts/block-face/lean/ledger.ts [--census=...] [--kit-retail=...] [--out=artifacts/ring-ledger] [--md=docs/reports/ring-ledger-20261129.md]
 *
 * Writes <out>/ledger.json ({summary, rows}) and the markdown summary.
 */
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { allSpecs } from '../../lib/placedFootprints';
import { addFeatures, emptyIndex, resolveSuppressed } from '../../../src/canalRecall/bagPandIndex';
import { fullPandId } from '../../../src/canalRecall/bagTiles';
import { KITS, kitIds } from '../../../src/canalRecall/landmarkKits';
import { countsAsLandmark } from '../../../src/canalRecall/buildingCategory';
import { DEFAULT_HELD_CHUNKS } from '../../../src/canalRecall/landmarks/ordinaryChunks';
import { RIDE_PRIORITY_GEBIEDEN } from '../../../src/canalRecall/ridePriority';
import { describedFields, type ViewLike } from '../../../src/canalRecall/coverage/described';
import { bboxOf, buurtLocator, claim, isMinor, polygonsOf, type Buurt, type PandRecord, type TierId } from '../../../src/canalRecall/coverage/coverage';
import { isGenericRoute, reasonOf, routeOf, summarize, summaryMarkdown, type FaceState, type LedgerRow } from '../../../src/canalRecall/blockFace/lean/ringLedger';

const arg = (n: string) => process.argv.find(a => a.startsWith(`--${n}=`))?.slice(n.length + 3);
const readJson = (p: string) => JSON.parse(fs.readFileSync(p, 'utf8'));
const EX = 'public/data/extracts/amsterdam', FACES = 'scripts/block-face/faces';
const OUT = arg('out') ?? 'artifacts/ring-ledger';
const CENSUS = arg('census') ?? `${OUT}/census-all.json`, KIT_RETAIL = arg('kit-retail') ?? `${OUT}/kit-retail-inventory.json`;
for (const [f, how] of [[CENSUS, 'scripts/retail-ground/high-street-census.ts --all --json='], [KIT_RETAIL, 'scripts/kit-retail/kit-retail.ts --out=']]) if (!fs.existsSync(f)) throw Error(`${f} missing: run ${how}${f}`);
const short = (id: string) => id.replace(/^NL\.IMBAG\.Pand\./, '');
const notes: string[] = [];

// ---- ring buurten
type BuurtProps = { code: string; name: string; gebied?: string };
const ringBuurten = (readJson(`${EX}/coverage-v1/buurten.json`).features as { properties: BuurtProps; geometry: { type: string; coordinates: unknown } }[])
  .filter(f => f.properties.gebied && RIDE_PRIORITY_GEBIEDEN.has(f.properties.gebied));
const buurten: Buurt[] = ringBuurten.map(f => { const polygons = polygonsOf(f.geometry); return { code: f.properties.code, name: f.properties.name, polygons, bbox: bboxOf(polygons) }; });
const meta = new Map(ringBuurten.map(f => [f.properties.code, f.properties]));
const locate = buurtLocator(buurten);

// ---- BAG pands (the game's base tiles)
const index = emptyIndex();
const pands = new Map<string, PandRecord & { buurt: string }>();
let outsideRing = 0;
const TILES = `${EX}/bag-tiles/14`;
for (const x of fs.readdirSync(TILES).filter(n => /^\d+$/.test(n))) for (const file of fs.readdirSync(path.join(TILES, x)).filter(n => n.endsWith('.geojson.gz'))) {
  const features = JSON.parse(zlib.gunzipSync(fs.readFileSync(path.join(TILES, x, file))).toString('utf8')).features;
  addFeatures(index, features);
  for (const f of features) {
    const id = String(f.properties?.id ?? '');
    if (!id.startsWith('NL.IMBAG.Pand.') || pands.has(id)) continue;
    const indexed = index.pands.get(id); if (!indexed) continue;
    const buurt = locate(indexed.centroid);
    if (!buurt) { outsideRing++; continue; }
    pands.set(id, { id, buurt, centroid: indexed.centroid, ring: indexed.rings[0], height: Number(f.properties.height) || undefined, year: Number(f.properties.year) || undefined });
  }
}
console.error(`ring pands: ${pands.size} in ${new Set([...pands.values()].map(p => p.buurt)).size} buurten`);

// ---- chunks: lane vs auto
const manifest = readJson('public/canal-drive/ordinary-buildings-data/chunks.json') as { chunks: { id: string; name: string; suppress: string[] }[] };
const runsOf = new Map<string, string>(); // run face -> parent face (auto-place.json runs[])
const autoPlace = new Map<string, { face: string; status: 'placed' | 'held'; stage?: string; reason?: string }>();
for (const face of fs.readdirSync(FACES)) {
  const f = path.join(FACES, face, 'auto-place.json'); if (!fs.existsSync(f)) continue;
  const a = readJson(f);
  for (const r of a.runs ?? []) runsOf.set(r.face, face);
  for (const p of a.pands ?? []) autoPlace.set(p.pandId, { face, status: p.status, stage: p.stage, reason: p.reason });
}
const authorOf = (face: string): string => { try { return String(readJson(path.join(FACES, face, 'intent.json')).authoring?.author ?? ''); } catch { return ''; } };
const chunkIsAuto = (face: string): boolean => /^auto-place/.test(authorOf(face)) || runsOf.has(face);

// ---- tiers (coverage precedence)
const tierOf = new Map<string, TierId>();
const viaOf = new Map<string, string>();
const landmarkModel = new Set<string>();
const take = (pand: string, tier: TierId, via: string, landmark = false) => {
  if (!pands.has(pand)) return;
  if (claim(tierOf, pand, tier)) { viaOf.set(pand, via); if (landmark) landmarkModel.add(pand); else landmarkModel.delete(pand); }
};
const catalogue = new Map<string, { source?: string; category?: string }>((readJson('public/canal-drive/ordinary-buildings-data/catalogue.json').models as { id: string; source?: string; category?: string }[]).map(m => [m.id, m]));
const covers = readJson('public/canal-drive/models/covers.json') as { models: Record<string, { p: string[] }> };
const heldPands = new Map<string, string>();
const chunkFace = new Map<string, string>(), chunkAuto = new Map<string, boolean>();
const replacedByChunk = new Set<string>();
for (const c of manifest.chunks) {
  const face = c.name.replace(/^face-/, '');
  for (const r of (c as unknown as { replaces: string[] }).replaces ?? []) replacedByChunk.add(r);
  if (DEFAULT_HELD_CHUNKS.has(c.id)) { for (const s of c.suppress) heldPands.set(s, c.id); continue; }
  const auto = chunkIsAuto(face);
  chunkAuto.set(c.id, auto);
  for (const s of c.suppress) { take(s, 'chunk', c.id); if (pands.has(s)) chunkFace.set(s, face); }
}
for (const spec of allSpecs()) {
  if (spec.id.startsWith('chunk-')) continue; // above, from chunks.json
  if (replacedByChunk.has(spec.id)) continue; // a chunk (held or not) replaces this per-house model: it is not drawn
  const entry = catalogue.get(spec.id);
  const tier: TierId = spec.assetKind === 'ordinary-building' && entry
    ? entry.source === 'building-recipes-large' ? 'largeRecipe' : entry.category === 'street-survey' || entry.source === 'building-recipes' ? 'houseRecipe' : 'ordinaryGlb'
    : 'bespoke';
  const ids = new Set([...(covers.models[spec.id]?.p.map(fullPandId) ?? []), ...resolveSuppressed(index, spec.suppressOsmIds.map(String)).pands]);
  for (const p of ids) take(p, tier, spec.id, tier === 'bespoke' && countsAsLandmark(spec));
}
for (const i of readJson('public/canal-drive/building-types/instances.json') as { pand: string; unit: string }[]) take(fullPandId(i.pand), 'buildingType', `building-type:${i.unit}`);
for (const kit of KITS) for (const p of resolveSuppressed(index, kitIds(kit)).pands) take(p, 'landmarkKit', `kit:${kit.name}`);
// Kit pands joined from OSM parts (kit-pands.json): the kit draws over the pand the base tiles replaced by its parts.
for (const v of Object.values<any>(readJson(`${EX}/kit-pands.json`).ids)) if (v.pand) for (const k of v.kits ?? []) take(`NL.IMBAG.Pand.${v.pand}`, 'landmarkKit', `kit:${k}`);

// ---- generic mesher decorators: house rows, house specs
const houseRow = new Map<string, string>();
for (const r of readJson('public/data/front-records/row-front.json').records as { pandId: string; series?: { id: string }; eavesM?: number | null; wallOnly?: unknown }[])
  if (r.series && !r.wallOnly && (r.eavesM ?? 0) > 2) houseRow.set(fullPandId(r.pandId), r.series.id);
const described = new Set<string>();
const SPECS = `${EX}/house-specs/14`;
for (const x of fs.readdirSync(SPECS).filter(n => /^\d+$/.test(n))) for (const f of fs.readdirSync(path.join(SPECS, x)).filter(n => n.endsWith('.json.gz'))) {
  const tile = JSON.parse(zlib.gunzipSync(fs.readFileSync(path.join(SPECS, x, f))).toString('utf8')) as { buildings: Record<string, { v?: ViewLike }> };
  for (const [id, b] of Object.entries(tile.buildings)) if (describedFields(b.v).length) described.add(id);
}

// ---- face state
type FaceDir = { id: string; hasStrip: boolean; authored: boolean; autoPlaced: boolean; runOf?: string };
const faceDirs = new Map<string, FaceDir>();
const parentFaceOf = new Map<string, string>(); // pand (16) -> parent face dir
for (const face of fs.readdirSync(FACES)) {
  const d = path.join(FACES, face), disc = path.join(d, 'discovery.json');
  if (!fs.existsSync(disc)) continue;
  const j = readJson(disc), author = authorOf(face);
  const fd: FaceDir = { id: face, hasStrip: fs.existsSync(path.join(d, 'strip.json')), authored: !!author && !/^auto-place/.test(author), autoPlaced: /^auto-place/.test(author) || fs.existsSync(path.join(d, 'auto-place.json')), runOf: j.runOf };
  faceDirs.set(face, fd);
  if (j.runOf) continue;
  for (const m of j.members ?? []) if (!parentFaceOf.has(m) || (fd.hasStrip && !faceDirs.get(parentFaceOf.get(m)!)!.hasStrip)) parentFaceOf.set(m, face);
}
const batchOf = new Map<string, { status: string; reasons: string[]; at: string }>();
for (const f of fs.readdirSync('scripts/block-face/batch').filter(n => n.endsWith('.json'))) {
  const b = readJson(path.join('scripts/block-face/batch', f)); if (!Array.isArray(b.rows)) continue;
  const at = String(b.generatedAt ?? '');
  for (const r of b.rows) { const prior = batchOf.get(r.face); if (!prior || prior.at <= at) batchOf.set(r.face, { status: r.status, reasons: r.reasons ?? [], at }); }
}
const surveyed = new Set<string>(), proposed = new Map<string, string>();
for (const f of fs.readdirSync('scripts/block-face/buurten').filter(n => n.endsWith('.json') && !/-(placement|review-[a-z-]+|reviewed-strips)\.json$/.test(n))) {
  const b = readJson(path.join('scripts/block-face/buurten', f));
  for (const p of b.pands ?? []) surveyed.add(p.pandId);
  for (const fc of b.faces ?? []) for (const m of fc.members ?? []) { surveyed.add(m); if (!proposed.has(m)) proposed.set(m, fc.id); }
}

// ---- retail
const dressed = new Map<string, string>();
for (const r of readJson(CENSUS).rows as { id: string; state: string; template?: string }[]) if (r.state === 'dressed') dressed.set(r.id, r.template ?? '?');
const baked = new Map<string, string>();
for (const r of readJson(KIT_RETAIL).rows as { kind: string; source: string; pandId: string; baked?: string }[]) if (r.kind === 'face' && r.baked) baked.set(fullPandId(r.pandId), r.baked);

// ---- rows
const rows: LedgerRow[] = [];
for (const p of [...pands.values()].sort((a, b) => a.buurt.localeCompare(b.buurt) || a.id.localeCompare(b.id))) {
  const tier = (tierOf.get(p.id) ?? 'generic') as TierId, id16 = short(p.id), minor = isMinor(p);
  const via = viaOf.get(p.id);
  const route = routeOf({ tier, landmarkModel: landmarkModel.has(p.id), chunkAuto: via ? chunkAuto.get(via) : false, houseRow: houseRow.has(p.id), described: described.has(p.id), minor });
  const m = meta.get(p.buurt)!;
  const row: LedgerRow = { pand: id16, buurt: m.name, gebied: m.gebied!, route };
  if (via) row.via = via; else if (route === 'kit-house') row.via = `house-row:${houseRow.get(p.id)}`;
  const parent = parentFaceOf.get(id16);
  row.face = chunkFace.get(p.id) ?? parent ?? proposed.get(id16);
  if (!row.face) delete row.face;
  const retail = dressed.get(p.id) ?? (baked.has(p.id) ? `baked:${baked.get(p.id)}` : undefined);
  if (retail) row.retail = retail;
  if (isGenericRoute(route)) {
    const fd = parent ? faceDirs.get(parent) : undefined, ap = autoPlace.get(id16);
    const state: FaceState = { minor, heldChunk: heldPands.get(p.id), retailTemplate: dressed.get(p.id),
      ...(fd ? { face: { id: fd.id, hasStrip: fd.hasStrip, authored: fd.authored, autoPlaced: fd.autoPlaced } } : {}),
      ...(ap ? { autoPlace: ap } : {}), ...(parent && batchOf.has(parent) ? { batch: batchOf.get(parent)! } : {}),
      ...(proposed.has(id16) ? { proposedFace: proposed.get(id16) } : {}), buurtSurveyed: surveyed.has(id16) };
    const r = reasonOf(state);
    row.reason = r.reason; if (r.detail) row.detail = r.detail;
  }
  rows.push(row);
}

// ---- checks against the plan's figures
const s = summarize(rows);
const ringChunks = new Set(rows.filter(r => r.route.startsWith('chunk')).map(r => r.via));
const unauthoredStrip = new Set(rows.filter(r => isGenericRoute(r.route) && r.face && faceDirs.get(r.face)?.hasStrip).map(r => r.face));
notes.push(`${outsideRing} BAG pands of the base tiles lie outside the ring; synthetic coverage units (osm:/model:/kit:) are not rows.`);
notes.push(`Chunks drawing ring pands: ${ringChunks.size} of ${manifest.chunks.length} (${[...ringChunks].filter(c => chunkAuto.get(c!)).length} auto-placed). Held by default: ${[...DEFAULT_HELD_CHUNKS].join(', ')} (${[...heldPands.keys()].filter(k => pands.has(k)).length} ring pands).`);
notes.push(`Faces with a strip record holding generic ring pands: ${unauthoredStrip.size}.`);
notes.push(`Retail: census rows with a drawn template ${dressed.size} (all streets), of them in the ring ${rows.filter(r => r.retail && !r.retail.startsWith('baked:')).length}; ring pands with a shopfront baked into their chunk ${rows.filter(r => r.retail?.startsWith('baked:')).length}.`);
notes.push(`Retail templates on generic ring pands: ${rows.filter(r => isGenericRoute(r.route) && dressed.has(`NL.IMBAG.Pand.${r.pand}`)).length}; on faces with a strip record and no chunk (retail-conflict; minor pands take the minor reason first): ${s.retailConflict.pands} pands on ${s.retailConflict.faces} faces.`);
fs.mkdirSync(OUT, { recursive: true });
fs.writeFileSync(path.join(OUT, 'ledger.json'), JSON.stringify({ generatedAt: new Date().toISOString(), method: 'scripts/block-face/lean/ledger.ts', summary: s, rows }) + '\n');
const md = summaryMarkdown(s, notes), MD = arg('md') ?? 'docs/reports/ring-ledger-20261129.md';
// Text after the marker is hand-written (the audit and the chunks.json writers) and kept across runs.
const MARK = '<!-- hand-written below -->', kept = fs.existsSync(MD) ? fs.readFileSync(MD, 'utf8').split(MARK)[1] : undefined;
fs.mkdirSync(path.dirname(MD), { recursive: true });
fs.writeFileSync(MD, md + '\n' + (kept !== undefined ? MARK + kept : ''));
console.log(md);
