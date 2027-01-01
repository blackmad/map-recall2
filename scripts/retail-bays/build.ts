// Live retail in custom buildings (plan 2026-12-17, `?retailBays=1`): gathers the bays every builder declared into one
// extract, under the landmark safeguard (src/canalRecall/retailBays/safeguard.ts).
//
//   node --import tsx scripts/retail-bays/build.ts             # writes artifacts/retail-bays/retail-bays.json, prints coverage
//   node --import tsx scripts/retail-bays/build.ts --publish   # integrator: also public/data/extracts/amsterdam/retail-bays.json
//   node --import tsx scripts/retail-bays/build.ts --pave      # only measures the pavement before the published bays again (after the ground or a model's height changed)
//
// Sources (RetailBaySidecar, schema retail-bays-sidecar-v1):
//   scripts/landmarks/<model>-retail-bays.json          hand-built blocks (hand-block-kit retailBay())
//   scripts/block-face/faces/<face>/retail-bays.json     block-face chunks (buildingRecipe retailSlot)
//   scripts/retail-bays/side-bays.json                   the side streets of corner shops in any of these (side-bays.ts)
//   scripts/building-recipes/houses/<id>/retail-bays.json per-house recipe models (building-recipes/install.ts)
// A model not on scripts/retail-bays/allow.json is refused, with its reason; so is any protected building.
import fs from 'node:fs';
import path from 'node:path';
import { gunzipSync } from 'node:zlib';
import { bayProblems, modelVerdict, type CatalogueEntry } from '../../src/canalRecall/retailBays/safeguard.ts';
import { tileDatumAnchor } from '../../src/canalRecall/streetChunks/chunkDatum.ts';
import { sideAlreadyOpen, sideBayOf, type SideBay } from '../../src/canalRecall/retailBays/sideBays.ts';
import { M_PER_DEG_LAT, mPerDegLng, placedPoint } from '../../src/canalRecall/retailBays/frame.ts';
import { rowFloorM } from '../../src/canalRecall/ownGround/rowLevels.ts';
import { nameOnAwning } from '../../src/canalRecall/retailBays/nameOnAwning.ts';
import { nativeToEastNorth, type SurveyedSpec } from '../landmarks/native-east-north.ts';
import { MODELS_DIR, modelAwnings } from '../awnings/models.ts';
import { GroundStore, toLocal } from '../../src/canalRecall/ownGround/groundStore.ts';
import { pavePublished } from '../../src/canalRecall/retailBays/pavement.ts';
import { gameModels } from '../../src/canalRecall/nodeFrame/models.ts';
import { RETAIL_BAY_DEFAULT_DEPTH_M, type RetailBay, type RetailBaySidecar, type RetailBaysAllowList, type RetailBaysExtract, type SignSlot } from '../../src/canalRecall/retailBays/types.ts';

const ROOT = path.resolve(import.meta.dirname, '../..');
const STAGING = path.join(ROOT, 'artifacts/retail-bays/retail-bays.json');
const PUBLISH = path.join(ROOT, 'public/data/extracts/amsterdam/retail-bays.json');
const read = (p: string) => JSON.parse(fs.readFileSync(path.join(ROOT, p), 'utf8'));

export function sidecarPaths(root = ROOT): string[] {
  const out: string[] = [];
  const lm = path.join(root, 'scripts/landmarks');
  for (const f of fs.readdirSync(lm)) if (f.endsWith('-retail-bays.json')) out.push(path.join(lm, f));
  const faces = path.join(root, 'scripts/block-face/faces');
  for (const d of fs.readdirSync(faces)) { const f = path.join(faces, d, 'retail-bays.json'); if (fs.existsSync(f)) out.push(f); }
  // Per-house recipe models (catalogue ordinary-<pand>; lane house-bays-20261222): install.ts writes the sidecar.
  const houses = path.join(root, 'scripts/building-recipes/houses');
  if (fs.existsSync(houses)) for (const d of fs.readdirSync(houses)) { const f = path.join(houses, d, 'retail-bays.json'); if (fs.existsSync(f)) out.push(f); }
  return out.sort();
}

/** Measures the pavement before each bay on the game's own ground (src/canalRecall/retailBays/pavement.ts). */
async function pave(extract: RetailBaysExtract): Promise<void> {
  const store = new GroundStore(async (p: string) => { const b = fs.readFileSync(path.join(ROOT, 'public/data/extracts/amsterdam', p)); return new Uint8Array(b[0] === 0x1f && b[1] === 0x8b ? gunzipSync(b) : b); }, { parks: true, roads: true, rails: true });
  await store.init();
  const found = (await pavePublished(extract, { ground: (x, y) => store.surface.ground(x, y), toLocal, ready: box => store.ensureRelief(box) })).sort((a, b) => a - b), at = (q: number) => found[Math.floor(q * (found.length - 1))];
  console.log(`pavement before ${found.length} bays, over the model's floor: ${[0.05, 0.25, 0.5, 0.75, 0.95].map(q => at(q).toFixed(2)).join(' / ')} m (5, 25, 50, 75, 95 %)`);
}

type Footprint = { model: string; polys: number[][][][]; pands?: string[] };
/** Within this of a bay's line, another model's footprint wall counts as standing in the bay's void (m). */
export const BACKED_REACH_M = 0.4;
/** Distance (m) from the bay's midpoint to the nearest wall of another model's footprint that holds that point or
 *  lies within BACKED_REACH_M of it; undefined when none does. Two models claiming one corner pand put one model's
 *  plain wall a few centimetres behind the other's shop bay (Kinkerstraat 49 Mensink, Kinkerstraat 86-110 corner). */
export function backedClearM(bay: Pick<RetailBay, 'a' | 'b' | 'model'>, others: readonly Footprint[]): number | undefined {
  const m = [(bay.a[0] + bay.b[0]) / 2, (bay.a[1] + bay.b[1]) / 2], kx = 111_320 * Math.cos(m[1] * Math.PI / 180), ky = 110_540;
  let best: number | undefined;
  for (const o of others) {
    if (o.model === bay.model) continue;
    for (const poly of o.polys) for (const ring of poly) {
      for (let i = 0; i < ring.length; i++) {
        const q = ring[i], r = ring[(i + 1) % ring.length];
        const ax = (q[0] - m[0]) * kx, ay = (q[1] - m[1]) * ky, dx = (r[0] - q[0]) * kx, dy = (r[1] - q[1]) * ky;
        const t = Math.max(0, Math.min(1, -(ax * dx + ay * dy) / (dx * dx + dy * dy || 1))), d = Math.hypot(ax + t * dx, ay + t * dy);
        if (d <= BACKED_REACH_M && (best === undefined || d < best)) best = d;
      }
    }
  }
  return best === undefined ? undefined : Math.round(best * 100) / 100;
}

export function buildRetailBays(sidecars: RetailBaySidecar[], allow: RetailBaysAllowList, catalogue: Map<string, CatalogueEntry>, generated: string, others: readonly Footprint[] = [], chunkAnchors: ReadonlyMap<string, readonly [number, number]> = new Map(), recipeAnchors: ReadonlyMap<string, readonly [number, number]> = new Map(), sideBays: readonly SideBay[] = [],
  awningSign: (model: string, bay: Pick<RetailBay, 'a' | 'b' | 'y1'>) => SignSlot | undefined = () => undefined) {
  const out: RetailBaysExtract = { version: 1, generated, models: {}, bays: {} };
  const refused: Record<string, string> = {}, problems: string[] = [];
  for (const sc of sidecars) {
    const open = sc.bays.some(b => (b.mode ?? 'open') === 'open');
    const v = modelVerdict(sc.model, allow, catalogue.get(sc.model) ?? { id: sc.model }, open);
    if (!v.ok) { refused[sc.model] = v.why; continue; }
    // A hand-built landmark stands on its anchor's base (types.ts anchors); a block-face chunk pand by pand.
    const entry = catalogue.get(sc.model), anchor = entry?.chunkPands ? undefined : entry?.placement?.anchor;
    if (anchor && sc.bays.length) (out.anchors ??= {})[sc.model] = [anchor[0], anchor[1]];
    const chunkAt = chunkAnchors.get(sc.model), writtenAt = entry?.placement?.anchor ?? chunkAt ?? recipeAnchors.get(sc.model);
    if (!writtenAt) { problems.push(`${sc.model}: no anchor, so its bays cannot be placed on its openings`); continue; }
    const placedAt = chunkAt ? tileDatumAnchor(chunkAt) : writtenAt;
    for (const b0 of sc.bays) {
      const bay0: RetailBay = { ...b0, model: sc.model, mode: v.mode, depthM: b0.depthM ?? RETAIL_BAY_DEFAULT_DEPTH_M };
      const clearM = others.length ? backedClearM(bay0, others.filter(o => !o.pands || o.pands.includes(bay0.pandId))) : undefined;
      const floorM = entry?.chunkPands || sc.model.startsWith('chunk-face-') ? rowFloorM(bay0.pandId) : undefined;
      const placed = { ...bay0, a: placedPoint(b0.a, writtenAt, placedAt), b: placedPoint(b0.b, writtenAt, placedAt) };
      const onCloth = bay0.signs?.main ? undefined : awningSign(sc.model, b0);
      const bay: RetailBay = { ...placed, ...(onCloth ? { signs: { ...bay0.signs, main: onCloth } } : {}), ...(floorM !== undefined ? { floorM } : {}), ...(clearM !== undefined ? { clearM } : {}) };
      const p = bayProblems(bay);
      if (p.length) { problems.push(...p); continue; }
      (out.bays[allow.models[sc.model]?.drawnAs?.[bay.pandId] ?? bay.pandId] ??= []).push(bay);
      out.models[sc.model] = v.mode;
    }
  }
  // A side was measured on its model where the game draws it (side-bays.ts `wallM`), so it is not moved again.
  for (const s of sideBays) {
    const fronts = (out.bays[s.pandId] ?? []).filter(b => b.mode === 'open' && !b.side), kx = mPerDegLng(s.a[1]);
    if (!fronts.length || sideAlreadyOpen(s, fronts, kx, M_PER_DEG_LAT)) continue;
    const gap = (b: RetailBay) => Math.min(...[b.a, b.b].flatMap(p => [s.a, s.b].map(q => Math.hypot((p[0] - q[0]) * kx, (p[1] - q[1]) * M_PER_DEG_LAT))));
    const front = fronts.reduce((x, b) => (gap(b) < gap(x) ? b : x));
    const bay = sideBayOf(s, front, kx, M_PER_DEG_LAT), p = bayProblems(bay);
    if (p.length) problems.push(...p); else out.bays[s.pandId].push(bay);
  }
  return { extract: out, refused, problems };
}

const direct = import.meta.url === `file://${process.argv[1]}`;
if (direct && process.argv.includes('--pave')) {
  const extract = JSON.parse(fs.readFileSync(PUBLISH, 'utf8')) as RetailBaysExtract;
  await pave(extract); fs.writeFileSync(PUBLISH, JSON.stringify(extract));
} else if (direct) {
  const allow = read('scripts/retail-bays/allow.json') as RetailBaysAllowList;
  const lms = read('public/canal-drive/models/signature-landmarks.json').models as Record<string, CatalogueEntry>;
  const catalogue = new Map(Object.entries(lms));
  // Per-house and large recipe models (catalogue.json, ordinary-<pand>) keep their anchor at the top of the entry: it is
  // where their sidecar bays were written, so it places them (no `anchors` row, no name check; house-bays and large-bays lanes).
  const recipeAnchors = new Map<string, readonly [number, number]>(), notDrawn = new Set<string>();
  for (const m of read('public/canal-drive/ordinary-buildings-data/catalogue.json').models as Array<{id: string; anchor?: [number, number]}>)
    if (!catalogue.has(m.id) && m.anchor) recipeAnchors.set(m.id, m.anchor);
  // A recipe model the game does not draw (a landmark shadows it, a hold keeps it out, or a block-face chunk took its pand)
  // has no opening for its bays: they would stand as live shops in another model's wall (check:bay-fit, 2026-12-23).
  const drawn = new Set((await gameModels(ROOT, [4.89, 52.37], 1e9)).specs.map(s => s.id));
  for (const id of [...recipeAnchors.keys()]) if (!drawn.has(id)) { recipeAnchors.delete(id); notDrawn.add(id); }
  const sidecars = sidecarPaths().map(f => JSON.parse(fs.readFileSync(f, 'utf8')) as RetailBaySidecar);
  // Block-face models' footprints (install.json), each with the pands it suppresses: a bay of another model on one of
  // those pands may be walled behind (backedClearM).
  const faces = path.join(ROOT, 'scripts/block-face/faces'), others: Footprint[] = [];
  for (const d of fs.readdirSync(faces)) {
    const f = path.join(faces, d, 'install.json');
    if (!fs.existsSync(f)) continue;
    for (const c of (JSON.parse(fs.readFileSync(f, 'utf8')).chunks ?? []) as Array<{ entry: { id: string; footprint?: { type: string; coordinates: unknown }; suppress?: string[] } }>) {
      const fp = c.entry.footprint;
      if (!fp) continue;
      others.push({ model: c.entry.id, polys: (fp.type === 'Polygon' ? [fp.coordinates] : fp.coordinates) as number[][][][], pands: (c.entry.suppress ?? []).map(id => id.split('.').pop()!) });
    }
  }
  const chunkAnchors = new Map((read('public/canal-drive/ordinary-buildings-data/chunks.json').chunks as Array<{ id: string; instance: { anchor: [number, number] } }>).map(c => [c.id, c.instance.anchor] as const));
  // Names that a model's own awning would hide go on that awning's edge (nameOnAwning.ts).
  const surveyed = new Map((read('src/canalRecall/landmarks/manualCatalogue.json') as Array<SurveyedSpec & { materialOverrides?: Record<string, string> }>).filter(m => m.surveyed).map(m => [m.id, m])), cloths = new Map<string, Awaited<ReturnType<typeof modelAwnings>>>();
  for (const sc of sidecars) if (surveyed.has(sc.model) && sc.bays.length) cloths.set(sc.model, await modelAwnings(path.join(MODELS_DIR, `${sc.model}.glb`), true));
  const moved: string[] = [], awningSign: Parameters<typeof buildRetailBays>[8] = (model, bay) => {
    const spec = surveyed.get(model), cloth = cloths.get(model); if (!spec || !cloth?.length) return undefined;
    const [ex, nx] = nativeToEastNorth(spec, [1, 0]), [ez, nz] = nativeToEastNorth(spec, [0, 1]), det = ex * nz - ez * nx, [lng, lat] = spec.surveyed!.anchor;
    const local = (p: readonly [number, number]): [number, number] => { const e = (p[0] - lng) * mPerDegLng(lat), n = (p[1] - lat) * M_PER_DEG_LAT; return [(e * nz - ez * n) / det, (ex * n - e * nx) / det]; };
    const slot = nameOnAwning({ a: local(bay.a), b: local(bay.b), y1: bay.y1 }, cloth, m => spec.materialOverrides?.[m]);
    if (slot) moved.push(`${model} ${slot.mount ?? 'board'} ${slot.y0}-${slot.y1}`);
    return slot;
  };
  const { extract, refused, problems } = buildRetailBays(sidecars.filter(sc => !notDrawn.has(sc.model)), allow, catalogue, new Date().toISOString().slice(0, 10), others, chunkAnchors, recipeAnchors, read('scripts/retail-bays/side-bays.json') as SideBay[], awningSign);
  for (const id of notDrawn) if (sidecars.some(sc => sc.model === id)) refused[id] = 'not drawn in the game (a landmark shadows it, a hold keeps it out, or a block-face chunk took its pand)';
  console.log('backed bays', Object.values(extract.bays).flat().filter(b => b.clearM !== undefined).map(b => `${b.pandId} ${b.model} ${b.clearM}`));
  console.log(`names on a model's own awning: ${moved.length}`, moved);
  await pave(extract);
  // Coverage: live shops (shop-templates.json) under each model's pands, with and without a bay.
  const templates = read('public/data/extracts/amsterdam/shop-templates.json') as { buildings: Record<string, unknown> };
  const live = new Set(Object.keys(templates.buildings).map(k => k.split('.').pop()!));
  const perModel: Record<string, { bays: number; pands: number; liveShops: number; shopsWithoutBay?: string[] }> = {};
  const covers = read('public/canal-drive/models/covers.json').models as Record<string, { p?: string[] }>;
  for (const model of Object.keys(extract.models)) {
    const pands = Object.entries(extract.bays).filter(([, bs]) => bs.some(b => b.model === model)).map(([p]) => p);
    const face = model.startsWith('chunk-face-') ? path.join(ROOT, 'scripts/block-face/faces', model.slice('chunk-face-'.length), 'install.json') : '';
    const suppressed = face && fs.existsSync(face) ? (JSON.parse(fs.readFileSync(face, 'utf8')).chunks as Array<{ entry: { suppress?: string[] } }>).flatMap(c => (c.entry.suppress ?? []).map(id => id.split('.').pop()!)) : [];
    const under = [...new Set([...(covers[model]?.p ?? []), ...suppressed])].filter(p => live.has(p));
    const without = under.filter(p => !pands.includes(p));
    perModel[model] = { bays: pands.reduce((n, p) => n + extract.bays[p].filter(b => b.model === model).length, 0), pands: pands.length, liveShops: under.length, ...(without.length ? { shopsWithoutBay: without } : {}) };
  }
  fs.mkdirSync(path.dirname(STAGING), { recursive: true });
  fs.writeFileSync(STAGING, JSON.stringify(extract));
  console.log(JSON.stringify({ sidecars: sidecars.length, models: perModel, refused, problems, staging: path.relative(ROOT, STAGING) }, null, 1));
  if (problems.length) process.exitCode = 1;
  if (process.argv.includes('--publish')) {
    if (problems.length) throw new Error('not publishing with problems');
    fs.writeFileSync(PUBLISH, JSON.stringify(extract));
    console.log('published', path.relative(ROOT, PUBLISH));
  }
}
